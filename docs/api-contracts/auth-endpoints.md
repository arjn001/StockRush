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
