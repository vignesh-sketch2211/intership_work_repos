const mongoose = require('mongoose');
const {
  ingestPdfDocument,
  listUserDocuments,
  askPdfQuestion,
  deleteUserDocument,
} = require('../services/pdfChatService');

const uploadPdf = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'PDF file is required (field name: "file").',
      });
    }

    const filename = req.file.originalname || 'document.pdf';
    const document = await ingestPdfDocument({
      userId: req.user.id,
      filename,
      buffer: req.file.buffer,
    });

    return res.status(201).json({
      success: true,
      document,
    });
  } catch (err) {
    return next(err);
  }
};

const getPdfs = async (req, res, next) => {
  try {
    const documents = await listUserDocuments(req.user.id);
    return res.status(200).json({
      success: true,
      documents,
    });
  } catch (err) {
    return next(err);
  }
};

const askPdf = async (req, res, next) => {
  try {
    const { documentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid documentId.',
      });
    }

    const { question, topK } = req.body || {};
    if (typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Question must be a non-empty string.',
      });
    }

    const parsedTopK = Number(topK);
    const clampedTopK = Number.isFinite(parsedTopK)
      ? Math.min(8, Math.max(1, Math.trunc(parsedTopK)))
      : 5;

    const result = await askPdfQuestion({
      userId: req.user.id,
      documentId,
      question: question.trim(),
      topK: clampedTopK,
    });

    return res.status(200).json({
      success: true,
      answer: result.answer,
      sources: result.sources,
    });
  } catch (err) {
    return next(err);
  }
};

const deletePdf = async (req, res, next) => {
  try {
    const { documentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid documentId.',
      });
    }

    const deleted = await deleteUserDocument({
      userId: req.user.id,
      documentId,
    });

    return res.status(200).json({
      success: true,
      message: 'PDF document deleted successfully.',
      documentId: deleted.documentId,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  uploadPdf,
  getPdfs,
  askPdf,
  deletePdf,
};
