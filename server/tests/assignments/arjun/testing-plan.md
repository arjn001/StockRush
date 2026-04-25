# Arjun's Testing Plan - Spring Assignment 14

## Overview
This document outlines the unit testing strategy for authentication and trading APIs in StockRush.

## Features Selected for Testing

### 1. Auth Login Endpoint
**Code Location:** `server/src/controllers/authController.js` - `login()` function

**Why This Feature?**
- Critical user flow - all users must login
- Complex business logic with JWT tokens
- Multiple error scenarios to validate
- Security-sensitive operation

**Test Cases:**
1. Valid credentials return JWT token and user data
2. Invalid credentials return 401 Unauthorized
3. Missing email returns 400 Bad Request
4. Missing password returns 400 Bad Request
5. Non-existent user returns 401 Unauthorized

**Fields & Returns:**
- Input: `{ email: string, password: string }`
- Returns: `{ token: string, user: { id, email, username, balance } }`
- Errors: `401 Unauthorized`, `400 Bad Request`

### 2. Auth Register Endpoint
**Code Location:** `server/src/controllers/authController.js` - `register()` function

**Why This Feature?**
- New user onboarding flow
- Data validation and password hashing
- Duplicate user prevention
- Initial balance assignment (important for trading)

**Test Cases:**
1. New user registration succeeds with initial balance
2. Duplicate email returns 409 Conflict
3. Invalid email format returns 400 Bad Request
4. Missing username returns 400 Bad Request
5. Weak password returns 400 Bad Request

**Fields & Returns:**
- Input: `{ email: string, password: string, username: string }`
- Returns: `{ user: { id, email, username, balance }, token: string }`
- Errors: `400 Bad Request`, `409 Conflict`

### 3. Buy Trade Endpoint
**Code Location:** `server/src/controllers/tradeController.js` - `buy()` function

**Why This Feature?**
- Core business logic - users buy assets
- Financial calculations and balance validations
- Complex error handling for edge cases
- Important for testing portfolio impact

**Test Cases:**
1. Valid buy trade executes successfully
2. Insufficient balance returns 400 Bad Request
3. Invalid symbol returns 400 Bad Request
4. Zero or negative quantity returns 400 Bad Request
5. Valid buy updates user balance correctly

**Fields & Returns:**
- Input: `{ symbol: string, market_type: string, quantity: number, price: number }`
- Returns: `{ trade: { id, symbol, quantity, price, timestamp }, balance: number }`
- Errors: `400 Bad Request`, `500 Server Error`

## Testing Framework & Tools

- **Test Runner:** Jest
- **HTTP Testing:** Supertest (for API endpoints)
- **Mocking:** Jest mocks for database connections
- **Setup:** In-memory database for isolated testing

## Test Implementation Strategy

Tests will be structured as follows:

```javascript
describe('Authentication APIs', () => {
  describe('POST /api/v1/auth/login', () => {
    test('should login with valid credentials', () => { ... })
    test('should reject invalid credentials', () => { ... })
    test('should return 400 for missing fields', () => { ... })
  })
  
  describe('POST /api/v1/auth/register', () => {
    test('should register new user', () => { ... })
    test('should prevent duplicate email', () => { ... })
  })
})

describe('Trading APIs', () => {
  describe('POST /api/v1/trades/buy', () => {
    test('should execute buy trade', () => { ... })
    test('should reject insufficient balance', () => { ... })
    test('should validate input data', () => { ... })
  })
})