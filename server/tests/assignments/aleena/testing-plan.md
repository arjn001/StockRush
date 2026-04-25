# Aleena's Testing Plan - Spring Assignment 14

## Overview

This document outlines the unit testing strategy for the Market Price API and Portfolio Analytics APIs in StockRush.

**Jira Task:** SPRING-ASSIGN-14-PLAN-Aleena
**Framework:** Jest + Supertest
**Test File:** `server/tests/assignments/aleena/aleena-market-portfolio.test.js`

---

## Features Selected for Testing

### Test 1: Market Price Endpoint

**Code Location:** `server/src/controllers/marketController.js` — `getPrice()` function
**Route:** `GET /api/v1/markets/:symbol/price`

**Why This Feature?**

- Central to the StockRush trading experience — every buy/sell action depends on fetching an accurate current price
- Branches on two market types (`crypto` vs `stock`), dispatching to different external service adapters
- Validates the `type` query parameter and returns meaningful HTTP errors (400, 404, 500)
- Return object structure differs subtly between crypto (`id`, `change_24h`, `high_24h`, `low_24h`) and stock responses

**Test Cases:**

| # | Scenario | Expected Status | Key Fields Verified |
|---|----------|----------------|---------------------|
| 1a | Invalid `type` query param (e.g. `?type=invalid`) | 400 | `error` message text |
| 1b | Valid crypto type but symbol not found (service returns null) | 404 | `error` present |
| 1c | Valid crypto symbol — successful price fetch | 200 | `id`, `symbol`, `name`, `price`, `change_24h`, `market_type` |
| 1d | Valid stock symbol — successful price fetch | 200 | `symbol`, `name`, `price`, `change_24h`, `market_type` |

**Input / Return Objects:**

```
Input:  GET /api/v1/markets/bitcoin/price?type=crypto
Return: {
  id: string,          // CoinGecko ID e.g. 'bitcoin'
  symbol: string,      // e.g. 'BTC'
  name: string,        // e.g. 'Bitcoin'
  price: number,
  change_24h: number,
  high_24h: number,
  low_24h: number,
  volume_24h: number,
  market_type: 'crypto',
  last_updated: string
}

Input:  GET /api/v1/markets/AAPL/price?type=stock
Return: {
  symbol: string,      // e.g. 'AAPL'
  name: string,        // e.g. 'Apple Inc.'
  price: number,
  change_24h: number,
  volume_24h: number,
  market_type: 'stock',
  last_updated: string
}
```

---

### Test 2: Portfolio Analytics — P&L Over Time

**Code Location:** `server/src/controllers/analyticsController.js` — `pnlOverTime()` function
**Route:** `GET /api/v1/portfolio/analytics/pnl`
**Author of this code:** Aleena (STOCK-129)

**Why This Feature?**

- Aleena implemented this analytics endpoint and its backing service (`analyticsService.getPnLOverTime`)
- Protected by JWT auth middleware — tests both the auth layer and the controller logic
- The service runs a non-trivial SQL query joining `portfolio_snapshots` with a calculated `return_pct` field
- Response shape is the primary input for the portfolio performance line chart

**Test Cases:**

| # | Scenario | Expected Status | Key Fields Verified |
|---|----------|----------------|---------------------|
| 2a | Request with no Authorization header | 401 | `error` present |
| 2b | Authenticated request — service returns data | 200 | `pnl` array; each row: `snapshot_date`, `total_value`, `return_pct` |
| 2c | Authenticated request — service throws | 500 | `error` present |

**Input / Return Objects:**

```
Input:  GET /api/v1/portfolio/analytics/pnl
        Header: Authorization: Bearer <JWT>

Return: {
  pnl: [
    {
      snapshot_date: string,   // ISO date e.g. '2026-04-01'
      total_value: string,     // e.g. '10500.00'
      return_pct: string       // e.g. '5.00'
    },
    ...
  ]
}

Error (no token):  { error: string, code: 'UNAUTHORIZED' }
Error (service):   { error: 'Failed to fetch P&L data' }
```

---

### Test 3: Portfolio Analytics — Top Assets

**Code Location:** `server/src/controllers/analyticsController.js` — `topAssets()` function
**Route:** `GET /api/v1/portfolio/analytics/top-assets`
**Author of this code:** Aleena (STOCK-129)

**Why This Feature?**

- Ranks all current holdings by return percentage, joining `portfolios` with `market_data` for live prices
- Return object includes calculated fields (`return_pct`, `current_value`, `cost_basis`) derived from DB aggregation
- Useful for validating that the response envelope (`assets: [...]`) and all financial fields are correctly shaped
- Tests both the authenticated success path and the empty-portfolio edge case

**Test Cases:**

| # | Scenario | Expected Status | Key Fields Verified |
|---|----------|----------------|---------------------|
| 3a | Request with no Authorization header | 401 | `error` present |
| 3b | Authenticated — holdings exist | 200 | `assets` array; each: `symbol`, `market_type`, `quantity`, `avg_buy_price`, `current_price`, `current_value`, `cost_basis`, `return_pct` |
| 3c | Authenticated — no holdings (empty portfolio) | 200 | `assets` is `[]` |

**Input / Return Objects:**

```
Input:  GET /api/v1/portfolio/analytics/top-assets
        Header: Authorization: Bearer <JWT>

Return: {
  assets: [
    {
      symbol: string,         // e.g. 'NVDA'
      market_type: string,    // 'stock' or 'crypto'
      quantity: string,       // e.g. '5'
      avg_buy_price: string,  // e.g. '400.00'
      current_price: string,  // e.g. '650.00' (from market_data or fallback)
      current_value: string,  // quantity * current_price
      cost_basis: string,     // quantity * avg_buy_price
      return_pct: string      // ((current_price - avg_buy_price) / avg_buy_price) * 100
    },
    ...
  ]
}

Error (no token): { error: string, code: 'UNAUTHORIZED' }
```

---

## Testing Framework & Tools

| Tool | Purpose |
|------|---------|
| **Jest** | Test runner, assertion library, mocking |
| **Supertest** | HTTP integration testing against the Express app |
| **jest.mock()** | Mocks Redis, database, and external service adapters |
| **jsonwebtoken** | Generates valid JWTs for authenticated route tests |

---

## Test Implementation Strategy

All external dependencies (Redis, PostgreSQL, CoinGecko API, Yahoo Finance API) are mocked so tests run offline and in isolation:

```
jest.mock('redis')                            → prevents real Redis connection
jest.mock('../../../src/config/db')           → prevents real PostgreSQL pool
jest.mock('../../../src/services/coinGeckoService')
jest.mock('../../../src/services/yahooFinanceAdapter')
jest.mock('../../../src/services/analyticsService')
jest.mock('../../../src/middleware/rateLimiter') → prevents 429 in test runs
jest.mock('../../../src/jobs/snapshotJob')    → prevents background cron jobs
```

JWT tokens are generated with a fixed test secret so auth middleware passes without hitting the database:

```javascript
process.env.JWT_SECRET = 'test-secret-aleena-unit';
const TEST_JWT = jwt.sign({ id: 42 }, 'test-secret-aleena-unit');
```
