/**
 * Dashboard Controller
 * Handles HTTP requests for dashboard layout persistence.
 * All routes protected by authMiddleware — req.user.id always available.
 */

const logger = require('../config/logger');
const dashboardService = require('../services/dashboardService');
const cache = require('../services/cacheService');
const CACHE_TTL = 300; // 5 minutes — layouts change rarely

/**
 * GET /api/v1/dashboard/layout
 * Returns the user's saved dashboard layout, or null if none exists
 */
const getLayout = async (req, res) => {
  const cacheKey = `dashboard:layout:${req.user.id}`;
  try {
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({ layout: cached, fromCache: true });
    }

    const data = await dashboardService.getLayout(req.user.id);
    if (!data) {
      return res.json({ layout: null });
    }

    const layout = {
      widgets: data.widgets,
      schemaVersion: data.schema_version,
    };
    await cache.set(cacheKey, layout, CACHE_TTL);
    return res.json({ layout });
  } catch (err) {
    logger.error({ error: err.message }, 'Dashboard layout get error');
    return res.status(500).json({ error: 'Failed to fetch dashboard layout' });
  }
};

/**
 * PUT /api/v1/dashboard/layout
 * Saves (upserts) the user's dashboard layout
 */
const saveLayout = async (req, res) => {
  const { widgets, schemaVersion } = req.body;

  if (!Array.isArray(widgets)) {
    return res.status(400).json({ error: 'widgets must be an array' });
  }
  if (typeof schemaVersion !== 'number') {
    return res.status(400).json({ error: 'schemaVersion must be a number' });
  }

  try {
    await dashboardService.saveLayout(req.user.id, widgets, schemaVersion);
    await cache.del(`dashboard:layout:${req.user.id}`);
    return res.json({ success: true });
  } catch (err) {
    logger.error({ error: err.message }, 'Dashboard layout save error');
    return res.status(500).json({ error: 'Failed to save dashboard layout' });
  }
};

module.exports = { getLayout, saveLayout };
