const logger = require('../config/logger');
const yahooFinance = require('../services/yahooFinanceAdapter');
const coinGeckoService = require('../services/coinGeckoService');
const { getIndicators } = require('../services/technicalAnalysisService');

/**
 * GET /markets/crypto
 * Returns a paginated list of cryptocurrencies.
 * Query params: page (int), limit (int), search (string)
 */
const getCryptoMarkets = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const markets = await coinGeckoService.getCryptoList(
      parseInt(page),
      parseInt(limit),
      search
    );

    res.json({
      markets,
      page: parseInt(page),
      limit: parseInt(limit),
      total: markets.length,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching crypto markets');
    res.status(500).json({ error: 'Failed to fetch crypto markets' });
  }
};

/**
 * GET /markets/stocks
 * Returns price data for a hardcoded list of popular stocks.
 * Alpha Vantage free tier has no "list all" endpoint, so we
 * iterate a curated array and fetch each one individually.
 * Query params: search (string) — filters results by symbol/name
 */
const getStockMarkets = async (req, res) => {
  try {
    const { search = '' } = req.query;
    const popularStocks = [
      'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA',   // Big Tech
      'META', 'NVDA', 'AMD', 'INTC', 'NFLX',     // Tech
      'JPM', 'BAC', 'WFC', 'GS', 'MS',           // Finance
      'JNJ', 'PFE', 'UNH', 'LLY', 'AbbV',        // Healthcare
    ];

    // Fetch all stocks in parallel — Yahoo Finance has no rate limits
    const settled = await Promise.allSettled(
      popularStocks.map((symbol) => yahooFinance.fetchStockPrice(symbol))
    );
    const results = settled
      .filter((r) => r.status === 'fulfilled' && r.value)
      .map((r) => r.value);

    if (search) {
      const filtered = results.filter((stock) =>
        stock.symbol.toLowerCase().includes(search.toLowerCase()) ||
        stock.name.toLowerCase().includes(search.toLowerCase())
      );
      return res.json({ markets: filtered });
    }

    res.json({ markets: results });
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching stock markets');
    res.status(500).json({ error: 'Failed to fetch stock markets' });
  }
};

/**
 * GET /markets/:symbol/price?type=crypto|stock
 * Returns the current price for a single market symbol.
 * - type='crypto' → lowercases the symbol (CoinGecko IDs are lowercase)
 * - type='stock'  → uppercases the symbol
 * Returns 400 for invalid type, 404 if no data found.
 */
const getPrice = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { type = 'crypto' } = req.query;

    // Validate the type query param
    if (type !== 'crypto' && type !== 'stock') {
      return res.status(400).json({ error: "Type must be 'crypto' or 'stock'" });
    }

    // Dispatch to the correct service based on market type
    let data;
    if (type === 'crypto') {
      data = await coinGeckoService.getCryptoPrice(symbol.toLowerCase());
    } else {
      data = await yahooFinance.fetchStockPrice(symbol.toUpperCase());
    }

    if (!data) {
      return res.status(404).json({ error: 'Market symbol not found' });
    }

    res.json(data);
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching price');
    res.status(500).json({ error: 'Failed to fetch price' });
  }
};

/**
 * GET /markets/:symbol/history?type=crypto|stock&range=7d
 * Returns historical prices for a symbol.
 * - range param only applies to crypto (stock always returns full compact history)
 * Returns 400 for invalid type.
 */
const getHistory = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { type = 'crypto', range = '7d' } = req.query;

    if (type !== 'crypto' && type !== 'stock') {
      return res.status(400).json({ error: "Type must be 'crypto' or 'stock'" });
    }

    // Dispatch to the correct history service
    let prices;
    if (type === 'crypto') {
      prices = await coinGeckoService.getCryptoHistory(symbol.toLowerCase(), range);
    } else {
      prices = await yahooFinance.fetchStockHistory(symbol.toUpperCase());
    }

    res.json({
      symbol: symbol.toUpperCase(),
      range,
      market_type: type,
      prices,
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching history');
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
};

/**
 * GET /markets/search?query=apple&type=stock|crypto|all
 * Search for any stock or cryptocurrency dynamically
 * Query params: query (string), type ('stock' | 'crypto' | 'all')
 * Returns: Array of matching assets with price, symbol, name, market_type
 */
const search = async (req, res) => {
  try {
    const { query = '', type = 'all' } = req.query;

    // Validate query is not empty
    if (!query || query.trim().length === 0) {
      return res.json({ results: [] });
    }

    // Import searchService
    const searchService = require('../services/searchService');

    // Call the search service
    const results = await searchService.searchAssets(query, type);

    res.json({ results });
  } catch (error) {
    logger.error({ error: error.message }, 'Error searching assets');
    res.status(500).json({ error: 'Failed to search assets' });
  }
};

/**
 * GET /markets/:symbol/indicators?type=stock|crypto
 * Returns RSI, SMA, MACD, and Bollinger Bands for a symbol.
 * Works for both stocks and crypto. Results are cached for 60 seconds.
 */
const getTechnicalIndicators = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { type = 'stock' } = req.query;

    if (!symbol || symbol.length > 10) {
      return res.status(400).json({ error: 'Invalid symbol' });
    }

    if (type !== 'crypto' && type !== 'stock') {
      return res.status(400).json({ error: "Type must be 'crypto' or 'stock'" });
    }

    // For crypto, use lowercase symbol; for stock, use uppercase
    const normalizedSymbol = type === 'crypto' ? symbol.toLowerCase() : symbol.toUpperCase();
    const indicators = await getIndicators(normalizedSymbol, type);
    res.json(indicators);
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching technical indicators');
    res.status(500).json({ error: error.message || 'Failed to fetch technical indicators' });
  }
};

/**
 * GET /markets/:symbol/fundamentals
 * Returns fundamental stock data (PE ratio, EPS, market cap, dividend, etc.)
 * Only for stocks (not crypto yet)
 */
const getFundamentals = async (req, res) => {
  try {
    const { symbol } = req.params;

    if (!symbol || symbol.length > 10) {
      return res.status(400).json({ error: 'Invalid symbol' });
    }

    const fundamentals = await yahooFinance.fetchFundamentals(symbol.toUpperCase());

    if (!fundamentals) {
      return res.status(404).json({ error: 'Fundamentals not found' });
    }

    res.json(fundamentals);
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching fundamentals');
    res.status(500).json({ error: 'Failed to fetch fundamentals' });
  }
};

/**
 * GET /markets/:symbol/fundamentals?type=crypto
 * Returns fundamental crypto data (market cap, volume, supply, etc.)
 * Only for crypto — stocks use different endpoint
 */
const getCryptoFundamentals = async (req, res) => {
  try {
    const { symbol } = req.params;

    if (!symbol || symbol.length > 20) {
      return res.status(400).json({ error: 'Invalid symbol' });
    }

    const coinGeckoService = require('../services/coinGeckoService');
    const fundamentals = await coinGeckoService.getCryptoFundamentals(symbol.toLowerCase());

    if (!fundamentals) {
      return res.status(404).json({ error: 'Crypto fundamentals not found' });
    }

    res.json(fundamentals);
  } catch (error) {
    logger.error({ error: error.message }, 'Error fetching crypto fundamentals');
    res.status(500).json({ error: 'Failed to fetch crypto fundamentals' });
  }
};

module.exports = { getCryptoMarkets, getStockMarkets, search, getPrice, getHistory, getTechnicalIndicators, getFundamentals, getCryptoFundamentals };