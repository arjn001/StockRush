# StockRush — Realtime Price Stream (Server)

## Overview

The realtime subsystem pushes live price updates to connected clients over Socket.IO instead of relying on REST polling from the browser. It sits alongside the existing REST market endpoints; REST still serves initial page loads and single-asset lookups, while the socket stream keeps already-rendered prices fresh.

The design goals that shape every module below:

- **Demand-driven polling** — upstream APIs are only polled while at least one client is subscribed. Zero subscribers → zero upstream requests.
- **One batched request per market per tick**, regardless of how many symbols are subscribed. CoinGecko's 30 req/min free tier is the binding constraint.
- **Emit-on-change only** — clients never receive duplicate payloads.
- **No direct coupling to Socket.IO, Redis, or HTTP libraries in the business logic.** Every module is a plain factory (`create*`) that receives its collaborators via DI. The composition root is a single function in `src/app.js`.

---

## Architecture

```
                            ┌─────────────────────────────────────────┐
                            │           priceOrchestrator             │
                            │    (setInterval per market type)        │
                            └─────────────┬───────────────────────────┘
                                          │ streamService.tick(marketType)
                                          ▼
┌───────────────────┐    listActive()  ┌───────────────────────────┐   providers.getProvider(marketType)
│subscriptionRegistr│ ◄────────────────│    priceStreamService     │ ────────────────────►  ┌─────────────────┐
│ (ref-counted Map) │                  │  fetch → diff → cache →   │                        │stockProvider    │
└──────────▲────────┘                  │         broadcast         │                        │cryptoProvider   │
           │ add/remove                └──────────┬────────────────┘   fetchBatch(symbols)   │(OCP: plug-in)   │
           │                                      │                                         └─────────┬───────┘
┌──────────┴────────┐                             │  broadcast(mkt,sym,payload)                       │
│   socketServer    │                             ▼                                                   ▼
│ (protocol adapter │                  ┌───────────────────┐                                ┌────────────────┐
│ over socket.io)   │                  │ broadcastChannel  │──► io.to(room).emit()          │yahooFinanceAdp │
└──────────▲────────┘                  │  (DIP seam over   │                                │coinGeckoAdapter│
           │                           │      `io`)        │                                │   (existing)   │
           │ price:subscribe           └───────────────────┘                                └────────────────┘
           │ price:unsubscribe
           │
           ▼
     Socket.IO client
```

### Per-module responsibility

| Module | File | Responsibility (SRP) |
| --- | --- | --- |
| `events.js` | `src/realtime/events.js` | Event name constants + JSDoc typedefs for `PriceUpdate`, `PriceErrorPayload`, `SubscribePayload`. No logic. |
| `subscriptionRegistry.js` | `src/realtime/subscriptionRegistry.js` | Ref-counted in-memory `Map<"mkt:sym", { marketType, symbol, refCount }>`. Knows nothing about sockets, Redis, or providers. |
| `broadcastChannel.js` | `src/realtime/broadcastChannel.js` | The only module that calls `io.to(...).emit(...)`. Owns the room-naming convention `quote:${marketType}:${symbol}`. |
| `socketAuth.js` | `src/realtime/socketAuth.js` | Anonymous-allowed JWT middleware. Decodes the handshake token when valid; failures attach `socket.data.user = null` and still call `next()`. |
| `socketServer.js` | `src/realtime/socketServer.js` | Translates Socket.IO protocol (`connection`, `price:subscribe`, `price:unsubscribe`, `disconnect`) into registry + stream-service calls. Enforces per-socket abuse controls. |
| `providers/stockProvider.js` | `src/realtime/providers/stockProvider.js` | Wraps `yahooFinanceAdapter.fetchStockPriceBatch`. Normalizes each result into a `PriceUpdate` or per-symbol error. |
| `providers/cryptoProvider.js` | `src/realtime/providers/cryptoProvider.js` | Wraps `coinGeckoAdapter.fetchCryptoPriceBatch`. One `/coins/markets?ids=...` call per tick covers the entire crypto stream. |
| `providers/index.js` | `src/realtime/providers/index.js` | `createProviderRegistry({ providers: [...] })` — maps `marketType` → provider. Fails fast on duplicate market types. |
| `priceStreamService.js` | `src/realtime/priceStreamService.js` | The fetch → diff → cache → broadcast pipeline. Two public methods: `tick(marketType)` runs one orchestrator tick; `fetchSingleAndCache(marketType, symbol)` is the cold-subscribe path used by `socketServer`. Dedupes concurrent cold subscribes via an in-process `Map<key, Promise>`. |
| `priceOrchestrator.js` | `src/realtime/priceOrchestrator.js` | Per-market `setInterval`. Owns the per-market `inFlight` guard that drops overlapping ticks instead of queuing them. Exposes `start()` / `stop()`. |

### SOLID mapping

| Principle | How the layout enforces it |
| --- | --- |
| **SRP** | Each file does exactly one thing — the registry knows nothing about sockets, the stream service never calls `io.to(...)`, the orchestrator only schedules. |
| **OCP** | A new price source (Kraken, Finnhub, IEX) plugs in by implementing `{ marketType, fetchBatch(symbols) → Promise<Result[]> }` and is handed to `createProviderRegistry`. No change to `priceStreamService` or `priceOrchestrator`. |
| **LSP** | Every provider returns the same `Result` shape (`{ status: 'ok', symbol, data }` or `{ status: 'error', symbol, error }`), so they are freely substitutable behind `providers.getProvider`. |
| **ISP** | `priceStreamService` depends on a narrow `broadcast` surface (`broadcast`, `broadcastError`), not the full Socket.IO API. `socketServer` never imports `priceStreamService` internals — only `fetchSingleAndCache`. |
| **DIP** | High-level modules (`priceOrchestrator`, `priceStreamService`, `socketServer`) depend on factory-injected abstractions. The only concrete wiring lives in `bootstrapRealtime` in `src/app.js`. |

---

## Composition root

All realtime dependencies are wired exactly once, in `bootstrapRealtime(httpServer)` at the bottom of `src/app.js`. `server.js` calls it after `http.createServer(app)`:

```
server.js
  └── bootstrapRealtime(httpServer)   // src/app.js
        ├── createSubscriptionRegistry()
        ├── createProviderRegistry({ providers: [stockProvider, cryptoProvider] })
        ├── new socket.io Server(httpServer, { path: '/api/socket.io' })
        ├── io.use(createSocketAuthMiddleware({ jwtSecret }))
        ├── createBroadcastChannel({ io })
        ├── createPriceStreamService({ providers, registry, cache, broadcast })
        ├── createSocketServer({ io, registry, broadcast, streamService })
        └── createPriceOrchestrator({ streamService, intervals: { stock: 15000, crypto: 20000 } })
              └── setTimeout(() => orchestrator.start(), 5000)  // Redis grace period
```

Lazy `require()`s inside `bootstrapRealtime` keep the entire realtime tree (and `socket.io` itself) out of the test-time module graph — Jest never loads any of it unless a test explicitly requires it.

---

## Data flow

### Subscribe path (client → server)

```
socket.emit('price:subscribe', { marketType, symbol })
        │
        ▼
socketServer.handleSubscribe
        │
        ├── checkRateLimit()           — 200 subscribes per 60s per socket
        ├── validate payload shape     — { marketType, symbol } present, marketType in {stock,crypto}
        ├── normalizeSymbol()          — stock: uppercase ticker regex; crypto: lowercased coin id regex
        ├── duplicate check            — already in socket.data.subscriptions? silent no-op
        ├── cap check                  — 100 active subs per socket
        │
        ├── socket.data.subscriptions.set(key, {marketType, symbol})
        ├── registry.add(marketType, symbol)
        ├── socket.join(broadcast.roomName(marketType, symbol))
        │
        └── streamService.fetchSingleAndCache(marketType, symbol)
                │
                ├── cache hit? → broadcast.sendSnapshot(socket, ...)
                └── cache miss → provider.fetchBatch([symbol]) → persist → broadcast.sendSnapshot(socket, ...)
```

Notes:
- Commit order matters: the registry and room join happen **before** the snapshot fetch. A failed snapshot fetch leaves the subscription alive so the next orchestrator tick still has a chance to deliver data.
- `fetchSingleAndCache` keeps an in-flight `Map<"mkt:sym", Promise>` so overlapping cold subscribes for the same symbol share one upstream request.

### Tick path (orchestrator → clients)

```
setInterval(intervalMs)                — e.g. stock every 15s, crypto every 20s
        │
        ▼
priceOrchestrator.runTick(marketType)
        │
        ├── inFlight[marketType]? → drop this tick
        │
        └── streamService.tick(marketType)
                │
                ├── registry.listActiveByMarket(marketType)   — [] if no subscribers
                ├── if empty → return (no upstream call)
                │
                ├── provider.fetchBatch(symbols)              — ONE network call per market
                │
                └── for each result:
                      ├── status: 'ok'
                      │     └── persistAndBroadcast
                      │           ├── cache.get(prev)
                      │           ├── hasChanged((price, change_24h, volume_24h)) ? → skip
                      │           ├── assign monotonic per-symbol sequence
                      │           ├── cache.set (300s TTL)
                      │           └── broadcast.broadcast(marketType, symbol, payload)  ← room fan-out
                      │
                      └── status: 'error'
                            └── broadcast.broadcastError(marketType, symbol, errorPayload)
```

Notes:
- Change detection is on the **tuple** `(price, change_24h, volume_24h)`, not on price alone. Flat-price markets still see `change_24h` drift as the 24h window advances and subscribers care.
- The cache is a diff baseline, not a durable store — 300s TTL is enough to outlive several tick cycles so cold subscribers get a recent value.
- `sequence` is a per-symbol monotonic counter so clients can drop out-of-order updates after a reconnect.

---

## Event protocol

All event names are defined in `src/realtime/events.js` and frozen:

| Event | Direction | Payload | When |
| --- | --- | --- | --- |
| `price:subscribe` | client → server | `{ marketType, symbol }` | Client wants live updates for one asset. |
| `price:unsubscribe` | client → server | `{ marketType, symbol }` | Client no longer needs updates for one asset. |
| `price:snapshot` | server → socket | `PriceUpdate` | Exactly once per successful subscribe, so the UI doesn't wait up to one tick interval for first data. |
| `price:update` | server → room | `PriceUpdate` | Broadcast to a symbol's room whenever its tuple changes. |
| `price:error` | server → socket or room | `PriceErrorPayload` | Subscribe-time validation/limit errors (per-socket) or upstream failures (per-room). |

### `PriceUpdate` shape

```js
{
  marketType: 'stock' | 'crypto',
  symbol:     string,            // crypto: lowercase coin id ('bitcoin'); stock: upstream casing ('AAPL')
  id?:        string,            // crypto only; mirrors symbol
  name:       string,
  price:      number,
  change_24h: number,
  volume_24h: number,
  last_updated: string,          // ISO 8601
  source:     'yahoo' | 'coingecko',
  sequence:   number,            // monotonic per symbol; clients drop stale
}
```

### `PriceErrorPayload` codes

| Code | Who receives it | Meaning |
| --- | --- | --- |
| `INVALID_SYMBOL` | single socket | Bad marketType, missing symbol, or symbol failed its normalization regex. |
| `RATE_LIMITED` | single socket | Subscribe handshake rate limit tripped (>200 subscribes in 60s). |
| `SUBSCRIPTION_LIMIT` | single socket | Socket tried to exceed its 100-active-subscription cap. |
| `UPSTREAM_FAILED` | single socket (cold-subscribe path) or room (tick path) | Provider fetch failed for this symbol. |
| `RATE_LIMITED_UPSTREAM` | room | CoinGecko returned 429; skipping ticks during backoff. |

### Symbol normalization

- **Crypto** — lowercased, then matched against `/^[a-z0-9][a-z0-9-]{0,63}$/`. Callers may send `"BITCOIN"`, `"Bitcoin"`, or `"bitcoin"` and all land in the single `bitcoin` room. `BTC` (the ticker, not the coin id) fails the regex and gets `INVALID_SYMBOL`.
- **Stock** — kept verbatim, matched against `/^[A-Z0-9.\-]{1,10}$/`. Yahoo is case-sensitive so `"aapl"` is rejected, not silently uppercased.

### Room naming

Rooms are named `quote:${marketType}:${symbol}` and the naming convention lives **only** inside `broadcastChannel.js`. `socketServer` uses `broadcast.roomName(...)` for `socket.join()` so the publisher and subscriber can't drift.

---

## Operational parameters

| Parameter | Default | Where set | Why |
| --- | --- | --- | --- |
| Stock poll interval | `15_000 ms` | `bootstrapRealtime` in `src/app.js` | Yahoo has no hard cap; 15s matches typical refresh expectations. |
| Crypto poll interval | `20_000 ms` | `bootstrapRealtime` in `src/app.js` | 3 batched ticks/min = 3 req/min against CoinGecko's 30/min budget, leaving headroom for cold subscribes and existing REST endpoints. |
| Per-socket subscription cap | `100` | `socketServer` default | Prevents a runaway client from flooding the registry. |
| Per-socket subscribe rate limit | `200 per 60s` | `socketServer` default | Prevents handshake-spam abuse while still allowing page navigations. |
| Cache TTL (diff baseline) | `300 s` | `priceStreamService` | Long enough to outlive many tick cycles so cold subscribers see a recent value. |
| Sequence counter | monotonic per `marketType:symbol` | `priceStreamService` | Clients discard out-of-order updates after a reconnect. |
| Orchestrator startup grace | `5000 ms` | `bootstrapRealtime` in `src/app.js` | Matches `snapshotJob.js` — gives the Redis client time to connect before the first `cache.get`. |
| Socket.IO path | `/api/socket.io` | `bootstrapRealtime` in `src/app.js` | Reuses the existing nginx `/api/` upgrade block — zero nginx config changes. |
| CORS origin | `process.env.CLIENT_ORIGIN` or `*` | `bootstrapRealtime` in `src/app.js` | Socket.IO CORS is separate from Express's `cors()` middleware. |

---

## How to test

All steps below assume `cd /home/nikola/Projects/stockrush/server` unless otherwise noted.

### 1. Automated unit suite

Every realtime module has a Jest file in `server/tests/realtime/`:

```
server/tests/realtime/
├── broadcastChannel.test.js
├── priceOrchestrator.test.js
├── priceStreamService.test.js
├── providers/
├── socketAuth.test.js
├── socketServer.test.js
└── subscriptionRegistry.test.js
```

Run the whole realtime suite:

```bash
npx jest tests/realtime
```

Run one file at a time while iterating:

```bash
npx jest tests/realtime/priceStreamService.test.js
npx jest tests/realtime/priceOrchestrator.test.js
npx jest tests/realtime/socketServer.test.js
```

The orchestrator suite drives `jest.useFakeTimers()`; the others use hand-rolled fakes for `io`/`socket` so the suite has no socket.io-client dependency.

### 2. Handshake smoke test (no code required)

Start the server:

```bash
npm run dev
```

Expected boot log:

```
[SnapshotJob] Scheduled — runs daily at 11:59 PM
StockRush API running on port 3001
[Realtime] Socket.IO attached at /api/socket.io
```

From another terminal, hit the Socket.IO handshake URL with curl:

```bash
curl -sS "http://localhost:3001/api/socket.io/?EIO=4&transport=polling"
```

Expected response (truncated):

```
0{"sid":"...","upgrades":["websocket"],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}
```

If that comes back, the transport is wired, CORS is permissive, and the middleware chain is not rejecting the handshake. A non-zero exit code or an empty response means the server isn't running or the path is wrong.

### 3. Full subscribe → snapshot → update walkthrough

This is the meaningful end-to-end check — it exercises the entire pipeline (auth → registry → provider → cache → broadcast → room fan-out). Install `socket.io-client` as a one-off dev dependency and run a short scratch script.

```bash
npm install --save-dev socket.io-client
```

Create `scratch/realtime-smoke.js` (anywhere outside `src/`):

```js
const { io } = require('socket.io-client');

const socket = io('http://localhost:3001', {
  path: '/api/socket.io',
  transports: ['websocket'],
});

socket.on('connect', () => {
  console.log('[connected]', socket.id);
  socket.emit('price:subscribe', { marketType: 'crypto', symbol: 'bitcoin' });
  socket.emit('price:subscribe', { marketType: 'stock',  symbol: 'AAPL' });
});

socket.on('price:snapshot', (p) => console.log('[snapshot]', p.symbol, p.price));
socket.on('price:update',   (p) => console.log('[update]',   p.symbol, p.price, 'seq=', p.sequence));
socket.on('price:error',    (e) => console.log('[error]',    e.code, e.symbol, e.message));

socket.on('disconnect', (reason) => console.log('[disconnect]', reason));
```

Run it:

```bash
node scratch/realtime-smoke.js
```

Expected within a few seconds of connecting:

- Two `[snapshot]` lines (one per subscribed symbol).
- After the 5s startup grace period + the first interval (stock 15s, crypto 20s), `[update]` lines start flowing.
- Subsequent ticks emit updates only when `(price, change_24h, volume_24h)` changes. Flat markets are silent by design — the absence of repeated updates is correct behavior, not a bug.
- `sequence` numbers increase monotonically per symbol.

Kill the script with Ctrl-C. Nothing further should log; backend logs should show the registry draining back to zero for the two symbols within the next tick.

### 4. Cold-subscribe single-flight dedup

With the server running, run the same script in **two terminals at the same time**, each subscribing to the same symbol. Expected behavior:

- Both scripts receive a `[snapshot]` within ~100ms of each other.
- The upstream provider is called **once** — the second subscribe joins the in-flight `Map` and shares the first one's promise. You can confirm this by temporarily logging inside `yahooFinanceAdapter.fetchStockPriceBatch` or adding a counter to `priceStreamService.runFetch`.

### 5. Per-socket abuse controls

Cap check — loop 101 unique subscribes:

```js
for (let i = 0; i < 101; i++) {
  socket.emit('price:subscribe', { marketType: 'stock', symbol: `TEST${i}` });
}
```

Expected: the first 100 are silently accepted (many will immediately emit `UPSTREAM_FAILED` since the tickers don't exist — that's fine). The 101st emits `price:error` with `code: 'SUBSCRIPTION_LIMIT'`.

Rate limit check — loop 201 subscribes within one minute for symbols that DO exist (or just spam the same invalid one):

```js
for (let i = 0; i < 201; i++) {
  socket.emit('price:subscribe', { marketType: 'stock', symbol: 'AAPL' });
}
```

Expected: after the 200th subscribe in a 60s window, the 201st emits `price:error` with `code: 'RATE_LIMITED'`. Note that duplicate subscribes to the same key are silently no-oped for registry/room purposes but **do** count against the rate-limit budget (the check runs first, on purpose).

### 6. Invalid symbol rejection

Confirm normalization is active:

```js
socket.emit('price:subscribe', { marketType: 'crypto', symbol: 'BTC' });     // fails regex
socket.emit('price:subscribe', { marketType: 'stock',  symbol: 'aapl' });    // fails regex
socket.emit('price:subscribe', { marketType: 'forex',  symbol: 'EURUSD' });  // unknown marketType
```

Each emits `price:error` with `code: 'INVALID_SYMBOL'`. None of them reaches the registry, the provider, or the cache.

### 7. Disconnect cleanup

Subscribe to a few unique symbols, then kill the client (`Ctrl-C` on the scratch script or close the browser tab). Backend behavior:

- Socket.IO fires `disconnect` on the server socket.
- `handleDisconnect` iterates `socket.data.subscriptions` and calls `registry.remove` for each entry.
- On the next tick, `registry.listActiveByMarket` returns an empty list for any market whose subscribers all disconnected. `streamService.tick` early-returns without making an upstream call.

Concretely: if you were the only subscriber to `bitcoin` and you disconnect, the crypto tick will stop calling CoinGecko until someone new subscribes.

### 8. Anonymous connection

The handshake is anonymous-allowed by design. Connect without an auth token:

```js
const socket = io('http://localhost:3001', { path: '/api/socket.io' });
// no auth: { token: ... }
```

The connection succeeds, `socket.data.user` is `null`, and subscribes work normally. Price data is public — there is no authorization step anywhere in the subscribe pipeline.

### 9. Server-side logs to spot-check

When the server is running you should see:

```
[SnapshotJob] Scheduled — runs daily at 11:59 PM
StockRush API running on port 3001
[Realtime] Socket.IO attached at /api/socket.io
```

Nothing else is logged on a healthy tick — the orchestrator is deliberately quiet. If you want visibility into per-tick activity while debugging, add a temporary `console.log` in `priceStreamService.tick` or `persistAndBroadcast` — remember to remove it before committing.

---

## Known gotchas

- **Tests must never load `socket.io` or any realtime module via `src/app.js`.** The lazy requires inside `bootstrapRealtime` are the mechanism that keeps them out of the Jest module graph. Don't convert them to top-of-file requires.
- **`cacheService` must be mocked in any test that touches the realtime tree.** The real module opens a Redis connection on import. See existing patterns in `server/tests/services.test.js`.
- **Duplicate subscribe is a silent no-op.** A second subscribe for the same `(marketType, symbol)` on the same socket returns immediately without re-fetching a snapshot and without re-incrementing the registry. This is intentional — it keeps the registry refcount in sync with the socket's actual room memberships.
- **`stop()` in the orchestrator deliberately does not clear `inFlight`.** A pending tick's `finally` block still runs after `stop()` and correctly releases its own flag. Clearing `inFlight` in `stop()` could race a subsequent `start()` against the old tick.
- **Trade execution still uses REST prices.** The websocket stream is display-only. Any trade action continues to hit the existing REST path and re-fetches a server-side price before committing — this is a deliberate safeguard against trading on a stale pushed price.
