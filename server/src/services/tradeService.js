/**
 * Trade Service
 * Handles all database logic for buy/sell trades and portfolio management.
 * Uses PostgreSQL transactions — all steps succeed or all rollback.
 * Author: Arjun
 */

const db = require('../config/db');
const xpService = require('./xpService');

/**
 * Execute a BUY trade
 * 1. Lock user row and check balance
 * 2. Deduct total cost from balance
 * 3. Insert trade record
 * 4. Upsert portfolio — add to existing holding or create new one
 *    avg_buy_price recalculated using weighted average formula
 */
const executeBuy = async (userId, { symbol, market_type, quantity, price }) => {
  const total = parseFloat((quantity * price).toFixed(2));
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Check balance
    const userResult = await client.query(
      'SELECT balance FROM users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userResult.rows.length === 0) throw new Error('User not found');
    const balance = parseFloat(userResult.rows[0].balance);
    if (balance < total) throw new Error('Insufficient balance');

    // 2. Deduct balance
    const updatedUser = await client.query(
      'UPDATE users SET balance = balance - $1 WHERE id = $2 RETURNING balance',
      [total, userId]
    );

    // 3. Insert trade record
    const tradeResult = await client.query(
      `INSERT INTO trades (user_id, symbol, market_type, side, quantity, price, total)
       VALUES ($1, $2, $3, 'buy', $4, $5, $6)
       RETURNING *`,
      [userId, symbol.toUpperCase(), market_type, quantity, price, total]
    );

    // 4. Upsert portfolio with weighted average price
    await client.query(
      `INSERT INTO portfolios (user_id, symbol, market_type, quantity, avg_buy_price)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, symbol)
       DO UPDATE SET
         quantity      = portfolios.quantity + EXCLUDED.quantity,
         avg_buy_price = (
           (portfolios.avg_buy_price * portfolios.quantity + EXCLUDED.avg_buy_price * EXCLUDED.quantity)
           / (portfolios.quantity + EXCLUDED.quantity)
         ),
         updated_at = NOW()`,
      [userId, symbol.toUpperCase(), market_type, quantity, price]
    );

    await client.query('COMMIT');

    const trade = tradeResult.rows[0];
    let xpUpdate = null;
    try { xpUpdate = await xpService.awardTradeXP(userId, trade.id, total); } catch (_) {}

    return {
      trade,
      balance: parseFloat(updatedUser.rows[0].balance),
      xp: xpUpdate?.xp ?? null,
      level: xpUpdate?.level ?? null,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};



/**
 * Execute a SELL trade
 * 1. Lock portfolio row and check user owns enough quantity
 * 2. Add sale proceeds to balance
 * 3. Insert trade record
 * 4. Reduce portfolio quantity — delete holding if fully sold
 */
const executeSell = async (userId, { symbol, market_type, quantity, price }) => {
    const total = parseFloat((quantity * price).toFixed(2));
    const client = await db.pool.connect();
  
    try {
      await client.query('BEGIN');
  
      // 1. Check holdings
      const holdingResult = await client.query(
        'SELECT quantity FROM portfolios WHERE user_id = $1 AND symbol = $2 FOR UPDATE',
        [userId, symbol.toUpperCase()]
      );
      if (holdingResult.rows.length === 0)
        throw new Error(`You don't own any ${symbol.toUpperCase()}`);
  
      const owned = parseFloat(holdingResult.rows[0].quantity);
      if (owned < quantity)
        throw new Error(`Insufficient holdings. You own ${owned} ${symbol.toUpperCase()}`);
  
      // 2. Add proceeds to balance
      const updatedUser = await client.query(
        'UPDATE users SET balance = balance + $1 WHERE id = $2 RETURNING balance',
        [total, userId]
      );
  
      // 3. Insert trade record
      const tradeResult = await client.query(
        `INSERT INTO trades (user_id, symbol, market_type, side, quantity, price, total)
         VALUES ($1, $2, $3, 'sell', $4, $5, $6)
         RETURNING *`,
        [userId, symbol.toUpperCase(), market_type, quantity, price, total]
      );
  
      // 4. Update or delete portfolio holding
      const remaining = owned - quantity;
      if (remaining < 0.000001) {
        await client.query(
          'DELETE FROM portfolios WHERE user_id = $1 AND symbol = $2',
          [userId, symbol.toUpperCase()]
        );
      } else {
        await client.query(
          'UPDATE portfolios SET quantity = $1, updated_at = NOW() WHERE user_id = $2 AND symbol = $3',
          [remaining, userId, symbol.toUpperCase()]
        );
      }
  
      await client.query('COMMIT');

      const trade = tradeResult.rows[0];
      let xpUpdate = null;
      try { xpUpdate = await xpService.awardTradeXP(userId, trade.id, total); } catch (_) {}

      return {
        trade,
        balance: parseFloat(updatedUser.rows[0].balance),
        xp: xpUpdate?.xp ?? null,
        level: xpUpdate?.level ?? null,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  };
  
  /**
   * Get trade history for a user — most recent first
   */
  const getTradeHistory = async (userId, since) => {
    if (since) {
      const result = await db.query(
        'SELECT * FROM trades WHERE user_id = $1 AND executed_at >= $2 ORDER BY executed_at DESC',
        [userId, since]
      );
      return result.rows;
    }
    const result = await db.query(
      'SELECT * FROM trades WHERE user_id = $1 ORDER BY executed_at DESC',
      [userId]
    );
    return result.rows;
  };
  
  module.exports = { executeBuy, executeSell, getTradeHistory };