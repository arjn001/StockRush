const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logger = require('../config/logger');
const db = require('../config/db');
const { getPreferences, updatePreferences } = require('../services/preferenceService');

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    // Validate username format (3-50 chars, alphanumeric and underscores)
    const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;
    if (!usernameRegex.test(username)) {
      return res.status(400).json({ error: 'Username must be 3-50 characters, alphanumeric and underscores only' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    // Validate password strength (min 8 chars, uppercase, lowercase, number)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ error: 'Password must be at least 8 characters with uppercase, lowercase, and a number' });
    }

    // Check if email already exists
    const emailCheck = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (emailCheck.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Check if username already exists
    const usernameCheck = await db.query('SELECT id FROM users WHERE username = $1', [username]);
    if (usernameCheck.rows.length > 0) {
      return res.status(409).json({ error: 'This username is already taken' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user with $10,000 default balance
    const result = await db.query(
      `INSERT INTO users (username, email, password_hash, balance, xp, level)
       VALUES ($1, $2, $3, 10000.00, 0, 1)
       RETURNING id, username, email, balance, xp, level, created_at`,
      [username, email, passwordHash]
    );

    const user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    res.status(201).json({
    message: 'Registration successful',
    user: {
        id: user.id,
        username: user.username,
        email: user.email,
        balance: parseFloat(user.balance),
        xp: user.xp,
        level: user.level,
        created_at: user.created_at,
    },
    token,
    });

} catch (error) {
    logger.error({ error: error.message }, 'Registration error');
    res.status(500).json({ error: 'Internal server error' });
}
};

/**
 * Login endpoint - Authenticates user and returns JWT token
 * 
 * Steps:
 * 1. Validate email and password are provided
 * 2. Check email format with regex
 * 3. Query database for user with matching email
 * 4. Use bcrypt.compare() to verify password against stored hash
 * 5. Generate JWT token with user id and email
 * 6. Return token and user data (excluding password_hash)
 * 
 * Security notes:
 * - Never return different errors for "email not found" vs "wrong password"
 * - This prevents attackers from discovering which emails have accounts
 * - Password hash is never sent in the response
 */

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

 // Find user in database
    
 // Find user by email
 const result = await db.query(
  'SELECT * FROM users WHERE email = $1',
  [email]
);

// If user doesn't exist, return error (don't reveal which field is wrong)
if (result.rows.length === 0) {
  return res.status(401).json({ error: 'Invalid email or password' });
}

const user = result.rows[0];


// Compare submitted password with stored hash
const isPasswordValid = await bcrypt.compare(password, user.password_hash);

if (!isPasswordValid) {
return res.status(401).json({ error: 'Invalid email or password' });
}

//Generate JWT token

const token = jwt.sign(
  { id: user.id, email: user.email },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
);

// Return success response matching API contract
res.status(200).json({
  message: 'Login successful',
  user: {
    id: user.id,
    username: user.username,
    email: user.email,
    balance: parseFloat(user.balance),
    xp: user.xp,
    level: user.level,
    created_at: user.created_at,
  },
  token,
});

} catch (error) {
logger.error({ error: error.message }, 'Login error');
res.status(500).json({ error: 'Internal server error' });
}
};       

/**
 * Get current user profile
 * 
 * Protected route - requires valid JWT token
 * Returns the authenticated user's full profile data
 */
const me = async (req, res) => {
  try {
    const userId = req.user.id; // From authMiddleware

    const result = await db.query(
      'SELECT id, username, email, balance, xp, level, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    res.status(200).json({
      message: 'User profile retrieved',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        balance: parseFloat(user.balance),
        xp: user.xp,
        level: user.level,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Get me error');
    res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * GET /api/v1/auth/me/preferences
 * Returns the authenticated user's preferences merged with defaults.
 * Angelica uses this to initialise UI settings on app load.
 */
const getMyPreferences = async (req, res) => {
  try {
    const preferences = await getPreferences(req.user.id);

    if (!preferences) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json({ preferences });
  } catch (error) {
    logger.error({ error: error.message }, 'Get preferences error');
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * PATCH /api/v1/auth/me/preferences
 * Merges the request body into the user's stored preferences.
 * Only the keys sent are updated — other preferences are preserved.
 * Angelica sends only the key that changed, e.g. { "theme": "light" }.
 */
const updateMyPreferences = async (req, res) => {
  try {
    const updates = req.body;

    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No preferences provided to update' });
    }

    const preferences = await updatePreferences(req.user.id, updates);

    if (!preferences) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json({ preferences });
  } catch (error) {
    logger.error({ error: error.message }, 'Update preferences error');
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { register, login, me, getMyPreferences, updateMyPreferences };