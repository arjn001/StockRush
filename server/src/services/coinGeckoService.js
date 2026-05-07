const logger = require('../config/logger');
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
    logger.debug({ cacheKey }, 'Cache hit: crypto list');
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
    logger.error({ error: error.message }, 'CoinGecko API error');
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
    logger.debug({ symbol }, 'Cache hit: crypto price');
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
      last_updated: coin.last_updated
    };

    // Cache for 60 seconds
    await cache.set(cacheKey, normalized, 60);

    return normalized;
  } catch (error) {
    logger.error({ symbol, error: error.message }, 'CoinGecko price error');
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
    logger.debug({ symbol }, 'Cache hit: crypto history');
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
    logger.error({ symbol, error: error.message }, 'CoinGecko history error');
    return [];
  }
};

/**
 * Get fundamental data for a cryptocurrency
 * @param {string} symbol - Crypto symbol (e.g., 'bitcoin')
 * @returns {Promise<Object|null>} - Crypto fundamentals
 */
const getCryptoFundamentals = async (symbol) => {
  const cacheKey = `crypto:fundamentals:${symbol}`;

  const cached = await cache.get(cacheKey);
  if (cached) {
    logger.debug({ symbol }, 'Cache hit: crypto fundamentals');
    return cached;
  }

  try {
    const response = await axios.get(`${COINGECKO_BASE_URL}/coins/${symbol}`, {
      params: {
        localization: false,
        tickers: false,
        market_data: true,
        community_data: true,
        developer_data: false,
        x_cg_demo_api_key: API_KEY
      }
    });

    const coin = response.data;
    const marketData = coin.market_data;

    const fundamentals = {
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      marketCap: marketData.market_cap?.usd ? `$${(marketData.market_cap.usd / 1_000_000_000).toFixed(2)}B` : null,
      marketCapRaw: marketData.market_cap?.usd || null,
      marketCapRank: coin.market_cap_rank,
      volume24h: marketData.total_volume?.usd ? `$${(marketData.total_volume.usd / 1_000_000).toFixed(2)}M` : null,
      volume24hRaw: marketData.total_volume?.usd || null,
      volumeChangePercent24h: marketData.volume_change_percentage_24h,
      athUsd: marketData.ath?.usd ? `$${marketData.ath.usd.toFixed(2)}` : null,
      atlUsd: marketData.atl?.usd ? `$${marketData.atl.usd.toFixed(2)}` : null,
      athChangePercent: marketData.ath_change_percentage?.usd,
      circulatingSupply: coin.market_data.circulating_supply,
      totalSupply: coin.market_data.total_supply,
      maxSupply: coin.market_data.max_supply,
      priceChangePercent24h: marketData.price_change_percentage_24h,
      priceChangePercent7d: marketData.price_change_percentage_7d,
      priceChangePercent30d: marketData.price_change_percentage_30d,
      communityScore: coin.community_data?.community_score || null,
    };

    await cache.set(cacheKey, fundamentals, 300); // 5 minutes

    return fundamentals;
  } catch (error) {
    logger.error({ symbol, error: error.message }, 'CoinGecko fundamentals error');
    return null;
  }
};

module.exports = {
  getCryptoList,
  getCryptoPrice,
  getCryptoHistory,
  getCryptoFundamentals
};