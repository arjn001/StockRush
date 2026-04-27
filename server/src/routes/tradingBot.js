const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { suggest } = require('../controllers/tradingBotController');

const router = express.Router();

// POST /api/v1/trading-bot/suggest — requires auth, shares AI rate limit (10 req/min)
router.post('/suggest', authMiddleware, aiLimiter, suggest);

module.exports = router;
