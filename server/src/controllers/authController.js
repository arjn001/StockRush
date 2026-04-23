const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { getPreferences, updatePreferences } = require('../services/preferenceService');
const { HttpError, ErrorCodes } = require('../utils/errors');

const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    const emailCheck = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (emailCheck.rows.length > 0) {
      return next(
        new HttpError(409, ErrorCodes.CONFLICT, 'An account with this email already exists')
      );
    }

    const usernameCheck = await db.query('SELECT id FROM users WHERE username = $1', [username]);
    if (usernameCheck.rows.length > 0) {
      return next(
        new HttpError(409, ErrorCodes.CONFLICT, 'This username is already taken')
      );
    }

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
    next(error);
  }
};

/**
 * Login endpoint - returns a JWT on valid credentials.
 *
 * Security: returns the same generic error for "email not found" and
 * "wrong password" so attackers can't enumerate accounts. Password
 * hashes are never included in the response.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return next(
        new HttpError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password')
      );
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return next(
        new HttpError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password')
      );
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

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
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      'SELECT id, username, email, balance, xp, level, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return next(new HttpError(404, ErrorCodes.NOT_FOUND, 'User not found'));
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
    next(error);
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