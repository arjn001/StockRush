/**
 * Realtime price stream service — the fetch → diff → cache → broadcast
 * pipeline. Owns change detection and per-symbol sequencing on every tick,
 * plus the in-flight dedup used by the cold-subscribe path so a hot symbol
 * can't trigger duplicate upstream fetches from overlapping subscribes.
 */

// The cache here is a diff baseline, not a durable store. It just needs to
// outlive several tick cycles so cold subscribers can read a recent value
// without forcing another upstream fetch.
const CACHE_TTL_SECONDS = 300;

function createPriceStreamService({ providers, registry, cache, broadcast }) {
  // "mkt:sym" → in-flight fetchSingleAndCache promise. Shared between
  // concurrent callers so a thundering herd of simultaneous subscribes for
  // the same symbol collapses to one upstream request.
  const inFlight = new Map();

  // "mkt:sym" → last assigned sequence. Monotonic per-symbol so clients can
  // drop out-of-order updates after a reconnect.
  const sequences = new Map();

  function cacheKey(marketType, symbol) {
    return `realtime:price:${marketType}:${symbol}`;
  }

  function nextSequence(key) {
    const next = (sequences.get(key) || 0) + 1;
    sequences.set(key, next);
    return next;
  }

  // Diff on the (price, change_24h, volume_24h) tuple rather than price
  // alone — during quiet markets price can stay flat while the 24h change
  // percentage drifts as the sliding window advances, and subscribers
  // still care about that delta.
  function hasChanged(prev, next) {
    if (!prev) return true;
    return (
      prev.price !== next.price ||
      prev.change_24h !== next.change_24h ||
      prev.volume_24h !== next.volume_24h
    );
  }

  async function persistAndBroadcast(marketType, symbol, data) {
    const ck = cacheKey(marketType, symbol);
    const prev = await cache.get(ck);

    if (!hasChanged(prev, data)) {
      // No delta worth emitting. Return the already-sequenced cached value
      // so fetchSingleAndCache can still hand a canonical snapshot back to
      // a brand-new subscriber.
      return prev;
    }

    const payload = {
      ...data,
      sequence: nextSequence(`${marketType}:${symbol}`),
    };
    await cache.set(ck, payload, CACHE_TTL_SECONDS);
    broadcast.broadcast(marketType, symbol, payload);
    return payload;
  }

  function emitUpstreamError(marketType, symbol, error) {
    // broadcastChannel expects the full PriceErrorPayload (marketType +
    // symbol + code + message), not just the provider's inner error shape.
    broadcast.broadcastError(marketType, symbol, {
      marketType,
      symbol,
      code: error.code,
      message: error.message,
    });
  }

  async function tick(marketType) {
    const provider = providers.getProvider(marketType);
    if (!provider) return;

    const entries = registry.listActiveByMarket(marketType);
    if (entries.length === 0) return;

    const symbols = entries.map((e) => e.symbol);
    const results = await provider.fetchBatch(symbols);

    for (const result of results) {
      if (result.status === 'ok') {
        // eslint-disable-next-line no-await-in-loop
        await persistAndBroadcast(marketType, result.symbol, result.data);
      } else {
        emitUpstreamError(marketType, result.symbol, result.error);
      }
    }
  }

  async function runFetch(marketType, symbol) {
    const provider = providers.getProvider(marketType);
    if (!provider) {
      return {
        status: 'error',
        symbol,
        error: {
          code: 'UNKNOWN_MARKET',
          message: `no provider for marketType "${marketType}"`,
        },
      };
    }

    const [result] = await provider.fetchBatch([symbol]);
    if (result.status === 'ok') {
      const payload = await persistAndBroadcast(marketType, symbol, result.data);
      return { status: 'ok', symbol, data: payload };
    }
    return result;
  }

  function fetchSingleAndCache(marketType, symbol) {
    const key = `${marketType}:${symbol}`;
    const existing = inFlight.get(key);
    if (existing) return existing;

    // Order matters: start the work, register it, THEN attach cleanup as a
    // finally-chain. Attaching cleanup via .finally() schedules the delete
    // as a microtask that runs after inFlight.set, even when runFetch
    // resolves synchronously (e.g. the UNKNOWN_MARKET path). An inline
    // try/finally inside runFetch would delete the key before it was set.
    const work = runFetch(marketType, symbol);
    inFlight.set(key, work);
    return work.finally(() => {
      inFlight.delete(key);
    });
  }

  return {
    tick,
    fetchSingleAndCache,
  };
}

module.exports = { createPriceStreamService };
