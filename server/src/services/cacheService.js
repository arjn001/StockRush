const logger = require('../config/logger');
const redis = require('redis');

// Create Redis client
const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

client.on('error', (err) => logger.error({ error: err.message }, 'Redis client error'));

// Connect to Redis
(async () => {
  await client.connect();
  logger.info('Redis connected');
})();

/**
 * Get cached data by key
 * @param {string} key - Cache key
 * @returns {Promise<any|null>} - Parsed JSON data or null if not found
 */
const get = async (key) => {
  try {
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error({ error: error.message }, 'Cache get error');
    return null;
  }
};

/**
 * Set cache data with expiration
 * @param {string} key - Cache key
 * @param {any} value - Data to cache (will be JSON stringified)
 * @param {number} ttl - Time to live in seconds (default: 60)
 */
const set = async (key, value, ttl = 60) => {
  try {
    await client.setEx(key, ttl, JSON.stringify(value));
  } catch (error) {
    logger.error({ error: error.message }, 'Cache set error');
  }
};

/**
 * Delete cache entry
 * @param {string} key - Cache key to delete
 */
const del = async (key) => {
  try {
    await client.del(key);
  } catch (error) {
    logger.error({ error: error.message }, 'Cache delete error');
  }
};

module.exports = { get, set, del, client };