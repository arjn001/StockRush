/**
 * Portfolio Controller
 * Handles HTTP requests for portfolio holdings, summary and trade history.
 * All routes protected by authMiddleware — req.user.id always available.
 * Author: Arjun
 */

const portfolioService = require('../services/portfolioService');

/**
 * GET /api/v1/portfolio
 * Returns user's current holdings
 */
const holdings = async (req, res) => {
  try {
    const data = await portfolioService.getHoldings(req.user.id);
    return res.json({ holdings: data });
  } catch (err) {
    console.error('Holdings error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch holdings' });
  }
};

/**
 * GET /api/v1/portfolio/summary
 * Returns overall portfolio stats — balance, total invested, holdings count
 */
const summary = async (req, res) => {
  try {
    const data = await portfolioService.getSummary(req.user.id);
    return res.json(data);
  } catch (err) {
    console.error('Summary error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch portfolio summary' });
  }
};

/**
 * GET /api/v1/portfolio/history
 * Returns all past trades for the user — most recent first
 */
const history = async (req, res) => {
  try {
    const data = await portfolioService.getTradeHistory(req.user.id);
    return res.json({ trades: data });
  } catch (err) {
    console.error('Trade history error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch trade history' });
  }
};

module.exports = { holdings, summary, history };