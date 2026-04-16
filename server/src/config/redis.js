const redis = require('redis');

const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
});

client.on('error', (err) => console.log('Redis Client Error', err));
client.on('connect', () => console.log('[Redis] Connected'));

(async () => {
  await client.connect();
})();

module.exports = client;