const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('./env');

let genAI = null;

function isGeminiConfigured() {
  return Boolean(env.geminiApiKey && env.geminiApiKey.length > 0);
}

function getGeminiModel(modelName = env.geminiModel) {
  if (!isGeminiConfigured()) {
    return null;
  }
  if (!genAI) {
    genAI = new GoogleGenerativeAI(env.geminiApiKey);
  }
  return genAI.getGenerativeModel({
    model: modelName || 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });
}

function getGeminiStatus() {
  return {
    configured: isGeminiConfigured(),
    model: env.geminiModel,
    mode: isGeminiConfigured() ? 'gemini' : 'deterministic_fallback',
  };
}

module.exports = {
  isGeminiConfigured,
  getGeminiModel,
  getGeminiStatus,
};
