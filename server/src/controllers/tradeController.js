/**
 * Trade Controller
 * Handles HTTP requests for buy/sell trades and trade history.
 * All routes protected by authMiddleware — req.user.id always available.
 * Author: Arjun
 */

const logger = require('../config/logger');
const tradeService = require('../services/tradeService');
const cache = require('../services/cacheService');

/**
 * POST /api/v1/trades/buy
 * Body: { symbol, market_type, quantity, price }
 */
const buy = async (req, res) => {
  try {
    const { symbol, market_type, quantity, price } = req.body;

    // Validate required fields
    if (!symbol || !market_type || !quantity || !price) {
      return res.status(400).json({ error: 'symbol, market_type, quantity and price are required' });
    }
    if (quantity <= 0 || price <= 0) {
      return res.status(400).json({ error: 'quantity and price must be greater than 0' });
    }
    if (!['stock', 'crypto'].includes(market_type)) {
      return res.status(400).json({ error: 'market_type must be stock or crypto' });
    }

    const result = await tradeService.executeBuy(req.user.id, { symbol, market_type, quantity, price });

    await cache.del(`portfolio:holdings:${req.user.id}`);
    await cache.del(`portfolio:summary:${req.user.id}`);
    return res.status(201).json({
      message: `Successfully bought ${quantity} ${symbol.toUpperCase()}`,
      trade: result.trade,
      balance: result.balance,
    });
  } catch (err) {
    const knownErrors = ['Insufficient balance', 'User not found'];
    if (knownErrors.some(e => err.message.includes(e))) {
      return res.status(400).json({ error: err.message });
    }
    logger.error({ error: err.message }, 'Buy error');
    return res.status(500).json({ error: 'Failed to execute buy trade' });
  }
};


/**
 * POST /api/v1/trades/sell
 * Body: { symbol, market_type, quantity, price }
 */
const sell = async (req, res) => {
    try {
      const { symbol, market_type, quantity, price } = req.body;
  
      if (!symbol || !market_type || !quantity || !price) {
        return res.status(400).json({ error: 'symbol, market_type, quantity and price are required' });
      }
      if (quantity <= 0 || price <= 0) {
        return res.status(400).json({ error: 'quantity and price must be greater than 0' });
      }
      if (!['stock', 'crypto'].includes(market_type)) {
        return res.status(400).json({ error: 'market_type must be stock or crypto' });
      }
  
      const result = await tradeService.executeSell(req.user.id, { symbol, market_type, quantity, price });
  
      await cache.del(`portfolio:holdings:${req.user.id}`);
      await cache.del(`portfolio:summary:${req.user.id}`);
      return res.status(201).json({
        message: `Successfully sold ${quantity} ${symbol.toUpperCase()}`,
        trade: result.trade,
        balance: result.balance,
      });
    } catch (err) {
      const knownErrors = ["don't own", 'Insufficient holdings', 'User not found'];
      if (knownErrors.some(e => err.message.includes(e))) {
        return res.status(400).json({ error: err.message });
      }
      logger.error({ error: err.message }, 'Sell error');
      return res.status(500).json({ error: 'Failed to execute sell trade' });
    }
  };
  
  /**
   * GET /api/v1/trades/history
   */
  const history = async (req, res) => {
    try {
      const trades = await tradeService.getTradeHistory(req.user.id, req.query.since);
      return res.json({ trades });
    } catch (err) {
      logger.error({ error: err.message }, 'Trade history error');
      return res.status(500).json({ error: 'Failed to fetch trade history' });
    }
  };
  
  module.exports = { buy, sell, history };