# STOCK-62: JWT and bcrypt Authentication Flow in Express

**Researcher:** Sampada Niroula
**Sprint:** 1  
**Hours:** 2.5  
**Status:** Complete  
**Dependent Task:** STOCK-22-3— Implement login endpoint with JWT token generation

---

## 1. What Problem Are We Solving?

StockRush needs a secure way to:
1. **Store user passwords safely** — if our database is compromised, hackers shouldn't be able to read passwords
2. **Keep users logged in** — after logging in, users shouldn't have to re-enter credentials on every page
3. **Protect private routes** — only authenticated users should access portfolio, trades, and account pages

This is where **bcrypt** (password hashing) and **JWT** (session management) come in.

---

## 2. bcrypt — Password Hashing

### 2.1 What is Hashing?

Hashing is a **one-way function** that scrambles a password into a fixed-length string. It's irreversible — you can never "decrypt" a hash back to the original password.

**Example:**
```
Password: "SecurePass123!"
↓ bcrypt hashing
Hash: "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
```

If someone steals our database, they see the hash, not the actual password. They'd have to try billions of guesses (brute force attack) to crack it, which bcrypt makes extremely slow on purpose.

### 2.2 Why bcrypt Specifically?

There are many hashing algorithms (MD5, SHA-256, etc.), but bcrypt is designed for passwords because:
- **Adaptive** — you control how slow it is with "salt rounds"
- **Salted** — adds random data so identical passwords produce different hashes
- **Slow by design** — makes brute force attacks impractical

**What are salt rounds?**  
The number of times bcrypt hashes the password. Higher = more secure but slower.

| Salt Rounds | Time to Hash | Security Level |
|-------------|--------------|----------------|
| 8 | ~40ms | Minimum acceptable |
| 10 | ~160ms | **Industry standard (we'll use this)** |
| 12 | ~640ms | High security (overkill for StockRush) |

For StockRush, **10 rounds** is the sweet spot — secure enough to stop attackers, fast enough that users don't wait.

### 2.3 How bcrypt Works in Our Auth Flow

#### Registration (storing the password)
```javascript
const bcrypt = require('bcrypt');

// User submits password during registration
const plainPassword = req.body.password; // "SecurePass123!"

// Hash it before saving to database
const saltRounds = 10;
const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);
// Result: "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"

// Save the hash to PostgreSQL (never the plain password)
await pool.query(
  'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
  [email, hashedPassword]
);
```

The `password_hash` column in our database only stores hashes. If someone dumps the database, they see gibberish.

#### Login (verifying the password)
```javascript
// User submits password during login
const submittedPassword = req.body.password; // "SecurePass123!"

// Fetch the hash from database
const result = await pool.query('SELECT password_hash FROM users WHERE email = $1', [email]);
const storedHash = result.rows[0].password_hash;

// Compare submitted password to stored hash
const isMatch = await bcrypt.compare(submittedPassword, storedHash);
// Returns true if password is correct, false if wrong

if (isMatch) {
  // Password correct → generate JWT and log them in
} else {
  // Password wrong → return 401 error
}
```

**Key insight:** We never decrypt the hash. We hash the submitted password and see if it matches.

### 2.4 Installation & Basic Usage

```bash
npm install bcrypt
```

```javascript
const bcrypt = require('bcrypt');

// Hash a password (registration)
const hash = await bcrypt.hash('myPassword', 10);

// Compare a password (login)
const match = await bcrypt.compare('myPassword', hash); // true
const wrong = await bcrypt.compare('wrongPass', hash);  // false
```

---

## 3. JWT — JSON Web Tokens

### 3.1 The Problem JWT Solves

After a user logs in, how does the server remember they're authenticated? There are two approaches:

| Approach | How It Works | Problem |
|----------|--------------|---------|
| **Sessions** | Server stores logged-in users in memory or database | Doesn't scale well; hard to use across multiple servers |
| **JWT** | Server gives user a signed token; user sends it back on every request | Stateless; server doesn't store anything |

StockRush uses **JWT** because it's simpler and works perfectly for our needs.

### 3.2 What is a JWT?

A JWT is a compact, URL-safe string made of three parts separated by dots:

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjU1MGU4NDAwLWUyOWIiLCJlbWFpbCI6ImFyanVuQGV4YW1wbGUuY29tIiwiaWF0IjoxNzA3MTM2MjAwLCJleHAiOjE3MDcyMjI2MDB9.4K8x3Z9y5T2W1qP7vN6mR8sL4cJ0dF1eU3hG9iO5aK
```

Breaking it down:

```
HEADER.PAYLOAD.SIGNATURE
```

1. **Header** — metadata (algorithm used: HS256)
2. **Payload** — the actual data (user ID, email, expiration time)
3. **Signature** — proof it hasn't been tampered with

The payload is **not encrypted** — anyone can decode it. But without the secret key, no one can **modify** it.

### 3.3 How JWT Works in Our Auth Flow

#### After Login — Creating the Token
```javascript
const jwt = require('jsonwebtoken');

// User successfully logged in
const user = { id: '550e8400-e29b-41d4-a716-446655440000', email: 'arjun@example.com' };

// Create a JWT token
const token = jwt.sign(
  { id: user.id, email: user.email },  // Payload (data we want to store)
  process.env.JWT_SECRET,              // Secret key (only our server knows this)
  { expiresIn: '24h' }                 // Token expires after 24 hours
);

// Send token to the frontend
res.json({
  message: 'Login successful',
  token: token,
  user: user
});
```

The frontend (React) stores this token in **localStorage** or a **cookie**.

#### Accessing Protected Routes — Verifying the Token
```javascript
// User tries to access their portfolio
// Request header: Authorization: Bearer <token>

function authMiddleware(req, res, next) {
  // Extract token from Authorization header
  const authHeader = req.headers.authorization; // "Bearer eyJhbGci..."
  const token = authHeader && authHeader.split(' ')[1]; // Get token part

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    // Verify the token using our secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded = { id: '550e8400...', email: 'arjun@example.com', iat: ..., exp: ... }

    // Attach user info to request so routes can use it
    req.user = decoded;
    next(); // Continue to the actual route handler

  } catch (error) {
    // Token is invalid or expired
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Use middleware on protected routes
app.get('/api/v1/portfolio', authMiddleware, (req, res) => {
  const userId = req.user.id; // Available because middleware set it
  // Fetch user's portfolio from database
});
```

### 3.4 JWT Expiration

Tokens expire after 24 hours (as per our API contract). After that, the user must log in again.

**Why expire tokens?**
- If someone steals a token, it's only useful for 24 hours
- If a user's account is compromised, changing their password doesn't help if old tokens work forever
- Forces users to re-authenticate periodically (mild security boost)

```javascript
// When verifying an expired token
jwt.verify(expiredToken, process.env.JWT_SECRET);
// Throws error: "TokenExpiredError: jwt expired"
```

### 3.5 Installation & Basic Usage

```bash
npm install jsonwebtoken
```

```javascript
const jwt = require('jsonwebtoken');

// Create a token (after login)
const token = jwt.sign({ userId: 123 }, 'my-secret-key', { expiresIn: '24h' });

// Verify a token (on protected routes)
try {
  const decoded = jwt.verify(token, 'my-secret-key');
  console.log(decoded); // { userId: 123, iat: ..., exp: ... }
} catch (err) {
  console.log('Invalid token');
}
```

---

## 4. Full Authentication Flow in StockRush

Here's how bcrypt and JWT work together from start to finish:

### Registration Flow
```
1. User submits email + password
   ↓
2. Express validates input (email format, password length, etc.)
   ↓
3. Check if email already exists in database
   ↓
4. bcrypt.hash() → hash the password with 10 salt rounds
   ↓
5. INSERT user into PostgreSQL with hashed password
   ↓
6. CREATE virtual wallet with $10,000 linked to user
   ↓
7. jwt.sign() → generate token with user ID and email
   ↓
8. Return token + user data to frontend
```

### Login Flow
```
1. User submits email + password
   ↓
2. SELECT user from PostgreSQL WHERE email = ?
   ↓
3. If no user found → return 401 "Invalid email or password"
   ↓
4. bcrypt.compare() → compare submitted password with stored hash
   ↓
5. If password wrong → return 401 "Invalid email or password"
   ↓
6. jwt.sign() → generate token with user ID and email
   ↓
7. Return token + user data to frontend
```

### Protected Route Access Flow
```
1. User requests /api/v1/portfolio
   ↓
2. authMiddleware extracts token from Authorization header
   ↓
3. If no token → return 401 "Access denied"
   ↓
4. jwt.verify() → verify token signature and expiration
   ↓
5. If invalid/expired → return 401 "Invalid or expired token"
   ↓
6. If valid → attach req.user = { id, email } and continue
   ↓
7. Route handler uses req.user.id to fetch user's data
```

---

## 5. Security Best Practices

### 5.1 Environment Variables
**NEVER hardcode the JWT secret in code.** Store it in `.env`:

```bash
# .env
JWT_SECRET=a_very_long_random_string_that_nobody_can_guess_12345abcdef
DATABASE_URL=postgresql://user:password@localhost:5432/stockrush
```

```javascript
// Load environment variables
require('dotenv').config();

const secret = process.env.JWT_SECRET;
```

### 5.2 Password Requirements
Based on our API contract, StockRush requires:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

```javascript
function validatePassword(password) {
  if (password.length < 8) return false;
  if (!/[A-Z]/.test(password)) return false; // No uppercase
  if (!/[a-z]/.test(password)) return false; // No lowercase
  if (!/[0-9]/.test(password)) return false; // No number
  return true;
}
```

### 5.3 Error Messages (Preventing Account Enumeration)
When login fails, **never reveal whether the email or password was wrong.** Always return the same generic message:

```javascript
// BAD — reveals which field is wrong
if (userNotFound) return res.status(401).json({ error: 'Email does not exist' });
if (passwordWrong) return res.status(401).json({ error: 'Password is incorrect' });

// GOOD — same message for both cases
return res.status(401).json({ error: 'Invalid email or password' });
```

This prevents attackers from using login to discover which emails have accounts.

### 5.4 HTTPS in Production
JWT tokens in the Authorization header are sent on every request. If the connection isn't encrypted (HTTP), anyone on the network can steal tokens.

**In production, always use HTTPS.** This encrypts all traffic between the frontend and backend.

---

## 6. Code Structure for StockRush

Based on our folder structure, here's where the authentication code will live:

```
server/
├── controllers/
│   └── authController.js      ← bcrypt.hash() and jwt.sign() logic
├── middleware/
│   └── authMiddleware.js      ← jwt.verify() for protected routes
├── routes/
│   └── authRoutes.js          ← POST /register, POST /login, GET /me
├── utils/
│   └── validators.js          ← Password validation, email format checks
└── .env                       ← JWT_SECRET stored here
```

### authController.js (Login Function)
```javascript
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Success response (matches API contract)
    res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        balance: parseFloat(user.balance),
        xp: user.xp,
        level: user.level,
        created_at: user.created_at
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
```

### authMiddleware.js
```javascript
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, iat, exp }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = authMiddleware;
```

### Usage in Routes
```javascript
const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Public routes (no middleware)
router.post('/api/v1/auth/register', registerController);
router.post('/api/v1/auth/login', loginController);

// Protected routes (require authMiddleware)
router.get('/api/v1/portfolio', authMiddleware, getPortfolio);
router.post('/api/v1/trades', authMiddleware, executeTrade);
router.get('/api/v1/auth/me', authMiddleware, getCurrentUser);

module.exports = router;
```

---

## 7. Testing the Authentication Flow

### Manual Testing with curl

```bash
# 1. Register a new user
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'

# Response includes a token:
# { "message": "Registration successful", "token": "eyJhbG...", "user": {...} }

# 2. Login with the same credentials
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'

# Save the token from the response

# 3. Access a protected route
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Should return the user's profile
```

### Unit Testing with Jest

```javascript
// tests/auth.test.js
const request = require('supertest');
const app = require('../server/index');

describe('Authentication', () => {
  test('Login with correct credentials returns token', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test@example.com',
        password: 'SecurePass123!'
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user.email).toBe('test@example.com');
  });

  test('Login with wrong password returns 401', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'test@example.com',
        password: 'WrongPassword'
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid email or password');
  });

  test('Accessing protected route without token returns 401', async () => {
    const response = await request(app)
      .get('/api/v1/portfolio');

    expect(response.status).toBe(401);
  });
});
```

---

## 8. Common Pitfalls & Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| "jwt malformed" error | Token format is wrong | Check Authorization header format: `Bearer <token>` |
| "jwt must be provided" | No token sent | Frontend needs to include token in every request |
| bcrypt.compare() always returns false | Saved plain password instead of hash | Make sure to bcrypt.hash() before saving |
| Token never expires | Forgot `expiresIn` option | Add `{ expiresIn: '24h' }` to jwt.sign() |
| Can't decode token in frontend | Using wrong secret | Frontend should NOT decode tokens; send to backend |
| "Cannot read property 'id' of undefined" | req.user not set | Make sure authMiddleware runs before route handler |

---

## 9. What I Learned & Next Steps

### Key Takeaways
1. **bcrypt** makes it impossible to reverse passwords even if the database is stolen
2. **JWT** lets us avoid storing session data on the server — everything is in the token
3. The secret key is critical — if it leaks, anyone can forge tokens
4. Always use environment variables for secrets
5. Password validation and error messages need to balance security with user experience

### How This Applies to My Tasks
- **STOCK-XX (Implement login endpoint)**: I'll use bcrypt.compare() to verify passwords and jwt.sign() to generate tokens following the exact structure defined in `docs/api-contracts/auth-endpoints.md`
- **STOCK-XX (Create auth middleware)**: I'll build the middleware that runs jwt.verify() on every protected route and attaches req.user
- The registration endpoint (being built by [Teammate Name]) will use bcrypt.hash() to store passwords securely

### Dependencies
- npm packages: `bcrypt`, `jsonwebtoken`, `dotenv`
- PostgreSQL table: `users` (from STOCK-16 migration)
- Environment variable: `JWT_SECRET` (needs to be added to `.env`)

---

## 10. References

- [bcrypt npm package](https://www.npmjs.com/package/bcrypt)
- [jsonwebtoken npm package](https://www.npmjs.com/package/jsonwebtoken)
- [JWT.io — Decode and inspect JWTs](https://jwt.io/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- StockRush API Contract: `docs/api-contracts/auth-endpoints.md`