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

Per the Spring Assignment 14 rubric, this document records **3 unit tests** chosen from the StockRush server test suite, the units they exercise, and how to reproduce the run that produced the committed report. The tests target three distinct architectural layers (controller / service / middleware) and each asserts both the response status and the **return-object fields**, satisfying the rubric requirement that tests "must include use of their fields and 'return' objects."

The assignment permits reuse of tests defined in earlier sprints provided they are re-run; all three tests below were written in earlier sprints by the team, were re-run on `2026-04-24`, and the framework-generated report is committed alongside this plan.

---

## Tests Selected

| # | Unit Under Test | Layer | Test File | Test Case | Line |
|---|---|---|---|---|---|
| 1 | `POST /api/v1/auth/register` (controller + Zod `registerBody` schema + DB insert) | HTTP / controller | `server/tests/auth.test.js` | `Should register a new user successfully` | 31 |
| 2 | `POST /api/v1/trades/buy` (controller + `TradeService.executeBuy` + DB transaction) | Service / transaction | `server/tests/trades.test.js` | `Should execute a buy trade successfully` | 33 |
| 3 | `generalLimiter` middleware (`express-rate-limit` factory + custom `keyByUserOrIp` + 429 envelope) | Middleware | `server/tests/rateLimiter.test.js` | `returns 429 with the error envelope once the limit is exceeded` | 40 |

---

## Test 1 — Register a new user successfully

**Source under test:**
- Controller: `server/src/controllers/authController.js` (register handler)
- Validation: `server/src/validation/authSchemas.js` → `registerBody`
- Middleware chain: `validate(registerBody)` → `register`
- DB calls: 3 queries (email exists check, username exists check, INSERT user)

**What the test does** (`server/tests/auth.test.js:31`):
1. Mocks `db.query` with three sequential responses (no existing email, no existing username, returns inserted user row).
2. Issues `POST /api/v1/auth/register` via Supertest with body `{ username, email, password }`.
3. Asserts `response.status === 201`.
4. Asserts the **return-object fields**:
   - `response.body.message === 'Registration successful'`
   - `response.body.user.id` exists
   - `response.body.user.username === 'testuser'`
   - `response.body.user.email === 'test@example.com'`
   - `response.body.token` exists (JWT)

**Why this satisfies the rubric:** Exercises an API call (real HTTP request through Express middleware chain), asserts on multiple named fields of the return object, and verifies that the user object embedded in the response has the expected shape.

---

## Test 2 — Execute a buy trade successfully

**Source under test:**
- Controller: `server/src/controllers/tradeController.js`
- Service: `server/src/services/tradeService.js` → `executeBuy`
- Validation: `server/src/validation/tradeSchemas.js` → `tradeBody`
- DB: PostgreSQL transaction (BEGIN / SELECT balance / UPDATE balance / INSERT trade / UPSERT portfolio / COMMIT)
- Auth: JWT bearer token verification

**What the test does** (`server/tests/trades.test.js:33`):
1. Sets `JWT_SECRET` and signs a token for a test user.
2. Mocks `db.query` to return a sufficient balance and the inserted trade row.
3. Issues `POST /api/v1/trades/buy` via Supertest with `Authorization: Bearer <token>` and body `{ symbol, market_type, quantity, price }`.
4. Asserts `response.status === 201`.
5. Asserts the **return-object fields**:
   - `response.body.trade` is the inserted trade row (with `id`, `symbol`, `side: 'buy'`, `quantity`, `price`)
   - `response.body.balance` is the post-trade user balance (number)

**Why this satisfies the rubric:** Exercises a method (`executeBuy`) that owns multi-statement DB transaction logic and returns a structured object; the test verifies both the trade record and the updated balance — two distinct named fields of the return object.

---

## Test 3 — Rate limiter returns 429 with the error envelope

**Source under test:**
- Middleware: `server/src/middleware/rateLimiter.js` → `generalLimiter`
- Key generator: `keyByUserOrIp` (uses `req.user.id` if authenticated, else IPv6-normalized `req.ip`)
- 429 handler returns the standardized error envelope shape

**What the test does** (`server/tests/rateLimiter.test.js:40`):
1. Mounts a probe route `GET /api/v1/__probe__` behind `generalLimiter` configured with a low limit.
2. Issues requests until the limit is exceeded.
3. Asserts `response.status === 429`.
4. Asserts the **return-object fields**:
   - `response.body.error === 'Too Many Requests'`
   - `response.body.message === 'Rate limit exceeded. Please try again later.'`

**Why this satisfies the rubric:** Exercises a middleware (composable Express handler) and a custom 429 response handler; asserts on both named fields of the return JSON envelope.

---

## How to Reproduce the Run

From the repository root:

```bash
cd server
npm test -- --coverage --verbose 2>&1 | tee ../docs/testing/reports/test-output.txt
```

This runs the entire Jest suite (the three tests above are part of it) and:
- Captures pass/fail per test, including the three named tests above, into `reports/test-output.txt`.
- Generates the Jest coverage HTML at `server/coverage/lcov-report/index.html` (Jest's built-in `lcov` reporter is enabled by default when `--coverage` is passed).

The HTML coverage tree is then copied into `docs/testing/reports/coverage/` so it is checked in alongside this plan and viewable directly from Bitbucket.

```bash
mkdir -p docs/testing/reports/coverage
cp -r server/coverage/lcov-report/. docs/testing/reports/coverage/
```

---

## Where the Evidence Lives

| Artifact | Path | Purpose |
|---|---|---|
| Per-test pass/fail log | `docs/testing/reports/test-output.txt` | Captured stdout from `jest --verbose` showing every test's name and result |
| Coverage report (HTML) | `docs/testing/reports/coverage/index.html` | Framework-generated, interactive coverage view per source file |

No screenshots are used; both artifacts are produced by the testing framework (Jest 30.2.0).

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
- The coverage report is self-contained (HTML + CSS + JS); open `docs/testing/reports/coverage/index.html` directly from a clone or from the Bitbucket source view.
