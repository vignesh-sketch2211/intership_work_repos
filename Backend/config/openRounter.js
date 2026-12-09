const OpenAI = require('openai');

let cachedClient = null;
let cachedApiKey = null;

const getAiClient = () => {
  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    return null;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
      timeout: 25000,
    });
    cachedApiKey = apiKey;
  }

  return cachedClient;
};

module.exports = { getAiClient };
