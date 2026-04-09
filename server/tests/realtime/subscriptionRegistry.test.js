const { createSubscriptionRegistry } = require('../../src/realtime/subscriptionRegistry');

describe('subscriptionRegistry', () => {
  let registry;

  beforeEach(() => {
    registry = createSubscriptionRegistry();
  });

  describe('add', () => {
    test('first add returns refCount 1 and marks the entry active', () => {
      expect(registry.add('stock', 'AAPL')).toBe(1);
      expect(registry.isActive('stock', 'AAPL')).toBe(true);
      expect(registry.size()).toBe(1);
    });

    test('repeated add for the same key increments refCount without duplicating', () => {
      registry.add('stock', 'AAPL');
      expect(registry.add('stock', 'AAPL')).toBe(2);
      expect(registry.add('stock', 'AAPL')).toBe(3);
      expect(registry.size()).toBe(1);
    });

    test('same symbol under different market types produces distinct entries', () => {
      registry.add('stock', 'AAPL');
      registry.add('crypto', 'AAPL');
      expect(registry.size()).toBe(2);
      expect(registry.isActive('stock', 'AAPL')).toBe(true);
      expect(registry.isActive('crypto', 'AAPL')).toBe(true);
    });

    test('symbols are case-sensitive — AAPL and aapl are distinct entries', () => {
      registry.add('stock', 'AAPL');
      registry.add('stock', 'aapl');
      expect(registry.size()).toBe(2);
    });
  });

  describe('remove', () => {
    test('decrements refCount and returns the new count', () => {
      registry.add('stock', 'AAPL');
      registry.add('stock', 'AAPL');
      expect(registry.remove('stock', 'AAPL')).toBe(1);
      expect(registry.isActive('stock', 'AAPL')).toBe(true);
    });

    test('deletes the entry (not zeros it) when refCount reaches zero', () => {
      registry.add('stock', 'AAPL');
      expect(registry.remove('stock', 'AAPL')).toBe(0);
      expect(registry.isActive('stock', 'AAPL')).toBe(false);
      expect(registry.size()).toBe(0);
    });

    test('remove on an unknown key is a no-op and returns 0', () => {
      expect(registry.remove('stock', 'NOPE')).toBe(0);
      expect(registry.size()).toBe(0);
    });

    test('over-removing past zero never creates a negative refCount', () => {
      registry.add('stock', 'AAPL');
      registry.remove('stock', 'AAPL');
      // Second remove should not crash, go negative, or re-create the entry.
      expect(registry.remove('stock', 'AAPL')).toBe(0);
      expect(registry.isActive('stock', 'AAPL')).toBe(false);
      expect(registry.size()).toBe(0);
    });

    test('removing one of several refs leaves the entry active', () => {
      registry.add('stock', 'AAPL');
      registry.add('stock', 'AAPL');
      registry.add('stock', 'AAPL');
      expect(registry.remove('stock', 'AAPL')).toBe(2);
      expect(registry.isActive('stock', 'AAPL')).toBe(true);
    });
  });

  describe('listActive', () => {
    test('returns every entry with marketType, symbol, and refCount', () => {
      registry.add('stock', 'AAPL');
      registry.add('stock', 'AAPL');
      registry.add('crypto', 'bitcoin');

      const all = registry.listActive();
      expect(all).toHaveLength(2);
      expect(all).toEqual(
        expect.arrayContaining([
          { marketType: 'stock', symbol: 'AAPL', refCount: 2 },
          { marketType: 'crypto', symbol: 'bitcoin', refCount: 1 },
        ])
      );
    });

    test('returns a snapshot — mutating the result does not touch internal state', () => {
      registry.add('stock', 'AAPL');
      const snapshot = registry.listActive();
      snapshot.push({ marketType: 'stock', symbol: 'FAKE', refCount: 99 });
      snapshot[0].refCount = 999;

      expect(registry.isActive('stock', 'FAKE')).toBe(false);
      expect(registry.size()).toBe(1);
      // Fresh listing still reflects the true refCount.
      expect(registry.listActive()[0].refCount).toBe(1);
    });

    test('returns an empty array when the registry is empty', () => {
      expect(registry.listActive()).toEqual([]);
    });
  });

  describe('listActiveByMarket', () => {
    test('filters to a single market type and omits marketType from results', () => {
      registry.add('stock', 'AAPL');
      registry.add('stock', 'GOOG');
      registry.add('crypto', 'bitcoin');

      const stocks = registry.listActiveByMarket('stock');
      expect(stocks).toHaveLength(2);
      expect(stocks).toEqual(
        expect.arrayContaining([
          { symbol: 'AAPL', refCount: 1 },
          { symbol: 'GOOG', refCount: 1 },
        ])
      );

      const cryptos = registry.listActiveByMarket('crypto');
      expect(cryptos).toEqual([{ symbol: 'bitcoin', refCount: 1 }]);
    });

    test('returns an empty array for a market type with no active entries', () => {
      registry.add('stock', 'AAPL');
      expect(registry.listActiveByMarket('crypto')).toEqual([]);
    });
  });
});
