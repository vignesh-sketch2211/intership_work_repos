const OpenAI = require('openai');
const mongoose = require('mongoose');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
const { getAiClient } = require('../config/openRounter');
const PdfDocument = require('../models/PdfDocument');
const PdfChunk = require('../models/PdfChunk');

const EMBEDDING_DIMENSIONS = Number(process.env.EMBEDDING_DIMENSIONS || 1536);
const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';
const DEFAULT_OPENROUTER_EMBEDDING_MODEL = 'openai/text-embedding-3-small';
const DEFAULT_OPENROUTER_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';
const CHUNK_SIZE = 900;
const CHUNK_OVERLAP = 150;
const EMBEDDING_BATCH_SIZE = 32;
const MAX_EXCERPT_LENGTH = 240;

let cachedEmbeddingClient = null;
let cachedEmbeddingConfigKey = '';

const createHttpError = (message, statusCode = 500) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const normalizeEmbeddingBaseUrl = (rawUrl) => {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname.toLowerCase().endsWith('openrouter.ai') &&
      (parsed.pathname === '' || parsed.pathname === '/')
    ) {
      return `${parsed.origin}/api/v1`;
    }
  } catch {
    // Keep non-URL values untouched so OpenAI SDK surfaces a clear error if invalid
  }

  return trimmed;
};

const getEmbeddingConfig = () => {
  const apiKey = (process.env.EMBEDDING_API_KEY || '').trim();
  const baseURL = normalizeEmbeddingBaseUrl(process.env.EMBEDDING_BASE_URL);
  const isOpenRouter = baseURL.toLowerCase().includes('openrouter.ai');
  const configuredModel = (process.env.EMBEDDING_MODEL || '').trim();
  const model =
    configuredModel ||
    (isOpenRouter ? DEFAULT_OPENROUTER_EMBEDDING_MODEL : DEFAULT_EMBEDDING_MODEL);
  return { apiKey, baseURL, model };
};

const supportsDimensionsParam = (model) =>
  /text-embedding-3-(small|large)/i.test(model || '');

const getEmbeddingClient = () => {
  const { apiKey, baseURL, model } = getEmbeddingConfig();

  if (!apiKey || apiKey === 'your_embedding_api_key_here') {
    throw createHttpError(
      'Embedding service is not configured on the server (missing EMBEDDING_API_KEY).',
      503
    );
  }

  if (!Number.isInteger(EMBEDDING_DIMENSIONS) || EMBEDDING_DIMENSIONS <= 0) {
    throw createHttpError(
      'Invalid EMBEDDING_DIMENSIONS configuration. Must be a positive integer.',
      500
    );
  }

  const configKey = `${apiKey}::${baseURL}`;
  if (!cachedEmbeddingClient || cachedEmbeddingConfigKey !== configKey) {
    const clientOptions = {
      apiKey,
      timeout: 30000,
    };
    if (baseURL) {
      clientOptions.baseURL = baseURL;
    }
    cachedEmbeddingClient = new OpenAI(clientOptions);
    cachedEmbeddingConfigKey = configKey;
  }

  return { client: cachedEmbeddingClient, model };
};

const normalizePageText = (items = []) => {
  const parts = [];
  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    parts.push(item.str);
    parts.push(item.hasEOL ? '\n' : ' ');
  }

  return parts
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
};

const extractPagesFromBuffer = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createHttpError('Uploaded PDF file is empty.', 400);
  }

  let pdfDoc = null;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      disableWorker: true,
      isEvalSupported: false,
      useSystemFonts: true,
      verbosity: 0,
    });

    pdfDoc = await loadingTask.promise;
    const totalPages = pdfDoc.numPages || 0;
    const pages = [];

    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
      const page = await pdfDoc.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const text = normalizePageText(textContent?.items || []);
      if (text) {
        pages.push({ pageNumber, text });
      }
    }

    if (pages.length === 0) {
      throw createHttpError(
        'No selectable text found in PDF (scanned PDFs are not supported).',
        422
      );
    }

    return { totalPages, pages };
  } catch (err) {
    if (err.statusCode) {
      throw err;
    }
    if (err.name === 'PasswordException') {
      throw createHttpError('Password-protected PDFs are not supported.', 422);
    }
    if (err.name === 'InvalidPDFException' || err.name === 'FormatError') {
      throw createHttpError('Invalid or corrupted PDF file.', 400);
    }
    throw createHttpError(err.message || 'Failed to parse PDF file.', 422);
  } finally {
    if (pdfDoc && typeof pdfDoc.destroy === 'function') {
      try {
        await pdfDoc.destroy();
      } catch {
        // Ignore cleanup errors
      }
    }
  }
};

const chunkPageText = (text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) => {
  const cleanText = (text || '').trim();
  if (!cleanText) return [];
  if (cleanText.length <= chunkSize) return [cleanText];

  const chunks = [];
  let start = 0;

  while (start < cleanText.length) {
    let end = Math.min(start + chunkSize, cleanText.length);

    if (end < cleanText.length) {
      const windowStart = Math.max(start + Math.floor(chunkSize * 0.6), start + 1);
      const lastNewline = cleanText.lastIndexOf('\n', end);
      const lastSpace = cleanText.lastIndexOf(' ', end);
      const splitAt = Math.max(lastNewline, lastSpace);
      if (splitAt >= windowStart) {
        end = splitAt;
      }
    }

    const piece = cleanText.slice(start, end).trim();
    if (piece) {
      chunks.push(piece);
    }

    if (end >= cleanText.length) {
      break;
    }

    const nextStart = end - overlap;
    start = nextStart > start ? nextStart : start + Math.max(1, chunkSize - overlap);
  }

  return chunks;
};

const buildChunksForPages = (pages) => {
  const chunks = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const pageChunks = chunkPageText(page.text);
    for (const text of pageChunks) {
      chunks.push({
        pageNumber: page.pageNumber,
        chunkIndex,
        text,
      });
      chunkIndex += 1;
    }
  }

  return chunks;
};

const validateEmbeddingVector = (embedding) => {
  if (!Array.isArray(embedding) || embedding.length !== EMBEDDING_DIMENSIONS) {
    const actual = Array.isArray(embedding) ? embedding.length : typeof embedding;
    throw createHttpError(
      `Embedding dimension mismatch: expected ${EMBEDDING_DIMENSIONS}, got ${actual}.`,
      502
    );
  }
};

const embedTexts = async (texts) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const { client, model } = getEmbeddingClient();
  const vectors = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const requestPayload = {
      model,
      input: batch,
    };
    if (supportsDimensionsParam(model)) {
      requestPayload.dimensions = EMBEDDING_DIMENSIONS;
    }

    const response = await client.embeddings.create(requestPayload);

    const items = (response?.data || []).slice().sort((a, b) => a.index - b.index);
    if (items.length !== batch.length) {
      throw createHttpError(
        `Embedding provider returned ${items.length} vectors for batch of ${batch.length}.`,
        502
      );
    }

    for (const item of items) {
      validateEmbeddingVector(item.embedding);
      vectors.push(item.embedding);
    }
  }

  return vectors;
};

const formatExcerpt = (text) => {
  const singleLine = (text || '').replace(/\s+/g, ' ').trim();
  if (singleLine.length <= MAX_EXCERPT_LENGTH) {
    return singleLine;
  }
  return `${singleLine.slice(0, MAX_EXCERPT_LENGTH - 3).trimEnd()}...`;
};

const deduplicateChunks = (chunks) => {
  const seen = new Set();
  const unique = [];

  for (const chunk of chunks) {
    const key = `${chunk.pageNumber}:${chunk.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(chunk);
  }

  return unique;
};

const ingestPdfDocument = async ({ userId, filename, buffer }) => {
  // Verify embedding config early before writing any records
  getEmbeddingClient();

  const { totalPages, pages } = await extractPagesFromBuffer(buffer);
  const chunks = buildChunksForPages(pages);

  if (chunks.length === 0) {
    throw createHttpError(
      'No selectable text found in PDF (scanned PDFs are not supported).',
      422
    );
  }

  const doc = await PdfDocument.create({
    user: userId,
    filename,
    pageCount: totalPages,
    chunkCount: chunks.length,
    status: 'processing',
  });

  try {
    const embeddings = await embedTexts(chunks.map((c) => c.text));
    const chunkDocuments = chunks.map((chunk, idx) => {
      validateEmbeddingVector(embeddings[idx]);
      return {
        documentId: doc._id,
        user: userId,
        filename,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        embedding: embeddings[idx],
      };
    });

    await PdfChunk.insertMany(chunkDocuments, { ordered: true });
    doc.status = 'ready';
    await doc.save();

    return {
      documentId: doc._id,
      filename: doc.filename,
      pageCount: doc.pageCount,
      chunkCount: doc.chunkCount,
    };
  } catch (err) {
    try {
      await PdfChunk.deleteMany({ documentId: doc._id });
      await PdfDocument.deleteOne({ _id: doc._id });
    } catch {
      // Best-effort cleanup on failure
    }
    throw err;
  }
};

const listUserDocuments = async (userId) => {
  const docs = await PdfDocument.find({ user: userId }).sort({ createdAt: -1 });
  return docs.map((doc) => ({
    documentId: doc._id,
    _id: doc._id,
    filename: doc.filename,
    pageCount: doc.pageCount,
    chunkCount: doc.chunkCount,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }));
};

const askPdfQuestion = async ({ userId, documentId, question, topK }) => {
  const doc = await PdfDocument.findOne({ _id: documentId, user: userId });
  if (!doc) {
    throw createHttpError('PDF document not found', 404);
  }

  if (doc.status !== 'ready') {
    throw createHttpError('PDF document is not ready for querying yet.', 409);
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    throw createHttpError(
      'AI chat service is not configured on the server (missing OPENROUTER_API_KEY).',
      503
    );
  }

  const [queryVector] = await embedTexts([question]);
  validateEmbeddingVector(queryVector);

  const rawMatches = await PdfChunk.aggregate([
    {
      $vectorSearch: {
        index: 'vector_index',
        path: 'embedding',
        queryVector,
        numCandidates: Math.max(topK * 10, 50),
        limit: topK,
        filter: {
          documentId: new mongoose.Types.ObjectId(documentId),
          user: new mongoose.Types.ObjectId(userId),
        },
      },
    },
    {
      $project: {
        _id: 0,
        text: 1,
        pageNumber: 1,
        chunkIndex: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ]);

  const matches = deduplicateChunks(rawMatches);

  if (matches.length === 0) {
    const existingChunkCount = await PdfChunk.countDocuments({
      documentId: new mongoose.Types.ObjectId(documentId),
      user: new mongoose.Types.ObjectId(userId),
    });
    if (existingChunkCount > 0 && process.env.NODE_ENV !== 'test') {
      console.warn(
        `[PdfChat] $vectorSearch returned 0 results while ${existingChunkCount} chunk(s) exist for document ${documentId}. Verify that Atlas Search index "vector_index" exists on "pdf_chunks", is Active (not still building), and matches numDimensions=${EMBEDDING_DIMENSIONS} with documentId/user filter fields.`
      );
    }

    return {
      answer: 'The uploaded PDF does not contain that information.',
      sources: [],
    };
  }

  const contextBlock = matches
    .map(
      (chunk) =>
        `[Page ${chunk.pageNumber} | Chunk ${chunk.chunkIndex}]\n${chunk.text}`
    )
    .join('\n\n---\n\n');

  const completion = await aiClient.chat.completions.create({
    model: process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL,
    temperature: 0.1,
    max_tokens: 1000,
    messages: [
      {
        role: 'system',
        content:
          'You are a strict PDF question-answering assistant. Answer the question using ONLY the provided PDF excerpts. Do not use prior knowledge or extrapolate beyond the text. If the provided excerpts do not contain the answer, respond clearly that the PDF does not contain that information. Mention relevant page numbers when answering.',
      },
      {
        role: 'user',
        content: `Document: ${doc.filename}\n\nExcerpts:\n${contextBlock}\n\nQuestion: ${question}`,
      },
    ],
  });

  const answer = completion?.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    throw createHttpError('AI provider returned an empty response.', 502);
  }

  const sources = matches.map((chunk) => ({
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    score: typeof chunk.score === 'number' ? Number(chunk.score.toFixed(4)) : 0,
    excerpt: formatExcerpt(chunk.text),
  }));

  return { answer, sources };
};

const deleteUserDocument = async ({ userId, documentId }) => {
  const doc = await PdfDocument.findOne({ _id: documentId, user: userId });
  if (!doc) {
    throw createHttpError('PDF document not found', 404);
  }

  await PdfChunk.deleteMany({ documentId: doc._id, user: userId });
  await PdfDocument.deleteOne({ _id: doc._id, user: userId });

  return { documentId: doc._id };
};

module.exports = {
  EMBEDDING_DIMENSIONS,
  extractPagesFromBuffer,
  chunkPageText,
  buildChunksForPages,
  ingestPdfDocument,
  listUserDocuments,
  askPdfQuestion,
  deleteUserDocument,
};
