const express = require('express');
const router = express.Router();

const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authermiddleware');
const { uploadLocal, uploadCloudinary } = require('../controllers/uploadController');

router.post('/upload', protect, upload.single('file'), uploadLocal);
router.post('/uploadcloud', protect, upload.single('file'), uploadCloudinary);

module.exports = router;
