const { getAiClient } = require('../config/openRounter');

const MAX_PROMPT_LENGTH = 2000;

const askAi = async (req, res) => {
  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Prompt is required',
      });
    }

    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length > MAX_PROMPT_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Prompt must not exceed ${MAX_PROMPT_LENGTH} characters`,
      });
    }

    const aiClient = getAiClient();
    if (!aiClient) {
      return res.status(503).json({
        success: false,
        message: 'AI service is not configured on the server',
      });
    }

    const aiResponse = await aiClient.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free',
      messages: [{ role: 'user', content: cleanPrompt }],
      max_tokens: 1000,
    });

    const answer = aiResponse?.choices?.[0]?.message?.content;
    if (!answer) {
      return res.status(502).json({
        success: false,
        message: 'AI provider returned an empty response',
      });
    }

    res.status(200).json({
      success: true,
      answer,
      response: answer,
    });
  } catch (error) {
    if (error?.name === 'APIConnectionTimeoutError' || error?.code === 'ETIMEDOUT') {
      return res.status(504).json({
        success: false,
        message: 'AI service timed out. Please try again.',
      });
    }

    if (process.env.NODE_ENV !== 'test') {
      console.error('Error asking AI:', error.message);
    }

    res.status(502).json({
      success: false,
      message: 'Failed to get AI response',
    });
  }
};

module.exports = { askAi };
