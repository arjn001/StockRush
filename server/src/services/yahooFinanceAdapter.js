/**
 * Yahoo Finance Adapter
 * Replaces Alpha Vantage for stock price and history fetching.
 * No API key required. No rate limits on free tier.
 * Author: Arjun
 */

const yahooFinance = require('yahoo-finance2').default;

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
    last_updated: new Date().toISOString(),
  };
};
