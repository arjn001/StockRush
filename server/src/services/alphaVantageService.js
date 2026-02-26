const axios = require('axios');
const cache = require('./cacheService');

const ALPHA_VANTAGE_BASE_URL = 'https://www.alphavantage.co/query';
const API_KEY = process.env.ALPHA_VANTAGE_API_KEY;

/**
 * Get current price for a stock
 * @param {string} symbol - Stock symbol (e.g., 'AAPL')
 * @returns {Promise<Object|null>} - Normalized stock data
 */
const getStockPrice = async (symbol) => {
  const cacheKey = `stock:price:${symbol}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${symbol} price`);
    return cached;
  }

  try {
    const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol: symbol,
        apikey: API_KEY
      }
    });

    const quote = response.data['Global Quote'];

    if (!quote || Object.keys(quote).length === 0) {
      return null;
    }

    const normalized = {
      symbol: quote['01. symbol'],
      name: quote['01. symbol'], // Alpha Vantage free tier doesn't provide company name
      price: parseFloat(quote['05. price']),
      change_24h: parseFloat(quote['10. change percent'].replace('%', '')),
      volume_24h: parseInt(quote['06. volume']),
      market_type: 'stock'
    };

    // Cache for 60 seconds (Alpha Vantage free tier: 25 requests/day)
    await cache.set(cacheKey, normalized, 60);

    return normalized;
  } catch (error) {
    console.error(`Alpha Vantage price error for ${symbol}:`, error.message);
    return null;
  }
};

/**
 * Get historical price data for a stock
 * @param {string} symbol - Stock symbol (e.g., 'AAPL')
 * @returns {Promise<Array>} - Array of {timestamp, price}
 */
const getStockHistory = async (symbol) => {
  const cacheKey = `stock:history:${symbol}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${symbol} history`);
    return cached;
  }

  try {
    const response = await axios.get(ALPHA_VANTAGE_BASE_URL, {
      params: {
        function: 'TIME_SERIES_DAILY',
        symbol: symbol,
        apikey: API_KEY
      }
    });

    const timeSeries = response.data['Time Series (Daily)'];

    if (!timeSeries) {
      return [];
    }

    // Normalize: Convert object to array and sort by date
    const normalized = Object.entries(timeSeries)
      .map(([date, values]) => ({
        timestamp: new Date(date).toISOString(),
        price: parseFloat(values['4. close'])
      }))
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Cache for 1 hour (historical data doesn't change often)
    await cache.set(cacheKey, normalized, 3600);

    return normalized;
  } catch (error) {
    console.error(`Alpha Vantage history error for ${symbol}:`, error.message);
    return [];
  }
};

module.exports = {
  getStockPrice,
  getStockHistory
};