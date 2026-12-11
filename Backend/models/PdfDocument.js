const mongoose = require('mongoose');

const pdfDocumentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Document owner is required'],
      index: true,
    },
    filename: {
      type: String,
      required: [true, 'Filename is required'],
      trim: true,
    },
    pageCount: {
      type: Number,
      required: [true, 'Page count is required'],
      min: 0,
    },
    chunkCount: {
      type: Number,
      required: [true, 'Chunk count is required'],
      min: 0,
    },
    status: {
      type: String,
      enum: ['processing', 'ready', 'failed'],
      default: 'processing',
    },
  },
  {
    collection: 'pdf_documents',
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

pdfDocumentSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('PdfDocument', pdfDocumentSchema);
