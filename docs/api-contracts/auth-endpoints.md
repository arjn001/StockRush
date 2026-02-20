# StockRush API Contracts — Authentication Endpoints

**Base URL:** `/api/v1/auth`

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

**Validation Rules:**
- `username`: Required, 3-50 characters, alphanumeric and underscores only, must be unique
- `email`: Required, valid email format, must be unique
- `password`: Required, minimum 8 characters, at least one uppercase, one lowercase, one number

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

| Status | Condition | Response |
|--------|-----------|----------|
| 400 | Missing required fields | `{"error": "Username, email, and password are required"}` |
| 400 | Password too weak | `{"error": "Password must be at least 8 characters with uppercase, lowercase, and a number"}` |
| 400 | Invalid email format | `{"error": "Please provide a valid email address"}` |
| 409 | Email already exists | `{"error": "An account with this email already exists"}` |
| 409 | Username already exists | `{"error": "This username is already taken"}` |
| 500 | Server error | `{"error": "Internal server error"}` |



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

**Validation Rules:**
- `email`: Required, valid email format
- `password`: Required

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

| Status | Condition | Response |
|--------|-----------|----------|
| 400 | Missing fields | `{"error": "Email and password are required"}` |
| 401 | Wrong credentials | `{"error": "Invalid email or password"}` |
| 500 | Server error | `{"error": "Internal server error"}` |

**Security Note:** Error message does not reveal whether the email or password was incorrect to prevent account enumeration.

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

| Status | Condition | Response |
|--------|-----------|----------|
| 401 | No token provided | `{"error": "Access denied. No token provided."}` |
| 401 | Invalid/expired token | `{"error": "Invalid or expired token"}` |
| 404 | User not found | `{"error": "User not found"}` |

---

