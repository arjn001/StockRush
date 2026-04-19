const logger = require('../config/logger');
const { getRecentArticles, getArticlesBySymbol } = require('../services/articleService');

/**
 * GET /api/v1/articles/recent
 * Get recent articles from cache
 */
const getRecent = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    const articles = await getRecentArticles(limit);

    res.json({
      success: true,
      count: articles.length,
      articles,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching recent articles');
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
};

/**
 * GET /api/v1/articles/symbol/:symbol
 * Get articles for a specific ticker symbol
 */
const getBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    if (!symbol || symbol.length > 5) {
      return res.status(400).json({ error: 'Invalid symbol' });
    }

    const articles = await getArticlesBySymbol(symbol.toUpperCase(), limit);
    
    res.json({
      success: true,
      symbol: symbol.toUpperCase(),
      count: articles.length,
      articles,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching articles by symbol');
    res.status(500).json({ error: 'Failed to fetch articles' });
  }
};

module.exports = {
  getRecent,
  getBySymbol,
};