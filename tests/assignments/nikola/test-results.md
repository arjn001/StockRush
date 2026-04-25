# Sprint 14 — Nikola's Test Execution Results

**Owner:** Nikola Markovic (`was64@txstate.edu`)
**Sprint:** 14 (Spring Assignment 14)
**Jira:** STOCK-180
**Branch:** `STOCK-180-adding-comprehensive-unit-test`
**Date executed:** 2026-04-24
**Plan reference:** [`testing-plan.md`](./testing-plan.md) (this directory)

---

## Outcome

All three plan-listed tests **passed**.

| Status | Test File | Test Case |
|---|---|---|
| ✅ PASSED | `server/tests/realtime/subscriptionRegistry.test.js:11` | `first add returns refCount 1 and marks the entry active` |
| ✅ PASSED | `server/tests/realtime/providers/stockProvider.test.js:43` | `single symbol success returns one ok result with the normalized PriceUpdate shape` |
| ✅ PASSED | `server/tests/rateLimiter.test.js:40` | `returns 429 with the error envelope once the limit is exceeded` |

All three tests are authored by me (verified via `git blame`).

---

## How to Reproduce

```bash
cd server
npm test -- --coverage
```

The `jest-html-reporters` reporter (configured in `server/package.json`'s `jest.reporters` block) writes a self-contained HTML report directly to `tests/reports/server-coverage.html`. No extra capture flags or copy steps are needed.

---

## Detailed Evidence

- **HTML test report (primary):** [`../../reports/server-coverage.html`](../../reports/server-coverage.html) — open in a browser; every test has a pass/fail icon, expand any row for assertions and durations. A coverage summary is included at the top.
- **Reporter assets:** `../../reports/jest-html-reporters-attach/` — JS/CSS the HTML uses; both must be checked in.

---

## Suite-Wide Summary

The full Jest suite contains 159 tests across 15 suites. On this run:
- **156 passed, 3 failed** (the 3 failures are in `auth.test.js` login tests, caused by `authLimiter` state polluting across describe blocks — unrelated to my 3 plan tests).
- **11 suites passed, 4 failed** (the 4th suite-load failure is `markets.test.js`, `adapters.test.js`, and `services.test.js`, which import `alphaVantageService` / `alphaVantageAdapter` modules removed in STOCK-101 — unrelated to my 3 plan tests).

These pre-existing failures are tech debt on `dev`, not introduced by this assignment. They are visible in the HTML report alongside the passing tests.
