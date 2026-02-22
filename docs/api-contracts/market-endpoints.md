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

