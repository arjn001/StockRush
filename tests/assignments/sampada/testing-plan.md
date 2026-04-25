# Sampada - Testing Plan for Client React Hooks & Utils
**JIRA Task**: STOCK-188  
**Assigned**: Sampada N  
**Date**: April 24, 2026  
**Framework**: Vitest + React Testing Library  
**Scope**: Client React Hooks & Utility Functions

---

## Overview
This document outlines the testing strategy for 3 critical client-side utilities and hooks in the StockRush application. These components handle authentication state, form validation, and portfolio data management — all critical to user experience.

---

## Test 1: Validators Utility Functions

**File**: `client/src/utils/validators.ts`  
**Functions to Test**:
- `validateEmail(email: string): string | null`
- `validatePassword(password: string): string | null`
- `validateUsername(username: string): string | null`

### Why This?
- **Importance**: These validators are used across signup/login forms to ensure data integrity
- **Complexity**: Regex patterns, multi-condition logic, specific error messages
- **Coverage**: Edge cases (empty, too short, missing chars, invalid format)

### Test Cases

#### validateEmail()
| Input | Expected Output | Scenario |
|-------|-----------------|----------|
| `""` | `"Email is required"` | Empty string |
| `"invalid"` | `"Please provide a valid email address"` | Invalid format |
| `"user@domain.com"` | `null` | Valid email |
| `"user+tag@domain.co.uk"` | `null` | Valid with subdomain |

#### validatePassword()
| Input | Expected Output | Scenario |
|-------|-----------------|----------|
| `""` | `"Password is required"` | Empty string |
| `"short"` | `"Password must be at least 8 characters"` | Too short |
| `"nouppercase123"` | `"Password must include an uppercase letter"` | Missing uppercase |
| `"NOLOWERCASE123"` | `"Password must include a lowercase letter"` | Missing lowercase |
| `"NoNumbers"` | `"Password must include a number"` | Missing digit |
| `"ValidPass123"` | `null` | Valid password |

#### validateUsername()
| Input | Expected Output | Scenario |
|-------|-----------------|----------|
| `""` | `"Username is required"` | Empty string |
| `"ab"` | `"Username must be 3-50 characters, alphanumeric and underscores only"` | Too short |
| `"user@name"` | `"Username must be 3-50 characters, alphanumeric and underscores only"` | Invalid chars |
| `"valid_user_123"` | `null` | Valid username |

---

## Test 2: useCurrentUser React Hook

**File**: `client/src/hooks/useCurrentUser.ts`  
**Hook**: `useCurrentUser(): User | null`

### Why This?
- **Importance**: Core authentication state hook used globally across the app
- **Complexity**: localStorage interaction, JSON parsing with error handling, React memoization
- **Coverage**: Valid user object, corrupted JSON, missing data scenarios

### Test Cases

| Scenario | Setup | Expected Result |
|----------|-------|-----------------|
| Valid user in localStorage | Set `user` JSON string with valid User object | Returns parsed User object |
| No user stored | localStorage is empty | Returns `null` |
| Corrupted JSON | localStorage contains invalid JSON string | Returns `null` (catches error) |
| localStorage null | `localStorage.getItem()` returns `null` | Returns `null` |
| Memoization works | Same localStorage value on re-render | Same object reference |

### Implementation Details
- Mock `localStorage` using `beforeEach`/`afterEach`
- Test that invalid JSON doesn't throw, but returns `null`
- Verify memoization prevents unnecessary re-parsing

---

## Test 3: usePortfolioSummary React Hook

**File**: `client/src/hooks/usePortfolioSummary.ts`  
**Hook**: `usePortfolioSummary(): { data, loading, error }`

### Why This?
- **Importance**: Fetches critical portfolio data displayed on dashboard and portfolio page
- **Complexity**: Async operations, parallel API calls, error handling, data transformation
- **Coverage**: Success path, partial failures, complete failures

### Test Cases

| Scenario | Setup | Expected Result |
|----------|-------|-----------------|
| Successful load | Mock API returns summary + holdings | `data` populated, `loading=false`, `error=null` |
| Parallel API calls succeed | Both `getPortfolioSummary` and `getPortfolioHoldings` succeed | Correct total value calculated |
| One price fetch fails | `getCryptoPrice()` fails for one asset | Fallback to `avg_buy_price` |
| API call fails | Network error on initial load | `error` set, `loading=false` |
| Component unmounts before load | Request is cancelled during fetch | State not updated |
| Loading state | During initial fetch | `loading=true` |

### Implementation Details
- Mock `marketService` functions
- Test async behavior with `waitFor()` from React Testing Library
- Verify cleanup on unmount (cancelled flag)
- Test error recovery

---

## Testing Framework & Tools

| Tool | Purpose |
|------|---------|
| **Vitest** | Fast unit test runner optimized for Vite |
| **React Testing Library** | Hook testing with `renderHook()` and `act()` |
| **jest.mock()** | Mock localStorage and API services |
| **@testing-library/react** | `waitFor()`, `renderHook()` utilities |

---

## Expected Deliverables

1. ✅ `sampada-validators.test.ts` - 12+ test cases for validation functions
2. ✅ `sampada-useCurrentUser.test.ts` - 5+ test cases for auth hook
3. ✅ `sampada-usePortfolioSummary.test.ts` - 6+ test cases for portfolio hook
4. ✅ Coverage reports (HTML + summary)
5. ✅ Test execution results in `test-results.md`

---

## Success Criteria

- All tests pass with >80% coverage for tested functions
- Each test includes setup, execution, and assertion phases
- Error scenarios are properly handled and tested
- Mocks are properly isolated to prevent cross-test contamination

---

## Branch Info
- **Plan Branch**: `branch-plan-sampada` (STOCK-188)
- **Exec Branch**: `branch-exec-sampada` (STOCK-189)
