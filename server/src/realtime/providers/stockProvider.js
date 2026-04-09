/**
 * Realtime price provider for stocks (Yahoo Finance).
 *
 * SRP: turn a batch of tickers into normalized PriceUpdate results.
 * Owns stock-side normalization and per-symbol error handling; knows
 * nothing about Socket.IO, caching, or scheduling.
 */

function createStockProvider({ fetchBatch }) {
  async function fetchBatchPrices(symbols) {
    if (!symbols || symbols.length === 0) return [];

    let raw;
    try {
      raw = await fetchBatch(symbols);
    } catch (err) {
      // Upstream failure affects every requested symbol. Callers see one
      // error result per symbol so the broadcast layer can emit PRICE_ERROR
      // to every room consistently.
      return symbols.map((symbol) => ({
        status: 'error',
        symbol,
        error: { code: 'UPSTREAM_FAILED', message: err.message },
      }));
    }

    // yahoo-finance2 does not guarantee response order when given an array
    // of symbols, so build a lookup by ticker. A ticker missing from the
    // response (e.g. delisted, typo) surfaces as an error for that symbol
    // only — the rest of the batch is unaffected.
    const bySymbol = new Map();
    for (const quote of raw || []) {
      if (quote && quote.symbol) {
        bySymbol.set(quote.symbol, quote);
      }
    }

    return symbols.map((symbol) => {
      const quote = bySymbol.get(symbol);
      if (!quote || quote.regularMarketPrice == null) {
        return {
          status: 'error',
          symbol,
          error: {
            code: 'UPSTREAM_FAILED',
            message: `no quote for ${symbol}`,
          },
        };
      }
      return {
        status: 'ok',
        symbol,
        data: {
          marketType: 'stock',
          symbol: quote.symbol,
          name: quote.longName || quote.shortName || quote.symbol,
          price: quote.regularMarketPrice,
          change_24h: quote.regularMarketChangePercent,
          volume_24h: quote.regularMarketVolume,
          // Yahoo exposes regularMarketTime as the exchange timestamp; fetch
          // time is used here so the client sees when we observed the quote.
          last_updated: new Date().toISOString(),
          source: 'yahoo',
        },
      };
    });
  }

  return {
    marketType: 'stock',
    fetchBatch: fetchBatchPrices,
  };
}

module.exports = { createStockProvider };
