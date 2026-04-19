/**
 * Leaderboard Controller
 * Author: Aleena
 * STOCK-128
 *
 * Queries the leaderboard_mv materialized view which calculates:
 *   - return_pct: portfolio return % vs $10,000 starting balance
 *   - total_trades: total number of buy + sell trades
 *   - win_rate: % of current positions where live price > avg buy price
 *
 * The view is refreshed concurrently on each request so data stays
 * fresh without blocking reads. Requires migration 005 to be applied.
 */

const logger = require('../config/logger');
const db = require('../config/db');

const getLeaderboard = async (req, res) => {
  try {
    // Refresh the view concurrently — non-blocking, readers see the old version until done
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
    logger.error({ error: err.message }, 'Leaderboard error');
    return res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
};

module.exports = { getLeaderboard };