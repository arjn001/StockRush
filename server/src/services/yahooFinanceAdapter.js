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
    last_updated: new Date().toISOString(),
  };
};

// Batched price fetch for the realtime stream. yahoo-finance2 accepts an
// array and returns an array of raw quote objects; normalization to the
// PriceUpdate shape is the provider's job (server/src/realtime/providers).
const fetchStockPriceBatch = async (symbols) => {
  if (!symbols || symbols.length === 0) return [];
  return yahooFinance.quote(symbols);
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

const fetchFundamentals = async (symbol) => {
  try {
    const quote = await yahooFinance.quote(symbol);
    if (!quote) return null;

    // Format large numbers with suffix (B for billions, T for trillions, M for millions)
    const formatNumber = (value) => {
      if (!value) return null;
      if (value >= 1_000_000_000_000) return `${(value / 1_000_000_000_000).toFixed(2)}T`;
      if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
      if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
      if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
      return value.toFixed(2);
    };

    const formatMarketCap = (value) => {
      const formatted = formatNumber(value);
      return formatted ? `$${formatted}` : null;
    };

    // Extract 52-week range
    const fiftyTwoWeekRange = {
      low: quote.fiftyTwoWeekLow,
      high: quote.fiftyTwoWeekHigh,
    };

    // Convert earnings timestamp to date string
    const earningsDate = quote.earningsTimestamp
      ? new Date(quote.earningsTimestamp).toISOString().split('T')[0]
      : null;

    return {
      symbol: quote.symbol,
      marketCap: quote.marketCap ? formatMarketCap(quote.marketCap) : null,
      marketCapRaw: quote.marketCap,
      peRatio: quote.trailingPE ? parseFloat(quote.trailingPE.toFixed(2)) : null,
      forwardPE: quote.forwardPE ? parseFloat(quote.forwardPE.toFixed(2)) : null,
      eps: quote.epsTrailingTwelveMonths ? parseFloat(quote.epsTrailingTwelveMonths.toFixed(2)) : null,
      priceToBook: quote.priceToBook ? parseFloat(quote.priceToBook.toFixed(2)) : null,
      bookValue: quote.bookValue ? parseFloat(quote.bookValue.toFixed(2)) : null,
      dividendRate: quote.trailingAnnualDividendRate ? parseFloat(quote.trailingAnnualDividendRate.toFixed(2)) : null,
      dividendYield: quote.trailingAnnualDividendYield ? parseFloat((quote.trailingAnnualDividendYield * 100).toFixed(2)) : null,
      fiftyTwoWeekRange,
      fiftyTwoWeekChangePercent: quote.fiftyTwoWeekChangePercent ? parseFloat(quote.fiftyTwoWeekChangePercent.toFixed(2)) : null,
      earningsDate,
      sharesOutstanding: quote.sharesOutstanding ? formatNumber(quote.sharesOutstanding) : null,
      averageDailyVolume3Month: quote.averageDailyVolume3Month ? formatNumber(quote.averageDailyVolume3Month) : null,
      averageAnalystRating: quote.averageAnalystRating ? parseFloat(parseFloat(quote.averageAnalystRating).toFixed(2)) : null,
    };
  } catch (error) {
    console.error(`Error fetching fundamentals for ${symbol}:`, error.message);
    return null;
  }
};

module.exports = { fetchStockPrice, fetchStockPriceBatch, fetchStockHistory, fetchFundamentals };