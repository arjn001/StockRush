/**
 * Trade Controller
 * Handles HTTP requests for buy/sell trades and trade history.
 * Validation is performed by validate() middleware against tradeSchemas.
 * All routes protected by authMiddleware — req.user.id always available.
 * Author: Arjun
 * Co-author: Nikola
 */

const tradeService = require('../services/tradeService');
const cache = require('../services/cacheService');
const { HttpError, ErrorCodes } = require('../utils/errors');

const buy = async (req, res, next) => {
  try {
    const { symbol, market_type, quantity, price } = req.body;

    const result = await tradeService.executeBuy(req.user.id, {
      symbol,
      market_type,
      quantity,
      price,
    });

    await cache.del(`portfolio:holdings:${req.user.id}`);
    await cache.del(`portfolio:summary:${req.user.id}`);
    return res.status(201).json({
      message: `Successfully bought ${quantity} ${symbol.toUpperCase()}`,
      trade: result.trade,
      balance: result.balance,
      xp: result.xp,
      level: result.level,
    });
  } catch (err) {
    if (err.message === 'Insufficient balance') {
      return next(
        new HttpError(400, ErrorCodes.INSUFFICIENT_BALANCE, err.message)
      );
    }
    if (err.message === 'User not found') {
      return next(new HttpError(404, ErrorCodes.NOT_FOUND, err.message));
    }
    return next(err);
  }
};

const sell = async (req, res, next) => {
  try {
    const { symbol, market_type, quantity, price } = req.body;

    const result = await tradeService.executeSell(req.user.id, {
      symbol,
      market_type,
      quantity,
      price,
    });

    await cache.del(`portfolio:holdings:${req.user.id}`);
    await cache.del(`portfolio:summary:${req.user.id}`);
    return res.status(201).json({
      message: `Successfully sold ${quantity} ${symbol.toUpperCase()}`,
      trade: result.trade,
      balance: result.balance,
      xp: result.xp,
      level: result.level,
    });
  } catch (err) {
    if (err.message.includes("don't own") || err.message === 'Insufficient holdings') {
      return next(
        new HttpError(400, ErrorCodes.INSUFFICIENT_HOLDINGS, err.message)
      );
    }
    if (err.message === 'User not found') {
      return next(new HttpError(404, ErrorCodes.NOT_FOUND, err.message));
    }
    return next(err);
  }
};

const history = async (req, res, next) => {
  try {
    const trades = await tradeService.getTradeHistory(req.user.id, req.query.since);
    return res.json({ trades });
  } catch (err) {
    return next(err);
  }
};

module.exports = { buy, sell, history };
