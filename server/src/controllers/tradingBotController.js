const logger = require('../config/logger');
const { getSuggestions } = require('../services/tradingBotService');

/**
 * POST /api/v1/trading-bot/suggest
 * Analyses the authenticated user's portfolio and returns up to 3 trade suggestions.
 * Requires valid JWT — uses req.user.id to fetch holdings.
 */
const suggest = async (req, res) => {
  try {
    const { suggestions, analysedSymbols, message } = await getSuggestions(req.user.id);

    return res.json({
      success: true,
      suggestions,
      analysedSymbols,
      message,
    });
  } catch (error) {
    logger.error({ error: error.message, userId: req.user?.id }, 'Trading bot error');
    return res.status(500).json({ error: error.message || 'Failed to generate trade suggestions' });
  }
};

module.exports = { suggest };
