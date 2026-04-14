/**
 * Price orchestrator — the scheduler that drives priceStreamService.tick
 * on a per-market cadence. Owns the setInterval handles and the per-market
 * inFlight guard that prevents overlapping ticks from piling up when an
 * upstream fetch runs slower than its interval.
 */

function createPriceOrchestrator({ streamService, intervals }) {
  // marketType → setInterval handle
  const timers = new Map();

  // marketType → boolean. True while a tick for that market is still in
  // flight; the next scheduled tick for the same market is skipped rather
  // than queued so a stuck upstream can't produce an unbounded backlog.
  const inFlight = new Map();

  async function runTick(marketType) {
    if (inFlight.get(marketType)) return;
    inFlight.set(marketType, true);
    try {
      await streamService.tick(marketType);
    } catch {
      // streamService.tick is expected to translate provider failures
      // into PRICE_ERROR broadcasts, not throws. An escape here is an
      // unexpected bug, but killing the orchestrator on one bad tick is
      // catastrophic — swallow and let the next interval try again.
    } finally {
      inFlight.set(marketType, false);
    }
  }

  function start() {
    // Idempotent: timers.size is the source of truth for "already running".
    if (timers.size > 0) return;
    for (const [marketType, intervalMs] of Object.entries(intervals)) {
      const handle = setInterval(() => {
        runTick(marketType);
      }, intervalMs);
      timers.set(marketType, handle);
    }
  }

  function stop() {
    for (const handle of timers.values()) {
      clearInterval(handle);
    }
    timers.clear();
    // Deliberately leave `inFlight` alone. A pending tick's finally block
    // will still run after stop() and correctly release its own flag; if
    // we cleared the map here, a subsequent start() could race the old
    // tick's finally against a fresh interval firing for the same market.
  }

  return { start, stop };
}

module.exports = { createPriceOrchestrator };
