const OpenAI = require("openai");

// =====================================================
// OPENAI CLIENT
// =====================================================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

module.exports = openai;