/**
 * Leaderboard Service — windowed (daily / weekly) leaderboards.
 * Builds rankings live from portfolio_snapshots when ?filter=daily|weekly
 * is supplied. The all-time path stays in the controller against
 * leaderboard_mv.
 * Author: Nikola
 * STOCK-197
 */

const db = require('../config/db');

const FILTER_INTERVAL = {
  daily: '1 day',
  weekly: '7 days',
};

const getWindowedLeaderboard = async (filter) => {
  const interval = FILTER_INTERVAL[filter];
  if (!interval) {
    throw new Error(`Unsupported leaderboard filter: ${filter}`);
  }

  // "today" is MAX(snapshot_date), not CURRENT_DATE — guards against stale
  // data and timezone drift. "prior" is each user's most recent snapshot
  // strictly older than the window cutoff, so a missed snapshot day still
  // falls back gracefully instead of dropping the user from the board.
  const result = await db.query(
    `WITH today AS (
       SELECT MAX(snapshot_date) AS today_date FROM portfolio_snapshots
     ),
     today_snapshots AS (
       SELECT ps.user_id, ps.total_value
       FROM portfolio_snapshots ps
       JOIN today t ON ps.snapshot_date = t.today_date
     ),
     prior_snapshots AS (
       SELECT DISTINCT ON (ps.user_id)
         ps.user_id,
         ps.total_value AS prior_value
       FROM portfolio_snapshots ps
       CROSS JOIN today t
       WHERE ps.snapshot_date <= t.today_date - $1::interval
       ORDER BY ps.user_id, ps.snapshot_date DESC
     ),
     trade_stats AS (
       SELECT user_id, COUNT(*) AS total_trades
       FROM trades
       GROUP BY user_id
     ),
     win_rate_cte AS (
       SELECT
         p.user_id,
         ROUND(
           COUNT(CASE WHEN md.price > p.avg_buy_price THEN 1 END)::numeric * 100.0
           / NULLIF(COUNT(p.symbol), 0),
           1
         ) AS win_rate
       FROM portfolios p
       LEFT JOIN market_data md ON md.symbol = p.symbol
       GROUP BY p.user_id
     )
     SELECT
       RANK() OVER (
         ORDER BY (ts.total_value - ps.prior_value) / ps.prior_value DESC
       ) AS rank,
       u.username,
       u.display_name,
       ts.total_value,
       ps.prior_value AS starting_balance,
       ROUND(
         ((ts.total_value - ps.prior_value) / ps.prior_value * 100)::numeric,
         2
       ) AS return_pct,
       COALESCE(tst.total_trades, 0) AS total_trades,
       COALESCE(wr.win_rate, 0)      AS win_rate
     FROM today_snapshots ts
     JOIN prior_snapshots ps ON ps.user_id = ts.user_id
     JOIN users u            ON u.id       = ts.user_id
     LEFT JOIN trade_stats tst ON tst.user_id = u.id
     LEFT JOIN win_rate_cte wr ON wr.user_id  = u.id
     WHERE ps.prior_value > 0
     ORDER BY rank`,
    [interval]
  );

  return result.rows;
};

module.exports = { getWindowedLeaderboard };
