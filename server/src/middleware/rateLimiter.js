const redis = require('../config/redis');

const RATE_LIMIT_WINDOW = 60; // 1 minute
const RATE_LIMIT_MAX = 10; // 10 requests

async function rateLimiter(req, res, next) {
  try {
    const userId = req.user.id;
    const key = `rate-limit:chat:${userId}`;

    const current = await redis.incr(key);

    if (current === 1) {
      await redis.expire(key, RATE_LIMIT_WINDOW);
    }

    res.set('X-RateLimit-Limit', RATE_LIMIT_MAX);
    res.set('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT_MAX - current));
    res.set('X-RateLimit-Reset', new Date(Date.now() + RATE_LIMIT_WINDOW * 1000).toISOString());

    if (current > RATE_LIMIT_MAX) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: `You can make 10 requests per minute. Try again in ${RATE_LIMIT_WINDOW} seconds.`,
        retryAfter: RATE_LIMIT_WINDOW,
      });
    }

    next();
  } catch (error) {
    console.error('Rate limiter error:', error);
    next(); // Allow request if Redis fails
  }
}

module.exports = rateLimiter;