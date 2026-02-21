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

