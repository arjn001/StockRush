/**
 * Yahoo Finance Adapter
 * Replaces Alpha Vantage for stock price and history fetching.
 * No API key required. No rate limits on free tier.
 * Author: Arjun
 */

const YahooFinance = require('yahoo-finance2').default;
const yahooFinance = new YahooFinance({ suppressNotices: ['ripHistorical'] });

const fetchStockPrice = async (symbol) => {
  const quote = await yahooFinance.quote(symbol);
  if (!quote) return null;

  return {
    symbol: quote.symbol,
    name: quote.longName || quote.shortName || quote.symbol,
    price: quote.regularMarketPrice,
    change_24h: quote.regularMarketChangePercent,
    volume_24h: quote.regularMarketVolume,
    market_type: 'stock',
    category: quote.sector || 'Other',
    last_updated: new Date().toISOString(),
  };
};

const fetchStockHistory = async (symbol) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const result = await yahooFinance.historical(symbol, {
      period1: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      period2: yesterday,   // ← use yesterday so today's incomplete data is excluded
      interval: '1d',
    }, {
      validateResult: false,
    });
  
    if (!result || result.length === 0) return [];
  
    return result
      .filter((entry) => entry.close !== null && entry.close !== undefined)
      .map((entry) => ({
        timestamp: new Date(entry.date).toISOString(),
        price: entry.close,
      }));
  };
  
  module.exports = { fetchStockPrice, fetchStockHistory };