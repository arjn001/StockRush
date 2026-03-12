// @deprecated — use alphaVantageService.js (stocks) and coinGeckoService.js (crypto) directly.
const cache = require('../utils/cache');
const coinGecko = require('./coinGeckoAdapter');
const alphaVantage = require('./yahooFinanceAdapter');

// TTL values in seconds
const CRYPTO_LIST_TTL = 60;
const STOCK_PRICE_TTL = 300;
const CRYPTO_HISTORY_TTL = 300;
const STOCK_HISTORY_TTL = 1800;

// Range to days mapping
const RANGE_TO_DAYS = {
  '1d': 1,
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '1y': 365,
};

const getCryptoList = async (page = 1, limit = 20, search = '') => {
  const cacheKey = `markets:crypto:list:${page}:${limit}`;
  const cached = await cache.get(cacheKey);

  if (cached) {
    if (search) {
      return cached.filter((coin) =>
        coin.name.toLowerCase().includes(search.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(search.toLowerCase())
      );
    }
    return cached;
  }

  const data = await coinGecko.fetchCryptoList(page, limit);
  await cache.set(cacheKey, data, CRYPTO_LIST_TTL);

  if (search) {
    return data.filter((coin) =>
      coin.name.toLowerCase().includes(search.toLowerCase()) ||
      coin.symbol.toLowerCase().includes(search.toLowerCase())
    );
  }

  return data;
};

const getStockPrice = async (symbol) => {
  const cacheKey = `markets:stock:${symbol.toUpperCase()}`;
  const cached = await cache.get(cacheKey);

  if (cached) return cached;

  const data = await alphaVantage.fetchStockPrice(symbol);
  if (data) {
    await cache.set(cacheKey, data, STOCK_PRICE_TTL);
  }

  return data;
};

const getCryptoPrice = async (coinId) => {
  const cacheKey = `markets:crypto:${coinId}`;
  const cached = await cache.get(cacheKey);

  if (cached) return cached;

  const data = await coinGecko.fetchCryptoPrice(coinId);
  await cache.set(cacheKey, data, CRYPTO_LIST_TTL);

  return data;
};

const getCryptoHistory = async (coinId, range = '7d') => {
  const days = RANGE_TO_DAYS[range] || 7;
  const cacheKey = `markets:crypto:${coinId}:history:${range}`;
  const cached = await cache.get(cacheKey);

  if (cached) return cached;

  const data = await coinGecko.fetchCryptoHistory(coinId, days);
  await cache.set(cacheKey, data, CRYPTO_HISTORY_TTL);

  return data;
};

const getStockHistory = async (symbol) => {
  const cacheKey = `markets:stock:${symbol.toUpperCase()}:history`;
  const cached = await cache.get(cacheKey);

  if (cached) return cached;

  const data = await alphaVantage.fetchStockHistory(symbol);
  if (data.length > 0) {
    await cache.set(cacheKey, data, STOCK_HISTORY_TTL);
  }

  return data;
};

module.exports = {
  getCryptoList,
  getStockPrice,
  getCryptoPrice,
  getCryptoHistory,
  getStockHistory,
};