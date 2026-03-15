/**
 * Trade Routes
 * POST /api/v1/trades/buy     — Buy an asset
 * POST /api/v1/trades/sell    — Sell an asset
 * GET  /api/v1/trades/history — Get trade history
 * All routes protected by authMiddleware — JWT required.
 * Author: Arjun
 */

const express = require('express');
const router = express.Router();
const tradeController = require('../controllers/tradeController');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all trade routes
router.use(authMiddleware);

router.post('/buy', tradeController.buy);
router.post('/sell', tradeController.sell);
router.get('/history', tradeController.history);

module.exports = router;