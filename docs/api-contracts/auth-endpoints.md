# StockRush API Contracts — Authentication Endpoints

**Base URL:** `/api/v1/auth`

All non-2xx responses follow the [error envelope](./error-envelope.md):
`{ error, code, details? }`. Tables below show only the `code` for each
condition; the `error` string is human-facing and not stable.

---

## POST /api/v1/auth/register

Creates a new user account with a $10,000 virtual wallet.

**Request Body:**
```json
{
    "username": "arjun_trader",
    "email": "arjun@example.com",
    "password": "SecurePass123!"
}
```

**Validation** (Zod, `server/src/validation/authSchemas.js → registerBody`):
- `username`: string matching `/^[a-zA-Z0-9_]{3,50}$/`, must be unique
- `email`: string matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, must be unique
- `password`: string matching `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/`

Field-level failures return `400 VALIDATION_FAILED` with a `details` array
of `{ path, message }`. Uniqueness is checked after schema validation and
returns `409 CONFLICT`.

**Success Response (201 Created):**
```json
{
    "message": "Registration successful",
    "user": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "username": "arjun_trader",
        "email": "arjun@example.com",
        "balance": 10000.00,
        "xp": 0,
        "level": 1,
        "created_at": "2026-02-16T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```
**Error Responses:**

| Status | `code`               | Condition |
|--------|----------------------|-----------|
| 400    | `VALIDATION_FAILED`  | Any field fails the Zod schema (missing, wrong type, regex mismatch). `details` lists each offending path. |
| 409    | `CONFLICT`           | Email or username already taken. |
| 500    | `INTERNAL_ERROR`     | Unhandled server error. |



---

## POST /api/v1/auth/login

Authenticates a user and returns a JWT token.

**Request Body:**
```json
{
    "email": "arjun@example.com",
    "password": "SecurePass123!"
}
```

**Validation** (Zod, `server/src/validation/authSchemas.js → loginBody`):
- `email`: string matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- `password`: non-empty string

Field-level failures return `400 VALIDATION_FAILED`.

**Success Response (200 OK):**
```json
{
    "message": "Login successful",
    "user": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "username": "arjun_trader",
        "email": "arjun@example.com",
        "balance": 10000.00,
        "xp": 0,
        "level": 1,
        "created_at": "2026-02-16T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```
**Error Responses:**

| Status | `code`                 | Condition |
|--------|------------------------|-----------|
| 400    | `VALIDATION_FAILED`    | `email`/`password` missing or malformed. |
| 401    | `INVALID_CREDENTIALS`  | Email or password incorrect. |
| 500    | `INTERNAL_ERROR`       | Unhandled server error. |

**Security Note:** `INVALID_CREDENTIALS` is returned for both unknown email
and wrong password to prevent account enumeration.

---

## GET /api/v1/auth/me

Returns the currently authenticated user's profile.

**Headers:**
```
Authorization: Bearer <JWT_TOKEN>
```

**Success Response (200 OK):**
```json
{
    "user": {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "username": "arjun_trader",
        "email": "arjun@example.com",
        "balance": 10000.00,
        "xp": 0,
        "level": 1,
        "created_at": "2026-02-16T10:30:00Z"
    }
}
```

**Error Responses:**

| Status | `code`         | Condition |
|--------|----------------|-----------|
| 401    | `UNAUTHORIZED` | No token, or token invalid/expired. |
| 404    | `NOT_FOUND`    | Token decoded successfully but the user no longer exists. |

---

## JWT Token Configuration

- **Algorithm:** HS256
- **Expiration:** 24 hours
- **Secret:** Stored in environment variable `JWT_SECRET`
- **Payload:** `{ id, email, iat, exp }`

---

## Auth Middleware

Runs on all protected routes.

**Flow:**
1. Extract token from `Authorization: Bearer <token>` header
2. If no token → return 401
3. Verify token using `JWT_SECRET`
4. If invalid/expired → return 401
5. Attach `req.user = { id, email }` to request
6. Call `next()`

**Protected Routes:** All `/api/v1/trades/*`, `/api/v1/portfolio/*`, `/api/v1/leaderboard/*`, `/api/v1/watchlist/*`, `GET /api/v1/auth/me`

**Public Routes:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/markets/*`
