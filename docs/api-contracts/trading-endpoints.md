# Trading & Portfolio API Contracts

## Overview
All trading and portfolio endpoints require JWT authentication via `Authorization: Bearer <token>` header.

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

**Error Cases:**
- `400` — Insufficient balance
- `400` — Invalid market_type (must be 'stock' or 'crypto')
- `400` — quantity or price must be > 0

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

**Error Cases:**
- `400` — You don't own that asset
- `400` — Insufficient holdings
- `400` — Invalid market_type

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

All errors follow this format:
```json
{
  "error": "Descriptive error message"
}
```