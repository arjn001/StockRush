# StockRush — Market Data Layer Design

## Overview

StockRush fetches real-time market data from two external APIs:
- **CoinGecko** — Cryptocurrency prices (free, no API key, 30 requests/min)
- **Alpha Vantage** — Stock prices (free API key, 25 requests/day)

Because these APIs have different response formats and strict rate limits, we use two design patterns:
1. **Adapter Pattern** — Normalizes different API responses into a common format
2. **Redis Caching** — Stores responses to minimize external API calls

---

## Adapter Pattern

Each external API gets its own adapter that transforms the raw response into our standard market format.

### Common Market Format (what our endpoints return)
```json
{
  "symbol": "BTC",
  "name": "Bitcoin",
  "price": 97842.50,
  "change_24h": 2.35,
  "market_type": "crypto"
}
```

### File Structure
```
server/src/services/
├── marketService.js          ← Main service (routes call this)
├── coinGeckoAdapter.js       ← Transforms CoinGecko responses
└── alphaVantageAdapter.js    ← Transforms Alpha Vantage responses
```

### How It Works

1. Route handler calls `marketService.getCryptoPrices()`
2. `marketService` checks Redis cache first
3. On cache miss, `marketService` calls `coinGeckoAdapter.fetchPrices()`
4. Adapter fetches from CoinGecko API, transforms response to common format
5. `marketService` stores result in Redis with TTL, returns to route

### coinGeckoAdapter.js

Transforms CoinGecko `/coins/markets` response:
```
CoinGecko response → Our format:
{
  "id": "bitcoin"           → symbol: "BTC"
  "name": "Bitcoin"         → name: "Bitcoin"
  "current_price": 97842.5  → price: 97842.50
  "price_change_percentage_24h": 2.35 → change_24h: 2.35
  "market_cap": 1930000000000 → market_cap: 1930000000000
  "total_volume": 28500000000 → volume_24h: 28500000000
  "image": "https://..."    → image: "https://..."
}
```
### alphaVantageAdapter.js

Transforms Alpha Vantage `GLOBAL_QUOTE` response:
```
Alpha Vantage response → Our format:
{
  "01. symbol": "AAPL"      → symbol: "AAPL"
  "05. price": "234.56"     → price: 234.56
  "10. change percent": "-0.82%" → change_24h: -0.82
  "06. volume": "54000000"  → volume_24h: 54000000
}
```

---

## Redis Caching Strategy

### Why Cache?

- CoinGecko free tier: 30 requests/minute
- Alpha Vantage free tier: 25 requests/DAY
- Without caching, 10 users refreshing the market page = 10 API calls in seconds
- With caching, 10 users = 1 API call, 9 served from Redis

### Cache Keys and TTL

| Data Type | Cache Key Pattern | TTL | Reason |
|-----------|------------------|-----|--------|
| Crypto list | `markets:crypto:list` | 60 seconds | Crypto prices change fast, but 60s is acceptable |
| Stock list | `markets:stocks:list` | 5 minutes | Stock prices change slower, and we have very few API calls |
| Single crypto price | `markets:crypto:{symbol}` | 60 seconds | Same as list |
| Single stock price | `markets:stock:{symbol}` | 5 minutes | Same as list |
| Crypto history | `markets:crypto:{symbol}:history:{range}` | 5 minutes | Historical data doesn't change rapidly |
| Stock history | `markets:stock:{symbol}:history:{range}` | 30 minutes | Daily data only updates once per day |

### Cache Flow
```
Request comes in
    ↓
Check Redis for cached data
    ↓
Cache HIT → Return cached data immediately
    ↓
Cache MISS → Fetch from external API
    ↓
Transform with adapter
    ↓
Store in Redis with TTL
    ↓
Return data to client
```

### File Structure
```
server/src/utils/
└── cache.js     ← Redis helper with get/set/delete functions
```

### cache.js Design
```javascript
// get(key) → returns cached data or null
// set(key, data, ttlSeconds) → stores data with expiration
// del(key) → removes cached data
```

### Rate Limit Protection

If an external API returns a rate limit error (429):
1. Return the last cached data even if expired
2. Log the rate limit hit
3. Retry after the rate limit window resets