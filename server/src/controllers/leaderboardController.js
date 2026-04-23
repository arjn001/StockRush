/**
 * Leaderboard Controller
 * Queries the leaderboard_mv materialized view (return_pct, total_trades,
 * win_rate). The view is REFRESHed CONCURRENTLY per request so reads stay
 * fresh without blocking. Unexpected failures forward via next(err) to
 * the central errorHandler. Requires migration 005 applied.
 * Author: Aleena (STOCK-128)
 * Co-author: Nikola
 */

const db = require('../config/db');

const getLeaderboard = async (req, res, next) => {
  try {
    await db.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_mv');

    const result = await db.query(
      `SELECT
         rank,
         username,
         display_name,
         total_value,
         starting_balance,
         return_pct,
         total_trades,
         win_rate
       FROM leaderboard_mv
       ORDER BY rank`
    );

    return res.json({ leaderboard: result.rows });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getLeaderboard };