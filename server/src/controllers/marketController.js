const marketService = require('../services/marketService');

const getCryptoMarkets = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const markets = await marketService.getCryptoList(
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

const getStockMarkets = async (req, res) => {
  try {
    const { search = '' } = req.query;
    // Alpha Vantage doesn't have a list endpoint on free tier
    // Return a curated list of popular stocks
    const popularStocks = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'V', 'WMT'];

    const results = [];
    for (const symbol of popularStocks) {
      const stock = await marketService.getStockPrice(symbol);
      if (stock) results.push(stock);
    }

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

const getPrice = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { type = 'crypto' } = req.query;

    if (type !== 'crypto' && type !== 'stock') {
      return res.status(400).json({ error: "Type must be 'crypto' or 'stock'" });
    }

    let data;
    if (type === 'crypto') {
      data = await marketService.getCryptoPrice(symbol.toLowerCase());
    } else {
      data = await marketService.getStockPrice(symbol.toUpperCase());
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

const getHistory = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { type = 'crypto', range = '7d' } = req.query;

    if (type !== 'crypto' && type !== 'stock') {
      return res.status(400).json({ error: "Type must be 'crypto' or 'stock'" });
    }

    let prices;
    if (type === 'crypto') {
      prices = await marketService.getCryptoHistory(symbol.toLowerCase(), range);
    } else {
      prices = await marketService.getStockHistory(symbol.toUpperCase());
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