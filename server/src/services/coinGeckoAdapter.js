const axios = require('axios');

const BASE_URL = 'https://api.coingecko.com/api/v3';
const API_KEY = process.env.COINGECKO_API_KEY;

const fetchCryptoList = async (page = 1, limit = 20) => {
  const response = await axios.get(`${BASE_URL}/coins/markets`, {
    params: {
      vs_currency: 'usd',
      order: 'market_cap_desc',
      per_page: limit,
      page: page,
      sparkline: false,
    },
  });

  return response.data.map((coin) => ({
    id: coin.id,          // ← e.g. 'bitcoin', 'ethereum'
    symbol: coin.symbol.toUpperCase(),
    name: coin.name,
    price: coin.current_price,
    change_24h: coin.price_change_percentage_24h,
    market_cap: coin.market_cap,
    volume_24h: coin.total_volume,
    image: coin.image,
    market_type: 'crypto',
  }));
};

// Batched price fetch for the realtime stream. /coins/markets?ids= returns
// up to ~250 coins in a single request — the budget win that keeps the
// crypto tick under CoinGecko's free-tier quota regardless of symbol count.
// Raw response is returned unchanged; the provider normalizes to PriceUpdate.
const fetchCryptoPriceBatch = async (coinIds) => {
  if (!coinIds || coinIds.length === 0) return [];
  const response = await axios.get(`${BASE_URL}/coins/markets`, {
    params: {
      vs_currency: 'usd',
      ids: coinIds.join(','),
      per_page: Math.min(coinIds.length, 250),
      page: 1,
      sparkline: false,
      ...(API_KEY ? { x_cg_demo_api_key: API_KEY } : {}),
    },
  });
  return response.data;
};

const fetchCryptoPrice = async (coinId) => {
    const response = await axios.get(`${BASE_URL}/coins/${coinId}`, {
      params: {
        localization: false,
        tickers: false,
        community_data: false,
        developer_data: false,
        x_cg_demo_api_key: API_KEY
      },
    });
  
    const coin = response.data;
    return {
      id: coin.id, 
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.market_data.current_price.usd,
      change_24h: coin.market_data.price_change_percentage_24h,
      high_24h: coin.market_data.high_24h.usd,
      low_24h: coin.market_data.low_24h.usd,
      market_type: 'crypto',
      last_updated: coin.last_updated,
    };
  };
  
  const fetchCryptoHistory = async (coinId, days) => {
    const response = await axios.get(`${BASE_URL}/coins/${coinId}/market_chart`, {
      params: {
        vs_currency: 'usd',
        days: days,
        x_cg_demo_api_key: API_KEY
      },
    });
  
    return response.data.prices.map(([timestamp, price]) => ({
      timestamp: new Date(timestamp).toISOString(),
      price: price,
    }));
  };
  
  module.exports = { fetchCryptoList, fetchCryptoPrice, fetchCryptoPriceBatch, fetchCryptoHistory };
