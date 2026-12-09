// const aiClient = require("../config/openRounter");


// const aiClient = new openai.OpenAI({
//     baseURL: "https://openrouter.ai",
//     apiKey: process.env.OPENROUNTER_API_KEY
// });
// module.exports = aiClient;


const OpenAI = require("openai");

const aiClient = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

module.exports = aiClient;

