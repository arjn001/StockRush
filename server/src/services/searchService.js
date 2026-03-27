/**
 * Search Service
 * Global asset search across both stocks (Yahoo Finance) and crypto (CoinGecko)
 * Allows users to search for any stock or cryptocurrency dynamically
 */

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
    console.log(`Cache hit: search "${normalizedQuery}"`);
    return cached;
  }

  const results = [];

  try {
    // Search stocks if type is 'stock' or 'all'
    if (type === 'all' || type === 'stock') {
      try {
        const stockResult = await yahooFinance.fetchStockPrice(normalizedQuery);
        if (stockResult) {
          results.push({
            ...stockResult,
            id: normalizedQuery,
            market_type: 'stock',
          });
        }
      } catch (err) {
        console.log(`Stock search failed for "${normalizedQuery}":`, err.message);
      }
    }

    // Search crypto if type is 'crypto' or 'all'
    if (type === 'all' || type === 'crypto') {
      try {
        // Try searching by symbol first (BTC, ETH, etc.)
        const cryptoBySymbol = await searchCryptoBySymbol(normalizedQuery);
        if (cryptoBySymbol) {
          results.push(cryptoBySymbol);
        } else {
          // Try searching by name (bitcoin, ethereum, etc.)
          const cryptoByName = await searchCryptoByName(normalizedQuery);
          if (cryptoByName) {
            results.push(cryptoByName);
          }
        }
      } catch (err) {
        console.log(`Crypto search failed for "${normalizedQuery}":`, err.message);
      }
    }

    // Cache for 5 minutes (search results are relatively stable)
    await cache.set(cacheKey, results, 300);

    return results;
  } catch (error) {
    console.error('Search service error:', error.message);
    return [];
  }
};

