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
