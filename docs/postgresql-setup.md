# PostgreSQL Setup (Docker)

StockRush uses PostgreSQL to store user accounts, trades, portfolios, watchlists, and portfolio snapshots.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

## Start PostgreSQL

From the repo root:

```bash
docker compose up -d
```

This starts **both** PostgreSQL and Redis. On first launch, Docker automatically:
1. Creates the `stockrush` database
2. Runs SQL files in `database/migrations/` (mounted to `/docker-entrypoint-initdb.d`)
3. Sets up tables, indexes, and enum types from `001_create_users_table.sql`

Verify it's running:

```bash
docker exec stockrush-postgres pg_isready -U postgres
# Expected output: /var/run/postgresql:5432 - accepting connections
```

## Stop PostgreSQL

```bash
docker compose down
```

To stop **and delete all data** (full reset):

```bash
docker compose down -v
```

## Connect to the Database

### Using psql inside the container

```bash
docker exec -it stockrush-postgres psql -U postgres -d stockrush
```

### Using a GUI client

Connect any PostgreSQL client (pgAdmin, DBeaver, DataGrip, etc.) with:

| Setting  | Value       |
|----------|-------------|
| Host     | `localhost` |
| Port     | `5432`      |
| User     | `postgres`  |
| Password | `postgres`  |
| Database | `stockrush` |

## Schema Overview

The migration `001_create_users_table.sql` creates the following:

### Enum Types

| Type          | Values                         |
|---------------|--------------------------------|
| `market_type` | `stock`, `crypto`, `prediction` |
| `trade_side`  | `buy`, `sell`                  |

### Tables

| Table                 | Purpose                                    |
|-----------------------|--------------------------------------------|
| `users`               | Accounts, balances ($10k default), XP/level |
| `trades`              | Buy/sell trade history per user             |
| `portfolios`          | Current holdings with avg buy price         |
| `watchlists`          | User-saved symbols with optional alert price|
| `portfolio_snapshots` | Daily portfolio value for historical charts |

### Key Columns — `users`

| Column          | Type             | Notes                           |
|-----------------|------------------|---------------------------------|
| `id`            | UUID (PK)        | Auto-generated                  |
| `username`      | VARCHAR(50)      | Unique, 3–50 chars              |
| `email`         | VARCHAR(255)     | Unique, used for login          |
| `password_hash` | VARCHAR(255)     | bcrypt hash (10 salt rounds)    |
| `balance`       | DECIMAL(12,2)    | Default $10,000.00              |
| `xp`            | INTEGER          | Default 0                       |
| `level`         | INTEGER          | Default 1                       |

### Entity-Relationship Summary

```
users 1──< trades          (user_id FK, ON DELETE CASCADE)
users 1──< portfolios      (user_id FK, ON DELETE CASCADE, UNIQUE user+symbol)
users 1──< watchlists      (user_id FK, ON DELETE CASCADE, UNIQUE user+symbol)
users 1──< portfolio_snapshots (user_id FK, ON DELETE CASCADE, UNIQUE user+date)
```

## How the Server Connects

The server uses the `pg` package with a connection pool (`server/src/config/db.js`):

```javascript
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
module.exports = { query: (text, params) => pool.query(text, params), pool };
```

All controllers use parameterized queries (`$1`, `$2`, ...) to prevent SQL injection.

## Adding New Migrations

1. Create a new file in `database/migrations/` with the next sequence number:
   ```
   database/migrations/002_create_new_table.sql
   ```
2. Docker's `initdb` only runs migrations on a **fresh** volume. To apply new migrations on an existing database, either:
   - Run the SQL manually: `docker exec -i stockrush-postgres psql -U postgres -d stockrush < database/migrations/002_create_new_table.sql`
   - Or reset the volume: `docker compose down -v && docker compose up -d`

## Useful Commands

| Command | Description |
|---------|-------------|
| `docker compose logs postgres` | View PostgreSQL logs |
| `docker exec -it stockrush-postgres psql -U postgres -d stockrush` | Open psql shell |
| `docker exec stockrush-postgres psql -U postgres -d stockrush -c '\dt'` | List all tables |
| `docker exec stockrush-postgres psql -U postgres -d stockrush -c '\d users'` | Describe users table |
| `docker exec stockrush-postgres psql -U postgres -d stockrush -c 'SELECT count(*) FROM users;'` | Count users |
| `docker compose down -v` | Stop and delete all data |

## Some command to youse in the postgres shell:
-- See all users
SELECT * FROM users;

-- Check table row counts
SELECT count(*) FROM trades;

-- Insert a test user
INSERT INTO users (username, email, password_hash)
VALUES ('testuser', 'test@example.com', 'fakehash');

-- See the schema of your tables
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name;

-- Delete all data from a table
TRUNCATE users CASCADE;

-- Drop and recreate everything (re-paste your migration)
\i /docker-entrypoint-initdb.d/001_create_users_table.sql

## Troubleshooting

### Port 5432 already in use
If you have a local PostgreSQL installation, stop it first or change the port mapping in `docker-compose.yml`:
```yaml
ports:
  - "5433:5432"   # Maps to localhost:5433 instead
```
Then update `DATABASE_URL` in `server/.env` to use port `5433`.

### Migrations didn't run
Docker only executes `initdb` scripts on a **brand-new** volume. If the volume already exists, migrations are skipped. To re-run them:
```bash
docker compose down -v
docker compose up -d
```

### Connection refused from server
Make sure the PostgreSQL container is healthy before starting the server:
```bash
docker compose ps
# STATUS should show "healthy"
```
