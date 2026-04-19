/**
 * Search Service
 * Global asset search across both stocks (Yahoo Finance) and crypto (CoinGecko)
 * Allows users to search for any stock or cryptocurrency dynamically
 */

const logger = require('../config/logger');
const yahooFinance = require('./yahooFinanceAdapter');
const coinGeckoService = require('./coinGeckoService');
const cache = require('./cacheService');

/**
 * Search for assets across all stocks and crypto
 * @param {string} query - Search term (e.g., "apple", "bitcoin", "btc", "aapl")
 * @param {string} type - Filter by type: 'stock', 'crypto', or 'all'
 * @returns {Promise<Array>} - Combined results from Yahoo Finance + CoinGecko
 */
const searchAssets = async (query, type = 'all') => {
  if (!query || query.trim().length === 0) {
    return [];
  }

  const normalizedQuery = query.trim().toUpperCase();
  const cacheKey = `search:${normalizedQuery}:${type}`;

  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    logger.debug({ query: normalizedQuery }, 'Cache hit: search query');
    return cached;
  }

  const results = [];

  try {
    // Search stocks if type is 'stock' or 'all'
    if (type === 'all' || type === 'stock') {
      try {
        const stockResult = await yahooFinance.fetchStockPrice(normalizedQuery);
        
        // Validate and provide defaults for required fields
        if (stockResult && stockResult.symbol && stockResult.price !== undefined && stockResult.price !== null) {
          results.push({
            id: normalizedQuery,
            symbol: stockResult.symbol,
            name: stockResult.name || 'Unknown',
            price: stockResult.price,
            change_24h: stockResult.change_24h !== undefined ? stockResult.change_24h : 0,
            volume_24h: stockResult.volume_24h || 0,
            market_type: 'stock',
            last_updated: stockResult.last_updated || new Date().toISOString(),
          });
        }
      } catch (err) {
        logger.error({ query: normalizedQuery, error: err.message }, 'Stock search failed');
      }
    }

    // Search crypto if type is 'crypto' or 'all'
    if (type === 'all' || type === 'crypto') {
      try {
        // Try searching by symbol first (BTC, ETH, etc.)
        let cryptoBySymbol = await searchCryptoBySymbol(normalizedQuery);
        
        if (cryptoBySymbol && cryptoBySymbol.symbol && cryptoBySymbol.price !== undefined && cryptoBySymbol.price !== null) {
          results.push({
            id: cryptoBySymbol.id || normalizedQuery.toLowerCase(),
            symbol: cryptoBySymbol.symbol,
            name: cryptoBySymbol.name || 'Unknown',
            price: cryptoBySymbol.price,
            change_24h: cryptoBySymbol.change_24h !== undefined ? cryptoBySymbol.change_24h : 0,
            volume_24h: cryptoBySymbol.volume_24h || 0,
            market_type: 'crypto',
            last_updated: cryptoBySymbol.last_updated || new Date().toISOString(),
          });
        } else {
          // Try searching by name (bitcoin, ethereum, etc.)
          let cryptoByName = await searchCryptoByName(normalizedQuery);
          
          if (cryptoByName && cryptoByName.symbol && cryptoByName.price !== undefined && cryptoByName.price !== null) {
            results.push({
              id: cryptoByName.id || normalizedQuery.toLowerCase(),
              symbol: cryptoByName.symbol,
              name: cryptoByName.name || 'Unknown',
              price: cryptoByName.price,
              change_24h: cryptoByName.change_24h !== undefined ? cryptoByName.change_24h : 0,
              volume_24h: cryptoByName.volume_24h || 0,
              market_type: 'crypto',
              last_updated: cryptoByName.last_updated || new Date().toISOString(),
            });
          }
        }
      } catch (err) {
        logger.error({ query: normalizedQuery, error: err.message }, 'Crypto search failed');
      }
    }

    // Cache for 5 minutes (search results are relatively stable)
    await cache.set(cacheKey, results, 300);

    return results;
  } catch (error) {
    logger.error({ error: error.message }, 'Search service error');
    return [];
  }
};

/**
 * Search crypto by symbol (BTC, ETH, LTC, MATIC, etc.)
 * First tries common symbols, then queries CoinGecko dynamically for ANY symbol
 */
const searchCryptoBySymbol = async (symbol) => {
  // Common symbol to CoinGecko ID mappings (fast path)
  const commonSymbolMap = {
    BTC: 'bitcoin',
    ETH: 'ethereum',
    USDT: 'tether',
    XRP: 'ripple',
    BNB: 'binancecoin',
    SOL: 'solana',
    ADA: 'cardano',
    DOGE: 'dogecoin',
  };

  // Try common symbols first (fast, cached)
  const commonId = commonSymbolMap[symbol];
  if (commonId) {
    try {
      return await coinGeckoService.getCryptoPrice(commonId);
    } catch (err) {
      logger.error({ cryptoId: commonId, error: err.message }, 'Failed to fetch common crypto');
      return null;
    }
  }

  // For unknown symbols, query CoinGecko search endpoint dynamically
  try {
    const axios = require('axios');
    const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';
    const API_KEY = process.env.COINGECKO_API_KEY;

    const response = await axios.get(`${COINGECKO_BASE_URL}/search`, {
      params: {
        query: symbol,
        x_cg_demo_api_key: API_KEY,
      },
    });

    const coins = response.data?.coins || [];
    if (coins.length === 0) return null;

    // Find exact symbol match or get first result
    const exactMatch = coins.find(
      (coin) => coin.symbol?.toUpperCase() === symbol
    );
    const bestMatch = exactMatch || coins[0];

    // Fetch full price data for the matched coin
    return await coinGeckoService.getCryptoPrice(bestMatch.id);
  } catch (err) {
    logger.error({ symbol, error: err.message }, 'Dynamic crypto symbol search failed');
    return null;
  }
};

/**
 * Search crypto by name (bitcoin, ethereum, etc.)
 * Uses CoinGecko's search endpoint for flexible name matching
 */
const searchCryptoByName = async (name) => {
  try {
    const axios = require('axios');
    const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';
    const API_KEY = process.env.COINGECKO_API_KEY;

    const response = await axios.get(`${COINGECKO_BASE_URL}/search`, {
      params: {
        query: name.toLowerCase(),
        x_cg_demo_api_key: API_KEY,
      },
    });

    const coins = response.data?.coins || [];
    if (coins.length === 0) return null;

    // Get the first (best match) result
    const bestMatch = coins[0];
    
    // Fetch full price data for the matched coin
    return await coinGeckoService.getCryptoPrice(bestMatch.id);
  } catch (err) {
    logger.error({ name, error: err.message }, 'Crypto name search failed');
    return null;
  }
};

module.exports = {
  searchAssets,
  searchCryptoBySymbol,
  searchCryptoByName,
};
