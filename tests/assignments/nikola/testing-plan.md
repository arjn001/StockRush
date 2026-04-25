# Sprint 14 — Nikola's Unit Testing Plan

> One of five per-teammate plans for Sprint 14. Sibling files in this directory (`test-plan-<name>.md`) cover each other team member's three tests. The committed coverage report under `reports/` is shared — Jest runs the entire suite regardless of who triggers it.

**Owner:** Nikola Markovic (`was64@txstate.edu`)
**Course:** CS 3398.253 — Spring 2026
**Sprint:** 14 (Spring Assignment 14)
**Jira:** STOCK-180
**Branch:** `STOCK-180-adding-comprehensive-unit-test`
**Date:** 2026-04-24

---

## Goal

Per the Spring Assignment 14 rubric, this document records **3 unit tests** I authored against the StockRush server, the units they exercise, and how to reproduce the run that produced the committed report. The tests target three distinct architectural layers (in-memory state container, async data-provider adapter, and HTTP middleware) and each asserts on the **return-object fields** of the unit under test — satisfying the rubric requirement that tests "must include use of their fields and 'return' objects."

All three tests were authored by me earlier in the project (see `git blame` on the line numbers below), were re-run on `2026-04-24` against this branch, and the framework-generated report is committed alongside this plan.

---

## Tests Selected

| # | Unit Under Test | Layer | Test File | Test Case | Line |
|---|---|---|---|---|---|
| 1 | `subscriptionRegistry.add()` — ref-counted in-memory registry returned by `createSubscriptionRegistry()` | State container | `server/tests/realtime/subscriptionRegistry.test.js` | `first add returns refCount 1 and marks the entry active` | 11 |
| 2 | `stockProvider.fetchBatch()` — async adapter that normalizes Yahoo Finance quotes into `PriceUpdate` objects | Provider / adapter | `server/tests/realtime/providers/stockProvider.test.js` | `single symbol success returns one ok result with the normalized PriceUpdate shape` | 43 |
| 3 | `generalLimiter` middleware (`express-rate-limit` factory + custom `keyByUserOrIp` + 429 envelope) | HTTP middleware | `server/tests/rateLimiter.test.js` | `returns 429 with the error envelope once the limit is exceeded` | 40 |

---

## Test 1 — `subscriptionRegistry.add()` returns refCount 1 and marks the entry active

**Source under test:** `server/src/realtime/subscriptionRegistry.js` → `createSubscriptionRegistry()`

The factory returns an object exposing `add`, `remove`, `isActive`, `listActive`, `listActiveByMarket`, and `size`. The registry tracks which `(marketType, symbol)` pairs currently have at least one active subscriber, using an internal `Map` keyed by `${marketType}:${symbol}`. The `add(marketType, symbol)` method either creates a new entry with `refCount: 1` or increments the `refCount` of an existing one, and **returns the new refCount as an integer**.

**What the test does** (`server/tests/realtime/subscriptionRegistry.test.js:11`):
1. Constructs a fresh registry via `createSubscriptionRegistry()` in `beforeEach`.
2. Calls `registry.add('stock', 'AAPL')`.
3. Asserts the **return value** is the integer `1` — this is the refCount of the newly-created entry.
4. Calls `registry.isActive('stock', 'AAPL')` and asserts it returns `true` — confirms the side effect on internal state.
5. Calls `registry.size()` and asserts it returns `1` — confirms exactly one entry was added.

**Why this satisfies the rubric:** Exercises a method on a class-like object returned by a factory function. Asserts on both the **direct return value** of `add()` (an integer field representing refCount) and on the values returned by two sibling methods (`isActive`, `size`) that observe the resulting internal state.

---

## Test 2 — `stockProvider.fetchBatch()` returns the normalized PriceUpdate shape

**Source under test:** `server/src/realtime/providers/stockProvider.js` → `createStockProvider({ fetchBatch })`

The provider factory returns an adapter object with `marketType: 'stock'` and an async `fetchBatch(symbols)` method. Given an array of ticker symbols, it calls the injected `fetchBatch` function (in production this wraps `yahoo-finance2.quote()`), then normalizes each raw quote into a structured **`PriceUpdate`** object that the realtime broadcast layer consumes. The return value is an array of `{ status, symbol, data: PriceUpdate }` records — one per requested symbol, in input order.

**What the test does** (`server/tests/realtime/providers/stockProvider.test.js:43`):
1. Injects a `jest.fn()` as `fetchBatch` and constructs the provider via `createStockProvider({ fetchBatch })`.
2. Stubs the upstream to resolve with a single Yahoo-shaped quote (`symbol: 'AAPL'`, `longName: 'Apple Inc.'`, `regularMarketPrice: 150.25`, `regularMarketChangePercent: 1.23`, `regularMarketVolume: 55_000_000`).
3. Calls `await provider.fetchBatch(['AAPL'])` and captures the returned array.
4. Asserts the upstream `fetchBatch` was called exactly once with `['AAPL']`.
5. Asserts `results.length === 1`.
6. Asserts the **returned object's fields** match the normalized `PriceUpdate` shape exactly:
   - `status: 'ok'`
   - `symbol: 'AAPL'`
   - `data.marketType: 'stock'`
   - `data.symbol: 'AAPL'`
   - `data.name: 'Apple Inc.'` (mapped from `longName`)
   - `data.price: 150.25`
   - `data.change_24h: 1.23`
   - `data.volume_24h: 55_000_000`
   - `data.last_updated: <any string>` (verified to be a parseable ISO timestamp)
   - `data.source: 'yahoo'`

**Why this satisfies the rubric:** Exercises an async method on an adapter object. The assertion is a deep equality on the **return-object's nested fields**, including provenance (`source`), naming derivation (`name` from `longName`), and timestamp validity — directly satisfying "use of their fields and 'return' objects."

---

## Test 3 — `generalLimiter` middleware returns 429 with the error envelope

**Source under test:** `server/src/middleware/rateLimiter.js` → `generalLimiter`

Built on `express-rate-limit` with a custom `keyByUserOrIp` key generator (uses `req.user.id` if authenticated, else IPv6-normalized `req.ip`) and a custom 429 handler that returns the standardized error envelope shape `{ error, message }`. Limit is configurable via `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MS` env vars.

**What the test does** (`server/tests/rateLimiter.test.js:40`):
1. In `beforeAll`, sets `RATE_LIMIT_MAX=3` and `RATE_LIMIT_WINDOW_MS=60000`, then re-imports `app` so the limiter picks up the env vars.
2. The previous test (`'allows requests under the limit'`) issues 3 requests to `GET /api/v1/__probe__`, exhausting the window.
3. This test issues a 4th request and captures the response.
4. Asserts `response.status === 429`.
5. Asserts the **return-body fields** with `toEqual` (deep equality on the full envelope):
   - `response.body.error === 'Too Many Requests'`
   - `response.body.message === 'Rate limit exceeded. Please try again later.'`

**Why this satisfies the rubric:** Exercises an Express middleware (composable HTTP handler) and a custom 429 response handler. Asserts on both named fields of the JSON envelope returned by the handler.

---

## How to Reproduce the Run

From the repository root:

```bash
cd server
npm test -- --coverage
```

The Jest config in `server/package.json` is wired to the `jest-html-reporters` reporter, which writes a self-contained HTML report directly to `tests/reports/server-coverage.html`. No extra capture commands are required — every run regenerates the report at the team-agreed location.

---

## Where the Evidence Lives

| Artifact | Path | Purpose |
|---|---|---|
| HTML test report | `tests/reports/server-coverage.html` | Framework-generated (jest-html-reporters): per-test pass/fail, durations, failure stack traces, and a coverage summary |
| Reporter assets | `tests/reports/jest-html-reporters-attach/` | JS/CSS bundle the HTML report needs (commit alongside the HTML) |
| Per-person results doc | `tests/assignments/nikola/test-results.md` | One-page summary of my run, pointing at the HTML above |

No screenshots are used; the HTML report is produced by the Jest reporter (`jest-html-reporters`).

---

## Test Framework

- **Runner:** Jest `^30.2.0`
- **HTTP assertions:** Supertest `^7.2.2`
- **Configuration:** `server/package.json` (`jest` block) — `testEnvironment: node`
- **CI integration:** Bitbucket Pipelines (`bitbucket-pipelines.yml`) runs `cd server && npm run test` on every PR to `dev` / `main`

---

## Notes for Graders

- All three tests live in the existing `server/tests/` directory and are already part of the CI run on every PR.
- This re-run was executed on `2026-04-24` against branch `STOCK-180-adding-comprehensive-unit-test`.
- **Quickest verification:** open `tests/reports/server-coverage.html` in a browser — every test appears with a pass/fail icon, expand any row for assertions and timing.
- Six pre-existing failures elsewhere in the suite are unrelated to the three plan-listed tests: 3 stale-import suite-load failures from the Alpha Vantage → Yahoo Finance migration, and 3 login tests bitten by rate-limiter state pollution. These are tracked as separate tech debt outside this assignment.
