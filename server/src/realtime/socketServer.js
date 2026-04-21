/**
 * Socket.IO protocol adapter — wires subscribe / unsubscribe / disconnect
 * into the subscription registry and stream service, and owns the
 * per-socket abuse controls (active-subscription cap + subscribe
 * handshake rate limit).
 */

const { EVENTS } = require('./events');

const DEFAULT_MAX_SUBSCRIPTIONS_PER_SOCKET = 100;
const DEFAULT_SUBSCRIBE_RATE_LIMIT = 200;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;

// Allowed marketTypes — anything else is rejected with INVALID_SYMBOL.
const MARKET_TYPES = new Set(['stock', 'crypto']);

// CoinGecko coin ids are lowercase alnum + dashes, 1-64 chars, must
// start with alnum. The subscribe handler lowercases before matching so
// callers can send "BITCOIN" or "Bitcoin" and still land in the single
// "bitcoin" room — preventing two rooms for the same asset.
const COIN_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

// Yahoo tickers are uppercase alnum with optional dot or dash (BRK.A,
// RDS-B), 1-10 chars. We do NOT lowercase stocks — Yahoo is case-
// sensitive and "aapl" is a different symbol from "AAPL" for them.
const STOCK_SYMBOL_PATTERN = /^[A-Z0-9.\-]{1,10}$/;

function normalizeSymbol(marketType, symbol) {
  if (typeof symbol !== 'string' || symbol.length === 0) return null;
  if (marketType === 'crypto') {
    const lowered = symbol.toLowerCase();
    return COIN_ID_PATTERN.test(lowered) ? lowered : null;
  }
  if (marketType === 'stock') {
    return STOCK_SYMBOL_PATTERN.test(symbol) ? symbol : null;
  }
  return null;
}

function keyOf(marketType, symbol) {
  return `${marketType}:${symbol}`;
}

function createSocketServer({
  io,
  registry,
  broadcast,
  streamService,
  maxSubscriptionsPerSocket = DEFAULT_MAX_SUBSCRIPTIONS_PER_SOCKET,
  subscribeRateLimit = DEFAULT_SUBSCRIBE_RATE_LIMIT,
  rateLimitWindowMs = DEFAULT_RATE_LIMIT_WINDOW_MS,
}) {
  io.on('connection', (socket) => {
    // Per-socket state lives on the socket itself so Socket.IO's own
    // disconnect cleanup takes care of the memory. The subscription map
    // is keyed by "marketType:symbol" for O(1) dedup and also stores
    // the structured pair so disconnect cleanup can call registry.remove
    // without re-parsing the key.
    // Join per-user room for directed notifications (alerts, etc.).
    // Socket.IO auto-cleans room membership on disconnect.
    if (socket.data.user && socket.data.user.id) {
      socket.join(`user:${socket.data.user.id}`);
    }

    socket.data.subscriptions = new Map();
    socket.data.subscribeCount = 0;
    socket.data.subscribeWindowStart = Date.now();

    socket.on(EVENTS.SUBSCRIBE, async (payload) => {
      try {
        await handleSubscribe(socket, payload);
      } catch {
        // Defensive. streamService.fetchSingleAndCache is designed to
        // resolve with a result object, never throw. If an unexpected
        // throw escapes anyway, swallow it so Socket.IO does not see an
        // unhandled rejection and kill the process.
      }
    });

    socket.on(EVENTS.UNSUBSCRIBE, (payload) => {
      handleUnsubscribe(socket, payload);
    });

    socket.on('disconnect', () => {
      handleDisconnect(socket);
    });
  });

  async function handleSubscribe(socket, payload) {
    // Rate limit runs before validation on purpose: a misbehaving
    // client spamming garbage payloads still burns their budget and
    // eventually trips RATE_LIMITED.
    if (!checkRateLimit(socket)) {
      broadcast.sendError(socket, {
        marketType: payload?.marketType ?? null,
        symbol: payload?.symbol ?? null,
        code: 'RATE_LIMITED',
        message: `subscribe rate limit of ${subscribeRateLimit} per ${rateLimitWindowMs}ms exceeded`,
      });
      return;
    }

    if (!payload || typeof payload !== 'object') {
      broadcast.sendError(socket, {
        marketType: null,
        symbol: null,
        code: 'INVALID_SYMBOL',
        message: 'subscribe payload must be an object with { marketType, symbol }',
      });
      return;
    }

    const { marketType } = payload;
    if (!MARKET_TYPES.has(marketType)) {
      broadcast.sendError(socket, {
        marketType: marketType ?? null,
        symbol: payload.symbol ?? null,
        code: 'INVALID_SYMBOL',
        message: `unknown marketType "${marketType}"`,
      });
      return;
    }

    const symbol = normalizeSymbol(marketType, payload.symbol);
    if (!symbol) {
      broadcast.sendError(socket, {
        marketType,
        symbol: payload.symbol ?? null,
        code: 'INVALID_SYMBOL',
        message: `invalid symbol "${payload.symbol}" for marketType "${marketType}"`,
      });
      return;
    }

    const key = keyOf(marketType, symbol);

    // Same socket subscribing twice to the same key is a no-op: the
    // registry refcount must stay at 1 so disconnect cleanup can't
    // over-decrement, and we don't want to re-fetch a snapshot we just
    // sent ~milliseconds ago.
    if (socket.data.subscriptions.has(key)) return;

    if (socket.data.subscriptions.size >= maxSubscriptionsPerSocket) {
      broadcast.sendError(socket, {
        marketType,
        symbol,
        code: 'SUBSCRIPTION_LIMIT',
        message: `per-socket subscription cap of ${maxSubscriptionsPerSocket} exceeded`,
      });
      return;
    }

    // Commit the subscription before fetching the snapshot. A failed
    // snapshot fetch still leaves the socket subscribed so the next
    // orchestrator tick has a chance to deliver live data — the
    // alternative (rolling back on error) would force the client to
    // retry manually for a transient upstream blip.
    socket.data.subscriptions.set(key, { marketType, symbol });
    registry.add(marketType, symbol);
    socket.join(broadcast.roomName(marketType, symbol));

    const result = await streamService.fetchSingleAndCache(marketType, symbol);
    if (result && result.status === 'ok' && result.data) {
      broadcast.sendSnapshot(socket, marketType, symbol, result.data);
      return;
    }
    if (result && result.status === 'error' && result.error) {
      broadcast.sendError(socket, {
        marketType,
        symbol,
        code: result.error.code || 'UPSTREAM_FAILED',
        message: result.error.message || 'upstream fetch failed',
      });
    }
  }

  function handleUnsubscribe(socket, payload) {
    if (!payload || typeof payload !== 'object') return;
    const { marketType } = payload;
    if (!MARKET_TYPES.has(marketType)) return;

    const symbol = normalizeSymbol(marketType, payload.symbol);
    if (!symbol) return;

    const key = keyOf(marketType, symbol);
    // Unsubscribing a key the socket never subscribed to is a no-op —
    // don't call registry.remove or the refcount underflows.
    if (!socket.data.subscriptions.has(key)) return;

    socket.data.subscriptions.delete(key);
    registry.remove(marketType, symbol);
    socket.leave(broadcast.roomName(marketType, symbol));
  }

  function handleDisconnect(socket) {
    // Socket.IO auto-removes this socket from its rooms on disconnect;
    // our job is to drain the custom registry so the orchestrator stops
    // polling symbols that have no subscribers left.
    for (const { marketType, symbol } of socket.data.subscriptions.values()) {
      registry.remove(marketType, symbol);
    }
    socket.data.subscriptions.clear();
  }

  function checkRateLimit(socket) {
    const now = Date.now();
    if (now - socket.data.subscribeWindowStart >= rateLimitWindowMs) {
      socket.data.subscribeWindowStart = now;
      socket.data.subscribeCount = 0;
    }
    socket.data.subscribeCount += 1;
    return socket.data.subscribeCount <= subscribeRateLimit;
  }
}

module.exports = { createSocketServer };
