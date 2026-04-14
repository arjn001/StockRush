const {
  createPriceOrchestrator,
} = require('../../src/realtime/priceOrchestrator');

// Flush microtasks a few times so continuations after `await` have room
// to run. `await Promise.resolve()` yields once; three rounds cover any
// reasonable finally-block + then-chain we create in this suite.
async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('priceOrchestrator', () => {
  let streamService;
  let orchestrator;

  beforeEach(() => {
    jest.useFakeTimers();
    streamService = {
      tick: jest.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    if (orchestrator) {
      orchestrator.stop();
      orchestrator = null;
    }
    jest.useRealTimers();
  });

  describe('start — scheduling', () => {
    test('does not fire a tick before the interval elapses', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(14999);
      expect(streamService.tick).not.toHaveBeenCalled();
    });

    test('fires a stock tick exactly when the stock interval elapses', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledWith('stock');
      expect(streamService.tick).toHaveBeenCalledTimes(1);
    });

    test('schedules each market type on its own independent cadence', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000, crypto: 20000 },
      });
      orchestrator.start();

      // T=15s: stock fires for the first time, crypto has not yet.
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);
      expect(streamService.tick).toHaveBeenLastCalledWith('stock');

      // T=20s: crypto fires for the first time.
      await jest.advanceTimersByTimeAsync(5000);
      expect(streamService.tick).toHaveBeenCalledTimes(2);
      expect(streamService.tick).toHaveBeenLastCalledWith('crypto');

      // T=30s: stock fires the second time (crypto next at T=40s).
      await jest.advanceTimersByTimeAsync(10000);
      expect(streamService.tick).toHaveBeenCalledTimes(3);
      expect(streamService.tick).toHaveBeenLastCalledWith('stock');
    });

    test('fires ticks repeatedly across many intervals', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      await jest.advanceTimersByTimeAsync(15000);
      await jest.advanceTimersByTimeAsync(15000);

      expect(streamService.tick).toHaveBeenCalledTimes(3);
    });

    test('calling start twice does not double-schedule', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);
    });

    test('empty intervals object schedules nothing', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: {},
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(60000);
      expect(streamService.tick).not.toHaveBeenCalled();
    });
  });

  describe('inFlight guard', () => {
    test('skips scheduled ticks while the previous one is still in flight', async () => {
      let resolveTick;
      streamService.tick.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveTick = resolve;
          })
      );

      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      // First tick fires at T=15 and is pending.
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      // T=30 and T=45 — both skipped by the inFlight guard.
      await jest.advanceTimersByTimeAsync(15000);
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      // Release the first tick. Next interval should run normally.
      resolveTick();
      await flushMicrotasks();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(2);
    });

    test('inFlight is per-market — a stuck stock tick does not block crypto', async () => {
      streamService.tick.mockImplementation((marketType) => {
        if (marketType === 'stock') {
          // Stock stays pending forever so the inFlight flag for 'stock'
          // remains set.
          return new Promise(() => {});
        }
        return Promise.resolve();
      });

      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000, crypto: 20000 },
      });
      orchestrator.start();

      // T=15: stock fires, pending.
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledWith('stock');
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      // T=20: crypto fires, resolves immediately.
      await jest.advanceTimersByTimeAsync(5000);
      expect(streamService.tick).toHaveBeenCalledWith('crypto');
      expect(streamService.tick).toHaveBeenCalledTimes(2);

      // T=30 (stock skipped) and T=40 (crypto runs again).
      await jest.advanceTimersByTimeAsync(20000);
      expect(streamService.tick).toHaveBeenCalledTimes(3);
      expect(streamService.tick).toHaveBeenLastCalledWith('crypto');
    });

    test('flag is released after a successful tick so the next tick can run', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(2);
    });

    test('flag is released even when streamService.tick rejects', async () => {
      streamService.tick
        .mockRejectedValueOnce(new Error('unexpected'))
        .mockResolvedValue(undefined);

      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      // First tick throws — the catch block inside runTick must still run
      // the finally and clear inFlight.
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      // If the rejection had left the inFlight flag stuck, this tick
      // would be skipped and the count would stay at 1.
      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(2);
    });
  });

  describe('stop', () => {
    test('clears all scheduled intervals so no further ticks fire', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000, crypto: 20000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      orchestrator.stop();

      await jest.advanceTimersByTimeAsync(120000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);
    });

    test('stop before start is a safe no-op', () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      expect(() => orchestrator.stop()).not.toThrow();
    });

    test('start after stop resumes scheduling', async () => {
      orchestrator = createPriceOrchestrator({
        streamService,
        intervals: { stock: 15000 },
      });
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(1);

      orchestrator.stop();
      orchestrator.start();

      await jest.advanceTimersByTimeAsync(15000);
      expect(streamService.tick).toHaveBeenCalledTimes(2);
    });
  });
});
