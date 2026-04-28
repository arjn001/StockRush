# StockRush — Local Dev Setup Guide


# Server
cd server
npm install --legacy-peer-deps
npm install @langchain/core@latest --legacy-peer-deps

# Client
cd ../client
npm install --legacy-peer-deps
```

> `--legacy-peer-deps` is required because LangChain (STOCK-139) has a peer dependency conflict. This is a known issue with the package — it's safe to ignore.

---


Run database migrations

```bash

cd server
npm run db:migrate
```

**Fresh database (never set up StockRush before):**
`npm run db:migrate` runs everything from scratch. You're done.

**Existing database (had StockRush running before the migrate script existed):**
You'll see `type "market_type" already exists`. Run these three commands in order:

```bash
# Step 1 — mark old migrations as already applied (no SQL is executed)
npm run db:migrate -- --baseline

# Step 2 — unmark the new migrations so they actually get applied
node scripts/reset-new-migrations.js

# Step 3 — run the new migrations
npm run db:migrate
```

You should see `applied 4, skipped 8` at the end.

> `reset-new-migrations.js` is safe — it only removes 4 rows from the migration tracking table (`schema_migrations`). No user data, trades, or XP is touched.

---

Start the app

Open **two terminals**:

**Terminal 1 — Server:**
```bash
cd server
npm run dev
```

**Terminal 2 — Client:**
```bash
cd client
npm run dev
```

- Client: **http://localhost:5173**
- Server: **http://localhost:3001**

---



## Common errors

| Error | Fix |
|-------|-----|
| `Cannot find module '@langchain/core/errors'` | Run `npm install @langchain/core@latest --legacy-peer-deps` in `server/` |
| `type "market_type" already exists` | Follow the existing database steps in Section 4 above |
| `error: cannot pull with rebase` | Run `git rebase --abort` then `git pull origin dev --no-rebase` |
| `Redis connection timeout` | Make sure Redis is running — `redis-server` on Mac/Linux |
| `Failed to fetch external learning resources` | Add `NEWS_API_KEY` to `server/.env` |
| `Failed to get AI response` | Add `OPENAI_API_KEY` to `server/.env` |
