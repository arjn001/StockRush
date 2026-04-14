const { createSocketServer } = require('../../src/realtime/socketServer');
const {
  createSubscriptionRegistry,
} = require('../../src/realtime/subscriptionRegistry');
const { EVENTS } = require('../../src/realtime/events');

// Fake io captures the 'connection' handler so tests can simulate a
// brand-new socket landing on the server on demand.
function createFakeIo() {
  let connectionHandler = null;
  return {
    on(event, handler) {
      if (event === 'connection') connectionHandler = handler;
    },
    use() {},
    simulateConnect(socket) {
      if (connectionHandler) connectionHandler(socket);
    },
  };
}

// Fake socket mirrors the surface of socket.io's Socket that socketServer
// actually touches: on / emit / join / leave / data. Tests fire events via
// trigger() and inspect recorded joined rooms and emitted events.
function createFakeSocket() {
  const handlers = new Map();
  const joined = new Set();
  const leftRooms = [];
  const emitted = [];
  return {
    data: {},
    on(event, handler) {
      handlers.set(event, handler);
    },
    emit(event, payload) {
      emitted.push({ event, payload });
    },
    join(room) {
      joined.add(room);
    },
    leave(room) {
      leftRooms.push(room);
      joined.delete(room);
    },
    // Returns whatever the stored handler returns — for async handlers
    // that's a Promise the test can await.
    trigger(event, ...args) {
      const handler = handlers.get(event);
      if (handler) return handler(...args);
      return undefined;
    },
    joined,
    leftRooms,
    emitted,
  };
}

function createMockBroadcast() {
  return {
    roomName: jest.fn((mt, sym) => `quote:${mt}:${sym}`),
    broadcast: jest.fn(),
    broadcastError: jest.fn(),
    sendSnapshot: jest.fn(),
    sendError: jest.fn(),
  };
}

function okResult(symbol, overrides = {}) {
  return {
    status: 'ok',
    symbol,
    data: {
      marketType: 'stock',
      symbol,
      name: symbol,
      price: 150,
      change_24h: 1.2,
      volume_24h: 1_000_000,
      last_updated: '2026-04-14T00:00:00Z',
      source: 'yahoo',
      sequence: 1,
      ...overrides,
    },
  };
}

describe('socketServer', () => {
  let io;
  let registry;
  let broadcast;
  let streamService;

  beforeEach(() => {
    io = createFakeIo();
    registry = createSubscriptionRegistry();
    broadcast = createMockBroadcast();
    streamService = {
      fetchSingleAndCache: jest.fn().mockResolvedValue(okResult('AAPL')),
    };
  });

  describe('connection init', () => {
    test('seeds per-socket state on connection', () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      expect(socket.data.subscriptions).toBeInstanceOf(Map);
      expect(socket.data.subscriptions.size).toBe(0);
      expect(socket.data.subscribeCount).toBe(0);
      expect(typeof socket.data.subscribeWindowStart).toBe('number');
    });
  });

  describe('subscribe — happy path', () => {
    test('valid stock subscribe joins the room and emits snapshot', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });

      expect(registry.isActive('stock', 'AAPL')).toBe(true);
      expect(socket.joined.has('quote:stock:AAPL')).toBe(true);
      expect(socket.data.subscriptions.has('stock:AAPL')).toBe(true);
      expect(streamService.fetchSingleAndCache).toHaveBeenCalledWith(
        'stock',
        'AAPL'
      );
      expect(broadcast.sendSnapshot).toHaveBeenCalledTimes(1);
      expect(broadcast.sendSnapshot).toHaveBeenCalledWith(
        socket,
        'stock',
        'AAPL',
        expect.objectContaining({ symbol: 'AAPL', price: 150 })
      );
    });

    test('crypto symbol is lowercased to the coin id before the registry is touched', async () => {
      streamService.fetchSingleAndCache.mockResolvedValue({
        status: 'ok',
        symbol: 'bitcoin',
        data: { symbol: 'bitcoin', price: 100000, sequence: 1 },
      });
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'crypto',
        symbol: 'BITCOIN',
      });

      expect(streamService.fetchSingleAndCache).toHaveBeenCalledWith(
        'crypto',
        'bitcoin'
      );
      expect(registry.isActive('crypto', 'bitcoin')).toBe(true);
      expect(registry.isActive('crypto', 'BITCOIN')).toBe(false);
      expect(socket.joined.has('quote:crypto:bitcoin')).toBe(true);
    });
  });

  describe('subscribe — validation', () => {
    test('null payload emits INVALID_SYMBOL', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, null);

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({ code: 'INVALID_SYMBOL' })
      );
      expect(registry.size()).toBe(0);
      expect(streamService.fetchSingleAndCache).not.toHaveBeenCalled();
    });

    test('unknown marketType is rejected with INVALID_SYMBOL', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'forex',
        symbol: 'EURUSD',
      });

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({
          code: 'INVALID_SYMBOL',
          marketType: 'forex',
        })
      );
      expect(registry.size()).toBe(0);
      expect(streamService.fetchSingleAndCache).not.toHaveBeenCalled();
    });

    test('malformed stock ticker is rejected', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'aapl!',
      });

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({ code: 'INVALID_SYMBOL' })
      );
      expect(registry.size()).toBe(0);
    });

    test('malformed crypto id is rejected even after lowercasing', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'crypto',
        symbol: 'bad id',
      });

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({ code: 'INVALID_SYMBOL' })
      );
      expect(registry.size()).toBe(0);
    });
  });

  describe('subscribe — duplicate', () => {
    test('second subscribe to the same key is a no-op', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });
      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });

      // Only one fetch and one snapshot send — the second subscribe
      // short-circuited before either.
      expect(streamService.fetchSingleAndCache).toHaveBeenCalledTimes(1);
      expect(broadcast.sendSnapshot).toHaveBeenCalledTimes(1);

      // Registry refcount is 1, not 2 — disconnect cleanup would
      // otherwise leave a stale entry behind.
      expect(registry.listActiveByMarket('stock')).toEqual([
        { symbol: 'AAPL', refCount: 1 },
      ]);
    });
  });

  describe('subscribe — cap', () => {
    test('subscribes beyond the cap emit SUBSCRIPTION_LIMIT and do not commit', async () => {
      streamService.fetchSingleAndCache
        .mockResolvedValueOnce(okResult('A'))
        .mockResolvedValueOnce(okResult('B'));

      createSocketServer({
        io,
        registry,
        broadcast,
        streamService,
        maxSubscriptionsPerSocket: 2,
      });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'A' });
      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'B' });
      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'C' });

      expect(broadcast.sendSnapshot).toHaveBeenCalledTimes(2);
      expect(streamService.fetchSingleAndCache).toHaveBeenCalledTimes(2);
      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({
          code: 'SUBSCRIPTION_LIMIT',
          symbol: 'C',
        })
      );
      expect(registry.isActive('stock', 'C')).toBe(false);
      expect(socket.data.subscriptions.has('stock:C')).toBe(false);
    });
  });

  describe('subscribe — snapshot error', () => {
    test('error result is forwarded but the subscription stays alive', async () => {
      streamService.fetchSingleAndCache.mockResolvedValue({
        status: 'error',
        symbol: 'AAPL',
        error: { code: 'UPSTREAM_FAILED', message: 'yahoo timeout' },
      });
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({
          marketType: 'stock',
          symbol: 'AAPL',
          code: 'UPSTREAM_FAILED',
          message: 'yahoo timeout',
        })
      );
      // Subscription committed so the next orchestrator tick can retry.
      expect(registry.isActive('stock', 'AAPL')).toBe(true);
      expect(socket.joined.has('quote:stock:AAPL')).toBe(true);
      expect(socket.data.subscriptions.has('stock:AAPL')).toBe(true);
    });
  });

  describe('unsubscribe', () => {
    test('removes the subscription from the registry and leaves the room', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });
      socket.trigger(EVENTS.UNSUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });

      expect(registry.isActive('stock', 'AAPL')).toBe(false);
      expect(socket.leftRooms).toContain('quote:stock:AAPL');
      expect(socket.data.subscriptions.has('stock:AAPL')).toBe(false);
    });

    test('unsubscribing a key that was never subscribed is a no-op', () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      expect(() =>
        socket.trigger(EVENTS.UNSUBSCRIBE, {
          marketType: 'stock',
          symbol: 'AAPL',
        })
      ).not.toThrow();
      // The registry must not underflow into negative refcount state.
      expect(registry.size()).toBe(0);
    });

    test('re-subscribing after unsubscribe works and re-fetches', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });
      socket.trigger(EVENTS.UNSUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });
      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'stock',
        symbol: 'AAPL',
      });

      expect(registry.isActive('stock', 'AAPL')).toBe(true);
      expect(streamService.fetchSingleAndCache).toHaveBeenCalledTimes(2);
    });
  });

  describe('disconnect', () => {
    test('drains all of the socket\'s active subscriptions from the registry', async () => {
      streamService.fetchSingleAndCache
        .mockResolvedValueOnce(okResult('A'))
        .mockResolvedValueOnce(okResult('B'))
        .mockResolvedValueOnce({
          status: 'ok',
          symbol: 'bitcoin',
          data: { symbol: 'bitcoin', price: 100000, sequence: 1 },
        });
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'A' });
      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'B' });
      await socket.trigger(EVENTS.SUBSCRIBE, {
        marketType: 'crypto',
        symbol: 'bitcoin',
      });

      expect(registry.size()).toBe(3);

      socket.trigger('disconnect');

      expect(registry.size()).toBe(0);
      expect(socket.data.subscriptions.size).toBe(0);
    });

    test('disconnect with no active subscriptions is a safe no-op', () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      expect(() => socket.trigger('disconnect')).not.toThrow();
    });

    test('two sockets subscribing to the same symbol — one disconnect keeps the other alive', async () => {
      createSocketServer({ io, registry, broadcast, streamService });
      const s1 = createFakeSocket();
      const s2 = createFakeSocket();
      io.simulateConnect(s1);
      io.simulateConnect(s2);

      await s1.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'AAPL' });
      await s2.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'AAPL' });

      expect(registry.listActiveByMarket('stock')).toEqual([
        { symbol: 'AAPL', refCount: 2 },
      ]);

      s1.trigger('disconnect');

      expect(registry.listActiveByMarket('stock')).toEqual([
        { symbol: 'AAPL', refCount: 1 },
      ]);
    });
  });

  describe('rate limiting', () => {
    test('subscribes beyond the rate limit emit RATE_LIMITED', async () => {
      streamService.fetchSingleAndCache
        .mockResolvedValueOnce(okResult('A'))
        .mockResolvedValueOnce(okResult('B'));
      createSocketServer({
        io,
        registry,
        broadcast,
        streamService,
        subscribeRateLimit: 2,
        rateLimitWindowMs: 60_000,
      });
      const socket = createFakeSocket();
      io.simulateConnect(socket);

      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'A' });
      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'B' });
      await socket.trigger(EVENTS.SUBSCRIBE, { marketType: 'stock', symbol: 'C' });

      expect(broadcast.sendError).toHaveBeenCalledWith(
        socket,
        expect.objectContaining({ code: 'RATE_LIMITED' })
      );
      expect(registry.isActive('stock', 'C')).toBe(false);
    });

    test('rate limit window resets after rateLimitWindowMs elapses', async () => {
      const nowSpy = jest.spyOn(Date, 'now');
      nowSpy.mockReturnValue(0);
      try {
        streamService.fetchSingleAndCache
          .mockResolvedValueOnce(okResult('A'))
          .mockResolvedValueOnce(okResult('B'));
        createSocketServer({
          io,
          registry,
          broadcast,
          streamService,
          subscribeRateLimit: 1,
          rateLimitWindowMs: 60_000,
        });
        const socket = createFakeSocket();
        io.simulateConnect(socket);

        await socket.trigger(EVENTS.SUBSCRIBE, {
          marketType: 'stock',
          symbol: 'A',
        });
        // Second call inside the window is rate limited.
        await socket.trigger(EVENTS.SUBSCRIBE, {
          marketType: 'stock',
          symbol: 'B',
        });
        expect(broadcast.sendError).toHaveBeenLastCalledWith(
          socket,
          expect.objectContaining({ code: 'RATE_LIMITED' })
        );

        // Advance past the window and try again.
        nowSpy.mockReturnValue(60_001);
        broadcast.sendError.mockClear();

        await socket.trigger(EVENTS.SUBSCRIBE, {
          marketType: 'stock',
          symbol: 'B',
        });
        expect(broadcast.sendError).not.toHaveBeenCalled();
        expect(registry.isActive('stock', 'B')).toBe(true);
      } finally {
        nowSpy.mockRestore();
      }
    });
  });
});
