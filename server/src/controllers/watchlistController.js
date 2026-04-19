const logger = require('../config/logger');
const db = require('../config/db');

/**
 * GET /api/v1/watchlist
 * Fetch all watchlist items for the authenticated user
 * Returns array of { id, symbol, market_type, alert_price, created_at }
 */
const getWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      'SELECT id, symbol, market_type, alert_price, created_at FROM watchlists WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    res.status(200).json({
      message: 'Watchlist retrieved',
      watchlist: result.rows,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Get watchlist error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * POST /api/v1/watchlist
 * Add an asset to the user's watchlist
 * Request body: { symbol, market_type, alert_price (optional) }
 */
const addToWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { symbol, market_type, alert_price } = req.body;

    // Validate required fields
    if (!symbol || !market_type) {
      return res.status(400).json({ error: 'Symbol and market_type are required' });
    }

    // Insert into watchlists table
    const result = await db.query(
      'INSERT INTO watchlists (user_id, symbol, market_type, alert_price) VALUES ($1, $2, $3, $4) RETURNING id, symbol, market_type, alert_price, created_at',
      [userId, symbol.toUpperCase(), market_type, alert_price || null]
    );

    res.status(201).json({
      message: 'Asset added to watchlist',
      watchlist: result.rows[0],
    });
  } catch (error) {
    // Handle unique constraint violation (asset already in watchlist)
    if (error.code === '23505') {
      // Asset already in watchlist - return success (it's already there)
      const existingResult = await db.query(
        'SELECT id, symbol, market_type, alert_price, created_at FROM watchlists WHERE user_id = $1 AND symbol = $2',
        [userId, symbol.toUpperCase()]
      );
      return res.status(200).json({
        message: 'Asset already in watchlist',
        watchlist: existingResult.rows,
      });
    }
    logger.error({ error: error.message }, 'Add to watchlist error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * DELETE /api/v1/watchlist/:symbol
 * Remove an asset from the user's watchlist
 */
const removeFromWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { symbol } = req.params;

    const result = await db.query(
      'DELETE FROM watchlists WHERE user_id = $1 AND symbol = $2 RETURNING id',
      [userId, symbol.toUpperCase()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist item not found' });
    }

    res.status(200).json({
      message: 'Asset removed from watchlist',
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Remove from watchlist error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
};