/**
 * Dashboard Service
 * Handles database queries for user dashboard layout persistence.
 */

const db = require('../config/db');

/**
 * Get the saved dashboard layout for a user
 * @param {string} userId - UUID of the user
 * @returns {Promise<{widgets: Array, schema_version: number} | null>}
 */
const getLayout = async (userId) => {
  const result = await db.query(
    'SELECT widgets, schema_version FROM dashboard_layouts WHERE user_id = $1',
    [userId]
  );
  return result.rows[0] || null;
};

/**
 * Save (upsert) the dashboard layout for a user
 * @param {string} userId - UUID of the user
 * @param {Array} widgets - Array of widget objects
 * @param {number} schemaVersion - Schema version number
 * @returns {Promise<{widgets: Array, schema_version: number}>}
 */
const saveLayout = async (userId, widgets, schemaVersion) => {
  const result = await db.query(
    `INSERT INTO dashboard_layouts (user_id, widgets, schema_version)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id)
     DO UPDATE SET widgets = $2, schema_version = $3, updated_at = NOW()
     RETURNING widgets, schema_version`,
    [userId, JSON.stringify(widgets), schemaVersion]
  );
  return result.rows[0];
};

module.exports = { getLayout, saveLayout };
