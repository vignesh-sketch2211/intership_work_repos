const rateLimit = require('express-rate-limit');

const createAiLimiter = (options = {}) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    message: {
      success: false,
      message: 'Too many AI requests. Please wait a minute and try again.',
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...options,
  });

const aiLimiter = createAiLimiter();

module.exports = aiLimiter;
module.exports.aiLimiter = aiLimiter;
module.exports.createAiLimiter = createAiLimiter;
