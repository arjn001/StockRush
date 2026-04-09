const { createStockProvider } = require('../../../src/realtime/providers/stockProvider');

// Raw quote shape returned by yahoo-finance2 for a single symbol. Only the
// fields the provider reads are included — anything else the upstream adds
// is deliberately ignored by the normalizer.
function makeQuote(overrides = {}) {
  return {
    symbol: 'AAPL',
    longName: 'Apple Inc.',
    shortName: 'Apple',
    regularMarketPrice: 150.25,
    regularMarketChangePercent: 1.23,
    regularMarketVolume: 55_000_000,
    ...overrides,
  };
}

describe('stockProvider', () => {
  let fetchBatch;
  let provider;

  beforeEach(() => {
    fetchBatch = jest.fn();
    provider = createStockProvider({ fetchBatch });
  });

  describe('marketType', () => {
    test('is exposed as "stock" so the provider registry can key on it', () => {
      expect(provider.marketType).toBe('stock');
    });
  });

  describe('fetchBatch — empty input', () => {
    test('returns [] without calling the injected fetch function', async () => {
      await expect(provider.fetchBatch([])).resolves.toEqual([]);
      await expect(provider.fetchBatch(null)).resolves.toEqual([]);
      await expect(provider.fetchBatch(undefined)).resolves.toEqual([]);
      expect(fetchBatch).not.toHaveBeenCalled();
    });
  });

  describe('fetchBatch — happy path', () => {
    test('single symbol success returns one ok result with the normalized PriceUpdate shape', async () => {
      fetchBatch.mockResolvedValue([makeQuote()]);

      const results = await provider.fetchBatch(['AAPL']);

      expect(fetchBatch).toHaveBeenCalledTimes(1);
      expect(fetchBatch).toHaveBeenCalledWith(['AAPL']);
      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        status: 'ok',
        symbol: 'AAPL',
        data: {
          marketType: 'stock',
          symbol: 'AAPL',
          name: 'Apple Inc.',
          price: 150.25,
          change_24h: 1.23,
          volume_24h: 55_000_000,
          last_updated: expect.any(String),
          source: 'yahoo',
        },
      });
      // last_updated must be a valid ISO timestamp the client can parse.
      expect(() => new Date(results[0].data.last_updated).toISOString()).not.toThrow();
    });

    test('multi-symbol success returns one ok result per input in input order', async () => {
      fetchBatch.mockResolvedValue([
        makeQuote({ symbol: 'GOOG', longName: 'Alphabet Inc.', regularMarketPrice: 140 }),
        makeQuote({ symbol: 'AAPL', regularMarketPrice: 150 }),
      ]);

      const results = await provider.fetchBatch(['AAPL', 'GOOG']);

      expect(results.map((r) => r.symbol)).toEqual(['AAPL', 'GOOG']);
      expect(results.every((r) => r.status === 'ok')).toBe(true);
      expect(results[0].data.price).toBe(150);
      expect(results[1].data.price).toBe(140);
    });

    test('response order does not need to match input order — lookup is by ticker', async () => {
      // Simulate yahoo returning results in reverse order.
      fetchBatch.mockResolvedValue([
        makeQuote({ symbol: 'GOOG', regularMarketPrice: 140 }),
        makeQuote({ symbol: 'AAPL', regularMarketPrice: 150 }),
      ]);

      const results = await provider.fetchBatch(['AAPL', 'GOOG']);

      expect(results[0]).toMatchObject({ symbol: 'AAPL', data: { price: 150 } });
      expect(results[1]).toMatchObject({ symbol: 'GOOG', data: { price: 140 } });
    });
  });

  describe('fetchBatch — name fallback', () => {
    test('uses shortName when longName is missing', async () => {
      fetchBatch.mockResolvedValue([
        makeQuote({ longName: undefined, shortName: 'Apple' }),
      ]);

      const [result] = await provider.fetchBatch(['AAPL']);
      expect(result.data.name).toBe('Apple');
    });

    test('falls back to the ticker when neither longName nor shortName is present', async () => {
      fetchBatch.mockResolvedValue([
        makeQuote({ longName: undefined, shortName: undefined }),
      ]);

      const [result] = await provider.fetchBatch(['AAPL']);
      expect(result.data.name).toBe('AAPL');
    });
  });

  describe('fetchBatch — per-symbol failures', () => {
    test('ticker missing from the response is marked UPSTREAM_FAILED without affecting siblings', async () => {
      fetchBatch.mockResolvedValue([makeQuote({ symbol: 'AAPL' })]);

      const results = await provider.fetchBatch(['AAPL', 'GOOG']);

      expect(results[0]).toMatchObject({ status: 'ok', symbol: 'AAPL' });
      expect(results[1]).toEqual({
        status: 'error',
        symbol: 'GOOG',
        error: { code: 'UPSTREAM_FAILED', message: 'no quote for GOOG' },
      });
    });

    test('quote with missing regularMarketPrice is treated as an error for that symbol', async () => {
      fetchBatch.mockResolvedValue([
        makeQuote({ symbol: 'AAPL', regularMarketPrice: null }),
      ]);

      const [result] = await provider.fetchBatch(['AAPL']);
      expect(result).toEqual({
        status: 'error',
        symbol: 'AAPL',
        error: { code: 'UPSTREAM_FAILED', message: 'no quote for AAPL' },
      });
    });

    test('null or undefined entries in the response are ignored by the lookup', async () => {
      fetchBatch.mockResolvedValue([null, undefined, makeQuote({ symbol: 'AAPL' })]);

      const results = await provider.fetchBatch(['AAPL']);
      expect(results[0].status).toBe('ok');
    });
  });

  describe('fetchBatch — upstream throw', () => {
    test('upstream error produces one error result per requested symbol with UPSTREAM_FAILED', async () => {
      fetchBatch.mockRejectedValue(new Error('yahoo exploded'));

      const results = await provider.fetchBatch(['AAPL', 'GOOG', 'TSLA']);

      expect(results).toHaveLength(3);
      for (const r of results) {
        expect(r.status).toBe('error');
        expect(r.error.code).toBe('UPSTREAM_FAILED');
        expect(r.error.message).toBe('yahoo exploded');
      }
      expect(results.map((r) => r.symbol)).toEqual(['AAPL', 'GOOG', 'TSLA']);
    });

    test('does not re-throw — the provider promise always resolves', async () => {
      fetchBatch.mockRejectedValue(new Error('network down'));

      await expect(provider.fetchBatch(['AAPL'])).resolves.toBeDefined();
    });
  });
});
