const path = require('path');
const express = require('express');
const multer = require('multer');
const { protect } = require('../middleware/authermiddleware');
const {
  uploadPdf,
  getPdfs,
  askPdf,
  deletePdf,
} = require('../controllers/pdfChatController');

const router = express.Router();

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const fileFilter = (_req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    const err = new Error('Only PDF files (.pdf / application/pdf) are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }

  return cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_SIZE_BYTES,
  },
  fileFilter,
});

const handlePdfUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      const wrapped = new Error(
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds the 10MB limit'
          : err.message
      );
      wrapped.statusCode = 400;
      return next(wrapped);
    }

    if (!err.statusCode) {
      err.statusCode = 400;
    }
    return next(err);
  });
};

router.use(protect);

router.post('/upload', handlePdfUpload, uploadPdf);
router.get('/', getPdfs);
router.post('/:documentId/ask', askPdf);
router.delete('/:documentId', deletePdf);

module.exports = router;
