const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const rateLimiter = require('../middleware/rateLimiter');
const aiController = require('../controllers/aiController');

// Apply auth to all routes
router.use(authMiddleware);

// POST /api/v1/ai/chat - Stream AI response
router.post('/chat', rateLimiter, aiController.chat);

// GET /api/v1/ai/chat/:chatId/history - Get chat history
router.get('/chat/:chatId/history', aiController.getChatHistoryController);

// DELETE /api/v1/ai/chat/:chatId - Clear chat history
router.delete('/chat/:chatId', aiController.deleteChatHistory);

module.exports = router;