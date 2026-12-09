const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('../config/Cloudinary');

const UPLOAD_DIR = path.join(__dirname, '..', 'Upload');

const sanitizeFileName = (originalName = 'file') => {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return `${uniquePrefix}-${base}`;
};

const uploadLocal = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        msg: 'Please select a file',
        message: 'Please select a file',
      });
    }

    await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
    const filename = sanitizeFileName(req.file.originalname);
    const targetPath = path.join(UPLOAD_DIR, filename);
    await fs.promises.writeFile(targetPath, req.file.buffer);

    res.status(200).json({
      success: true,
      msg: 'File uploaded successfully',
      file: {
        filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (error) {
    next(error);
  }
};

const uploadCloudinary = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        msg: 'Please select a file',
        message: 'Please select a file',
      });
    }

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return res.status(503).json({
        success: false,
        message: 'Cloudinary upload service is not configured',
      });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'task-management',
          resource_type: 'auto',
        },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );

      stream.end(req.file.buffer);
    });

    res.status(200).json({
      success: true,
      msg: 'File uploaded successfully',
      imageUrl: result.secure_url,
      publicId: result.public_id,
      originalName: req.file.originalname,
      size: req.file.size,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadLocal, uploadCloudinary };
