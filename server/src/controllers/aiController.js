const logger = require('../config/logger');
const { askQuestion } = require('../services/ragService');

/**
 * POST /api/v1/ai/chat
 * Body: { message: string }
 * Response: { success: true, answer: string, sources: [{ title, topic, type }] }
 */
const chat = async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'message is required' });
  }

  if (message.trim().length > 500) {
    return res.status(400).json({ error: 'message too long (max 500 characters)' });
  }

  try {
    const { answer, sources } = await askQuestion(message.trim());
    return res.json({ success: true, answer, sources });
  } catch (error) {
    logger.error({ error: error.message, userId: req.user?.id }, 'AI chat error');
    return res.status(500).json({ error: 'Failed to get AI response. Please try again.' });
  }
};

module.exports = { chat };
