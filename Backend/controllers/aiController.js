const aiClient = require("../config/openRounter"); // Update if your config file is spelled openRounter

const askAi = async (req, res) => {
  try {
    const { prompt } = req.body;
    const aiResponse = await aiClient.chat.completions.create({
      model: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [
        { role: "user", content: prompt }
      ],
      max_tokens: 1000
    });
    const responseMessage = aiResponse.choices[0].message.content;
    res.status(200).json({ response: responseMessage });
  } catch (error) {
    console.error("Error asking AI:", error);
    res.status(500).json({ error: "Failed to get AI response" });
  }
};

module.exports = { askAi };
