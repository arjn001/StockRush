/**
 * Analytics Service
 * Provides trade analytics queries for portfolio charts and stats.
 * Author: Aleena
 * STOCK-158
 *
 * Functions:
 *   getPnLOverTime(userId)    — daily portfolio value history vs $10k baseline (line chart)
 *   getTopAssets(userId)      — holdings ranked by return % (best/worst performers)
 *   getSectorExposure(userId) — portfolio breakdown by market type (pie chart)
 */

const db = require('../config/db');

const STARTING_BALANCE = 10000.00;

/**
 * Daily P&L history for a user.
 * Returns every snapshot row with return % calculated against the $10,000 starting balance.
 * Used by the portfolio performance line chart.
 */
const getPnLOverTime = async (userId) => {
  const result = await db.query(
    `SELECT
       snapshot_date,
       total_value,
       ROUND(((total_value - $2) / $2 * 100)::numeric, 2) AS return_pct
     FROM portfolio_snapshots
     WHERE user_id = $1
     ORDER BY snapshot_date ASC`,
    [userId, STARTING_BALANCE]
  );
  return result.rows;
};

/**
 * All current holdings ranked by return percentage (best to worst).
 * Joins portfolios with market_data for live prices.
 * Falls back to avg_buy_price if market_data has no entry for that symbol yet.
 * Used by the top/worst performers table.
 */
const getTopAssets = async (userId) => {
  const result = await db.query(
    `SELECT
       p.symbol,
       p.market_type,
       p.quantity,
       p.avg_buy_price,
       COALESCE(md.price, p.avg_buy_price)                                    AS current_price,
       ROUND(
         (p.quantity * COALESCE(md.price, p.avg_buy_price))::numeric, 2
       )                                                                       AS current_value,
       ROUND(
         (p.quantity * p.avg_buy_price)::numeric, 2
       )                                                                       AS cost_basis,
       ROUND(
         ((COALESCE(md.price, p.avg_buy_price) - p.avg_buy_price)
           / NULLIF(p.avg_buy_price, 0) * 100)::numeric, 2
       )                                                                       AS return_pct
     FROM portfolios p
     LEFT JOIN market_data md ON md.symbol = p.symbol
     WHERE p.user_id = $1
     ORDER BY return_pct DESC`,
    [userId]
  );
  return result.rows;
};

/**
 * Portfolio allocation broken down by market type (stock vs crypto).
 * Returns each type's total value and its percentage of the overall portfolio.
 * Used by the asset allocation pie chart.
 */
const getSectorExposure = async (userId) => {
  const result = await db.query(
    `WITH by_type AS (
       SELECT
         p.market_type,
         COUNT(*)                                                    AS position_count,
         SUM(p.quantity * COALESCE(md.price, p.avg_buy_price))      AS type_value
       FROM portfolios p
       LEFT JOIN market_data md ON md.symbol = p.symbol
       WHERE p.user_id = $1
       GROUP BY p.market_type
     ),
     grand_total AS (
       SELECT SUM(type_value) AS total FROM by_type
     )
     SELECT
       b.market_type,
       b.position_count,
       ROUND(b.type_value::numeric, 2)                              AS total_value,
       ROUND((b.type_value / NULLIF(g.total, 0) * 100)::numeric, 2) AS percentage
     FROM by_type b, grand_total g
     ORDER BY b.type_value DESC`,
    [userId]
  );
  return result.rows;
};

/**
 * Trade frequency breakdown by day and by week.
 * Used by the trade activity chart.
 */
const getTradeFrequency = async (userId) => {
  const [byDay, byWeek] = await Promise.all([
    db.query(
      `SELECT
         DATE(executed_at)::text AS trade_date,
         COUNT(*)                AS trade_count
       FROM trades
       WHERE user_id = $1
       GROUP BY DATE(executed_at)
       ORDER BY trade_date ASC`,
      [userId]
    ),
    db.query(
      `SELECT
         DATE_TRUNC('week', executed_at)::date::text AS week_start,
         COUNT(*)                                     AS trade_count
       FROM trades
       WHERE user_id = $1
       GROUP BY DATE_TRUNC('week', executed_at)
       ORDER BY week_start ASC`,
      [userId]
    ),
  ]);

  return { by_day: byDay.rows, by_week: byWeek.rows };
};

module.exports = { getPnLOverTime, getTopAssets, getSectorExposure, getTradeFrequency };
