/**
 * Dynamic Symbol Mapper
 * Fetches crypto list from CoinGecko and builds symbol → coin ID map
 * Caches for 24 hours to avoid repeated API calls
 */

const axios = require('axios');
const cache = require('./cache');

const BASE_URL = 'https://api.coingecko.com/api/v3';
const API_KEY = process.env.COINGECKO_API_KEY;
const CACHE_KEY = 'crypto:symbol-map';
const CACHE_TTL = 86400; // 24 hours

/**
 * Fetch all cryptocurrencies and build symbol → coin ID map
 * @returns {Promise<Object>} - Map of { 'BTC': 'bitcoin', 'ETH': 'ethereum', ... }
 */
const buildSymbolMap = async () => {
  try {
    console.log('[SymbolMapper] Fetching crypto list from CoinGecko...');
    
    const response = await axios.get(`${BASE_URL}/coins/markets`, {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: 250, // Get top 250 cryptos
        page: 1,
        sparkline: false,
        x_cg_demo_api_key: API_KEY
      },
    });

    // Build symbol → coin ID map
    const symbolMap = {};
    response.data.forEach((coin) => {
      symbolMap[coin.symbol.toUpperCase()] = coin.id;
    });

    console.log(`[SymbolMapper] Built map with ${Object.keys(symbolMap).length} crypto symbols`);
    
    // Cache for 24 hours
    await cache.set(CACHE_KEY, symbolMap, CACHE_TTL);
    
    return symbolMap;
  } catch (error) {
    console.error('[SymbolMapper] Failed to build symbol map:', error.message);
    return {}; // Return empty map on error
  }
};

/**
 * Get symbol → coin ID map (from cache or fetch fresh)
 * @returns {Promise<Object>} - Symbol map
 */
const getSymbolMap = async () => {
  try {
    // Try to get from cache first
    const cached = await cache.get(CACHE_KEY);
    if (cached && Object.keys(cached).length > 0) {
      console.log('[SymbolMapper] Using cached symbol map');
      return cached;
    }

    // Cache miss or empty → fetch fresh
    return await buildSymbolMap();
  } catch (error) {
    console.error('[SymbolMapper] Error getting symbol map:', error.message);
    return {};
  }
};

/**
 * Convert crypto symbol to CoinGecko coin ID
 * @param {string} symbol - Crypto symbol (e.g., 'BTC', 'ETH')
 * @returns {Promise<string>} - Coin ID (e.g., 'bitcoin', 'ethereum')
 */
const symbolToCoinId = async (symbol) => {
  const symbolMap = await getSymbolMap();
  const normalized = symbol.toUpperCase();
  
  // If found in map, use it; otherwise return lowercase symbol as fallback
  return symbolMap[normalized] || normalized.toLowerCase();
};

module.exports = { symbolToCoinId, getSymbolMap, buildSymbolMap };
