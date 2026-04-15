/**
 * Portfolio Snapshot Analytics Service
 * Author: Aleena
 * STOCK-158
 *
 * Queries snapshot data for analytics and charting with Redis caching (60s TTL).
 *
 * Functions:
 *   getSnapshotsByDateRange(userId, startDate, endDate) — filtered historical snapshots
 *   calculateDailyPL(userId)                           — day-over-day profit and loss
 *   getSnapshotStats(userId)                           — summary metrics (peak, low, avg)
 */

const db = require('../config/db');
const cache = require('./cacheService');

const CACHE_TTL = 60;
const STARTING_BALANCE = 10000.00;

/**
 * Returns snapshot rows filtered to a date range, with return % included.
 * startDate and endDate are strings in YYYY-MM-DD format.
 * Used for zoomed/filtered views of the performance chart.
 */
const getSnapshotsByDateRange = async (userId, startDate, endDate) => {
  const cacheKey = `snapshots:range:${userId}:${startDate}:${endDate}`;

  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const result = await db.query(
    `SELECT
       snapshot_date,
       total_value,
       ROUND(((total_value - $4) / $4 * 100)::numeric, 2) AS return_pct
     FROM portfolio_snapshots
     WHERE user_id = $1
       AND snapshot_date >= $2::date
       AND snapshot_date <= $3::date
     ORDER BY snapshot_date ASC`,
    [userId, startDate, endDate, STARTING_BALANCE]
  );

  await cache.set(cacheKey, result.rows, CACHE_TTL);
  return result.rows;
};

/**
 * Returns day-over-day P&L using PostgreSQL LAG() window function.
 * First row always has null daily_change (no previous day to compare).
 * Used to show daily gains/losses rather than cumulative return.
 */
const calculateDailyPL = async (userId) => {
  const cacheKey = `snapshots:daily-pl:${userId}`;

  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const result = await db.query(
    `SELECT
       snapshot_date,
       total_value,
       ROUND(
         (total_value - LAG(total_value) OVER (ORDER BY snapshot_date))::numeric, 2
       ) AS daily_change,
       ROUND(
         ((total_value - LAG(total_value) OVER (ORDER BY snapshot_date))
           / NULLIF(LAG(total_value) OVER (ORDER BY snapshot_date), 0) * 100)::numeric, 2
       ) AS daily_change_pct
     FROM portfolio_snapshots
     WHERE user_id = $1
     ORDER BY snapshot_date ASC`,
    [userId]
  );

  await cache.set(cacheKey, result.rows, CACHE_TTL);
  return result.rows;
};

/**
 * Returns summary metrics across all snapshots for a user.
 * Includes peak, lowest, and average portfolio values, plus their return %s.
 * Returns null if the user has no snapshots yet.
 */
const getSnapshotStats = async (userId) => {
  const cacheKey = `snapshots:stats:${userId}`;

  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  const result = await db.query(
    `WITH snapshots AS (
       SELECT total_value, snapshot_date
       FROM portfolio_snapshots
       WHERE user_id = $1
     ),
     latest AS (
       SELECT total_value AS current_value
       FROM snapshots
       ORDER BY snapshot_date DESC
       LIMIT 1
     )
     SELECT
       COUNT(*)                                                             AS total_snapshots,
       ROUND(MAX(s.total_value)::numeric, 2)                               AS peak_value,
       ROUND(MIN(s.total_value)::numeric, 2)                               AS lowest_value,
       ROUND(AVG(s.total_value)::numeric, 2)                               AS avg_value,
       ROUND(((MAX(s.total_value) - $2) / $2 * 100)::numeric, 2)          AS peak_return_pct,
       ROUND(((MIN(s.total_value) - $2) / $2 * 100)::numeric, 2)          AS lowest_return_pct,
       ROUND(((l.current_value  - $2) / $2 * 100)::numeric, 2)            AS current_return_pct
     FROM snapshots s, latest l
     GROUP BY l.current_value`,
    [userId, STARTING_BALANCE]
  );

  const data = result.rows[0] || null;
  if (data) await cache.set(cacheKey, data, CACHE_TTL);
  return data;
};

module.exports = { getSnapshotsByDateRange, calculateDailyPL, getSnapshotStats };
