const { createCryptoProvider } = require('../../../src/realtime/providers/cryptoProvider');

// Raw coin shape returned by CoinGecko /coins/markets. Only the fields the
// normalizer reads are populated — anything else the upstream adds is
// intentionally ignored.
function makeCoin(overrides = {}) {
  return {
    id: 'bitcoin',
    symbol: 'btc',
    name: 'Bitcoin',
    current_price: 50_000,
    price_change_percentage_24h: 2.5,
    total_volume: 1_000_000_000,
    last_updated: '2026-04-09T12:00:00.000Z',
    ...overrides,
  };
}

function make429Error() {
  const err = new Error('Request failed with status code 429');
  err.response = { status: 429 };
  return err;
}

describe('cryptoProvider', () => {
  let fetchBatch;
  let provider;

  beforeEach(() => {
    fetchBatch = jest.fn();
    provider = createCryptoProvider({ fetchBatch });
  });

  describe('marketType', () => {
    test('is exposed as "crypto" so the provider registry can key on it', () => {
      expect(provider.marketType).toBe('crypto');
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
    test('single coin success returns one ok result with the normalized PriceUpdate shape', async () => {
      fetchBatch.mockResolvedValue([makeCoin()]);

      const results = await provider.fetchBatch(['bitcoin']);

      expect(fetchBatch).toHaveBeenCalledTimes(1);
      expect(fetchBatch).toHaveBeenCalledWith(['bitcoin']);
      expect(results).toEqual([
        {
          status: 'ok',
          symbol: 'bitcoin',
          data: {
            marketType: 'crypto',
            symbol: 'bitcoin',
            id: 'bitcoin',
            name: 'Bitcoin',
            price: 50_000,
            change_24h: 2.5,
            volume_24h: 1_000_000_000,
            last_updated: '2026-04-09T12:00:00.000Z',
            source: 'coingecko',
          },
        },
      ]);
    });

    test('multi-coin success returns one ok result per input in input order', async () => {
      fetchBatch.mockResolvedValue([
        makeCoin({ id: 'ethereum', name: 'Ethereum', current_price: 3_000 }),
        makeCoin({ id: 'bitcoin', current_price: 50_000 }),
      ]);

      const results = await provider.fetchBatch(['bitcoin', 'ethereum']);

      expect(results.map((r) => r.symbol)).toEqual(['bitcoin', 'ethereum']);
      expect(results.every((r) => r.status === 'ok')).toBe(true);
      expect(results[0].data.price).toBe(50_000);
      expect(results[1].data.price).toBe(3_000);
    });

    test('response order does not need to match input order — lookup is by coin id', async () => {
      fetchBatch.mockResolvedValue([
        makeCoin({ id: 'ethereum', current_price: 3_000 }),
        makeCoin({ id: 'bitcoin', current_price: 50_000 }),
      ]);

      const results = await provider.fetchBatch(['bitcoin', 'ethereum']);

      expect(results[0]).toMatchObject({ symbol: 'bitcoin', data: { price: 50_000 } });
      expect(results[1]).toMatchObject({ symbol: 'ethereum', data: { price: 3_000 } });
    });

    test('id is mirrored onto both symbol and id fields for frontend parity', async () => {
      fetchBatch.mockResolvedValue([makeCoin({ id: 'bitcoin' })]);

      const [result] = await provider.fetchBatch(['bitcoin']);

      expect(result.data.symbol).toBe('bitcoin');
      expect(result.data.id).toBe('bitcoin');
    });
  });

  describe('fetchBatch — per-coin failures', () => {
    test('coin missing from the response is marked UPSTREAM_FAILED without affecting siblings', async () => {
      fetchBatch.mockResolvedValue([makeCoin({ id: 'bitcoin' })]);

      const results = await provider.fetchBatch(['bitcoin', 'ethereum']);

      expect(results[0]).toMatchObject({ status: 'ok', symbol: 'bitcoin' });
      expect(results[1]).toEqual({
        status: 'error',
        symbol: 'ethereum',
        error: { code: 'UPSTREAM_FAILED', message: 'no coin data for ethereum' },
      });
    });

    test('coin with null current_price is treated as an error for that coin', async () => {
      fetchBatch.mockResolvedValue([makeCoin({ id: 'bitcoin', current_price: null })]);

      const [result] = await provider.fetchBatch(['bitcoin']);

      expect(result).toEqual({
        status: 'error',
        symbol: 'bitcoin',
        error: { code: 'UPSTREAM_FAILED', message: 'no coin data for bitcoin' },
      });
    });

    test('null or undefined entries in the response are ignored by the lookup', async () => {
      fetchBatch.mockResolvedValue([null, undefined, makeCoin({ id: 'bitcoin' })]);

      const results = await provider.fetchBatch(['bitcoin']);

      expect(results[0].status).toBe('ok');
    });
  });

  describe('fetchBatch — non-429 upstream throw', () => {
    test('all coins marked UPSTREAM_FAILED with the original error message', async () => {
      fetchBatch.mockRejectedValue(new Error('ENOTFOUND api.coingecko.com'));

      const results = await provider.fetchBatch(['bitcoin', 'ethereum']);

      expect(results).toHaveLength(2);
      for (const r of results) {
        expect(r.status).toBe('error');
        expect(r.error.code).toBe('UPSTREAM_FAILED');
        expect(r.error.message).toBe('ENOTFOUND api.coingecko.com');
      }
    });

    test('non-429 error does not start the backoff counter — next call hits upstream immediately', async () => {
      fetchBatch.mockRejectedValueOnce(new Error('some network error'));
      await provider.fetchBatch(['bitcoin']);

      fetchBatch.mockResolvedValueOnce([makeCoin({ id: 'bitcoin' })]);
      const results = await provider.fetchBatch(['bitcoin']);

      expect(fetchBatch).toHaveBeenCalledTimes(2);
      expect(results[0].status).toBe('ok');
    });
  });

  describe('fetchBatch — 429 rate limit backoff', () => {
    test('first 429 marks all coins RATE_LIMITED_UPSTREAM and enters backoff', async () => {
      fetchBatch.mockRejectedValueOnce(make429Error());

      const results = await provider.fetchBatch(['bitcoin', 'ethereum']);

      expect(fetchBatch).toHaveBeenCalledTimes(1);
      expect(results).toHaveLength(2);
      for (const r of results) {
        expect(r.status).toBe('error');
        expect(r.error.code).toBe('RATE_LIMITED_UPSTREAM');
      }
    });

    test('during backoff window, next call returns rate-limited without touching upstream', async () => {
      fetchBatch.mockRejectedValueOnce(make429Error());
      await provider.fetchBatch(['bitcoin']);

      fetchBatch.mockClear();
      const results = await provider.fetchBatch(['bitcoin']);

      expect(fetchBatch).not.toHaveBeenCalled();
      expect(results[0]).toMatchObject({
        status: 'error',
        symbol: 'bitcoin',
        error: { code: 'RATE_LIMITED_UPSTREAM' },
      });
    });

    test('skip window clears after the expected number of ticks and upstream is tried again', async () => {
      fetchBatch.mockRejectedValueOnce(make429Error());
      await provider.fetchBatch(['bitcoin']); // 1st 429 — skipsRemaining = 1
      await provider.fetchBatch(['bitcoin']); // consumes the 1 skip

      fetchBatch.mockClear();
      fetchBatch.mockResolvedValueOnce([makeCoin({ id: 'bitcoin' })]);
      const results = await provider.fetchBatch(['bitcoin']);

      expect(fetchBatch).toHaveBeenCalledTimes(1);
      expect(results[0].status).toBe('ok');
    });

    test('successful response resets the consecutive 429 counter to zero', async () => {
      // 1st 429 → consecutive=1, skip=1
      fetchBatch.mockRejectedValueOnce(make429Error());
      await provider.fetchBatch(['bitcoin']);
      // Consume the 1 skip
      await provider.fetchBatch(['bitcoin']);
      // Success → consecutive reset to 0
      fetchBatch.mockResolvedValueOnce([makeCoin({ id: 'bitcoin' })]);
      await provider.fetchBatch(['bitcoin']);

      // Next 429 should behave like a "1st" one (skip=1, not skip=2)
      fetchBatch.mockRejectedValueOnce(make429Error());
      await provider.fetchBatch(['bitcoin']);

      fetchBatch.mockClear();
      // One in-skip call consumes the entire window
      await provider.fetchBatch(['bitcoin']);
      expect(fetchBatch).not.toHaveBeenCalled();
      // Following call should hit upstream again
      fetchBatch.mockResolvedValueOnce([makeCoin({ id: 'bitcoin' })]);
      const results = await provider.fetchBatch(['bitcoin']);
      expect(fetchBatch).toHaveBeenCalledTimes(1);
      expect(results[0].status).toBe('ok');
    });

    test('exponential backoff: 1 → 2 → 4 → 8 skipped ticks, capped at 8', async () => {
      // Helper — trigger a single 429 and assert the full skip window is in effect.
      async function triggerAndConsumeSkips(expectedSkips) {
        fetchBatch.mockRejectedValueOnce(make429Error());
        await provider.fetchBatch(['bitcoin']); // enters backoff, sets skipsRemaining

        fetchBatch.mockClear();
        for (let i = 0; i < expectedSkips; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          await provider.fetchBatch(['bitcoin']);
        }
        // Every call during the skip window must bypass the upstream.
        expect(fetchBatch).not.toHaveBeenCalled();
      }

      await triggerAndConsumeSkips(1); // 1st 429 → 2^0 = 1
      await triggerAndConsumeSkips(2); // 2nd 429 → 2^1 = 2
      await triggerAndConsumeSkips(4); // 3rd 429 → 2^2 = 4
      await triggerAndConsumeSkips(8); // 4th 429 → 2^3 = 8
      await triggerAndConsumeSkips(8); // 5th 429 → min(2^4, 8) = 8 (capped)
    });
  });
});
