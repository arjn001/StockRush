/**
 * Rate limiter middleware — caps request rate per IP on /api/v1/*.
 *
 * Exports three limiters:
 *  - generalLimiter: loose cap applied to every /api/v1 route
 *  - authLimiter:    strict cap on login/register to blunt brute-force
 *  - aiLimiter:      tight cap on AI endpoints to control OpenAI API costs
 */

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// ipKeyGenerator normalizes IPv6 addresses to a /64 subnet so a single user
// can't cycle through addresses to bypass the limit.
const keyByUserOrIp = (req) => req.user?.id ?? ipKeyGenerator(req.ip);

const generalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || FIFTEEN_MINUTES,
  limit: Number(process.env.RATE_LIMIT_MAX) || 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: keyByUserOrIp,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded. Please try again later.',
    });
  },
});

const authLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_AUTH_WINDOW_MS) || FIFTEEN_MINUTES,
  limit: Number(process.env.RATE_LIMIT_AUTH_MAX) || 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: keyByUserOrIp,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many authentication attempts. Please try again later.',
    });
  },
});

const ONE_MINUTE = 60 * 1000;

const aiLimiter = rateLimit({
  windowMs: ONE_MINUTE,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: keyByUserOrIp,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'AI rate limit exceeded. You can send up to 10 messages per minute.',
    });
  },
});

module.exports = { generalLimiter, authLimiter, aiLimiter };
