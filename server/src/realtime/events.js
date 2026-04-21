/**
 * Realtime event protocol — single source of truth.
 * 
 * SRP: this file contains ONLY constants and type documentation. No logic,
 * no imports, no side effects. If you find yourself adding behavior here,
 * it belongs in another module.
 */

/**
 * @typedef {'stock' | 'crypto'} MarketType
 */

/**
 * The normalized price payload pushed from server to clients. Mirrors the
 * shape already returned by yahooFinanceAdapter.fetchStockPrice() and
 * coinGeckoService.getCryptoPrice(), with two additions: `source` (which
 * provider produced the update) and `sequence` (a per-symbol monotonic
 * counter that lets clients discard out-of-order updates after a reconnect).
 *
 * @typedef {Object} PriceUpdate
 * @property {MarketType} marketType
 * @property {string} symbol         - For stocks: ticker in the exact case the
 *                                     upstream returns (usually uppercase,
 *                                     e.g. "AAPL"). For crypto: the lowercase
 *                                     CoinGecko coin id (e.g. "bitcoin"),
 *                                     NEVER the ticker "BTC". The subscribe
 *                                     handler enforces this normalization so
 *                                     the registry never contains two rooms
 *                                     for the same coin.
 * @property {string} [id]           - Crypto only; mirrors `symbol` and is
 *                                     preserved for frontend parity with the
 *                                     existing StockQuote shape.
 * @property {string} name           - Human-readable asset name.
 * @property {number} price          - Latest price in USD.
 * @property {number} change_24h     - 24h % change. Differs from `price` even
 *                                     when price is flat, so the change
 *                                     detector in priceStreamService must
 *                                     diff on this field too — not on
 *                                     `price` alone.
 * @property {number} volume_24h     - 24h trading volume in USD.
 * @property {string} last_updated   - Upstream timestamp, ISO 8601.
 * @property {'yahoo' | 'coingecko'} source
 * @property {number} sequence       - Monotonic per-symbol counter assigned
 *                                     by priceStreamService. Clients drop
 *                                     updates whose sequence is <= the last
 *                                     one they rendered.
 */

/**
 * @typedef {Object} AlertTriggeredPayload
 * @property {'price_alert'} type
 * @property {string} symbol
 * @property {MarketType} marketType
 * @property {number} alertPrice        - The threshold the user set.
 * @property {number} currentPrice      - The market price that crossed it.
 * @property {'above' | 'below'} direction
 * @property {string} triggeredAt       - ISO 8601 timestamp.
 */

/**
 * @typedef {Object} PriceErrorPayload
 * @property {MarketType} marketType
 * @property {string} symbol
 * @property {'UPSTREAM_FAILED' | 'RATE_LIMITED_UPSTREAM' | 'SUBSCRIPTION_LIMIT' | 'RATE_LIMITED' | 'INVALID_SYMBOL'} code
 * @property {string} message
 */

/**
 * @typedef {Object} SubscribePayload
 * @property {MarketType} marketType
 * @property {string} symbol
 */

const EVENTS = Object.freeze({
  // Client → Server. Payload: SubscribePayload.
  // Joins the socket to room `quote:${marketType}:${symbol}` and increments
  // the subscription registry. On successful subscribe the server replies
  // with PRICE_SNAPSHOT carrying the last cached value (fetching on cache
  // miss). Errors are surfaced via PRICE_ERROR.
  SUBSCRIBE: 'price:subscribe',

  // Client → Server. Payload: SubscribePayload.
  // Leaves the room and decrements the registry. Emitting an unsubscribe
  // for a key the socket never subscribed to is a no-op on the server.
  UNSUBSCRIBE: 'price:unsubscribe',

  // Server → room. Payload: PriceUpdate.
  // Broadcast to every socket in the room whenever priceStreamService
  // detects a change (on the `(price, change_24h, volume_24h)` tuple, not
  // on price alone). Never fires on unchanged data.
  PRICE_UPDATE: 'price:update',

  // Server → individual socket. Payload: PriceUpdate.
  // Emitted exactly once per subscribe as the initial state so the client
  // does not have to wait up to one orchestrator tick before seeing data.
  // Sourced from Redis cache when warm; triggers a single-flight upstream
  // fetch when cold.
  PRICE_SNAPSHOT: 'price:snapshot',

  // Server → individual socket (subscribe-time errors) or room (upstream
  // errors affecting every subscriber of a symbol). Payload: PriceErrorPayload.
  PRICE_ERROR: 'price:error',

  // Server → per-user room `user:${userId}`. Payload: AlertTriggeredPayload.
  // Emitted when a price alert fires. Delivered only to sockets belonging
  // to the user who owns the alert. If the user is offline the event is
  // silently dropped — the DB still records triggered_at.
  ALERT_TRIGGERED: 'alert:triggered',
});

module.exports = {
  EVENTS,
};
