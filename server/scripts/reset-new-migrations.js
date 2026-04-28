require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const toDelete = [
  '008_xp_achievement_system.sql',
  '013_xp_idempotency.sql',
  '014_create_groups.sql',
  '015_create_external_resource_moderation.sql',
];

pool.query(
  'DELETE FROM schema_migrations WHERE filename = ANY($1)',
  [toDelete]
).then((r) => {
  console.log('Deleted', r.rowCount, 'rows from schema_migrations');
  pool.end();
}).catch((err) => {
  console.error('Error:', err.message);
  pool.end();
});
