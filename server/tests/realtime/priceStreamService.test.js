const { createPriceStreamService } = require('../../src/realtime/priceStreamService');

// Normalized PriceUpdate shape — only the fields the service reads. The
// `sequence` field is intentionally absent from these helpers because the
// service assigns it; tests that need a cached (already-sequenced) value
// attach it explicitly via spread.
function makePriceUpdate(overrides = {}) {
  return {
    marketType: 'stock',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 150.25,
    change_24h: 1.23,
    volume_24h: 55_000_000,
    last_updated: '2026-04-14T12:00:00.000Z',
    source: 'yahoo',
    ...overrides,
  };
}

function makeOkResult(symbol, dataOverrides = {}) {
  return {
    status: 'ok',
    symbol,
    data: makePriceUpdate({ symbol, ...dataOverrides }),
  };
}

function makeErrResult(symbol, code = 'UPSTREAM_FAILED', message = 'boom') {
  return { status: 'error', symbol, error: { code, message } };
}

// Shape returned by subscriptionRegistry.listActiveByMarket — the service
// should extract the `.symbol` field, not pass the entries through raw.
function makeEntry(symbol, refCount = 1) {
  return { symbol, refCount };
}

describe('priceStreamService', () => {
  let stockProvider;
  let providers;
  let registry;
  let cache;
  let broadcast;
  let service;

  beforeEach(() => {
    stockProvider = { marketType: 'stock', fetchBatch: jest.fn() };
    providers = {
      getProvider: jest.fn((mt) => (mt === 'stock' ? stockProvider : null)),
    };
    registry = { listActiveByMarket: jest.fn().mockReturnValue([]) };
    cache = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
    };
    broadcast = {
      broadcast: jest.fn(),
      broadcastError: jest.fn(),
    };
    service = createPriceStreamService({
      providers,
      registry,
      cache,
      broadcast,
    });
  });

  describe('tick — control flow', () => {
    test('returns early when no provider is registered for the marketType', async () => {
      await service.tick('forex');
      expect(registry.listActiveByMarket).not.toHaveBeenCalled();
      expect(broadcast.broadcast).not.toHaveBeenCalled();
    });

    test('returns early when the registry has no active symbols for the market', async () => {
      registry.listActiveByMarket.mockReturnValue([]);
      await service.tick('stock');
      expect(stockProvider.fetchBatch).not.toHaveBeenCalled();
      expect(broadcast.broadcast).not.toHaveBeenCalled();
    });

    test('scopes the registry query to the marketType being ticked', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([makeOkResult('AAPL')]);
      await service.tick('stock');
      expect(registry.listActiveByMarket).toHaveBeenCalledWith('stock');
    });

    test('passes the extracted symbol list to the provider, not the raw registry entries', async () => {
      registry.listActiveByMarket.mockReturnValue([
        makeEntry('AAPL', 3),
        makeEntry('GOOG', 1),
      ]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL'),
        makeOkResult('GOOG'),
      ]);
      await service.tick('stock');
      expect(stockProvider.fetchBatch).toHaveBeenCalledWith(['AAPL', 'GOOG']);
    });
  });

  describe('tick — diff and broadcast', () => {
    test('broadcasts every symbol when the cache is empty (fresh start)', async () => {
      registry.listActiveByMarket.mockReturnValue([
        makeEntry('AAPL'),
        makeEntry('GOOG'),
      ]);
      cache.get.mockResolvedValue(null);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150 }),
        makeOkResult('GOOG', { price: 140 }),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledTimes(2);
      expect(cache.set).toHaveBeenCalledTimes(2);
    });

    test('does not broadcast when (price, change_24h, volume_24h) are all unchanged', async () => {
      cache.get.mockResolvedValue({
        ...makePriceUpdate({
          price: 150,
          change_24h: 1.23,
          volume_24h: 55_000_000,
        }),
        sequence: 3,
      });
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', {
          price: 150,
          change_24h: 1.23,
          volume_24h: 55_000_000,
        }),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).not.toHaveBeenCalled();
      expect(cache.set).not.toHaveBeenCalled();
    });

    test('broadcasts when price changes', async () => {
      cache.get.mockResolvedValue({
        ...makePriceUpdate({ price: 150 }),
        sequence: 1,
      });
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 151 }),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({ price: 151 })
      );
    });

    test('broadcasts when only change_24h drifts (flat-price edge case)', async () => {
      cache.get.mockResolvedValue({
        ...makePriceUpdate({ price: 150, change_24h: 1.23 }),
        sequence: 1,
      });
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150, change_24h: 1.45 }),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({ change_24h: 1.45 })
      );
    });

    test('broadcasts when only volume_24h changes', async () => {
      cache.get.mockResolvedValue({
        ...makePriceUpdate({ volume_24h: 55_000_000 }),
        sequence: 1,
      });
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { volume_24h: 60_000_000 }),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({ volume_24h: 60_000_000 })
      );
    });

    test('in a mixed batch, only the changed symbol broadcasts', async () => {
      cache.get.mockImplementation((key) => {
        if (key.endsWith(':AAPL')) {
          return Promise.resolve({
            ...makePriceUpdate({ price: 150 }),
            sequence: 1,
          });
        }
        if (key.endsWith(':GOOG')) {
          return Promise.resolve({
            ...makePriceUpdate({ price: 140 }),
            sequence: 1,
          });
        }
        return Promise.resolve(null);
      });
      registry.listActiveByMarket.mockReturnValue([
        makeEntry('AAPL'),
        makeEntry('GOOG'),
      ]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 151 }), // changed
        makeOkResult('GOOG', { price: 140 }), // unchanged
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledTimes(1);
      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({ price: 151 })
      );
    });

    test('cache is written with the realtime:price namespace and a sequenced payload', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150 }),
      ]);

      await service.tick('stock');

      expect(cache.set).toHaveBeenCalledWith(
        'realtime:price:stock:AAPL',
        expect.objectContaining({ price: 150, sequence: 1 }),
        expect.any(Number)
      );
    });

    test('cache TTL outlives multiple tick cycles (≥ 60 seconds)', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([makeOkResult('AAPL')]);

      await service.tick('stock');

      const ttl = cache.set.mock.calls[0][2];
      expect(ttl).toBeGreaterThanOrEqual(60);
    });
  });

  describe('tick — upstream errors', () => {
    test('per-symbol error results trigger broadcastError and skip the cache', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeErrResult('AAPL', 'UPSTREAM_FAILED', 'no quote'),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcastError).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({
          marketType: 'stock',
          symbol: 'AAPL',
          code: 'UPSTREAM_FAILED',
          message: 'no quote',
        })
      );
      expect(cache.set).not.toHaveBeenCalled();
      expect(broadcast.broadcast).not.toHaveBeenCalled();
    });

    test('broadcastError carries the full PriceErrorPayload shape', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeErrResult('AAPL', 'RATE_LIMITED_UPSTREAM', 'coingecko 429'),
      ]);

      await service.tick('stock');

      const [, , payload] = broadcast.broadcastError.mock.calls[0];
      expect(payload).toEqual({
        marketType: 'stock',
        symbol: 'AAPL',
        code: 'RATE_LIMITED_UPSTREAM',
        message: 'coingecko 429',
      });
    });

    test('in a mixed batch, ok and error results are processed independently', async () => {
      registry.listActiveByMarket.mockReturnValue([
        makeEntry('AAPL'),
        makeEntry('GOOG'),
      ]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL'),
        makeErrResult('GOOG'),
      ]);

      await service.tick('stock');

      expect(broadcast.broadcast).toHaveBeenCalledTimes(1);
      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.anything()
      );
      expect(broadcast.broadcastError).toHaveBeenCalledTimes(1);
      expect(broadcast.broadcastError).toHaveBeenCalledWith(
        'stock',
        'GOOG',
        expect.anything()
      );
    });
  });

  describe('tick — sequence numbers', () => {
    test('sequences increment monotonically per symbol across successive ticks', async () => {
      registry.listActiveByMarket.mockReturnValue([makeEntry('AAPL')]);

      cache.get.mockResolvedValueOnce(null);
      stockProvider.fetchBatch.mockResolvedValueOnce([
        makeOkResult('AAPL', { price: 150 }),
      ]);
      await service.tick('stock');

      cache.get.mockResolvedValueOnce({
        ...makePriceUpdate({ price: 150 }),
        sequence: 1,
      });
      stockProvider.fetchBatch.mockResolvedValueOnce([
        makeOkResult('AAPL', { price: 151 }),
      ]);
      await service.tick('stock');

      cache.get.mockResolvedValueOnce({
        ...makePriceUpdate({ price: 151 }),
        sequence: 2,
      });
      stockProvider.fetchBatch.mockResolvedValueOnce([
        makeOkResult('AAPL', { price: 152 }),
      ]);
      await service.tick('stock');

      const sequences = broadcast.broadcast.mock.calls.map(
        (call) => call[2].sequence
      );
      expect(sequences).toEqual([1, 2, 3]);
    });

    test('sequences are scoped per symbol — separate counters for AAPL and GOOG', async () => {
      registry.listActiveByMarket.mockReturnValue([
        makeEntry('AAPL'),
        makeEntry('GOOG'),
      ]);
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL'),
        makeOkResult('GOOG'),
      ]);

      await service.tick('stock');

      const aaplCall = broadcast.broadcast.mock.calls.find(
        (c) => c[1] === 'AAPL'
      );
      const googCall = broadcast.broadcast.mock.calls.find(
        (c) => c[1] === 'GOOG'
      );
      expect(aaplCall[2].sequence).toBe(1);
      expect(googCall[2].sequence).toBe(1);
    });
  });

  describe('fetchSingleAndCache — unknown market', () => {
    test('returns UNKNOWN_MARKET without calling any provider', async () => {
      const result = await service.fetchSingleAndCache('forex', 'EURUSD');
      expect(result).toEqual({
        status: 'error',
        symbol: 'EURUSD',
        error: expect.objectContaining({ code: 'UNKNOWN_MARKET' }),
      });
      expect(stockProvider.fetchBatch).not.toHaveBeenCalled();
    });
  });

  describe('fetchSingleAndCache — happy path', () => {
    test('fetches, caches, and returns the sequenced payload for a successful result', async () => {
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150 }),
      ]);

      const result = await service.fetchSingleAndCache('stock', 'AAPL');

      expect(result.status).toBe('ok');
      expect(result.symbol).toBe('AAPL');
      expect(result.data.price).toBe(150);
      expect(result.data.sequence).toBe(1);
      expect(cache.set).toHaveBeenCalledWith(
        'realtime:price:stock:AAPL',
        expect.objectContaining({ price: 150, sequence: 1 }),
        expect.any(Number)
      );
    });

    test('broadcasts to the room so existing subscribers also see the fresh value', async () => {
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150 }),
      ]);

      await service.fetchSingleAndCache('stock', 'AAPL');

      expect(broadcast.broadcast).toHaveBeenCalledWith(
        'stock',
        'AAPL',
        expect.objectContaining({ price: 150 })
      );
    });

    test('returns the cached (already-sequenced) payload when upstream reports no change', async () => {
      cache.get.mockResolvedValue({
        ...makePriceUpdate({ price: 150 }),
        sequence: 7,
      });
      stockProvider.fetchBatch.mockResolvedValue([
        makeOkResult('AAPL', { price: 150 }),
      ]);

      const result = await service.fetchSingleAndCache('stock', 'AAPL');

      expect(result.data.sequence).toBe(7);
      expect(broadcast.broadcast).not.toHaveBeenCalled();
    });
  });

  describe('fetchSingleAndCache — provider error', () => {
    test('returns the per-symbol error unchanged and does not touch the cache', async () => {
      stockProvider.fetchBatch.mockResolvedValue([
        makeErrResult('AAPL', 'UPSTREAM_FAILED', 'no quote'),
      ]);

      const result = await service.fetchSingleAndCache('stock', 'AAPL');

      expect(result).toEqual({
        status: 'error',
        symbol: 'AAPL',
        error: { code: 'UPSTREAM_FAILED', message: 'no quote' },
      });
      expect(cache.set).not.toHaveBeenCalled();
      expect(broadcast.broadcast).not.toHaveBeenCalled();
    });
  });

  describe('fetchSingleAndCache — in-flight dedup', () => {
    test('concurrent calls for the same symbol share a single upstream fetch', async () => {
      let resolveFetch;
      stockProvider.fetchBatch.mockReturnValue(
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
      );

      const p1 = service.fetchSingleAndCache('stock', 'AAPL');
      const p2 = service.fetchSingleAndCache('stock', 'AAPL');
      const p3 = service.fetchSingleAndCache('stock', 'AAPL');

      expect(stockProvider.fetchBatch).toHaveBeenCalledTimes(1);

      resolveFetch([makeOkResult('AAPL')]);
      const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
      expect(r1).toBe(r2);
      expect(r2).toBe(r3);
    });

    test('after an in-flight fetch resolves, a new call hits upstream again', async () => {
      stockProvider.fetchBatch.mockResolvedValue([makeOkResult('AAPL')]);
      await service.fetchSingleAndCache('stock', 'AAPL');
      await service.fetchSingleAndCache('stock', 'AAPL');
      expect(stockProvider.fetchBatch).toHaveBeenCalledTimes(2);
    });

    test('concurrent calls for different symbols are not deduped — each hits upstream', async () => {
      stockProvider.fetchBatch
        .mockResolvedValueOnce([makeOkResult('AAPL')])
        .mockResolvedValueOnce([makeOkResult('GOOG')]);

      const [r1, r2] = await Promise.all([
        service.fetchSingleAndCache('stock', 'AAPL'),
        service.fetchSingleAndCache('stock', 'GOOG'),
      ]);

      expect(stockProvider.fetchBatch).toHaveBeenCalledTimes(2);
      expect(r1.symbol).toBe('AAPL');
      expect(r2.symbol).toBe('GOOG');
    });

    test('after an upstream rejection, the in-flight entry is cleaned up so the next call retries', async () => {
      stockProvider.fetchBatch.mockRejectedValueOnce(new Error('network down'));
      await expect(
        service.fetchSingleAndCache('stock', 'AAPL')
      ).rejects.toThrow('network down');

      stockProvider.fetchBatch.mockResolvedValueOnce([makeOkResult('AAPL')]);
      const result = await service.fetchSingleAndCache('stock', 'AAPL');
      expect(result.status).toBe('ok');
      expect(stockProvider.fetchBatch).toHaveBeenCalledTimes(2);
    });

    test('unknown-market path cleans up inFlight even though runFetch returns synchronously', async () => {
      // First call synchronously resolves to UNKNOWN_MARKET. If the cleanup
      // ordering is wrong, the map still has a stale entry and the second
      // call would see it and return the stale result without hitting the
      // (now-registered) provider.
      const r1 = await service.fetchSingleAndCache('forex', 'EURUSD');
      expect(r1.error.code).toBe('UNKNOWN_MARKET');

      // Re-point providers so "forex" now resolves to the stock provider.
      // If cleanup worked, the second call runs fresh and succeeds.
      providers.getProvider.mockImplementation(() => stockProvider);
      stockProvider.fetchBatch.mockResolvedValue([makeOkResult('EURUSD')]);
      const r2 = await service.fetchSingleAndCache('forex', 'EURUSD');
      expect(r2.status).toBe('ok');
    });
  });
});
