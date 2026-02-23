const axios = require('axios');

const BASE_URL = 'https://www.alphavantage.co/query';
const API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo';

const fetchStockPrice = async (symbol) => {
  const response = await axios.get(BASE_URL, {
    params: {
      function: 'GLOBAL_QUOTE',
      symbol: symbol,
      apikey: API_KEY,
    },
  });

  const quote = response.data['Global Quote'];
  if (!quote || Object.keys(quote).length === 0) {
    return null;
  }

  return {
    symbol: quote['01. symbol'],
    name: quote['01. symbol'],
    price: parseFloat(quote['05. price']),
    change_24h: parseFloat(quote['10. change percent'].replace('%', '')),
    volume_24h: parseInt(quote['06. volume']),
    market_type: 'stock',
    last_updated: quote['07. latest trading day'],
  };
};

const fetchStockHistory = async (symbol) => {
  const response = await axios.get(BASE_URL, {
    params: {
      function: 'TIME_SERIES_DAILY',
      symbol: symbol,
      outputsize: 'compact',
      apikey: API_KEY,
    },
  });

  const timeSeries = response.data['Time Series (Daily)'];
  if (!timeSeries) {
    return [];
  }

  return Object.entries(timeSeries).map(([date, data]) => ({
    timestamp: new Date(date).toISOString(),
    price: parseFloat(data['4. close']),
  })).reverse();
};

module.exports = { fetchStockPrice, fetchStockHistory };