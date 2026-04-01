const axios = require('axios');
const cache = require('./cacheService');

const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';
const API_KEY = process.env.COINGECKO_API_KEY;

/**
 * Get list of cryptocurrencies with prices
 * @param {number} page - Page number
 * @param {number} limit - Results per page
 * @param {string} search - Search term
 * @returns {Promise<Array>} - Normalized crypto data
 */
const getCryptoList = async (page = 1, limit = 20, search = '') => {
  const cacheKey = `crypto:list:${page}:${limit}:${search}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    console.log(' Cache hit: crypto list');
    return cached;
  }

  try {
    const response = await axios.get(`${COINGECKO_BASE_URL}/coins/markets`, {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: limit,
        page: page,
        sparkline: false,
        x_cg_demo_api_key: API_KEY
      }
    });

    // Normalize the data
    const normalized = response.data.map(coin => ({
      id: coin.id,          // ← e.g. 'bitcoin', 'ethereum'
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price,
      change_24h: coin.price_change_percentage_24h,
      market_cap: coin.market_cap,
      volume_24h: coin.total_volume,
      image: coin.image,
      category: coin.categories?.[0] || 'Other',
      market_type: 'crypto'
    }));

    // Filter by search if provided
    const filtered = search
      ? normalized.filter(coin =>
          coin.symbol.toLowerCase().includes(search.toLowerCase()) ||
          coin.name.toLowerCase().includes(search.toLowerCase())
        )
      : normalized;

    // Cache for 60 seconds (free tier has rate limits)
    await cache.set(cacheKey, filtered, 60);

    return filtered;
  } catch (error) {
    console.error('CoinGecko API error:', error.message);
    return [];
  }
};

/**
 * Get price for a specific cryptocurrency
 * @param {string} symbol - Crypto symbol (e.g., 'bitcoin')
 * @returns {Promise<Object|null>} - Normalized price data
 */
const getCryptoPrice = async (symbol) => {
  const cacheKey = `crypto:price:${symbol}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${symbol} price`);
    return cached;
  }

  try {
    const response = await axios.get(`${COINGECKO_BASE_URL}/coins/${symbol}`, {
      params: {
        localization: false,
        tickers: false,
        market_data: true,
        community_data: false,
        developer_data: false,
        x_cg_demo_api_key: API_KEY
      }
    });

    const coin = response.data;
    const normalized = {
      id: coin.id,          // ← e.g. 'bitcoin', 'ethereum'
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.market_data.current_price.usd,
      change_24h: coin.market_data.price_change_percentage_24h,
      high_24h: coin.market_data.high_24h.usd,
      low_24h: coin.market_data.low_24h.usd,
      volume_24h: coin.market_data.total_volume.usd,
      market_type: 'crypto',
      category: coin.categories?.[0] || 'Other',
      last_updated: coin.last_updated
    };

    // Cache for 60 seconds
    await cache.set(cacheKey, normalized, 60);

    return normalized;
  } catch (error) {
    console.error(`CoinGecko price error for ${symbol}:`, error.message);
    return null;
  }
};

/**
 * Get historical price data for a cryptocurrency
 * @param {string} symbol - Crypto symbol (e.g., 'bitcoin')
 * @param {string} range - Time range ('1d', '7d', '30d', '90d', '1y')
 * @returns {Promise<Array>} - Array of {timestamp, price}
 */
const getCryptoHistory = async (symbol, range = '7d') => {
  const cacheKey = `crypto:history:${symbol}:${range}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    console.log(`Cache hit: ${symbol} history`);
    return cached;
  }

  // Convert range to days
  const daysMap = {
    '1d': 1,
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '1y': 365
  };
  const days = daysMap[range] || 7;

  try {
    const response = await axios.get(`${COINGECKO_BASE_URL}/coins/${symbol}/market_chart`, {
      params: {
        vs_currency: 'usd',
        days: days,
        x_cg_demo_api_key: API_KEY
      }
    });

    // Normalize: CoinGecko returns [[timestamp_ms, price], ...]
    const normalized = response.data.prices.map(([timestamp, price]) => ({
      timestamp: new Date(timestamp).toISOString(),
      price: price
    }));

    // Cache for 5 minutes
    await cache.set(cacheKey, normalized, 300);

    return normalized;
  } catch (error) {
    console.error(`CoinGecko history error for ${symbol}:`, error.message);
    return [];
  }
};

module.exports = {
  getCryptoList,
  getCryptoPrice,
  getCryptoHistory
};