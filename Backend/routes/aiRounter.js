const express = require('express');
const router = express.Router();

const { askAi } = require('../controllers/aiController');
const limiter = require('../middleware/ratelimiter');

// POST /ai/ask
router.post('/ask', limiter, askAi);

module.exports = router;
