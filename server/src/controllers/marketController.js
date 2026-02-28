const alphaVantageService = require('../services/alphaVantageService');
const coinGeckoService = require('../services/coinGeckoService');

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
    console.error('Error fetching crypto markets:', error);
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
    // Alpha Vantage doesn't have a list endpoint on free tier
    // Return a curated list of popular stocks
    const popularStocks = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'V', 'WMT'];

    // Fetch each stock sequentially (AV rate-limits concurrent calls)
    const results = [];
    for (const symbol of popularStocks) {
      const stock = await alphaVantageService.getStockPrice(symbol);
      if (stock) results.push(stock); // skip symbols that returned null
    }

    // Optional client-side search filter on the populated results
    if (search) {
      const filtered = results.filter((stock) =>
        stock.symbol.toLowerCase().includes(search.toLowerCase()) ||
        stock.name.toLowerCase().includes(search.toLowerCase())
      );
      return res.json({ markets: filtered });
    }

    res.json({ markets: results });
  } catch (error) {
    console.error('Error fetching stock markets:', error);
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
      data = await alphaVantageService.getStockPrice(symbol.toUpperCase());
    }

    if (!data) {
      return res.status(404).json({ error: 'Market symbol not found' });
    }

    res.json(data);
  } catch (error) {
    console.error('Error fetching price:', error);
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
      prices = await alphaVantageService.getStockHistory(symbol.toUpperCase());
    }

    res.json({
      symbol: symbol.toUpperCase(),
      range,
      market_type: type,
      prices,
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
};

module.exports = { getCryptoMarkets, getStockMarkets, getPrice, getHistory };