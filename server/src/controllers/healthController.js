const db = require('../config/db');
const logger = require('../config/logger');
const { redisClient } = require('../utils/cache');

/**
 * Liveness probe - is the app process running?
 * Used by Docker health checks
 * Should respond in < 100ms
 */
async function health(req, res) {
  res.json({
    status: 'ok',
    service: 'stockrush-api',
    timestamp: new Date().toISOString()
  });
}

/**
 * Readiness probe - is the app ready to serve requests?
 * Checks: Database connection, Redis connection
 * Used by Kubernetes before routing traffic
 * Should respond in < 500ms
 */
async function ready(req, res) {
  try {
    // Check database connection
    const dbCheck = await db.query('SELECT 1');
    const databaseStatus = dbCheck ? 'connected' : 'disconnected';

    // Check Redis connection
    let redisStatus = 'disconnected';
    try {
      if (redisClient.isOpen) {
        await redisClient.ping();
        redisStatus = 'connected';
      }
    } catch (err) {
      logger.error({ error: err.message }, 'Redis health check failed');
      redisStatus = 'disconnected';
    }

    // App is ready only if both DB and Redis are connected
    const isReady = databaseStatus === 'connected' && redisStatus === 'connected';

    res.status(isReady ? 200 : 503).json({
      ready: isReady,
      database: databaseStatus,
      redis: redisStatus,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    logger.error({ error: err.message, stack: err.stack }, 'Health check error');
    res.status(503).json({
      ready: false,
      database: 'disconnected',
      redis: 'disconnected',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = {
  health,
  ready
};