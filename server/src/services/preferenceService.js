/**
 * Preference Service
 * Author: Aleena
 * STOCK-159
 *
 * Reads and writes user preferences stored as JSONB in the users table.
 *
 * Design:
 *   - The database stores only what the user has explicitly set (may be {}).
 *   - On read, we merge stored preferences with DEFAULT_PREFERENCES so the
 *     API always returns a complete object — Angelica never needs to handle
 *     missing keys on the frontend.
 *   - On write, PostgreSQL's || (jsonb concat) operator merges the incoming
 *     patch into the existing stored object. This is shallow merge — only
 *     the keys sent in the request are updated, everything else is preserved.
 */

const db = require('../config/db');

// Application-level defaults — returned for any key the user hasn't set yet.
// Add new keys here as Angelica's UI grows.
const DEFAULT_PREFERENCES = {
  theme:         'dark',
  layout:        'default',
  density:       'comfortable',
  notifications: true,
  currency:      'USD',
};

/**
 * Returns the user's preferences merged with defaults.
 * Keys explicitly set by the user override the defaults.
 *
 * @param {string} userId
 * @returns {object} merged preferences object
 */
const getPreferences = async (userId) => {
  const result = await db.query(
    'SELECT preferences FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) return null;

  const stored = result.rows[0].preferences ?? {};

  // Defaults first so user-set values always win
  return { ...DEFAULT_PREFERENCES, ...stored };
};

/**
 * Merges incoming updates into the user's stored preferences.
 * Uses PostgreSQL's || operator which shallow-merges JSONB objects —
 * only the keys in the update are changed, others are preserved.
 *
 * @param {string} userId
 * @param {object} updates  - partial preferences object from the PATCH body
 * @returns {object} updated preferences merged with defaults
 */
const updatePreferences = async (userId, updates) => {
  const result = await db.query(
    `UPDATE users
     SET preferences = preferences || $2::jsonb,
         updated_at  = NOW()
     WHERE id = $1
     RETURNING preferences`,
    [userId, JSON.stringify(updates)]
  );

  if (result.rows.length === 0) return null;

  const stored = result.rows[0].preferences ?? {};

  return { ...DEFAULT_PREFERENCES, ...stored };
};

module.exports = { getPreferences, updatePreferences, DEFAULT_PREFERENCES };
