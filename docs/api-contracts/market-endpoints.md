# StockRush API Contracts — Market Endpoints

**Base URL:** `/api/v1/markets`

All market endpoints are public (no authentication required).

---

## GET /api/v1/markets/crypto

Returns a list of available cryptocurrencies with current prices.

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| page | number | 1 | Page number |
| limit | number | 20 | Results per page (max 100) |
| search | string | — | Filter by name or symbol |

**Success Response (200 OK):**
```json
{
  "markets": [
    {
      "symbol": "BTC",
      "name": "Bitcoin",
      "price": 97842.50,
      "change_24h": 2.35,
      "market_cap": 1930000000000,
      "volume_24h": 28500000000,
      "image": "https://assets.coingecko.com/coins/images/1/large/bitcoin.png",
      "market_type": "crypto"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 100
}
```

---

## GET /api/v1/markets/stocks

Returns a list of available stocks with current prices.

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| search | string | — | Filter by name or symbol |

**Success Response (200 OK):**
```json
{
  "markets": [
    {
      "symbol": "AAPL",
      "name": "Apple Inc.",
      "price": 234.56,
      "change_24h": -0.82,
      "volume_24h": 54000000,
      "market_type": "stock"
    }
  ]
}
```

---

## GET /api/v1/markets/:symbol/price

Returns the current price for a specific asset.

**URL Parameters:**
- `symbol` — Asset symbol (e.g., BTC, AAPL)

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| type | string | crypto | "crypto" or "stock" |

**Success Response (200 OK):**
```json
{
  "symbol": "BTC",
  "name": "Bitcoin",
  "price": 97842.50,
  "change_24h": 2.35,
  "high_24h": 98500.00,
  "low_24h": 95200.00,
  "market_type": "crypto",
  "last_updated": "2026-02-20T15:30:00Z"
}
```

**Error Responses:**
| Status | Condition | Response |
|--------|-----------|----------|
| 404 | Symbol not found | `{"error": "Market symbol not found"}` |
| 400 | Invalid type | `{"error": "Type must be 'crypto' or 'stock'"}` |

---

## GET /api/v1/markets/:symbol/history

Returns historical price data for charts.

**URL Parameters:**
- `symbol` — Asset symbol (e.g., BTC, AAPL)

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| type | string | crypto | "crypto" or "stock" |
| range | string | 7d | "1d", "7d", "30d", "90d", "1y" |

**Success Response (200 OK):**
```json
{
  "symbol": "BTC",
  "range": "7d",
  "market_type": "crypto",
  "prices": [
    { "timestamp": "2026-02-13T00:00:00Z", "price": 95000.00 },
    { "timestamp": "2026-02-14T00:00:00Z", "price": 96200.00 },
    { "timestamp": "2026-02-15T00:00:00Z", "price": 97842.50 }
  ]
}
```