/**
 * Portfolio Routes
 * GET /api/v1/portfolio          — Current holdings
 * GET /api/v1/portfolio/summary  — Portfolio summary stats
 * GET /api/v1/portfolio/history  — Trade history
 * All routes protected by authMiddleware — JWT required.
 * Author: Arjun
 */

/**
 * Portfolio Routes
 * GET /api/v1/portfolio                          — Current holdings
 * GET /api/v1/portfolio/summary                  — Portfolio summary stats
 * GET /api/v1/portfolio/history                  — Trade history
 * GET /api/v1/portfolio/snapshots                — Daily value snapshots
 * GET /api/v1/portfolio/analytics/pnl            — P&L over time (line chart)
 * GET /api/v1/portfolio/analytics/top-assets     — Holdings ranked by return % (STOCK-129)
 * GET /api/v1/portfolio/analytics/sector-exposure — Allocation by market type (STOCK-129)
 * All routes protected by authMiddleware — JWT required.
 * Author: Arjun (base routes), Aleena (analytics routes STOCK-129)
 */

const express = require('express');
const router = express.Router();
const portfolioController = require('../controllers/portfolioController');
const analyticsController = require('../controllers/analyticsController');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all portfolio routes
router.use(authMiddleware);

router.get('/', portfolioController.holdings);
router.get('/summary', portfolioController.summary);
router.get('/history', portfolioController.history);
router.get('/snapshots', portfolioController.snapshots);

// Analytics routes (STOCK-129)
router.get('/analytics/pnl', analyticsController.pnlOverTime);
router.get('/analytics/top-assets', analyticsController.topAssets);
router.get('/analytics/sector-exposure', analyticsController.sectorExposure);
router.get('/analytics/trade-frequency', analyticsController.tradeFrequency);

module.exports = router;