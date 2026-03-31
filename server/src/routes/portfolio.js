/**
 * Portfolio Routes
 * GET /api/v1/portfolio          — Current holdings
 * GET /api/v1/portfolio/summary  — Portfolio summary stats
 * GET /api/v1/portfolio/history  — Trade history
 * All routes protected by authMiddleware — JWT required.
 * Author: Arjun
 */

const express = require('express');
const router = express.Router();
const portfolioController = require('../controllers/portfolioController');
const authMiddleware = require('../middleware/authMiddleware');

// Protect all portfolio routes
router.use(authMiddleware);

router.get('/', portfolioController.holdings);
router.get('/summary', portfolioController.summary);
router.get('/history', portfolioController.history);
router.get('/snapshots', portfolioController.snapshots);

module.exports = router;