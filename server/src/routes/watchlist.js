const express = require('express');
const router = express.Router();
const watchlistController = require('../controllers/watchlistController');
const authMiddleware = require('../middleware/authMiddleware');

// All watchlist routes require authentication
router.get('/', authMiddleware, watchlistController.getWatchlist);
router.post('/', authMiddleware, watchlistController.addToWatchlist);
router.delete('/:symbol', authMiddleware, watchlistController.removeFromWatchlist);
router.patch('/:symbol/alert', authMiddleware, watchlistController.updateAlert);

module.exports = router;