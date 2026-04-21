# Price Alerts

Background service that fires a notification when a watchlist item's price crosses the user's `alert_price`.

## Data flow

```
User sets alert_price (POST /watchlist or PATCH /watchlist/:symbol/alert)
        │
        ├─ DB: watchlists.alert_price set, triggered_at cleared
        └─ alertService.syncAlert → Redis ZADD alerts:{above|below}:{symbol}

Every 60s: alertCheckJob
        │
        ├─ alertService.checkAlerts
        │     ├─ Loads active alerts + current market_data prices
        │     ├─ Per symbol: ZRANGEBYSCORE on above/below sorted sets
        │     ├─ Race-safe UPDATE watchlists SET triggered_at=NOW() ... WHERE triggered_at IS NULL
        │     └─ ZREM triggered alerts
        │
        └─ broadcast.sendAlertToUser → Socket.IO `alert:triggered` event
                                       to per-user room `user:{userId}`
```

## Redis structure

| Key | Type | Score | Member |
|---|---|---|---|
| `alerts:above:{symbol}` | sorted set | `alert_price` | `watchlistId` |
| `alerts:below:{symbol}` | sorted set | `alert_price` | `watchlistId` |

`alert_direction` is auto-detected at creation: `above` if `alert_price > currentPrice`, else `below`.

## Lifecycle

- **One-shot**: each alert fires once, then `triggered_at` is set and the entry is removed from Redis.
- **Re-arm**: `PATCH /api/v1/watchlist/:symbol/alert` with a new `alert_price` clears `triggered_at` and re-adds to Redis.
- **Cold load**: `alertCheckJob` startup loads all active alerts from DB into Redis (15s delay so `market_data` is populated first).

## Key files

- `server/src/services/alertService.js` — `loadAlertsIntoRedis`, `syncAlert`, `removeAlert`, `checkAlerts`
- `server/src/jobs/alertCheckJob.js` — 60s cron + startup loader
- `server/src/realtime/broadcastChannel.js` — `sendAlertToUser`
- `database/migrations/006_add_alert_columns.sql` — `alert_direction`, `triggered_at` columns
