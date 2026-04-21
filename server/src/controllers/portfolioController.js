/**
 * Portfolio Controller
 * Handles HTTP requests for portfolio holdings, summary and trade history.
 * All routes protected by authMiddleware — req.user.id always available.
 * Author: Arjun
 */

const logger = require('../config/logger');
const portfolioService = require('../services/portfolioService');
const cache = require('../services/cacheService');
const CACHE_TTL = 30;

/**
 * GET /api/v1/portfolio
 * Returns user's current holdings
 */
const holdings = async (req, res) => {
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
    logger.error({ error: err.message }, 'Holdings error');
    return res.status(500).json({ error: 'Failed to fetch holdings' });
  }
};

/**
 * GET /api/v1/portfolio/summary
 * Returns overall portfolio stats — balance, total invested, holdings count
 */
const summary = async (req, res) => {
  const cacheKey = `portfolio:summary:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ ...cached, fromCache: true });
    const data = await portfolioService.getSummary(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json(data);
  } catch (err) {
    logger.error({ error: err.message }, 'Summary error');
    return res.status(500).json({ error: 'Failed to fetch portfolio summary' });
  }
};

/**
 * GET /api/v1/portfolio/history
 * Returns all past trades for the user — most recent first
 */
const history = async (req, res) => {
  try {
    const data = await portfolioService.getTradeHistory(req.user.id);
    return res.json({ trades: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Trade history error');
    return res.status(500).json({ error: 'Failed to fetch trade history' });
  }
};

/**
 * GET /api/v1/portfolio/snapshots
 * Returns daily portfolio value history for charts
 */
const snapshots = async (req, res) => {
  try {
    const data = await portfolioService.getSnapshots(req.user.id);
    return res.json({ snapshots: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Snapshots error');
    return res.status(500).json({ error: 'Failed to fetch portfolio snapshots' });
  }
};

// Update your exports at the very bottom!
module.exports = { holdings, summary, history, snapshots };

