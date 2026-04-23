/**
 * Zod schemas for the trade endpoints. The validate() middleware
 * uses these to reject malformed buy/sell requests before the
 * controller invokes tradeService.
 */

const { z } = require('zod');

const tradeBody = z.object({
  symbol: z.string().min(1, 'symbol is required'),
  market_type: z.enum(['stock', 'crypto'], {
    message: 'market_type must be stock or crypto',
  }),
  quantity: z.number().positive('quantity must be greater than 0'),
  price: z.number().positive('price must be greater than 0'),
});

module.exports = { tradeBody };
