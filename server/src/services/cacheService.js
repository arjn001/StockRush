const redis = require('redis');

// Create Redis client
const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

client.on('error', (err) => console.error('Redis Client Error', err));

// Connect to Redis
(async () => {
  await client.connect();
  console.log('Redis connected');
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
    console.error('Cache get error:', error);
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
    console.error('Cache set error:', error);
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
    console.error('Cache delete error:', error);
  }
};

module.exports = { get, set, del };