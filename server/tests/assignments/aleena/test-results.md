# Aleena's Test Execution and Results - Spring Assignment 14

## Executive Summary

**Date:** April 24, 2026
**Test File:** `server/tests/assignments/aleena/aleena-market-portfolio.test.js`
**Framework:** Jest + Supertest
**Total Tests:** 10
**Passed:** 10 ✅
**Failed:** 0 ❌
**Success Rate:** 100%
**Total Time:** 13.786 s

---

## Test Execution Command

```bash
npx jest --testPathPatterns="aleena-market-portfolio" --verbose --coverage
```

---

## Detailed Test Results by Feature

### Test 1 — `GET /api/v1/markets/:symbol/price` (`marketController.getPrice`)

**Status:** ✅ 4/4 Passed

| Test Case | Status | Duration | Notes |
|-----------|--------|----------|-------|
| 1a: returns 400 with error message for invalid type parameter | ✅ PASSED | ~16 ms | `error` field = `"Type must be 'crypto' or 'stock'"` |
| 1b: returns 404 when crypto symbol is not found (service returns null) | ✅ PASSED | ~5 ms | Service mock returns `null`, controller returns 404 |
| 1c: returns 200 with all expected crypto price fields | ✅ PASSED | ~3 ms | Verified: `id`, `symbol`, `name`, `price`, `change_24h`, `market_type`, `last_updated` |
| 1d: returns 200 with all expected stock price fields | ✅ PASSED | ~2 ms | Verified: `symbol`, `name`, `price`, `change_24h`, `market_type` |

**What was verified:**
- Input validation correctly rejects unknown `type` values before calling any service
- Controller correctly calls `coinGeckoService.getCryptoPrice(symbol.toLowerCase())` for crypto
- Controller correctly calls `yahooFinanceAdapter.fetchStockPrice(symbol.toUpperCase())` for stock
- Both return objects contain all documented fields with correct types

---

### Test 2 — `GET /api/v1/portfolio/analytics/pnl` (`analyticsController.pnlOverTime`)

**Status:** ✅ 3/3 Passed

| Test Case | Status | Duration | Notes |
|-----------|--------|----------|-------|
| 2a: returns 401 when no Authorization header is provided | ✅ PASSED | ~9 ms | Error code: `UNAUTHORIZED`, message: `"Access denied. No token provided."` |
| 2b: returns 200 with pnl array containing all expected fields | ✅ PASSED | ~11 ms | Verified `pnl` array length, `snapshot_date`, `total_value`, `return_pct` on each row |
| 2c: returns 500 with error message when analytics service throws | ✅ PASSED | ~8 ms | Error message: `"Failed to fetch P&L data"` |

**What was verified:**
- Auth middleware correctly blocks unauthenticated requests before reaching the controller
- JWT is decoded and `req.user.id` is passed correctly to `analyticsService.getPnLOverTime(userId)`
- Response envelope wraps data under `pnl` key
- Each row in the `pnl` array has `snapshot_date`, `total_value`, and `return_pct` fields
- Service errors are caught and return a 500 with a descriptive message (not leaked stack traces)

---

### Test 3 — `GET /api/v1/portfolio/analytics/top-assets` (`analyticsController.topAssets`)

**Status:** ✅ 3/3 Passed

| Test Case | Status | Duration | Notes |
|-----------|--------|----------|-------|
| 3a: returns 401 when no Authorization header is provided | ✅ PASSED | ~3 ms | Error code: `UNAUTHORIZED` |
| 3b: returns 200 with assets array containing all expected financial fields | ✅ PASSED | ~7 ms | Verified all 8 fields on the top asset: `symbol`, `market_type`, `quantity`, `avg_buy_price`, `current_price`, `current_value`, `cost_basis`, `return_pct` |
| 3c: returns 200 with empty assets array when user has no holdings | ✅ PASSED | ~4 ms | `assets` is `[]`, length is 0 |

**What was verified:**
- Auth middleware protects this route (same as pnl endpoint)
- `analyticsService.getTopAssets(userId)` is called with the correct user ID from the JWT
- Response envelope wraps data under `assets` key
- Each asset in the array has all 8 expected fields with correct values
- Empty portfolio returns a 200 (not an error) with an empty `assets` array

---

## Jest Summary Output

```
Test Suites: 1 passed, 1 total
Tests:       10 passed, 10 total
Snapshots:   0 total
Time:        13.786 s
```

---

## Code Coverage Report

```
-----------------------------|---------|----------|---------|---------|
File                         | % Stmts | % Branch | % Funcs | % Lines |
-----------------------------|---------|----------|---------|---------|
All files                    |   35.61 |     8.03 |    8.80 |   36.74 |
 src/controllers             |   25.55 |     7.19 |    7.69 |   25.87 |
  analyticsController.js     |   51.02 |   25.00  |   50.00 |   55.55 |
  marketController.js        |   31.74 |   24.24  |   11.11 |   31.74 |
 src/middleware              |   62.79 |   50.00  |   60.00 |   66.66 |
  authMiddleware.js          |   91.66 |  100.00  |  100.00 |   91.66 |
  errorHandler.js            |   73.33 |   50.00  |  100.00 |   78.57 |
 src/routes                  |  100.00 |  100.00  |  100.00 |  100.00 |
  markets.js                 |  100.00 |  100.00  |  100.00 |  100.00 |
  portfolio.js               |  100.00 |  100.00  |  100.00 |  100.00 |
 src/services                |   21.65 |     1.81 |    4.28 |   22.87 |
  analyticsService.js        |   46.66 |  100.00  |    0.00 |   46.66 |
  cacheService.js            |   69.56 |   60.00  |   60.00 |   72.72 |
  coinGeckoService.js        |   17.30 |    0.00  |    0.00 |   18.00 |
  yahooFinanceAdapter.js     |   28.57 |    0.00  |    0.00 |   33.33 |
 src/validation              |  100.00 |  100.00  |  100.00 |  100.00 |
-----------------------------|---------|----------|---------|---------|
```

**Coverage Highlights:**
- ✅ Routes (`markets.js`, `portfolio.js`): **100%** — all route definitions exercised
- ✅ Auth Middleware: **91.66%** statements — both the 401 path and the pass-through path covered
- ✅ `analyticsController.js`: **51%** statements, **50%** functions — `pnlOverTime` and `topAssets` both fully covered including error paths
- ✅ `cacheService.js`: **69.56%** — cache `get` (miss path) and `set` both exercised
- ⚠️ `marketController.js`: **31.74%** — only `getPrice` was tested; `getCryptoMarkets`, `getStockMarkets`, `getHistory`, and `search` are outside this test suite's scope
- ⚠️ External service adapters (`coinGeckoService`, `yahooFinanceAdapter`): low coverage because they are mocked — their real network paths are not invoked during unit tests (intentional)

---

## Mocking Strategy Used

| Dependency | Mock Approach | Reason |
|-----------|--------------|--------|
| `redis` | `jest.mock('redis')` with fake client | Prevents Redis TCP connection in test environment |
| `db` (`pg` Pool) | `jest.mock('../../../src/config/db')` | Prevents PostgreSQL connection; service layer mocked separately |
| `coinGeckoService` | `jest.mock(...)` + `mockResolvedValue()` per test | Controls return data without hitting CoinGecko API |
| `yahooFinanceAdapter` | `jest.mock(...)` + `mockResolvedValue()` per test | Controls return data without hitting Yahoo Finance |
| `analyticsService` | `jest.mock(...)` + `mockResolvedValue()` per test | Isolates controller from DB query logic |
| `rateLimiter` | `jest.mock(...)` → pass-through `next()` | Prevents 429 from in-memory rate limiter during test runs |
| `snapshotJob` | `jest.mock(...)` → no-op | Prevents background cron job from starting during tests |
| JWT Auth | `process.env.JWT_SECRET = 'test-secret-aleena-unit'` | Real `jwt.verify()` runs with known secret; no DB lookup needed |

---

## Conclusion

**All 10 tests passed (100%).**

The test suite validates the full HTTP request/response cycle for:
- Market price lookup for both crypto and stock assets, including input validation and error handling
- Portfolio analytics endpoints (`/pnl` and `/top-assets`) including JWT auth enforcement, correct response envelope structure, and all financial fields returned from the service layer

The mocking strategy ensures tests are **fast** (no network calls), **deterministic** (controlled return values), and **isolated** (no shared database state between test runs).

---

**Test Run Details:**
- Framework: Jest v30.2.0
- HTTP Client: Supertest v7.2.2
- Node Version: v22.21.0
- Date: April 24, 2026
- Duration: 13.786 seconds
