/**
 * Portfolio Controller
 * Handles HTTP requests for portfolio holdings, summary and trade history.
 * Unexpected failures are forwarded via next(err) to the central
 * errorHandler, which renders the API error envelope.
 * All routes protected by authMiddleware — req.user.id always available.
 * Author: Arjun
 * Co-author: Nikola
 */

const portfolioService = require('../services/portfolioService');
const cache = require('../services/cacheService');
const CACHE_TTL = 30;

const holdings = async (req, res, next) => {
  const cacheKey = `portfolio:holdings:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({ holdings: cached, fromCache: true });
    }

    const data = await portfolioService.getHoldings(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json({ holdings: data });
  } catch (err) {
    return next(err);
  }
};

const summary = async (req, res, next) => {
  const cacheKey = `portfolio:summary:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ ...cached, fromCache: true });
    const data = await portfolioService.getSummary(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
};

const history = async (req, res, next) => {
  try {
    const data = await portfolioService.getTradeHistory(req.user.id);
    return res.json({ trades: data });
  } catch (err) {
    return next(err);
  }
};

const snapshots = async (req, res, next) => {
  try {
    const data = await portfolioService.getSnapshots(req.user.id);
    return res.json({ snapshots: data });
  } catch (err) {
    return next(err);
  }
};

module.exports = { holdings, summary, history, snapshots };

