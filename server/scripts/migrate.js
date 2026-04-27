// Sequential SQL migration runner (STOCK-199).
// Applies every unapplied .sql file in database/migrations/ against
// DATABASE_URL, in filename order, inside a transaction, and records each
// applied filename in schema_migrations so subsequent runs skip it.
//
// Author: Nikola Markovic

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/db');

const MIGRATIONS_DIR = path.resolve(__dirname, '../../database/migrations');

async function ensureTrackingTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   TEXT PRIMARY KEY,
      applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
}

async function getAppliedFilenames(client) {
  const result = await client.query('SELECT filename FROM schema_migrations');
  return new Set(result.rows.map((row) => row.filename));
}

function listMigrationFiles() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort();
}

async function applyMigration(client, filename) {
  const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, filename), 'utf8');
  await client.query('BEGIN');
  try {
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

async function baseline(client) {
  const files = listMigrationFiles();
  if (files.length === 0) {
    console.log('No migration files found in', MIGRATIONS_DIR);
    return 0;
  }

  const alreadyApplied = await getAppliedFilenames(client);
  let recorded = 0;
  for (const filename of files) {
    if (alreadyApplied.has(filename)) {
      console.log(`already ${filename}`);
      continue;
    }
    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename]);
    console.log(`mark    ${filename}`);
    recorded += 1;
  }
  return recorded;
}

async function run() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set');
    process.exit(1);
  }

  const isBaseline = process.argv.includes('--baseline');
  const client = await pool.connect();
  let applied = 0;
  let skipped = 0;

  try {
    await ensureTrackingTable(client);

    if (isBaseline) {
      const recorded = await baseline(client);
      console.log(`\nbaselined ${recorded} migration(s) as already applied`);
      return;
    }

    const alreadyApplied = await getAppliedFilenames(client);
    const files = listMigrationFiles();

    if (files.length === 0) {
      console.log('No migration files found in', MIGRATIONS_DIR);
      return;
    }

    for (const filename of files) {
      if (alreadyApplied.has(filename)) {
        console.log(`skip   ${filename}`);
        skipped += 1;
        continue;
      }

      process.stdout.write(`apply  ${filename} ... `);
      try {
        await applyMigration(client, filename);
        console.log('ok');
        applied += 1;
      } catch (err) {
        console.log('FAIL');
        console.error(err.message);
        process.exitCode = 1;
        return;
      }
    }
  } finally {
    client.release();
    await pool.end();
    if (!isBaseline) {
      console.log(`\napplied ${applied}, skipped ${skipped}`);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
