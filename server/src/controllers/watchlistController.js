const logger = require('../config/logger');
const db = require('../config/db');
const alertService = require('../services/alertService');

/**
 * GET /api/v1/watchlist
 * Fetch all watchlist items for the authenticated user
 * Returns array of { id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at }
 */
const getWatchlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      `SELECT id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at
       FROM watchlists WHERE user_id = $1 ORDER BY created_at DESC`,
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

    if (!symbol || !market_type) {
      return res.status(400).json({ error: 'Symbol and market_type are required' });
    }

    const normalizedSymbol = symbol.toUpperCase();
    const result = await db.query(
      'INSERT INTO watchlists (user_id, symbol, market_type, alert_price) VALUES ($1, $2, $3, $4) RETURNING id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at',
      [userId, normalizedSymbol, market_type, alert_price || null]
    );

    const row = result.rows[0];

    if (row.alert_price != null) {
      await alertService.syncAlert({
        watchlistId: row.id,
        userId,
        symbol: row.symbol,
        marketType: row.market_type,
        alertPrice: parseFloat(row.alert_price),
        alertDirection: null,
      });
    }

    res.status(201).json({
      message: 'Asset added to watchlist',
      watchlist: row,
    });
  } catch (error) {
    if (error.code === '23505') {
      const existingResult = await db.query(
        'SELECT id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at FROM watchlists WHERE user_id = $1 AND symbol = $2',
        [req.user.id, req.body.symbol.toUpperCase()]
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
    const symbol = req.params.symbol.toUpperCase();

    const result = await db.query(
      'DELETE FROM watchlists WHERE user_id = $1 AND symbol = $2 RETURNING id, alert_direction',
      [userId, symbol]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist item not found' });
    }

    const removed = result.rows[0];
    if (removed.alert_direction) {
      await alertService.removeAlert(removed.id, symbol, removed.alert_direction);
    }

    res.status(200).json({
      message: 'Asset removed from watchlist',
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Remove from watchlist error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * PATCH /api/v1/watchlist/:symbol/alert
 * Set, update, or clear the alert_price on an existing watchlist item.
 * Request body: { alert_price: number | null }
 * Setting a value re-arms the alert (clears triggered_at) and auto-detects direction.
 */
const updateAlert = async (req, res) => {
  try {
    const userId = req.user.id;
    const symbol = req.params.symbol.toUpperCase();
    const { alert_price } = req.body;

    if (alert_price !== null && (typeof alert_price !== 'number' || !isFinite(alert_price) || alert_price <= 0)) {
      return res.status(400).json({ error: 'alert_price must be a positive number or null' });
    }

    const result = await db.query(
      `UPDATE watchlists
         SET alert_price = $1,
             alert_direction = NULL,
             triggered_at = NULL
       WHERE user_id = $2 AND symbol = $3
       RETURNING id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at`,
      [alert_price, userId, symbol]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Watchlist item not found' });
    }

    const row = result.rows[0];

    if (alert_price == null) {
      await alertService.removeAlert(row.id, symbol, null);
    } else {
      await alertService.syncAlert({
        watchlistId: row.id,
        userId,
        symbol: row.symbol,
        marketType: row.market_type,
        alertPrice: parseFloat(row.alert_price),
        alertDirection: null,
      });
    }

    // Re-fetch to include the direction set by syncAlert
    const refreshed = await db.query(
      `SELECT id, symbol, market_type, alert_price, alert_direction, triggered_at, created_at
       FROM watchlists WHERE id = $1`,
      [row.id]
    );

    res.status(200).json({
      message: 'Alert updated',
      watchlist: refreshed.rows[0],
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Update alert error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  updateAlert,
};
