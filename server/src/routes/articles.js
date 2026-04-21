const express = require('express');
const { getRecent, getBySymbol } = require('../controllers/articleController');

const router = express.Router();

/**
 * GET /api/v1/articles/recent?limit=50
 * Retrieve recent articles from cache
 */
router.get('/recent', getRecent);

/**
 * GET /api/v1/articles/symbol/:symbol?limit=20
 * Retrieve articles for a specific ticker symbol
 */
router.get('/symbol/:symbol', getBySymbol);

module.exports = router;