const { createProviderRegistry } = require('../../../src/realtime/providers');

// Minimal provider stub — the registry only looks at `marketType`, so
// fetchBatch is a no-op jest fn that lets us prove identity via toBe().
function makeProvider(marketType) {
  return { marketType, fetchBatch: jest.fn() };
}

describe('providerRegistry', () => {
  describe('construction', () => {
    test('empty providers list yields no registered market types', () => {
      const registry = createProviderRegistry({ providers: [] });
      expect(registry.listMarketTypes()).toEqual([]);
    });

    test('no argument at all defaults to an empty registry', () => {
      const registry = createProviderRegistry();
      expect(registry.listMarketTypes()).toEqual([]);
    });

    test('null and undefined entries are silently skipped', () => {
      const stock = makeProvider('stock');
      const registry = createProviderRegistry({
        providers: [null, undefined, stock],
      });
      expect(registry.listMarketTypes()).toEqual(['stock']);
    });

    test('entries without a marketType are silently skipped', () => {
      const stock = makeProvider('stock');
      const registry = createProviderRegistry({
        providers: [{ fetchBatch: jest.fn() }, stock],
      });
      expect(registry.listMarketTypes()).toEqual(['stock']);
    });

    test('duplicate marketType throws so bootstrap misconfig fails loudly', () => {
      const a = makeProvider('stock');
      const b = makeProvider('stock');
      expect(() =>
        createProviderRegistry({ providers: [a, b] })
      ).toThrow(/duplicate provider for marketType "stock"/);
    });
  });

  describe('getProvider', () => {
    test('returns the provider matching the requested marketType', () => {
      const stock = makeProvider('stock');
      const crypto = makeProvider('crypto');
      const registry = createProviderRegistry({
        providers: [stock, crypto],
      });

      expect(registry.getProvider('stock')).toBe(stock);
      expect(registry.getProvider('crypto')).toBe(crypto);
    });

    test('returns null when the marketType is not registered', () => {
      const registry = createProviderRegistry({
        providers: [makeProvider('stock')],
      });
      expect(registry.getProvider('forex')).toBeNull();
    });

    test('lookup is case-sensitive — "STOCK" is not the same as "stock"', () => {
      const registry = createProviderRegistry({
        providers: [makeProvider('stock')],
      });
      expect(registry.getProvider('STOCK')).toBeNull();
      expect(registry.getProvider('Stock')).toBeNull();
    });
  });

  describe('listMarketTypes', () => {
    test('returns every registered marketType in insertion order', () => {
      const registry = createProviderRegistry({
        providers: [makeProvider('stock'), makeProvider('crypto')],
      });
      expect(registry.listMarketTypes()).toEqual(['stock', 'crypto']);
    });

    test('each call returns a fresh array — mutating it does not leak into the registry', () => {
      const registry = createProviderRegistry({
        providers: [makeProvider('stock')],
      });
      const firstCall = registry.listMarketTypes();
      firstCall.push('tampered');
      expect(registry.listMarketTypes()).toEqual(['stock']);
    });
  });
});
