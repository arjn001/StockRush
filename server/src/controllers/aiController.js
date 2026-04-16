const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const {
  generateChatResponse,
  getChatHistory,
  clearChatHistory,
} = require('../services/aiService');

/**
 * POST /api/v1/ai/chat
 * Stream AI chat response
 */
async function chat(req, res) {
  try {
    const userId = req.user.id;
    const { message, chatId } = req.body;

    // Validate input
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Generate chatId if not provided
    const currentChatId = chatId || uuidv4();

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    // Send chat ID to client
    res.write(`data: ${JSON.stringify({ type: 'chatId', chatId: currentChatId })}\n\n`);

    // Generate and stream response
    const generator = generateChatResponse(message, currentChatId, userId);

    for await (const chunk of generator) {
      res.write(`data: ${JSON.stringify({ type: 'message', content: chunk })}\n\n`);
    }

    // Save to database
    await db.query(
      `INSERT INTO chat_messages (user_id, chat_id, user_message, ai_response, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
      [userId, currentChatId, message, ''] // Full response stored in Redis
    );

    // Signal completion
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error) {
    console.error('[AI Controller] Error in chat:', error);
    res.write(
      `data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`
    );
    res.end();
  }
}

/**
 * GET /api/v1/ai/chat/:chatId/history
 * Get chat history
 */
async function getChatHistoryController(req, res) {
  try {
    const { chatId } = req.params;
    const userId = req.user.id;

    // Verify user owns this chat
    const result = await db.query(
      'SELECT * FROM chat_messages WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    const history = await getChatHistory(chatId);
    res.json({ chatId, history });
  } catch (error) {
    console.error('[AI Controller] Error getting history:', error);
    res.status(500).json({ error: error.message });
  }
}

/**
 * DELETE /api/v1/ai/chat/:chatId
 * Clear chat history
 */
async function deleteChatHistory(req, res) {
  try {
    const { chatId } = req.params;
    const userId = req.user.id;

    // Verify user owns this chat
    const result = await db.query(
      'SELECT * FROM chat_messages WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Clear from Redis
    await clearChatHistory(chatId);

    // Delete from database
    await db.query(
      'DELETE FROM chat_messages WHERE chat_id = $1 AND user_id = $2',
      [chatId, userId]
    );

    res.json({ message: 'Chat history cleared' });
  } catch (error) {
    console.error('[AI Controller] Error deleting chat:', error);
    res.status(500).json({ error: error.message });
  }
}

module.exports = {
  chat,
  getChatHistoryController,
  deleteChatHistory,
};