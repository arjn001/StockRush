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

### Sprint 1 ✔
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

### Sprint 2 ✔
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
  - Branch: [`STOCK-72-create-database-seed-script-with-test-data`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-72-create-database-seed-script-with-test-data)
  - Deliverables: `database/seeds/seeds_data.sql`

- **[STOCK-84](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-84) — Post-sprint: Create landing page for all users and dashboard for registered users**
  - Branch: [`feature/STOCK-84-post-sprint-create-a-landing-page-for-all-users-and-dashboard-for-registered-users`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-84-post-sprint-create-a-landing-page-for-all-users-and-dashboard-for-registered-users)
  - [PR #13](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/13) — Merged into dev
  - Deliverables: `client/src/pages/LandingPage.tsx`, `client/src/pages/DashboardPage.tsx`, `client/src/index.css` (navy theme), `client/src/router.tsx`, `client/src/components/Navbar.tsx`, `client/src/components/LoginForm.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/pages/RegisterPage.tsx`

### Sampada — "Implemented the login endpoint with JWT authentication, wrote unit tests for auth flows, integrated CoinGecko and Alpha Vantage APIs, and researched JWT and bcrypt authentication."

- **[STOCK-22](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-22) — Implement login endpoint with JWT token generation and auth middleware for protected routes**
  - Branch: [`feature/STOCK-22-3.-implement-login-endpoint-wit`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-22-3.-implement-login-endpoint-wit)
  - Deliverables: `server/src/controllers/authController.js` (login), `server/src/middleware/authMiddleware.js`

- **[STOCK-28](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-28) — Write unit tests for registration, login, and auth middleware**
  - Branch: [`feature/STOCK-28-5-write-unit-tests-for-registra`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-28-5-write-unit-tests-for-registra)
  - Deliverables: `server/tests/auth.test.js`

- **[STOCK-41](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-41) — Implement CoinGecko and Alpha Vantage API integration with data normalization**
  - Branch: [`feature/STOCK-41-implement-coingecko-and-alpha-v`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-41-implement-coingecko-and-alpha-v)
  - Deliverables: `server/src/services/coinGeckoService.js`, `server/src/services/alphaVantageService.js`

- **[STOCK-62](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-62) — Design project logo and research JWT and bcrypt authentication flow in Express**
  - [PR #2](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/2) — Merged into dev
  - Deliverables: `img/stockrush_logo.png`, `research/Jwt-bcrypt-research.md`


### Nikola — "Set up the frontend project, built registration and login UI, wrote comprehensive unit tests for API and caching logic, containerized the database setup, and created an interactive dashboard system."

- **[STOCK-63](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-63) — Created the initial frontend project setup and configuration using React 18, Vite, and Tailwind CSS**
  - Branch: [`STOCK-63-research-react-18-vite-and-tail`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-63-research-react-18-vite-and-tail)
  - Deliverables: `client/vite.config.ts`, `client/tsconfig.json`, `client/package.json`

- **[STOCK-26](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-26) — Built registration and login UI functionality with form validation, error handling, and redirect on success**
  - Branch: [`feature/STOCK-26-4.-build-registration-and-login`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-26-4.-build-registration-and-login)
  - Deliverables: `client/src/components/LoginForm.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/pages/RegisterPage.tsx`, `client/src/utils/validators.ts`

- **[STOCK-49](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-49) — Wrote comprehensive unit tests for the API and caching logic**
  - Branch: [`feature/STOCK-49-5.write-unit-tests-for-api-adap`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-49-5.write-unit-tests-for-api-adap)
  - Deliverables: `server/tests/adapters.test.js`, `server/tests/markets.test.js`

- **[STOCK-64](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-64) — Containerized database setup; added PostgreSQL and Redis images and connected to the backend**
  - Branch: [`feature/STOCK-64-research-postgresql-schema-setu`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-64-research-postgresql-schema-setu)
  - Deliverables: `docker-compose.yml`, `docs/postgresql-setup.md`

- **[STOCK-82](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-82) — Created an interactive dashboard system with which users can edit their portfolio view**
  - Branch: [`feature/STOCK-82-post-sprint-fix-2-implement-drag`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-82-post-sprint-fix-2-implement-drag)
  - Deliverables: `client/src/components/dashboard/DashboardGrid.tsx`, `client/src/components/dashboard/widgets/LineChartWidget.tsx`, `client/src/types/dashboard.ts`, `docs/adding-dashboard-widgets.md`

### Aleena — "Created the route configuration for all main pages, wrote unit tests for routing and navigation, built the market browsing UI with price cards, and researched TradingView Lightweight Charts integration with React."

- **[STOCK-38](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-38) — Create route configuration for all main pages**
  - Branch: [`feature/STOCK-38-route-configuration`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-38-route-configuration)
  - Deliverables: `client/src/router.tsx`

- **[STOCK-40](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-40) — Write unit tests for routing and navigation behavior**
  - Branch: [`feature/STOCK-40-unit-tests-routing-navigation`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-40-unit-tests-routing-navigation)
  - Deliverables: `client/src/__tests__/routing.test.tsx`

- **[STOCK-48](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-48) — Build market browsing UI with price cards and TradingView Lightweight Charts detail page**
  - Branch: [`STOCK-48-build-market-browsing-ui`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-48-build-market-browsing-ui)
  - Deliverables: `client/src/pages/MarketsPage.tsx`, `client/src/components/PriceCard.tsx`, `client/src/pages/AssetDetailPage.tsx`, `client/src/components/AssetChart.tsx`

- **[STOCK-61](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-61) — TradingView Lightweight Charts integration with React**
  - Branch: [`STOCK-61_ResearchChart`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-61_ResearchChart)
  - Deliverables: `research/TradingView-charts.md`, `client/src/components/SPChart.tsx`


### Angelica — "Designed the app layout structure, implemented the navigation component, added protected routes for authenticated users, and researched CoinGecko and Alpha Vantage API rate limit strategies."

- **[STOCK-36](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-36) — Design app layout structure using React Router**
  - Branch: [`feature/STOCK-36-design-app-layout-structure-usi`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-36-design-app-layout-structure-usi)
  - Deliverables: `client/src/components/AppLayout.tsx`, `client/src/router.tsx`

- **[STOCK-37](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-37) — Implement navigation component (Navbar/Sidebar)**
  - Branch: [`feature/STOCK-37-implement-navigation-component-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-37-implement-navigation-component-)
  - Deliverables: `client/src/components/Navbar.tsx`

- **[STOCK-39](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-39) — Add protected routes for authenticated users**
  - Branch: [`feature/STOCK-39-add-protected-routes-for-authen`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-39-add-protected-routes-for-authen)
  - Deliverables: `client/src/components/ProtectedRoute.tsx`

- **[STOCK-66](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-66) — CoinGecko and Alpha Vantage API documentation and rate limit strategies**
  - Branch: [`feature/STOCK-66-coingecko-and-alpha-vantage-api`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-66-coingecko-and-alpha-vantage-api)
  - Deliverables: `research/coingecko-alpha-research.md`

---

## Burn-Up Chart

![Burn-Up Chart Sprint 1](./img/burnup_sprint1.png)

---

##  Sprint 2 - Team Contributions

### Sampada — "Built backend for watchlists and user profiles with live price integration, restyled market pages to navy theme, and added comprehensive error handling to market data APIs."

- **[STOCK-112](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-112) — Restyle MarketsPage + PriceCard**
  - Branch: [`feature/STOCK-112-restyle-marketspage-pricecard`](https://bitbucket.org/cs3398-jawa-s26/%7Bce0eba5c-8e28-4cf9-9af3-30205a78e3fc%7D/branch/feature/STOCK-112-restyle-marketspage-pricecard)
  - Deliverables: `client/src/components/PriceCard.tsx`, 'client/src/pages/MarketsPage.tsx'
  - Key changes: Navy theme, removed purple/grape classes, consistent styling

- **[STOCK-113](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-113) — Build WatchlistPage**
  - Branch: [`feature/STOCK-113-build-watchlistpage`](https://bitbucket.org/cs3398-jawa-s26/%7Bce0eba5c-8e28-4cf9-9af3-30205a78e3fc%7D/branch/feature/STOCK-113-build-watchlistpage)
  - Deliverables: `client/src/components/PriceCard.tsx`, `client/src/pages/WatchlistPage.tsx`, `client/src/services/watchlistService.ts`
  - Key changes: Add/remove watchlist items, live price display, frontend service integration

- **[STOCK-114](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-114) — Build Watchlist backend routes**
  - Branch: [`feature/STOCK-114-build-watchlist-backend-routes`](https://bitbucket.org/cs3398-jawa-s26/%7Bce0eba5c-8e28-4cf9-9af3-30205a78e3fc%7D/branch/feature/STOCK-114-build-watchlist-backend-routes)
  - Deliverables: `server/src/controllers/watchlistController.js`, `server/src/routes/watchlist.js`, `server/src/services/watchlistService.js`
  - Key changes: GET/POST/DELETE endpoints, auth middleware protection, database CRUD operations

- **[STOCK-115](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-115) — Build ProfilePage**
  - Branch: [`feature/STOCK-115-build-profilepage`](https://bitbucket.org/cs3398-jawa-s26/%7Bce0eba5c-8e28-4cf9-9af3-30205a78e3fc%7D/branch/feature/STOCK-115-build-profilepage)
  - Deliverables: `server/src/controllers/authController.js` (getMe, updateProfile), `server/src/routes/auth.js` (GET/PATCH /me)
  - Key changes: Profile data retrieval, display name updates, protected endpoints

- **[STOCK-122](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-122) — Fix watchlist UI responsiveness and live price updates**
  - Branch: [`bugfix/STOCK-122-fix-watchlist-ui-responsivenes`](https://bitbucket.org/cs3398-jawa-s26/%7Bce0eba5c-8e28-4cf9-9af3-30205a78e3fc%7D/branch/bugfix/STOCK-122-fix-watchlist-ui-responsivenes)
  - Deliverables: `client/src/components/PriceCard.tsx`, `server/src/services/coinGeckoAdapter.js` (error handling), `server/src/services/alphaVantageAdapter.js` (error handling)
  - Key changes: Error handling, API failure messages, live price integration, UI responsiveness

### Arjun — "Built the buy/sell trading engine with atomic transactions, portfolio management APIs, portfolio performance tracking with daily snapshots, and improved market data by replacing Alpha Vantage with Yahoo Finance for unlimited stock data access."

- **[STOCK-101](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-101) — Switch Alpha Vantage to Yahoo Finance for unlimited stock data**
  - Branch: [`feature/STOCK-101-switch-alpha-vantage-to-yahoo-finance`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-101-switch-alpha-vantage-to-yahoo-finance)
  - Deliverables: `server/src/services/yahooFinanceAdapter.js`, `server/package.json` (added yahoo-finance2)
  - Key Changes: Replaced rate-limited Alpha Vantage with unlimited Yahoo Finance API, no API key required, all 10 stocks load reliably

- **[STOCK-100](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-100) — Implement Buy/Sell Trade Engine**
  - Branch: [`feature/STOCK-100-implement-buy-sell-trade-engine`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-100-implement-buy-sell-trade-engine)
  - Deliverables: `server/src/controllers/tradeController.js`, `server/src/services/tradeService.js`, `server/src/routes/trades.js`
  - Key Features: Atomic database transactions, balance validation, weighted average price calculation, portfolio upsert logic, full error handling

- **[STOCK-103](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-103) — Portfolio + Trade History API setup**
  - Branch: [`feature/STOCK-103-portfolio-trade-history-api`](https://bitbucket.org/cs3398-jawa-s26/stockrush/src/STOCK-103-portfolio-trade-history-api-setup/)
  - Deliverables: `server/src/controllers/portfolioController.js`, `server/src/services/portfolioService.js`, `server/src/routes/portfolio.js`
  - Key Features: Portfolio summary with live P&L, holdings enrichment with real-time prices, paginated trade history, portfolio snapshots for performance tracking

- **[STOCK-85](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-85) — Write trading + portfolio API contracts**
  - [Branch: `feature/STOCK-85-write-trading-portfolio-api-contracts`](https://bitbucket.org/cs3398-jawa-s26/stockrush/src/STOCK-85-write-trading-portfolio-api-contracts/)
  - Deliverables: `docs/api-contracts/trading-endpoints.md`
  - Key Content: Documented all buy, sell, history, portfolio, and snapshots endpoints with request/response schemas

- **[STOCK-110](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-110) — PortfolioSummaryWidget**
  - Branch: [`feature/STOCK-110-portfolio-summary-widget`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-110-portfolio-summary-widget)
  - Deliverables: `client/src/components/dashboard/widgets/PortfolioSummaryWidget.tsx`, `client/src/config/widgetRegistry.ts`
  - Key Features: Dashboard widget displaying total portfolio value, today's P&L, cash balance, registered in widget system

- **[STOCK-117](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-117) — Global Asset Search for Stocks and Crypto**
  - Branch: [`feature/STOCK-117-global-asset-search`](https://bitbucket.org/cs3398-jawa-s26/stockrush/src/STOCK-117-global-asset-search-for-stocks/)
  - Deliverables: `server/src/services/searchService.js`, `server/src/controllers/marketController.js::search()`, `client/src/pages/MarketsPage.tsx`
  - Key Features: Dynamic search ANY stock/crypto by symbol or name, real-time results, combined stock and crypto search

- **[STOCK-123](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-123) — Fix Crypto Detail Page & Remove Duplicate Trade UI**
  - Branch: [`bugfix/STOCK-123-fix-crypto-detail-page`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/bugfix/STOCK-123-fix-crypto-detail-page-remove-duplicate-trade-UI)
  - Deliverables: `client/src/pages/AssetDetailPage.tsx`, `client/src/services/marketService.ts`
  - Key Fixes: Fixed crypto detail page data loading, removed duplicate Buy/Sell buttons, resolved merge conflicts


### Aleena — "Engineered the live Portfolio Dashboard, integrating real-time market data for dynamic P&L calculations, and built the full-stack architecture for the historical portfolio performance chart."

- **[STOCK-91](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-91) — Wire PortfolioPage to live API and establish full-stack connection**
  - Branch: [`feature/STOCK-91-wire-portfoliopage-to-live-api`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-91-wire-portfoliopage-to-live-api)
  - PR: [Pull Request #22](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/22)
  - Deliverables: `client/src/services/portfolioService.ts`, `client/src/pages/PortfolioPage.tsx`

- **[STOCK-86](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-86) — Build Holdings table with real-time P&L delta calculations**
  - Branch: [`feature/STOCK-86-build-portfoliopage-holdings-table`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-86-build-portfoliopage-holdings-table)
  - PR: [Pull Request #27](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/27)
  - Deliverables: `client/src/pages/PortfolioPage.tsx`

- **[STOCK-96](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-96) — Wire DashboardPage summary metric cards to real data**
  - Branch: [`feature/STOCK-96-wire-dashboardpage-to-real-data`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-96-wire-dashboardpage-to-real-data)
  - PR: [Pull Request #23](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/23)
  - Deliverables: `client/src/pages/DashboardPage.tsx`

- **[STOCK-94](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-94) — Build Portfolio Performance historical time-series chart**
  - Branch: [`feature/STOCK-94-build-portfolio-performance-chart`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-94-build-portfolio-performance-chart)
  - PR: [Pull Request #42](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/42)
  - Deliverables: `database/migrations/`, `server/src/services/portfolioService.js`, `server/src/controllers/portfolioController.js`, `server/src/routes/portfolio.js`, `client/src/services/portfolioService.ts`, `client/src/pages/PortfolioPage.tsx`, `client/src/components/AssetChart.tsx`

- **[STOCK-98](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-98) — Restyle AssetDetailPage and market browsing charts**
  - Branch: [`feature/STOCK-98-restyle-assetdetailpage-assetch`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-98-restyle-assetdetailpage-assetch)
  - PR: [Pull Request #18](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/18)
  - Deliverables: `client/src/pages/AssetDetailPage.tsx`, `client/src/components/AssetChart.tsx`

- **[STOCK-126](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-126) — Post-sprint: Backfill historical snapshots and build Net P&L card**
  - Branch: [`feature/STOCK-126-Backfill-Historical-Portfolio-Snapshots`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-126-Backfill-Historical-Portfolio-Snapshots)
  - PR: [Pull Request #45](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/45)
  - Deliverables: `database/seeds/backfill_snapshots.sql`, `client/src/pages/PortfolioPage.tsx`


### Angelica — "Built the full-stack leaderboard feature, engineered the backend API architecture with Redis caching and centralized error handling, and established the database foundation with verified migrations and indexed queries."

- **[STOCK-97](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-97) — Build Leaderboard backend API**
  - Branch: [`feature/STOCK-97-build-leaderboard-backend`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-97-build-leaderboard-backend)
  - PR: [Pull Request #38](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/38)
  - Deliverables: `server/src/controllers/leaderboardController.js`, `server/src/routes/leaderboard.js`, `server/src/app.js`

- **[STOCK-99](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-99) — Build LeaderboardPage.tsx frontend**
  - Branch: [`feature/STOCK-99-build-leaderboardpage.tsx`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-99-build-leaderboardpage.tsx)
  - PR: [Pull Request #40](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/40)
  - Deliverables: `client/src/pages/LeaderboardPage.tsx`, `client/public/angelica.jpg`, `client/public/arjun.jpg`, `client/public/aleena.jpg`, `client/public/nikola.jpg`, `client/public/sampada.jpg`

- **[STOCK-95](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-95) — Set up Redis caching for portfolio endpoints**
  - Branch: [`feature/STOCK-95-set-up-redis-caching-for-portfo`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-95-set-up-redis-caching-for-portfo)
  - PR: [Pull Request #36](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/36)
  - Deliverables: `server/src/controllers/portfolioController.js`, `server/src/controllers/tradeController.js`

- **[STOCK-116](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-116) — Consistent error handler middleware**
  - Branch: [`feature/STOCK-116-consistent-error-handler-middl`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-116-consistent-error-handler-middl)
  - PR: [Pull Request #33](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/33)
  - Deliverables: `server/src/middleware/errorHandler.js`, `server/src/app.js`

- **[STOCK-92](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-92) — Run and verify all DB migrations**
  - Branch: [`feature/STOCK-92-run-and-verify-all-db-migration`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-92-run-and-verify-all-db-migration)
  - PR: [Pull Request #35](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/35)
  - Deliverables: `database/migrations/002_verify_indexes.sql`

- **[STOCK-93](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-93) — Write unit tests for trade engine**
  - Branch: [`feature/STOCK-93-write-unit-tests-for-trade-engi`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-93-write-unit-tests-for-trade-engi)
  - PR: [Pull Request #34](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/34)
  - Deliverables: `server/tests/trades.test.js`, `server/src/services/__mocks__/cacheService.js`

### Nikola — "Architected the frontend trading experience, building the Buy/Sell panel, Trade History UI, and Portfolio Dashboard widgets while establishing secure JWT authentication across all API calls."

- **[STOCK-106](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-106) — Update authService.ts to send JWT on all requests**
  - Branch: [`STOCK-106-update-authservice.ts-to-send-jwt`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-106-update-authservice.ts-to-send-jwt)

- **[STOCK-102](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-102) — Build Buy/Sell panel on AssetDetailPage**
  - Branch: [`STOCK-102-build-buy-sell-panel-on-assetd`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-102-build-buy-sell-panel-on-assetd)

- **[STOCK-120](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-120) — Add API resources to learning page**
  - Branch: [`STOCK-120-add-api-resources-to-learning-page`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-120-add-api-resources-to-learning-page)
  - PR: [Pull Request #32](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/32)

- **[STOCK-118](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-118) — Add Learning Panel**
  - Branch: [`STOCK-118-add-learning-panel`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-118-add-learning-panel)
  - PR: [Pull Request #30](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/30)

- **[STOCK-109](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-109) — Build PriceCardWidget**
  - Branch: [`STOCK-109-build-pricecardwidget`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-109-build-pricecardwidget)
  - PR: [Pull Request #19](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/19)

- **[STOCK-119](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-119) — Fixing line chart view**
  - Branch: [`bugfix/STOCK-119-fixing-line-chart-view`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/bugfix/STOCK-119-fixing-line-chart-view)
  - PR: [Pull Request #29](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/29)

- **[STOCK-107](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-107) — Build Trade History UI**
  - Branch: [`STOCK-107-build-trade-history-ui`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-107-build-trade-history-ui)

- **[STOCK-111](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-111) — Persist dashboard layout to localStorage**
  - Branch: [`STOCK-111-persist-dashboard-layout-to-lo`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-111-persist-dashboard-layout-to-lo)
  - PR: [Pull Request #43](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/43)

## Burn-Up Chart

![Burn-Up Chart Sprint 2](./img/burnup_sprint_2.png)

---

## Sprint 3 - Team Contributions

### Sampada — "Built the AI-powered learning infrastructure with RAG pipeline and chat functionality, implemented daily article fetching system, and engineered technical analysis indicators with advanced trading bot suggestions."

- **[STOCK-140](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-140) — Build Daily article fetch job**
  - Branch: [`feature/STOCK-140-build-daily-article-fetch-job`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-140-build-daily-article-fetch-job)
  - Deliverables: `server/src/jobs/articleFetchJob.js`, `server/src/services/articleService.js`, `server/src/controllers/articleController.js`, `server/src/routes/articles.js`
  - Key Features: Cron-scheduled daily article fetching at 9 AM, deduplication logic, article caching strategy, REST endpoints for recent articles and symbol-specific filtering

- **[STOCK-135](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-135) — Build OpenAI setup & RAG pipeline**
  - Branch: [`feature/STOCK-135-build-openai-setup-rag-pipeli`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-135-build-openai-setup-rag-pipeli)
  - Deliverables: `server/src/services/ragService.js`, `server/src/data/learningData.js`
  - Key Features: LangChain integration with OpenAI embeddings, vector similarity search on trading lessons and key articles, in-memory embedding cache for performance, semantic document retrieval

- **[STOCK-138](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-138) — Technical indicators — API endpoint**
  - Branch: [`feature/STOCK-138-technical-indicators-api-endp`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-138-technical-indicators-api-endp)
  - Deliverables: `server/src/services/technicalAnalysisService.js`, `server/src/controllers/marketController.js` (getTechnicalIndicators), `server/src/routes/markets.js`
  - Key Features: RSI, SMA, MACD, and Bollinger Bands calculations, Redis caching with 60-second TTL, historical price integration with Yahoo Finance, `/api/v1/markets/:symbol/indicators` endpoint

- **[STOCK-139](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-139) — Technical indicators — MACD & Bollinger Bands**
  - Branch: [`feature/STOCK-139-technical-indicators-macd-bol`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-139-technical-indicators-macd-bol)
  - Deliverables: `server/src/services/technicalAnalysisService.js`, `client/src/components/TechnicalIndicatorsPanel.tsx`
  - Key Features: MACD histogram and signal line calculations, Bollinger Bands with upper/middle/lower bands, real-time indicator visualization on asset detail pages, threshold-based trading signals

- **[STOCK-136](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-136) — Create Chat API endpoint**
  - Branch: [`feature/STOCK-136-create-chat-api-endpoint`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-136-create-chat-api-endpoint)
  - Deliverables: `server/src/controllers/aiController.js`, `server/src/routes/ai.js`, `server/src/middleware/aiLimiter.js`
  - Key Features: POST `/api/v1/ai/chat` endpoint for user trading questions, RAG-powered responses grounded in trading education, rate limiter (10 req/min per user), JWT authentication required

- **[STOCK-178](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-178) — Build Chat UI Component**
  - Branch: [`feature/STOCK-178-build-chat-ui-component`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-178-build-chat-ui-component)
  - Deliverables: `client/src/components/learning/AIChatPanel.tsx`, `client/src/pages/LearnPage.tsx` (chat tab integration)
  - Key Features: Message-based chat interface, streaming message support, context-aware responses, integrated into learning lab with tabs for path, articles, API docs, and chat

- **[STOCK-202](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-202) — Add technical indicators and trading bot UI to Asset Detail page**
  - Branch: [`feature/STOCK-202-add-indicators-trading-bot-ui`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-202-add-indicators-trading-bot-ui)
  - Deliverables: `client/src/components/TradingBotPanel.tsx`, `client/src/components/TechnicalIndicatorsPanel.tsx`, `server/src/services/tradingBotService.js`, `server/src/controllers/tradingBotController.js`, `server/src/routes/tradingBot.js`
  - Key Features: Visual technical indicators panel on asset detail, AI-powered trading bot suggestions using GPT, POST `/api/v1/trading-bot/suggest` endpoint, bot context includes user holdings, indicators, price history, and watchlist candidates

---


### Arjun — "Architected production infrastructure and CI/CD automation, hardened security with Helmet/CORS/secrets management, implemented comprehensive monitoring and health checks, established structured logging with Pino, and created unit testing framework for critical APIs."

- **[STOCK-144](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-144) — Create production Dockerfiles and Docker Compose setup**
  - Branch: [`feature/STOCK-144-create-production-dockerfiles`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-144-create-production-dockerfiles)
  - PR: [Pull Request #48](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/48)
  - Deliverables: `client/Dockerfile.prod`, `server/Dockerfile.prod`, `docker-compose.prod.yml`, `docs/DOCKER_GUIDE.md`, multi-stage builds with optimized images
  - Key Features: Production-grade containerization, health checks, optimized layer caching, comprehensive setup documentation

- **[STOCK-145](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-145) — Build Bitbucket Pipelines CI workflow**
  - Branch: [`STOCK-145-build-bitbucket-pipelines-ci-workflow`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-145-build-bitbucket-pipelines-ci-workflow)
  - PR: [Pull Request #50](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/50)
  - Deliverables: `bitbucket-pipelines.yml`, `docs/deployment/ci-pipeline.md`
  - Key Features: Automated lint, type check, test, build steps on PRs and branches; Docker image building; comprehensive CI documentation

- **[STOCK-146](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-146) — Build Bitbucket Pipelines CD with auto-deploy**
  - Branch: [`STOCK-146-build-bitbucket-pipelines-cd-with-auto-deploy`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-146-build-bitbucket-pipelines-cd-with-auto-deploy)
  - Deliverables: `docs/deployment/cd-pipeline.md`, `scripts/rollback.sh`, CD pipeline stages in `bitbucket-pipelines.yml`
  - Key Features: Automated deployment stages, rollback script with health checks, environment promotion strategy

- **[STOCK-147](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-147) — Configure Nginx reverse proxy and environment templates**
  - Deliverables: `nginx/nginx.conf`, `.env.staging`, `.env.production`, `docs/deployment/infrastructure.md`
  - Key Features: Production-grade Nginx configuration, environment-specific configs, infrastructure documentation

- **[STOCK-148](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-148) — Replace all console.log with Pino structured logging**
  - Branch: [`feature/STOCK-148-replace-all-console.log-with-pino-http-middleware`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-148-replace-all-console.log-with-pino-http-middleware)
  - PR: [Pull Request #67](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/67)
  - Deliverables: `server/src/config/logger.js`, updates across all controllers and services, `docs/deployment/logging.md`
  - Key Features: Structured JSON logging, proper log levels (error, warn, info, debug), centralized logger configuration

- **[STOCK-149](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-149) — Create health check endpoints**
  - Branch: [`feature/STOCK-149-create-health-check-endpoints`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-149-create-health-check-endpoints)
  - PR: [Pull Request #51](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/51)
  - Deliverables: `server/src/controllers/healthController.js`, `server/src/routes/health.js`
  - Key Features: Liveness and readiness probe endpoints, used by Docker/Kubernetes for orchestration

- **[STOCK-150](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-150) — Set up UptimeRobot and Slack monitoring with alerts**
  - Deliverables: `docs/deployment/monitoring-setup.md`, `server/src/utils/slackNotifier.js`, `server/.env.example` (monitoring vars)
  - Key Features: Slack webhook integration, color-coded severity alerts, comprehensive monitoring guide

- **[STOCK-151](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-151) — Install and configure Helmet.js security**
  - Branch: [`feature/STOCK-151-install-and-configure-helmet.js`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-151-install-and-configure-helmet.js)
  - PR: [Pull Request #57](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/57)
  - Deliverables: Helmet middleware in `server/src/app.js`
  - Key Features: Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, etc.)

- **[STOCK-152](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-152) — Configure CORS to restrict to allowed origins**
  - Branch: [`feature/STOCK-152-configure-cors-to-restrict-to-allowed-origins`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-152-configure-cors-to-restrict-to-allowed-origins)
  - PR: [Pull Request #58](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/58)
  - Deliverables: CORS configuration in `server/src/app.js`, `server/.env.example`
  - Key Features: Environment-specific CORS origins, credential support, restrictive default policy

- **[STOCK-153](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-153) — Dependency scanning and vulnerability management**
  - Deliverables: `.github/dependabot.yml`, `.github/workflows/npm-audit.yml`, `docs/security/dependency-management.md`
  - Key Features: Automated dependency updates via Dependabot, weekly npm audit workflow, vulnerability documentation

- **[STOCK-154](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-154) — Secrets management and onboarding**
  - Branch: [`feature/STOCK-154-secrets-management-onboarding`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-154-secrets-management-onboarding)
  - PR: [Pull Request #63](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/63)
  - Deliverables: `scripts/pre-commit-hook.sh`, `docs/setup/environment-setup.md`
  - Key Features: Pre-commit hooks to prevent secret commits, team onboarding guide for secrets management

- **[STOCK-177](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-177) — Fix CoinGecko watchlist integration**
  - Branch: [`bugfix/STOCK-177-fix-coingecko-watchlist-issues`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/bugfix/STOCK-177-fix-coingecko-watchlist-issues)
  - PR: [Pull Request #56](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/56)
  - Deliverables: `server/src/utils/symbolMapper.js`, `server/src/services/snapshotService.js`, `client/src/components/PriceCard.tsx`
  - Key Features: Dynamic symbol mapping for CoinGecko IDs, consistent API response format, fixed watchlist snapshots

- **[STOCK-181](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-181) — Unit testing plan for Auth and Trade APIs**
  - Branch: [`STOCK-181-unit-testing-plan-for-auth-trade-apis`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-181-unit-testing-plan-for-auth-trade-apis)
  - PR: [Pull Request #76](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/76)
  - Deliverables: `tests/assignments/arjun/testing-plan.md`
  - Key Features: Comprehensive test coverage plan, test scenarios for auth and trading endpoints

- **[STOCK-182](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-182) — Test execution and results for Auth and Trade APIs**
  - Branch: [`feature/STOCK-182-test-execution-and-results-for-auth-trade-apis`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-182-test-execution-and-results-for-auth-trade-apis)
  - PR: [Pull Request #77](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/77)
  - Deliverables: `server/tests/assignments/arjun/arjun-auth-trade.test.js`, `server/tests/assignments/arjun/test-results.md`
  - Key Features: Full test suite with Jest, comprehensive test results documentation, verified passing tests
---

### Aleena — "Architected the backend data infrastructure for Sprint 3, delivering a leaderboard analytics engine, scheduled market data pipeline, portfolio snapshot service, user preferences API, XP achievement data layer, and database performance optimizations."

- **[STOCK-128](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-128) — Build Leaderboard Materialized View and Ranking Query**
  - Branch: [`feature/STOCK-128-build-leaderboard-materialized-view`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-128-build-leaderboard-materialized-view)
  - Deliverables: `database/migrations/005_create_leaderboard_view.sql`, `server/src/controllers/leaderboardController.js`
  - Key Features: Materialized views for efficient ranking queries, user portfolio return % calculations, real-time leaderboard performance optimization

- **[STOCK-129](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-129) — Build Trade Analytics API Endpoints**
  - Branch: [`feature/STOCK-129-build-trade-analytics-api-endpoints`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-129-build-trade-analytics-api-endpoints)
  - Deliverables: `server/src/services/analyticsService.js`, `server/src/controllers/analyticsController.js`, `server/src/routes/portfolio.js`
  - Key Features: Trade frequency analysis, win rate calculations, portfolio return aggregations, historical analytics for user insights

- **[STOCK-155](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-155) — Build Scheduled Market Data Sync Pipeline**
  - Branch: [`feature/STOCK-155-build-scheduled-market-data-sync-pipeline`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-155-build-scheduled-market-data-sync-pipeline)
  - Deliverables: `server/src/services/marketSyncService.js`, `server/src/jobs/marketSyncJob.js`, `server/server.js`
  - Key Features: Scheduled cron jobs for updating market data, background sync pipeline, cached data management, job orchestration

- **[STOCK-156](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-156) — Add Database Indexes for Query Performance**
  - Branch: [`STOCK-156-add-database-indexes-for-query-performance`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-156-add-database-indexes-for-query-performance)
  - Deliverables: `database/migrations/006_add_performance_indexes.sql`
  - Key Features: Strategic index placement on frequently queried columns, query plan optimization, reduced full table scans

- **[STOCK-157](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-157) — Design and Implement XP and Achievement System Data Layer**
  - Branch: [`feature/STOCK-157-design-xp-and-achievement-system-datalayer`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-157-design-xp-and-achievement-system-datalayer)
  - Deliverables: `database/migrations/008_xp_achievement_system.sql`, `server/src/services/xpService.js`, `server/src/routes/achievements.js`, `server/src/routes/learning.js`, `server/src/services/tradeService.js`, `client/src/pages/ProfilePage.tsx`, `client/src/components/Navbar.tsx`, `client/src/components/TradePanel.tsx`
  - Key Features: XP tracking tied to trading activity, achievement badges, user level progression system, XP display in UI components

- **[STOCK-158](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-158) — Build Portfolio Snapshot Analytics Service**
  - Branch: [`feature/STOCK-158-build-portfolio-snapshot-analytics-service`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-158-build-portfolio-snapshot-analytics-service)
  - Deliverables: `server/src/services/portfolioSnapshotService.js`
  - Key Features: Time-series portfolio state snapshots, historical portfolio value tracking, P&L calculation over time, data foundation for performance charts

- **[STOCK-159](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-159) — Add User Preferences Database Layer and API**
  - Branch: [`feature/STOCK-159-add-user-preferences-database`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-159-add-user-preferences-database)
  - Deliverables: `database/migrations/007_add_user_preferences.sql`, `server/src/services/preferenceService.js`, `server/src/controllers/authController.js`, `server/src/routes/auth.js`
  - Key Features: User theme preferences, notification settings, API for getting/updating preferences, persistent user settings

- **[STOCK-185](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-185) — SPRING-ASSIGN-14-PLAN-Aleena**
  - Branch: [`feature/STOCK-185-spring-assign-14-plan-aleena`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-185-spring-assign-14-plan-aleena)
  - Deliverables: `server/tests/assignments/aleena/testing-plan.md`
  - Key Features: Comprehensive test plan for market and portfolio endpoints, test scenario documentation

- **[STOCK-186](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-186) — SPRING-ASSIGN-14-EXEC-Aleena**
  - Branch: [`feature/STOCK-186-SPRING-ASSIGN-14-EXEC-Aleena`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/feature/STOCK-186-SPRING-ASSIGN-14-EXEC-Aleena)
  - Deliverables: `server/tests/assignments/aleena/aleena-market-portfolio.test.js`, `server/tests/assignments/aleena/test-results.md`
  - Key Features: Full test execution suite for market/portfolio endpoints, detailed test results and coverage metrics

- **[STOCK-207](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-207) — Fix Database Migration Issues**
  - Branch: [`bugfix/STOCK-207-fix-migration-issues`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/bugfix/STOCK-207-fix-migration-issues)
  - Deliverables: `server/scripts/reset-new-migrations.js`, `docs/dev-setup.md`
  - Key Features: Migration reset script for development, updated setup documentation, reliable database initialization
---

### Angelica — "Built the complete frontend UX for Sprint 3: leaderboard enhancements, UI customization system with multi-theme support, portfolio analytics charts, trade confirmation flow, and the full groups/leagues feature."

- **[STOCK-173](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-173) — Finish Learning Tab with Progress Tracking and Quiz UI**
  - Branch: [`STOCK-173-finish-learning-tab-with-progr`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-173-finish-learning-tab-with-progr)
  - PR: [Pull Request #55](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/55)
  - Deliverables: `client/src/pages/LearnPage.tsx`, `client/src/components/learning/LearningPathTree.tsx`, `client/src/components/learning/LearningLessonDetail.tsx`
  - Key Features: Interactive learning path visualization, lesson progress tracking, quiz UI components, lesson detail panels with comprehensive content

- **[STOCK-170](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-170) — Build Trade Confirmation Modal and Toast Notifications**
  - Branch: [`STOCK-170-Build-Trade-Confirmation-Modal-and-Toast-Notifications`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-170-Build-Trade-Confirmation-Modal-and-Toast-Notifications)
  - PR: [Pull Request #66](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/66)
  - Deliverables: `client/src/components/ConfirmOrderModal.tsx`, `client/src/components/ToastNotification.tsx`, `client/src/pages/AssetDetailPage.tsx`
  - Key Features: Modal confirmation flow for buy/sell orders, toast notifications for trade success/error states, order summary display before confirmation

- **[STOCK-172](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-172) — Add Price Alert Triggers, Notification Bell and Settings Page**
  - Branch: [`STOCK-172-Add-Price-Alert-Triggers-Notification-Bell-and-Settings-Page`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-172-Add-Price-Alert-Triggers-Notification-Bell-and-Settings-Page)
  - PR: [Pull Request #71](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/71)
  - Deliverables: `client/src/pages/SettingsPage.tsx`, `client/src/components/Navbar.tsx` (notification bell), `client/src/services/alertService.ts`
  - Key Features: Price alert creation and management UI, notification bell with unread badge, settings page for user preferences, real-time alert trigger display

- **[STOCK-174](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-174) — Add P&L Charts, Asset Allocation and CSV Export to Portfolio**
  - Branch: [`STOCK-174-Add-PL-Charts-Asset-Allocation-and-CSV-Export-to-Portfolio`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-174-Add-PL-Charts-Asset-Allocation-and-CSV-Export-to-Portfolio)
  - PR: [Pull Request #85](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/85)
  - Deliverables: `client/src/pages/PortfolioPage.tsx`, `client/src/components/AssetChart.tsx`, `client/src/utils/csvExporter.ts`
  - Key Features: Dynamic P&L performance charts, asset allocation pie chart, portfolio composition visualization, CSV export functionality for tax reporting

- **[STOCK-167](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-167) — Build Leaderboard Page with Live API and Time Filters**
  - Branch: [`STOCK-167-build-leaderboard-page-with-li`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-167-build-leaderboard-page-with-li)
  - PR: [Pull Request #87](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/87)
  - Deliverables: `client/src/pages/LeaderboardPage.tsx`, `client/src/components/LeaderboardTable.tsx`, `client/src/services/leaderboardService.ts`
  - Key Features: Live leaderboard rankings with real-time API integration, time period filters (1d, 1w, 1m, all-time), user rank display, portfolio return % calculations

- **[STOCK-168](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-168) — Build UI Customization System and Preferences Panel**
  - Branch: [`STOCK-168-build-ui-customization-system-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-168-build-ui-customization-system-)
  - PR: [Pull Request #96](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/96)
  - Deliverables: `client/src/context/ThemeContext.tsx`, `client/src/pages/SettingsPage.tsx`, `client/src/utils/themeManager.ts`
  - Key Features: Multi-theme support (light, dark, custom), user preference persistence, live theme switching without page reload, accent color customization

- **[STOCK-196](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-196) — Leaderboard presentation: self-badge + avatar fallback + neutral subtitle**
  - Branch: [`STOCK-196-leaderboard-presentation-self-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-196-leaderboard-presentation-self-)
  - PR: [Pull Request #101](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/101)
  - Deliverables: `client/src/pages/LeaderboardPage.tsx`, `client/src/components/UserAvatar.tsx`
  - Key Features: Self-highlighting badge on user's own position, avatar image fallback system, neutral/consistent subtitle presentation, improved leaderboard UX

- **[STOCK-193](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-193) — Group leaderboards frontend — pages, accept flow, switcher**
  - Branch: [`STOCK-193-group-leaderboards-frontend-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-193-group-leaderboards-frontend-)
  - PR: [Pull Request #104](https://bitbucket.org/cs3398-jawa-s26/stockrush/pull-requests/104)
  - Deliverables: `client/src/pages/GroupDetailPage.tsx`, `client/src/pages/GroupsPage.tsx`, `client/src/pages/AcceptInvitePage.tsx`, `client/src/components/GroupSwitcher.tsx`
  - Key Features: Group/league leaderboards with separate rankings, group switcher in navbar, accept group invitations flow, group-specific portfolio comparison

---

### Nikola — "Built the realtime price-streaming and alerting backbone over Socket.IO, hardened the API surface with rate limiting, a standardized error envelope, and request validation, shipped the invite-only group leaderboards end-to-end (backend, email, and auth flow), and laid down the XP idempotency, mailer, migration, and server-test tooling that the rest of Sprint 3 depended on."

- **[STOCK-161](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-161) — Live price push with socket.io**
  - Branch: [`STOCK-161-live-price-push-with-socket.io`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-161-live-price-push-with-socket.io)
  - Deliverables: `server/src/realtime/socketServer.js`, `server/src/realtime/socketAuth.js`, `server/src/realtime/subscriptionRegistry.js`, `server/src/realtime/broadcastChannel.js`, `server/src/realtime/providers/cryptoProvider.js`, `server/src/realtime/providers/stockProvider.js`, `server/tests/realtime/*`
  - Key Features: Authenticated Socket.IO server, per-user subscription registry, internal broadcast channel for fan-out, CoinGecko and Yahoo Finance live providers, full unit-test coverage of the realtime layer

- **[STOCK-176](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-176) — Realtime orchestration layer**
  - Branch: [`STOCK-176-realtime-orchestration-layer`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-176-realtime-orchestration-layer)
  - Deliverables: `server/src/realtime/priceOrchestrator.js`, `server/src/realtime/priceStreamService.js`, `server/src/realtime/events.js`, `docs/architecture/realtime-price-stream.md`, `server/tests/realtime/priceOrchestrator.test.js`, `server/tests/realtime/priceStreamService.test.js`
  - Key Features: Centralized orchestrator that ties providers, subscriptions, and broadcasts together; back-pressure-aware price stream service; documented realtime architecture; lifecycle wiring in `server.js`

- **[STOCK-162](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-162) — Price alerts service**
  - Branch: [`STOCK-162-price-alerts-service`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-162-price-alerts-service)
  - Deliverables: `database/migrations/006_add_alert_columns.sql`, `server/src/services/alertService.js`, `server/src/jobs/alertCheckJob.js`, `server/src/controllers/watchlistController.js`, `server/src/routes/watchlist.js`, `docs/architecture/price-alerts.md`
  - Key Features: User-defined upper/lower price thresholds on watchlist entries, scheduled alert evaluation job, realtime delivery via the socket broadcast channel, Redis-backed cooldown to prevent duplicate fires

- **[STOCK-164](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-164) — Inbound API rate limiting**
  - Branch: [`STOCK-164-inbound-api-rate-limiting`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-164-inbound-api-rate-limiting)
  - Deliverables: `server/src/middleware/rateLimiter.js`, `server/src/app.js`, `server/src/routes/auth.js`, `server/.env.example`, `server/tests/rateLimiter.test.js`
  - Key Features: Per-IP and per-route rate limits, stricter thresholds on auth endpoints, environment-driven configuration, unit tests covering limit and reset behavior

- **[STOCK-165](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-165) — Standardize error envelope + request input validation**
  - Branch: [`STOCK-165-standardize-error-envelope-req`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-165-standardize-error-envelope-req)
  - Deliverables: `server/src/middleware/errorHandler.js`, `server/src/middleware/validate.js`, `server/src/utils/errors.js`, `server/src/validation/authSchemas.js`, `server/src/validation/tradeSchemas.js`, `docs/api-contracts/error-envelope.md`, `docs/api-contracts/auth-endpoints.md`, `docs/api-contracts/trading-endpoints.md`
  - Key Features: Single error envelope shape across all endpoints, typed `AppError` hierarchy, schema-based input validation middleware, refactored auth/trade/portfolio/leaderboard controllers onto the new contract, documented API contracts

- **[STOCK-163](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-163) — Leaderboard groups: invite-only groups with per-group % return normalization**
  - Branch: [`STOCK-163-leaderboard-system-update`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-163-leaderboard-system-update)
  - Deliverables: `database/migrations/014_create_groups.sql`, `server/src/controllers/groupsController.js`, `server/src/services/groupService.js`, `server/src/routes/groups.js`, `server/src/validation/groupSchemas.js`, `server/src/controllers/leaderboardController.js`, `server/tests/groups.test.js`
  - Key Features: Invite-only group creation and membership model, per-group leaderboard with % return normalization across uneven join dates, group-scoped leaderboard endpoint, full validation and unit-test coverage

- **[STOCK-203](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-203) — Email Invite Authentication logic**
  - Branch: [`STOCK-203-email-invite-authentication-lo`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-203-email-invite-authentication-lo)
  - Deliverables: `client/src/pages/AcceptInvitePage.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/pages/RegisterPage.tsx`, `client/src/components/LoginForm.tsx`, `client/src/services/groupService.ts`, `server/src/controllers/groupsController.js`, `server/src/services/groupService.js`
  - Key Features: `?redirect=` query param honored through login/register, post-login invite banner, 401 / `EMAIL_MISMATCH` handling with a switch-account flow, server-side block on self-invites

- **[STOCK-190](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-190) — Mailer service: Resend adapter + dev-log adapter + transactional templates**
  - Branch: [`STOCK-190-mailer-service-resend-adapter-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-190-mailer-service-resend-adapter-)
  - Deliverables: `server/src/services/mailer/index.js`, `server/src/services/mailer/resendAdapter.js`, `server/src/services/mailer/devLogAdapter.js`, `server/src/services/mailer/templates/groupInviteEmail.js`, `server/src/services/mailer/templates/verificationEmail.js`, `server/tests/mailer.test.js`, `server/.env.example`
  - Key Features: Pluggable mailer with Resend adapter for prod and a dev-log adapter for local runs, transactional templates for verification and group invites, env-driven adapter selection, unit tests on rendering and dispatch

- **[STOCK-191](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-191) — Extend XP service: idempotency + article-read source + leaderboard-rank source**
  - Branch: [`STOCK-191-extend-xp-service-idempotency-`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-191-extend-xp-service-idempotency-)
  - Deliverables: `database/migrations/013_xp_idempotency.sql`, `server/src/services/xpService.js`, `server/tests/xpService.test.js`
  - Key Features: Idempotency keys on XP grants to prevent double-credit, new XP sources for article reads and leaderboard rank changes, schema-level uniqueness guard, unit tests covering replay and source-specific paths

- **[STOCK-198](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-198) — Persist external-resource moderation state to Postgres**
  - Branch: [`STOCK-198-persist-external-resource-mode`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-198-persist-external-resource-mode)
  - Deliverables: `database/migrations/015_create_external_resource_moderation.sql`, `server/src/services/externalLearningService.js`, `server/src/controllers/learningController.js`
  - Key Features: Durable moderation state for external learning resources (replacing in-memory state), approve/reject/hide transitions persisted across restarts, query path updated to filter by moderation status

- **[STOCK-199](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-199) — Add db:migrate script for sequential SQL migrations**
  - Branch: [`STOCK-199-add-dbmigrate-script-for-seque`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-199-add-dbmigrate-script-for-seque)
  - Deliverables: `server/scripts/migrate.js`, `server/package.json`
  - Key Features: `npm run db:migrate` runner that applies `database/migrations/*.sql` in lexical order, tracks applied migrations, and is safe to re-run; replaces ad-hoc manual SQL execution for the team

- **[STOCK-179](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-179) — Adding standardized server testing tools**
  - Branch: [`STOCK-179-adding-standardized-server-tes`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-179-adding-standardized-server-tes)
  - Deliverables: `server/package.json`, `server/src/app.js`, `server/src/docs/openapi.js`, `server/src/validation/authSchemas.js`
  - Key Features: Standardized Jest configuration and shared test harness for the server, OpenAPI doc scaffolding, validation-schema reuse between runtime and tests

- **[STOCK-180](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-180) — Adding Comprehensive Unit Test Proof and Documentation**
  - Branch: [`STOCK-180-adding-comprehensive-unit-test`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-180-adding-comprehensive-unit-test)
  - Deliverables: `client/src/__tests__/angelica-components.test.tsx`, `server/tests/assignments/angelica/*`, `client/html/*`
  - Key Features: jest-html-reporters integration for shareable HTML coverage artifacts, captured client + server coverage outputs, standardized assignment test layout for the team

- **[STOCK-187](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-187) — SPRING-ASSIGN-14-EXEC-Nikola**
  - Branch: [`STOCK-187-spring-assign-14-exec-nikola`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-187-spring-assign-14-exec-nikola)
  - Deliverables: `tests/assignments/nikola/test-results.md`, `tests/reports/server-coverage.html`, `tests/reports/jest-html-reporters-attach/server-coverage/*`
  - Key Features: Test-execution writeup for the assignment, generated HTML coverage report, attached coverage assets for review

- **[STOCK-127](https://cs3398-jawa-s26.atlassian.net/browse/STOCK-127) — Learning Page Decoupling**
  - Branch: [`STOCK-127-learning-page-decoupling`](https://bitbucket.org/cs3398-jawa-s26/stockrush/branch/STOCK-127-learning-page-decoupling)
  - Deliverables: `client/src/pages/LearnPage.tsx`, `client/src/components/learning/LearningPathTab.tsx`, `client/src/components/learning/LearningArticlesTab.tsx`, `client/src/components/learning/LearningApiResourcesTab.tsx`, `client/src/components/learning/LearningLessonDetail.tsx`, `client/src/hooks/useExternalLearningResources.ts`, `client/src/hooks/useLearningLessonSelection.ts`, `client/src/hooks/useCurrentUser.ts`
  - Key Features: Split the monolithic LearnPage into per-tab components (path, articles, API resources), extracted reusable hooks for the current user, lesson selection, and external resources, leaving `LearnPage` as a thin shell

---


## Burn-Up Chart

![Burn-Up Chart Sprint 3](./img/burnup_sprint_3.png)

## Next Steps — Production Roadmap & Scalability

### Phase 1: Real-Time Scalability
**Problem:** Socket.IO connections are in-memory; scaling horizontally requires a message bus.
- [ ] Implement Redis adapter for Socket.IO (`socket.io-redis`) to share subscriptions across multiple server instances
- [ ] Add message queue (Bull/Redis queues) for decoupling price updates from WebSocket broadcasts
- [ ] Implement connection pooling and graceful shutdown for WebSocket servers
- [ ] Load test with k6 to find connection limits and optimize heartbeat intervals

### Phase 2: Database Scaling & Optimization
**Problem:** Portfolio snapshots and leaderboards can become bottlenecks under high load.
- [ ] Implement **read replicas** for analytics queries (leaderboards, performance charts)
- [ ] Add **table partitioning** by user_id or time for trades, snapshots, and alerts tables
- [ ] Create **materialized views** for expensive queries (leaderboard rankings, portfolio P&L aggregates)
- [ ] Implement **query result caching** for slow analytics endpoints (invalidated on data changes)
- [ ] Archive old trades to cold storage after 2 years to keep hot tables lean

### Phase 3: API & Service Separation
**Problem:** Monolithic backend couples real-time, trading, and AI features; limits independent scaling.
- [ ] Extract **Market Data Service** (stock/crypto prices) into separate Node service with dedicated DB connection pool
- [ ] Extract **Trading Engine** as separate service with event-sourcing for trades (audit trail)
- [ ] Extract **AI Features** (recommendations, sentiment analysis) into Python FastAPI service
- [ ] Implement **API Gateway** (Kong/AWS API Gateway) to route requests to appropriate services
- [ ] Use **gRPC** for inter-service communication (faster than REST, better for real-time)

### Phase 4: Caching Strategy
**Problem:** Cold cache misses on new user trades can cause latency spikes.
- [ ] Implement **multi-tier caching**: Browser (localStorage) → Redis (1hr TTL) → DB
- [ ] Add **cache warming** strategies: pre-load popular stocks, user portfolios on login
- [ ] Implement **cache invalidation** using **Cache-Aside + Write-Through** patterns
- [ ] Use **Redis Streams** for pub/sub instead of individual key invalidation
- [ ] Monitor cache hit/miss ratios with Prometheus metrics

### Phase 5: Kubernetes & Container Orchestration
**Problem:** Manual Docker Compose scaling doesn't handle failures or load balancing.
- [ ] Create **Kubernetes manifests** (Deployments, Services, ConfigMaps, Secrets)
- [ ] Implement **Horizontal Pod Autoscaling (HPA)** based on CPU/memory or custom metrics
- [ ] Add **Service Mesh** (Istio) for traffic management, circuit breaking, and observability
- [ ] Configure **Persistent Volumes** for PostgreSQL and Redis data
- [ ] Set up **multi-region deployment** with DNS failover (Route 53 / Cloudflare)

### Phase 6: Distributed Observability
**Problem:** Pino logs alone don't show cross-service latency or failure propagation.
- [ ] Implement **Distributed Tracing** (Jaeger) to trace requests across services
- [ ] Add **Prometheus metrics** for request latency, error rates, cache hit ratios
- [ ] Create **Grafana dashboards** for real-time system health (CPU, memory, DB connections)
- [ ] Add **APM tool** (DataDog or New Relic) for automatic error tracking and performance profiling
- [ ] Implement **custom alerts** for SLA violations (e.g., p99 latency > 500ms)

### Phase 7: Time-Series Data & Analytics
**Problem:** PostgreSQL isn't optimized for time-series queries (market data, price history).
- [ ] Integrate **InfluxDB** or **TimescaleDB** for efficient storage of price history and portfolio snapshots
- [ ] Build **historical price lookup** from time-series DB (faster than querying raw API)
- [ ] Create **analytics pipeline** to compute daily/weekly leaderboard aggregates (offline)
- [ ] Implement **data retention policies** (e.g., 1-min candles for 1 year, hourly for 5 years)

### Phase 8: Feature Enhancements
**Problem:** Missing features limit user engagement and competitive advantage.
- [ ] **Advanced charting:** Integrate TradingView Pro for technical indicators (moving averages, RSI, MACD)
- [ ] **Dynamic category mapping:** ML model to auto-categorize stocks by sector/industry
- [ ] **Price alerts with persistence:** Store unread alerts in DB, deliver via email/SMS/push
- [ ] **Social features:** Follow users, share portfolios, leaderboard rankings by group
- [ ] **AI recommendations:** LangChain pipeline to suggest trades based on market news + portfolio
- [ ] **Paper trading tournaments:** Limited-time competitions with prize simulations
- [ ] **Mobile app:** React Native client for iOS/Android with offline support

### Phase 9: Security & Compliance
**Problem:** Financial data requires strict security and audit trails.
- [ ] Implement **encryption at rest** for sensitive fields (passwords, trade history)
- [ ] Add **request signing** (HMAC-SHA256) for all API calls to prevent tampering
- [ ] Create **audit logs** for all trade executions (immutable event log)
- [ ] Implement **WAF** (Web Application Firewall) to block OWASP top 10 attacks
- [ ] Set up **SOC 2 compliance** checklist (data backup, access control, incident response)

### Phase 10: Cost Optimization
**Problem:** Running multiple services + DBs + caches becomes expensive at scale.
- [ ] Migrate to **Serverless** functions (AWS Lambda) for infrequent tasks (batch jobs, email)
- [ ] Use **CDN** (CloudFlare / AWS CloudFront) for static assets (React bundle, images)
- [ ] Implement **resource auto-scaling** to shut down non-prod environments at night
- [ ] Use **spot instances** for non-critical workloads (batch processing, backups)
- [ ] Regular **cost audits** using tools like CloudHealth or Cost Explorer
>>>>>>> origin/docs

---


## Setup

### Quick Start with Docker 🐳 (Recommended)

**Prerequisites:**
- Docker 20+
- Docker Compose 2+

```bash
# Clone the repository
git clone https://bitbucket.org/cs3398-jawa-s26/stockrush.git
cd stockrush

# Build and start all services (PostgreSQL, Redis, Frontend, Backend)
docker-compose -f docker-compose.prod.yml up -d

# Run database migrations inside the container
docker exec stockrush-server npm run migrate

# Visit the app
# Client: http://localhost:3000
# API Docs: http://localhost:3001/api/docs
# Health Check: http://localhost:3001/api/health
```

**Stop everything:**
```bash
docker-compose -f docker-compose.prod.yml down
```

---

### Manual Setup (Local Development) 🖥️

**Prerequisites:**
- Node.js v18+
- PostgreSQL 14+ (running locally)
- Redis 7+ (running locally)

**Step 1: Clone & Install**
```bash
git clone https://bitbucket.org/cs3398-jawa-s26/stockrush.git
cd stockrush

# Install client dependencies
cd client && npm install && cd ..

# Install server dependencies
cd server && npm install && cd ..
```

**Step 2: Set Up Environment Variables**
```bash
# Copy the example env file
cp server/.env.example server/.env

# Edit server/.env with your local credentials:
# DATABASE_URL=postgresql://postgres:password@localhost:5432/stockrush
# REDIS_URL=redis://localhost:6379
# JWT_SECRET=your-secret-key-here-min-32-chars
# COINGECKO_API_KEY=free  # (or get from coingecko.com)
# NEWS_API_KEY=your-key   # (get from newsapi.org)
```

**Step 3: Create Database & Run Migrations**
```bash
# Create the database
createdb stockrush

# Run all migrations (in order)
cd database/migrations
psql -U postgres -d stockrush -f 001_create_users_table.sql
psql -U postgres -d stockrush -f 002_verify_indexes.sql
psql -U postgres -d stockrush -f 003_create_dashboard_layouts.sql
# ... continue for all migration files

# Or use a script (if available)
cd ../.. && npm run migrate
```

**Step 4: Start Development Servers**
```bash
# Terminal 1: Start backend (http://localhost:3001)
cd server
npm run dev

# Terminal 2: Start frontend (http://localhost:3000)
cd client
npm run dev
```

---

### Production Deployment 🚀

See [Deployment Guide](docs/deployment/README.md) for comprehensive production setup including:
- Docker multi-stage builds with optimized images
- Nginx reverse proxy configuration
- Bitbucket Pipelines CI/CD automation
- Health checks and monitoring setup
- Environment-specific configurations (staging/production)

**Quick production setup with Docker Compose:**
```bash
# Use production compose file
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Access the app
# App: https://yourdomain.com
# API Health: https://yourdomain.com/api/health
# API Docs: https://yourdomain.com/api/docs
```

---

### Verify Installation

```bash
# Check backend is running
curl http://localhost:3001/api/health

# Expected response:
# {
#   "status": "ok",
#   "timestamp": "2026-04-28T18:00:00Z",
#   "checks": { "database": "ok", "redis": "ok" }
# }

# Check frontend is running
curl http://localhost:3000

# API documentation
# Visit http://localhost:3001/api/docs in your browser
```

---

### Environment Variables Reference

**Server Configuration:**
```bash
PORT=3001                              # Backend server port
NODE_ENV=development|staging|production # Environment

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/stockrush
DB_POOL_MIN=2
DB_POOL_MAX=20

# Cache
REDIS_URL=redis://localhost:6379
REDIS_CACHE_TTL=3600

# Authentication
JWT_SECRET=your-secret-key-min-32-characters
JWT_EXPIRES_IN=24h

# External APIs
COINGECKO_API_KEY=free  # or paid key
NEWS_API_KEY=your-key

# CORS
CORS_ORIGIN_STAGING=https://staging.example.com
CORS_ORIGIN_PROD=https://example.com

# Monitoring
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
UPTIME_ROBOT_API_KEY=your-key

# AI Features (optional)
OPENAI_API_KEY=sk-...
```

**Client Configuration:**
```bash
VITE_API_BASE_URL=http://localhost:3001  # API endpoint
VITE_SOCKET_URL=http://localhost:3001    # Socket.IO endpoint
```

---

### Troubleshooting

| Issue | Solution |
|-------|----------|
| **Port 3000/3001 already in use** | `lsof -i :3000` then `kill -9 <PID>` or change PORT in .env |
| **PostgreSQL connection refused** | Check if PostgreSQL is running: `pg_isready -h localhost` |
| **Redis connection error** | Verify Redis is running: `redis-cli ping` (should return PONG) |
| **Database migrations fail** | Ensure `createdb stockrush` ran successfully and user has permissions |
| **Node modules issues** | Delete `node_modules` and `package-lock.json`, then `npm install --legacy-peer-deps` |
| **Docker containers won't start** | Check logs: `docker-compose logs` and ensure ports 3000, 3001, 5432, 6379 are free |

---

### Running Tests

```bash
# Backend unit tests
cd server && npm run test

# Backend with coverage
cd server && npm run test:coverage

# Frontend tests (if configured)
cd client && npm run test

# Integration tests
npm run test:integration
```

---

### For More Information

- **Architecture:** See [docs/architecture.md](docs/architecture.md)
- **API Documentation:** Visit `http://localhost:3001/api/docs` after starting the server
- **Deployment:** See [docs/deployment/README.md](docs/deployment/README.md)
- **CI/CD:** See [docs/deployment/ci-pipeline.md](docs/deployment/ci-pipeline.md)

---

## Project Status

**Sprint 3 Complete** ✅ — Production-ready infrastructure, CI/CD pipelines, security hardening, and comprehensive deployment automation.

### Summary
StockRush is a **fully-functional real-time trading simulator** with:
- ✅ User authentication (JWT + bcrypt)
- ✅ Live stock & crypto trading with real market data
- ✅ Portfolio tracking with historical performance charts
- ✅ Real-time price updates via Socket.IO
- ✅ Leaderboard system with time-window filtering
- ✅ Social features (groups, invitations, achievements)
- ✅ Production Docker setup with health checks
- ✅ CI/CD automation (Bitbucket Pipelines)
- ✅ Security hardening (Helmet, CORS, rate limiting, secrets management)
- ✅ Comprehensive monitoring & logging (Pino, UptimeRobot, Slack alerts)
- ✅ Database migrations with performance indexes
- ✅ Unit testing framework for critical APIs

### Tech Stack Summary
| Component | Technology | Status |
|-----------|-----------|--------|
| Frontend | React 19 + TypeScript + Tailwind CSS v4 | ✅ Production-ready |
| Backend | Node.js + Express + PostgreSQL + Redis | ✅ Production-ready |
| Real-time | Socket.IO for live price updates & alerts | ✅ Deployed |
| Charts | TradingView Lightweight Charts | ✅ Integrated |
| Authentication | JWT + bcrypt | ✅ Secure |
| Deployment | Docker + Nginx + Bitbucket Pipelines | ✅ Automated |
| Monitoring | Pino logging + UptimeRobot + Slack | ✅ Active |
| API Docs | Swagger UI (OpenAPI/Zod) | ✅ Available at `/api/docs` |

### Ready for Production ✅
The application is **deployment-ready** with:
- Containerized microservices (Docker)
- Automated CI/CD pipeline (linting, testing, building)
- Kubernetes-ready with health checks
- Production security headers and rate limiting
- Structured logging and monitoring
- Environment-based configuration
- Rollback strategy and deployment automation
