/**
 * Realtime price provider for cryptocurrencies (CoinGecko).
 *
 * SRP: turn a batch of coin ids into normalized PriceUpdate results.
 * Also owns the exponential 429 backoff for CoinGecko's free-tier quota —
 * state is kept inside the provider so the orchestrator stays ignorant of
 * upstream-specific quirks.
 */

// Cap the skip window so a stuck provider recovers within ~8 ticks instead
// of growing the skip count unboundedly.
const MAX_SKIPS = 8;

function createCryptoProvider({ fetchBatch }) {
  let consecutive429s = 0;
  let skipsRemaining = 0;

  function rateLimitedAll(coinIds, message) {
    return coinIds.map((symbol) => ({
      status: 'error',
      symbol,
      error: { code: 'RATE_LIMITED_UPSTREAM', message },
    }));
  }

  function is429(err) {
    return !!(err && err.response && err.response.status === 429);
  }

  async function fetchBatchPrices(coinIds) {
    if (!coinIds || coinIds.length === 0) return [];

    // Backoff window: skip the upstream call and surface the backoff to
    // subscribers so the UI can show a stale-data hint instead of pretending
    // everything is fine.
    if (skipsRemaining > 0) {
      skipsRemaining -= 1;
      return rateLimitedAll(coinIds, 'coingecko rate limited (backoff)');
    }

    let raw;
    try {
      raw = await fetchBatch(coinIds);
    } catch (err) {
      if (is429(err)) {
        consecutive429s += 1;
        // 1 → 1 skip, 2 → 2, 3 → 4, 4+ → 8 (capped). skipsRemaining ticks
        // down to zero on subsequent calls before the upstream is tried again.
        skipsRemaining = Math.min(
          Math.pow(2, consecutive429s - 1),
          MAX_SKIPS
        );
        return rateLimitedAll(coinIds, err.message || 'coingecko 429');
      }
      return coinIds.map((symbol) => ({
        status: 'error',
        symbol,
        error: { code: 'UPSTREAM_FAILED', message: err.message },
      }));
    }

    // A successful response resets the 429 streak — even a partial response
    // proves the upstream is reachable again.
    consecutive429s = 0;

    const byId = new Map();
    for (const coin of raw || []) {
      if (coin && coin.id) {
        byId.set(coin.id, coin);
      }
    }

    return coinIds.map((coinId) => {
      const coin = byId.get(coinId);
      if (!coin || coin.current_price == null) {
        return {
          status: 'error',
          symbol: coinId,
          error: {
            code: 'UPSTREAM_FAILED',
            message: `no coin data for ${coinId}`,
          },
        };
      }
      return {
        status: 'ok',
        symbol: coinId,
        data: {
          marketType: 'crypto',
          symbol: coin.id,
          id: coin.id,
          name: coin.name,
          price: coin.current_price,
          change_24h: coin.price_change_percentage_24h,
          volume_24h: coin.total_volume,
          last_updated: coin.last_updated,
          source: 'coingecko',
        },
      };
    });
  }

  return {
    marketType: 'crypto',
    fetchBatch: fetchBatchPrices,
  };
}

module.exports = { createCryptoProvider };
