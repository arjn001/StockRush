/**
 * Ref-counted in-memory subscription registry.
 *
 * SRP: tracks which (marketType, symbol) pairs currently have at least one
 * active subscriber. Knows nothing about Socket.IO, Redis, or providers.
 */

function createSubscriptionRegistry() {
  // Key format: `${marketType}:${symbol}`. Never exposed to callers —
  // all public methods take (marketType, symbol) as separate args.
  const entries = new Map();

  const keyOf = (marketType, symbol) => `${marketType}:${symbol}`;

  function add(marketType, symbol) {
    const key = keyOf(marketType, symbol);
    const existing = entries.get(key);
    if (existing) {
      existing.refCount += 1;
      return existing.refCount;
    }
    entries.set(key, { marketType, symbol, refCount: 1 });
    return 1;
  }

  function remove(marketType, symbol) {
    const key = keyOf(marketType, symbol);
    const existing = entries.get(key);
    if (!existing) return 0;
    existing.refCount -= 1;
    // Delete — not zero — so the map does not grow unbounded as symbols
    // churn through the subscribe/unsubscribe lifecycle.
    if (existing.refCount <= 0) {
      entries.delete(key);
      return 0;
    }
    return existing.refCount;
  }

  function isActive(marketType, symbol) {
    return entries.has(keyOf(marketType, symbol));
  }

  // Returns a snapshot copy so callers cannot mutate internal state.
  function listActive() {
    return Array.from(entries.values()).map((e) => ({ ...e }));
  }

  function listActiveByMarket(marketType) {
    const result = [];
    for (const entry of entries.values()) {
      if (entry.marketType === marketType) {
        result.push({ symbol: entry.symbol, refCount: entry.refCount });
      }
    }
    return result;
  }

  function size() {
    return entries.size;
  }

  return {
    add,
    remove,
    isActive,
    listActive,
    listActiveByMarket,
    size,
  };
}

module.exports = { createSubscriptionRegistry };
