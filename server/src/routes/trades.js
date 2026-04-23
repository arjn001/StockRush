/**
 * Trade Routes
 * POST /api/v1/trades/buy     — Buy an asset
 * POST /api/v1/trades/sell    — Sell an asset
 * GET  /api/v1/trades/history — Get trade history
 * All routes protected by authMiddleware — JWT required.
 * Buy/sell bodies are validated by validate() against tradeBody.
 * Author: Arjun
 * Co-author: Nikola
 */

const express = require('express');
const router = express.Router();
const tradeController = require('../controllers/tradeController');
const authMiddleware = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { tradeBody } = require('../validation/tradeSchemas');

// Protect all trade routes
router.use(authMiddleware);

router.post('/buy', validate({ body: tradeBody }), tradeController.buy);
router.post('/sell', validate({ body: tradeBody }), tradeController.sell);
router.get('/history', tradeController.history);

module.exports = router;