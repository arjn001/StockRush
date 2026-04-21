# Environment Setup Guide

## Overview
This guide explains how to set up your local environment for StockRush development.

## Prerequisites
- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Git

---

## 1. Clone Repository

```bash
git clone https://bitbucket.org/your-repo/stockrush.git
cd stockrush
```

---

## 2. Install Dependencies

### Server
```bash
cd server
npm install
```

### Client
```bash
cd ../client
npm install
```

---

## 3. Set Up Environment Variables

### Copy Environment Template

```bash
cd server
cp .env.example .env
```

### Update `.env` with Local Values

```bash
PORT=3001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stockrush
JWT_SECRET=dev-secret-key-change-in-production
JWT_EXPIRES_IN=24h
REDIS_URL=redis://localhost:6379
COINGECKO_API_KEY=<your-actual-api-key>
NEWS_API_KEY=<your-actual-api-key>
CORS_ORIGIN_STAGING=https://staging.stockrush.example.com
CORS_ORIGIN_PROD=https://stockrush.example.com
```

**⚠️ IMPORTANT:**
- ❌ NEVER commit `.env` file
- ✅ Always use `.env.example` as template
- ✅ Update API keys with your own values
- ✅ Keep `.env` in `.gitignore`

---

## 4. Set Up Pre-commit Hook

Prevent accidental secret commits:

```bash
chmod +x scripts/pre-commit-hook.sh
cp scripts/pre-commit-hook.sh .git/hooks/pre-commit
```

Verify it works:

```bash
git add server/.env
git commit -m "test"
# Should fail with: ❌ ERROR: Attempting to commit .env file with secrets!
```

---

## 5. Database Setup

### Create PostgreSQL Database

```bash
createdb stockrush
```

### Run Migrations

```bash
cd database
psql stockrush < migrations/001_create_users_table.sql
psql stockrush < migrations/002_verify_indexes.sql
psql stockrush < migrations/003_create_dashboard_layouts.sql
psql stockrush < migrations/004_create_market_data_table.sql
psql stockrush < migrations/005_create_leaderboard_view.sql
```

---

## 6. Start Redis

```bash
redis-server
```

Or with Homebrew:

```bash
brew services start redis
```

---

## 7. Start Development Servers

### Terminal 1: Server
```bash
cd server
npm run dev
```

Expected output:
```
StockRush API running on port 3001
Redis connected
```

### Terminal 2: Client
```bash
cd client
npm run dev
```

Expected output:
```
VITE v5.x.x  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

---

## 8. Verify Setup

**Server health check:**
```bash
curl http://localhost:3001/api/health
```

Expected response:
```json
{"status":"ok","service":"stockrush-api","timestamp":"2026-04-15T00:28:50.832Z"}
```

**Client loads:**
- Open http://localhost:5173
- Should see StockRush app loading

---

## Secrets Management

### What NOT to Commit
- ❌ `.env` (development secrets)
- ❌ `.pem`, `.key` files (private keys)
- ❌ Any API keys or passwords
- ❌ `config/secrets.json` (any config with secrets)

### What TO Commit
- ✅ `.env.example` (template)
- ✅ `.gitignore` (ensures secrets ignored)
- ✅ `scripts/pre-commit-hook.sh` (prevents accidents)

### If You Accidentally Committed Secrets

```bash
# Remove from git history (⚠️ be careful!)
git rm --cached .env
git commit --amend --no-edit
git push --force-with-lease

# ⚠️ WARNING: Force push can affect team!
# Better option: Rotate all secrets immediately
```

---

## Environment Variables by Stage

### Development (`server/.env`)
```bash
NODE_ENV=development
JWT_SECRET=dev-secret
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stockrush
REDIS_URL=redis://localhost:6379
COINGECKO_API_KEY=dev-key
NEWS_API_KEY=dev-key
```

### Staging (`.env.staging`)
```bash
NODE_ENV=staging
JWT_SECRET=<staging-secret>
DATABASE_URL=postgresql://<staging-db-host>/<db-name>
CORS_ORIGIN_STAGING=https://staging.stockrush.example.com
```

### Production (`.env.production`)
```bash
NODE_ENV=production
JWT_SECRET=<strong-production-secret>
DATABASE_URL=postgresql://<production-db-host>/<db-name>
CORS_ORIGIN_PROD=https://stockrush.example.com
```

---

## Troubleshooting

### "Cannot find module"

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### "Connection refused: Database"

```bash
# Ensure PostgreSQL is running
psql -U postgres -c "SELECT 1"

# If not, start it
brew services start postgresql
```

### "Redis connection failed"

```bash
# Ensure Redis is running
redis-cli ping
# Expected: PONG

# If not, start it
redis-server
```

### "PORT 3001 already in use"

```bash
# Find and kill process using port 3001
lsof -i :3001
kill -9 <PID>

# Or use different port
PORT=3002 npm run dev
```

### "PORT 5173 already in use"

```bash
# Find and kill process using port 5173
lsof -i :5173
kill -9 <PID>

# Or Vite will automatically use next available port
```

---

## Git Workflow

### Before Each Commit

```bash
# Pre-commit hook will:
# ✅ Check for .env files
# ✅ Block if found
# ✅ Prevent accidental secret commits
```

### If Pre-commit Hook Blocks You

```bash
# This is GOOD! It saved you!

# Fix:
git reset .env  # Remove from staging
git commit -m "your message"  # Commit without .env
```

---

## Team Onboarding

When new team members join:

1. Clone repo
2. Follow steps 2-7 above
3. Pre-commit hook automatically installed
4. Secrets never committed ✅

---

## Useful Commands

### Check if service is running
```bash
# PostgreSQL
psql -U postgres -c "SELECT 1"

# Redis
redis-cli ping

# Server
curl http://localhost:3001/api/health

# Client
curl http://localhost:5173
```

### View logs
```bash
# Server logs (if running in terminal)
# Just watch the terminal where npm run dev is running

# Client logs
# Open browser DevTools (F12) → Console tab
```

### Reset everything and start fresh
```bash
# Stop all services (Ctrl+C in terminals)

# Remove node_modules
rm -rf server/node_modules client/node_modules

# Remove cache
rm -rf server/package-lock.json client/package-lock.json

# Reinstall
npm install in server/
npm install in client/

# Start fresh
npm run dev (in each terminal)
```

---

## Questions?

- Check `.env.example` for all available variables
- Review `docs/` folder for additional guides
- Ask in #dev-setup Slack channel
- Create a Jira ticket for setup issues
