/**
 * Analytics Controller
 * Handles HTTP requests for portfolio analytics endpoints.
 * Author: Aleena
 * STOCK-129
 */

const logger = require('../config/logger');
const analyticsService = require('../services/analyticsService');
const cache = require('../services/cacheService');

const CACHE_TTL = 60; // seconds

/**
 * GET /api/v1/portfolio/analytics/pnl
 * Returns daily portfolio value and return % over time.
 * Powers the performance line chart.
 */
const pnlOverTime = async (req, res) => {
  const cacheKey = `analytics:pnl:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ pnl: cached, fromCache: true });

    const data = await analyticsService.getPnLOverTime(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json({ pnl: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Analytics pnl error');
    return res.status(500).json({ error: 'Failed to fetch P&L data' });
  }
};

/**
 * GET /api/v1/portfolio/analytics/top-assets
 * Returns all holdings ranked by return % (best to worst).
 * Powers the top/worst performers table.
 */
const topAssets = async (req, res) => {
  const cacheKey = `analytics:top-assets:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ assets: cached, fromCache: true });

    const data = await analyticsService.getTopAssets(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json({ assets: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Analytics top-assets error');
    return res.status(500).json({ error: 'Failed to fetch asset performance data' });
  }
};

/**
 * GET /api/v1/portfolio/analytics/sector-exposure
 * Returns portfolio breakdown by market type with percentages.
 * Powers the asset allocation pie chart.
 */
const sectorExposure = async (req, res) => {
  const cacheKey = `analytics:sector:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ exposure: cached, fromCache: true });

    const data = await analyticsService.getSectorExposure(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json({ exposure: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Analytics sector error');
    return res.status(500).json({ error: 'Failed to fetch sector exposure data' });
  }
};

/**
 * GET /api/v1/portfolio/analytics/trade-frequency
 * Returns trade counts grouped by day and by week.
 * Powers the trade activity chart.
 */
const tradeFrequency = async (req, res) => {
  const cacheKey = `analytics:trade-frequency:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ frequency: cached, fromCache: true });

    const data = await analyticsService.getTradeFrequency(req.user.id);
    await cache.set(cacheKey, data, CACHE_TTL);
    return res.json({ frequency: data });
  } catch (err) {
    logger.error({ error: err.message }, 'Analytics trade-frequency error');
    return res.status(500).json({ error: 'Failed to fetch trade frequency data' });
  }
};

module.exports = { pnlOverTime, topAssets, sectorExposure, tradeFrequency };
