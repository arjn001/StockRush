/**
 * Snapshot Service
 * Calculates the real-time total portfolio value for every user
 * and upserts a daily row into portfolio_snapshots.
 *
 * total_value = cash balance + SUM(quantity × live market price)
 *
 * Each user is processed independently — if one user's price fetch
 * fails, the others still get their snapshot.
 *
 * Author: Aleena
 */

const logger = require('../config/logger');
const db = require('../config/db');
const { getStockPrice, getCryptoPrice } = require('./marketService');
const { symbolToCoinId } = require('../utils/symbolMapper');

/**
 * Calculate the live total portfolio value for a single user.
 * Returns: { userId, totalValue } or null if the user has no data.
 */
const calculateUserPortfolioValue = async (userId, balance) => {
  // Get all holdings for this user
  const holdingsResult = await db.query(
    'SELECT symbol, market_type, quantity FROM portfolios WHERE user_id = $1',
    [userId]
  );

  let investedValue = 0;

  // Fetch live price for each holding and calculate current market value
  for (const holding of holdingsResult.rows) {
    try {
      let livePrice = null;

      if (holding.market_type === 'stock') {
        const quote = await getStockPrice(holding.symbol);
        livePrice = quote?.price ?? null;
      } else if (holding.market_type === 'crypto') {
        const coinId = await symbolToCoinId(holding.symbol);
        const quote = await getCryptoPrice(coinId);
        livePrice = quote?.price ?? null;
      }

      if (livePrice !== null) {
        investedValue += parseFloat(holding.quantity) * livePrice;
      } else {
        // Fallback: use cost basis if live price unavailable
        const fallback = await db.query(
          'SELECT avg_buy_price FROM portfolios WHERE user_id = $1 AND symbol = $2',
          [userId, holding.symbol]
        );
        if (fallback.rows.length > 0) {
          investedValue += parseFloat(holding.quantity) * parseFloat(fallback.rows[0].avg_buy_price);
        }
      }
    } catch (err) {
      logger.error(
        { userId, symbol: holding.symbol, errorMessage: err.message },
        'Failed to fetch price for holding, using cost basis fallback'
      );
      // Fallback to cost basis so the snapshot still gets a reasonable value
      const fallback = await db.query(
        'SELECT avg_buy_price FROM portfolios WHERE user_id = $1 AND symbol = $2',
        [userId, holding.symbol]
      );
      if (fallback.rows.length > 0) {
        investedValue += parseFloat(holding.quantity) * parseFloat(fallback.rows[0].avg_buy_price);
      }
    }
  }

  const totalValue = parseFloat(balance) + investedValue;
  return Math.round(totalValue * 100) / 100; // Round to 2 decimal places
};

/**
 * Main entry point — runs the daily snapshot for ALL users.
 * Each user is wrapped in its own try/catch so one failure
 * doesn't block the rest.
 */
const runDailySnapshot = async () => {
  logger.info('Starting daily portfolio snapshot');
  const startTime = Date.now();

  // Get all users
  const usersResult = await db.query('SELECT id, balance FROM users');
  const users = usersResult.rows;

  let successCount = 0;
  let failCount = 0;

  for (const user of users) {
    try {
      const totalValue = await calculateUserPortfolioValue(user.id, user.balance);

      // Upsert — insert or update if a snapshot for today already exists
      await db.query(
        `INSERT INTO portfolio_snapshots (user_id, total_value, snapshot_date)
         VALUES ($1, $2, CURRENT_DATE)
         ON CONFLICT (user_id, snapshot_date)
         DO UPDATE SET total_value = $2`,
        [user.id, totalValue]
      );

      successCount++;
    } catch (err) {
      logger.error(
        { userId: user.id, errorMessage: err.message },
        'Snapshot failed for user'
      );
      failCount++;
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  logger.info(
    { successCount, failCount, duration },
    'Snapshot complete'
  );

  return { successCount, failCount, duration };
};

module.exports = { runDailySnapshot, calculateUserPortfolioValue };
