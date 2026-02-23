const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => console.error('Redis error:', err));
redisClient.on('connect', () => console.log('Connected to Redis'));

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
    console.error('Redis get error:', error);
    return null;
  }
};

const set = async (key, data, ttlSeconds) => {
    try {
      await connectRedis();
      await redisClient.set(key, JSON.stringify(data), { EX: ttlSeconds });
    } catch (error) {
      console.error('Redis set error:', error);
    }
  };
  
  const del = async (key) => {
    try {
      await connectRedis();
      await redisClient.del(key);
    } catch (error) {
      console.error('Redis del error:', error);
    }
  };
  
  module.exports = { get, set, del, redisClient };

//   ```
//   REDIS_URL=redis://localhost:6379
  