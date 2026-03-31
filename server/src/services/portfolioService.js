/**
 * Portfolio Service
 * Handles all database queries for portfolio holdings,
 * summary stats and trade history.
 * Author: Arjun
 */

const db = require('../config/db');

/**
 * Get all current holdings for a user
 * Returns everything in the portfolios table for that user
 */
const getHoldings = async (userId) => {
  const result = await db.query(
    `SELECT symbol, market_type, quantity, avg_buy_price, updated_at
     FROM portfolios
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId]
  );
  return result.rows;
};

/**
 * Get portfolio summary for a user
 * Calculates total amount invested and remaining balance
 */
const getSummary = async (userId) => {
  // Get user balance
  const userResult = await db.query(
    'SELECT balance FROM users WHERE id = $1',
    [userId]
  );
  const balance = parseFloat(userResult.rows[0]?.balance ?? 0);

  // Get all holdings
  const holdingsResult = await db.query(
    'SELECT quantity, avg_buy_price FROM portfolios WHERE user_id = $1',
    [userId]
  );

  // Calculate total invested across all holdings
  const totalInvested = holdingsResult.rows.reduce((sum, row) => {
    return sum + parseFloat(row.quantity) * parseFloat(row.avg_buy_price);
  }, 0);

  return {
    balance: parseFloat(balance.toFixed(2)),
    total_invested: parseFloat(totalInvested.toFixed(2)),
    holdings_count: holdingsResult.rows.length,
  };
};

/**
 * Get full trade history for a user — most recent first
 */
const getTradeHistory = async (userId) => {
  const result = await db.query(
    `SELECT id, symbol, market_type, side, quantity, price, total, executed_at
     FROM trades
     WHERE user_id = $1
     ORDER BY executed_at DESC`,
    [userId]
  );
  return result.rows;
};

/**
 * Get historical portfolio snapshots for the performance chart
 */
const getSnapshots = async (userId) => {
  const result = await db.query(
    `SELECT snapshot_date as timestamp, total_value as price 
     FROM portfolio_snapshots 
     WHERE user_id = $1 
     ORDER BY snapshot_date ASC`,
    [userId]
  );
  return result.rows.map(row => ({
    timestamp: row.timestamp,
    price: parseFloat(row.price),
  }));
};
module.exports = { getHoldings, getSummary, getTradeHistory, getSnapshots };