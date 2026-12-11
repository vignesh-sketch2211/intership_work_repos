const mongoose = require('mongoose');

const pdfChunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PdfDocument',
      required: [true, 'Document ID is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    filename: {
      type: String,
      required: [true, 'Filename is required'],
      trim: true,
    },
    pageNumber: {
      type: Number,
      required: [true, 'Page number is required'],
      min: 1,
    },
    chunkIndex: {
      type: Number,
      required: [true, 'Chunk index is required'],
      min: 0,
    },
    text: {
      type: String,
      required: [true, 'Chunk text is required'],
    },
    embedding: {
      type: [Number],
      required: [true, 'Embedding vector is required'],
    },
  },
  {
    collection: 'pdf_chunks',
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

pdfChunkSchema.index({ documentId: 1, chunkIndex: 1 });

module.exports = mongoose.model('PdfChunk', pdfChunkSchema);
