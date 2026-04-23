# Trading & Portfolio API Contracts

## Overview
All trading and portfolio endpoints require JWT authentication via
`Authorization: Bearer <token>` header. Non-2xx responses follow the
[error envelope](./error-envelope.md): `{ error, code, details? }`.

## Request validation (trades)

Both `POST /trades/buy` and `POST /trades/sell` validate their body with
Zod (`server/src/validation/tradeSchemas.js → tradeBody`):

- `symbol`: non-empty string
- `market_type`: `"stock"` or `"crypto"`
- `quantity`: number > 0
- `price`: number > 0

Field-level failures return `400 VALIDATION_FAILED` with a `details`
array of `{ path, message }`.

---

## Trading Endpoints

### POST /api/v1/trades/buy
**Buy an asset**

**Request Body:**
```json
{
  "symbol": "AAPL",
  "market_type": "stock",
  "quantity": 2,
  "price": 250.00
}
```

**Response (201 Created):**
```json
{
  "message": "Successfully bought 2 AAPL",
  "trade": {
    "id": 1,
    "user_id": 1,
    "symbol": "AAPL",
    "market_type": "stock",
    "side": "buy",
    "quantity": 2,
    "price": 250.00,
    "total": 500.00,
    "executed_at": "2026-03-15T01:02:59Z"
  },
  "balance": 9500.00
}
```

**Error Responses:**

| Status | `code`                  | Condition |
|--------|-------------------------|-----------|
| 400    | `VALIDATION_FAILED`     | Body failed `tradeBody` (missing field, bad type, bad enum, non-positive number). |
| 400    | `INSUFFICIENT_BALANCE`  | `quantity * price` exceeds the user's wallet balance. |
| 404    | `NOT_FOUND`             | Authenticated user record missing. |

---

### POST /api/v1/trades/sell
**Sell an asset**

**Request Body:**
```json
{
  "symbol": "AAPL",
  "market_type": "stock",
  "quantity": 1,
  "price": 265.00
}
```

**Response (201 Created):**
```json
{
  "message": "Successfully sold 1 AAPL",
  "trade": {
    "id": 2,
    "user_id": 1,
    "symbol": "AAPL",
    "market_type": "stock",
    "side": "sell",
    "quantity": 1,
    "price": 265.00,
    "total": 265.00,
    "executed_at": "2026-03-15T01:05:00Z"
  },
  "balance": 9765.00
}
```

**Error Responses:**

| Status | `code`                   | Condition |
|--------|--------------------------|-----------|
| 400    | `VALIDATION_FAILED`      | Body failed `tradeBody`. |
| 400    | `INSUFFICIENT_HOLDINGS`  | User doesn't own the asset, or owns less than `quantity`. |
| 404    | `NOT_FOUND`              | Authenticated user record missing. |

---

### GET /api/v1/trades/history
**Get all past trades**

**Query Parameters:**
- None

**Response (200 OK):**
```json
{
  "trades": [
    {
      "id": 2,
      "user_id": 1,
      "symbol": "AAPL",
      "market_type": "stock",
      "side": "sell",
      "quantity": 1,
      "price": 265.00,
      "total": 265.00,
      "executed_at": "2026-03-15T01:05:00Z"
    },
    {
      "id": 1,
      "user_id": 1,
      "symbol": "AAPL",
      "market_type": "stock",
      "side": "buy",
      "quantity": 2,
      "price": 250.00,
      "total": 500.00,
      "executed_at": "2026-03-15T01:02:59Z"
    }
  ]
}
```

---

## Portfolio Endpoints

### GET /api/v1/portfolio
**Get current holdings**

**Response (200 OK):**
```json
{
  "holdings": [
    {
      "symbol": "AAPL",
      "market_type": "stock",
      "quantity": 1,
      "avg_buy_price": 250.00,
      "updated_at": "2026-03-15T01:05:00Z"
    },
    {
      "symbol": "BITCOIN",
      "market_type": "crypto",
      "quantity": 0.5,
      "avg_buy_price": 65000.00,
      "updated_at": "2026-03-14T10:30:00Z"
    }
  ]
}
```

---

### GET /api/v1/portfolio/summary
**Get portfolio summary stats**

**Response (200 OK):**
```json
{
  "balance": 9765.00,
  "total_invested": 32500.00,
  "holdings_count": 2
}
```

---

### GET /api/v1/portfolio/history
**Get all trade history (same as /api/v1/trades/history)**

**Response (200 OK):**
```json
{
  "trades": [
    {
      "id": 2,
      "symbol": "AAPL",
      "market_type": "stock",
      "side": "sell",
      "quantity": 1,
      "price": 265.00,
      "total": 265.00,
      "executed_at": "2026-03-15T01:05:00Z"
    }
  ]
}
```

---

## Authentication

All endpoints require:
```
Authorization: Bearer <jwt_token>
```

Get your token from `POST /api/v1/auth/login`

---

## Error Response Format

All errors on these endpoints follow the [error envelope](./error-envelope.md):

```json
{
  "error": "Human-facing message",
  "code": "MACHINE_READABLE_CODE",
  "details": [ /* optional, only for VALIDATION_FAILED */ ]
}
```