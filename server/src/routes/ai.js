const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { chat } = require('../controllers/aiController');

const router = express.Router();

// POST /api/v1/ai/chat — requires auth, capped at 10 req/min per user
router.post('/chat', authMiddleware, aiLimiter, chat);

module.exports = router;
