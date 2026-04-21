const { createClient } = require('redis');
const logger = require('../config/logger');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => logger.error({ error: err.message }, 'Redis error'));
redisClient.on('connect', () => logger.info('Connected to Redis'));

const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

const get = async (key) => {
  try {
    await connectRedis();
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error({ key, error: error.message }, 'Redis get error');
    return null;
  }
};

const set = async (key, data, ttlSeconds) => {
    try {
      await connectRedis();
      await redisClient.set(key, JSON.stringify(data), { EX: ttlSeconds });
    } catch (error) {
      logger.error({ key, ttlSeconds, error: error.message }, 'Redis set error');
    }
  };
  
  const del = async (key) => {
    try {
      await connectRedis();
      await redisClient.del(key);
    } catch (error) {
      logger.error({ key, error: error.message }, 'Redis del error');
    }
  };
  
  module.exports = { get, set, del, redisClient };

//   ```
//   REDIS_URL=redis://localhost:6379
  