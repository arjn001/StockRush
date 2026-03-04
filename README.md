# StockRush
> Real-time trading simulator and portfolio platform with real market data, virtual money, and real competition.

## Table of Contents
- [Our Team](#our-team)
- [Description](#description)
- [Technologies](#technologies)
- [Project Structure](#project-structure)
- [Features](#features)
- [Sprint 1 Contributions](#sprint-1-contributions)
- [Setup](#setup)
- [Project Status](#project-status)

---

## Our Team
- **Arjun Gyawali**
- **Sampada Niroula**
- **Nikola Markovic**
- **Aleena Tomy**
- **Angelica Gonzalez**

Texas State University — CS3398 Software Engineering, Spring 2026

---

## Description

**What are we creating?**
A web-based paper trading simulator where users receive **$10,000 in virtual money** to trade real-time stocks and cryptocurrency. Users can browse live markets, execute trades, track their portfolio with interactive charts, compete on leaderboards, and manage a personal watchlist.

**Who is it for?**
StockRush is designed for college students, aspiring investors, and anyone curious about trading but hesitant to risk real money. It is also for competitive users who enjoy fantasy sports-style competition and want to test their market instincts against friends.

**Why are we building this?**
Financial literacy is one of the most important yet underserved skills for young adults. Most people are intimidated by the stock market because of the fear of losing real money. StockRush removes those barriers by providing a risk-free, visually engaging, and gamified environment where users can build real intuition about trading and portfolio management.

---

## Technologies
- [React 19](https://react.dev/) — Frontend UI library
- [TypeScript](https://www.typescriptlang.org/) — Type-safe frontend development
- [Tailwind CSS v4](https://tailwindcss.com/) — Utility-first CSS framework
- [Lightweight Charts](https://tradingview.github.io/lightweight-charts/) — TradingView's financial charting library
- [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/) — Backend runtime and web framework
- [PostgreSQL](https://www.postgresql.org/) — Relational database
- [Redis](https://redis.io/) — In-memory caching for API rate limit management
- [JWT](https://jwt.io/) + [bcrypt](https://www.npmjs.com/package/bcrypt) — Authentication and password hashing
- [CoinGecko API](https://www.coingecko.com/en/api) — Live cryptocurrency data
- [Alpha Vantage API](https://www.alphavantage.co/) — Live stock market data
- [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) — Draggable/resizable dashboard widgets
- [Vitest](https://vitest.dev/) — Testing framework
- [Docker](https://www.docker.com/) — Containerized development environment
- [GitKraken](https://www.gitkraken.com/) — Git client for version control
- [Jira](https://www.atlassian.com/software/jira) — Project management and sprint tracking

---

## Project Structure

```
stockrush/
├── client/                    ← Frontend (React + TypeScript + Tailwind)
│   └── src/
│       ├── pages/             ← Page-level views (Dashboard, Markets, etc.)
│       ├── components/        ← Reusable UI components (Navbar, PriceCard, etc.)
│       ├── services/          ← API call functions (authService, marketService)
│       ├── types/             ← TypeScript interfaces and type definitions
│       └── utils/             ← Validators and helper functions
├── server/                    ← Backend (Node.js + Express)
│   └── src/
│       ├── controllers/       ← Route handler logic
│       ├── middleware/        ← Auth middleware (JWT verification)
│       ├── routes/            ← Express route definitions
│       └── services/          ← External API adapters + Redis cache
├── database/
│   ├── migrations/            ← SQL migration scripts
│   └── seeds/                 ← Test data seed scripts
├── docs/                      ← Architecture docs and API contracts
└── research/                  ← Sprint research documents
```

---

## Features

### Sprint 1 ✅
- User registration and login with JWT authentication
- $10,000 virtual balance on account creation
- Live stock prices via Alpha Vantage API
- Live crypto prices via CoinGecko API
- Redis caching layer to manage API rate limits
- Markets page with stocks and crypto browsing
- Asset detail page with TradingView interactive chart
- Public landing page with navy dark theme
- Protected routes — dashboard requires login
- Navbar with live balance display and logout

### Sprint 2 (In Progress)
- Buy / Sell trading engine with balance validation
- Portfolio page showing holdings and P&L
- Trade history page
- Portfolio performance chart over time
- Draggable/resizable dashboard widget system
- Watchlist page
- Profile page
- Yahoo Finance integration (replacing Alpha Vantage)

### Sprint 3 (Planned)
- Global leaderboard ranked by portfolio return
- Price alerts on watchlist assets
- XP and leveling system tied to trading activity

---

## Sprint 1 Contributions

### Arjun — "Designed and built the backend foundation: user database schema, authentication API, and the full market data layer with Redis caching and external API adapters."

- **[STOCK-16](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-16) — Design users database table and API contracts for register, login, and me endpoints**
  - Branch: [`feature/STOCK-16-1.-design-users-database-table-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-16-1.-design-users-database-table-)
  - [PR #1](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/1) — Merged into dev
  - Deliverables: `database/migrations/001_create_users_table.sql`, `docs/api-contracts/auth-endpoints.md`, system architecture diagram

- **[STOCK-19](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-19) — Implement registration endpoint with input validation, bcrypt hashing, and $10K default balance**
  - Branch: [`STOCK-19-2.-implement-registration-endpoints-with-input-validation-bcrypt-hashing-10K-default-balance`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-19-2.-implement-registration-endpoints-with-input-validation-bcrypt-hashing-10K-default-balance)
  - [PR #3](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/3) — Merged into dev
  - Deliverables: `server/src/controllers/authController.js`, `server/src/routes/auth.js`, `server/src/config/db.js`, `server/src/app.js`, `server/server.js`

- **[STOCK-65](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-65) — Design market data API layer with adapter pattern and Redis caching strategy**
  - Branch: [`STOCK-65-design-market-data-api-layer-with-redis-caching`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-65-design-market-data-api-layer-with-redis-caching)
  - Deliverables: `docs/api-contracts/market-endpoints.md`, `docs/architecture/market-data-design.md`, adapter pattern design, Redis TTL strategy

- **[STOCK-47](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-47) — Build market REST API endpoints for listing, price, and history with search and filtering**
  - Branch: [`STOCK-47-3.-build-market-rest-api-endpoints`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-47-3.-build-market-rest-api-endpoints)
  - Deliverables: `server/src/controllers/marketController.js`, `server/src/routes/markets.js`, `server/src/services/alphaVantageAdapter.js`, `server/src/services/coinGeckoAdapter.js`, `server/src/utils/cache.js`

- **[STOCK-72](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-72) — Create database seed script with test data**
  - Branch: [`STOCK-72-create-database-seed-script-with-test-data`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-72-create-database-seed-script-with-test-data)
  - Deliverables: `database/seeds/seeds_data.sql`

- **[STOCK-84](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-84) — Post-sprint: Create landing page for all users and dashboard for registered users**
  - Branch: [`feature/STOCK-84-post-sprint-create-a-landing-page-for-all-users-and-dashboard-for-registered-users`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-84-post-sprint-create-a-landing-page-for-all-users-and-dashboard-for-registered-users)
  - [PR #13](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/13) — Merged into dev
  - Deliverables: `client/src/pages/LandingPage.tsx`, `client/src/pages/DashboardPage.tsx`, `client/src/index.css` (navy theme), `client/src/router.tsx`, `client/src/components/Navbar.tsx`, `client/src/components/LoginForm.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/pages/RegisterPage.tsx`

### Sampada
_To be filled in by Sampada_

### Nikola
_To be filled in by Nikola_

### Aleena
_To be filled in by Aleena_

### Angelica
_To be filled in by Angelica_

---

## Burn-Up Chart

![Burn-Up Chart Sprint 1](./img/burnup_sprint1.png)

---

## Next Steps — Sprint 2

- Implement full buy/sell trading engine with balance validation and portfolio tracking
- Replace Alpha Vantage with Yahoo Finance to eliminate API rate limits
- Build portfolio page showing live holdings, P&L per asset, and total value
- Build trade history page showing past buy/sell transactions
- Add portfolio performance chart showing value over time using TradingView
- Expand draggable dashboard widget system with portfolio and price card widgets
- Persist dashboard layout to localStorage so customizations survive page refresh
- Build watchlist page — add/remove assets with live prices
- Build profile page showing user stats, balance, level, and XP
- Restyle remaining pages (Markets, Asset Detail) to match navy theme

---

## Setup

### Prerequisites
- Node.js v18+
- PostgreSQL 14+
- Redis 7+
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone https://bitbucket.org/cs3398-jawa-s26/stockrush.git
cd stockrush

# Install all dependencies (client + server)
npm install

# Set up environment variables
cp server/.env.example server/.env
# Fill in your PostgreSQL, Redis, JWT secret, and API keys in server/.env

# Run database migrations
psql -U postgres -d stockrush -f database/migrations/001_create_users_table.sql

# Start development servers (both client and server)
npm run dev
```

The client runs on `http://localhost:3000` and the server on `http://localhost:3001`.

---

## Project Status
**In Progress** — Sprint 1 complete, Sprint 2 underway.