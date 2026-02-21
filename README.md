
# Project Name: StockRush
> Real Time trading simulator and portfolio platform with real market data, virtual money, real competition.

## Description 

**Who are We?**
We are a team of 5 Computer Science students at Texas State University, building StockRush for our Software Engineering Course
- Arjun Gyawali
- Sampada Niroula
- Nikola Markovic
- Aleena Tomy
- Angelica Gonzalez

**What are We Creating?**
A web-based trading simulator where users receive $10,000 in virtual money to trade in real time stocks and cryptocurrency.
Users acan browse live markets, execute trades, track their portfolio with interactive charts. Additionally, they can also compete on leaderboards, and create custom prediction markets on any topic.

**Who are We Doing it For? (The Audience?)**
StockRush is designed for college students, aspiring investors, and anyone curious about trading but hesitant to risk real money. It is also for competitive users who enjoy fantasy sports-style competition and want to test their market instincts against friends.

**Why are We Building This?**
Financial literacy is one of the most important yet underserved skills for young adults. Most people are intimidated by the stock market because of the fear of losing real money and the complexity of existing platforms. StockRush removes those barriers by providing a risk-free, visually engaging, and gamified environment where users can build real intuition about trading and portfolio management.

## Project Structure

```
stockrush/
├── client/src/            ← Frontend (React + TypeScript + Tailwind)
│   ├── pages/             ← Page-level views (Dashboard, Login, etc.)
│   ├── components/        ← Reusable UI components (Navbar, StockCard, etc.)
│   ├── hooks/             ← Custom React hooks (useAuth, useFetch, etc.)
│   ├── types/             ← TypeScript interfaces and type definitions
│   └── assets/            ← Images, icons, and static files
├── server/                ← Backend
├── database/migrations/   ← SQL migration scripts
└── docs/                  ← Architecture and documentation
```

## General Info
![StockRush Logo](./img/stockrush_logo.png)


## Technologies
- [React 18](https://react.dev/) — Frontend UI library
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first CSS framework
- [Lightweight Charts](https://tradingview.github.io/lightweight-charts/) — TradingView's financial charting library
- [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/) — Backend runtime and web framework
- [PostgreSQL](https://www.postgresql.org/) — Relational database
- [Redis](https://redis.io/) — In-memory caching for API rate limit management
- [Socket.io](https://socket.io/) — WebSocket library for real-time updates
- [JWT](https://jwt.io/) + [bcrypt](https://www.npmjs.com/package/bcrypt) — Authentication and password hashing
- [Jest](https://jestjs.io/) — Testing framework
- [Docker](https://www.docker.com/) — Containerized development environment
- [Bitbucket Pipelines](https://bitbucket.org/product/features/pipelines) — CI/CD pipeline
- [GitKraken](https://www.gitkraken.com/) — Git client for version control
- [Jira](https://www.atlassian.com/software/jira) — Project management and sprint tracking
- [Swagger](https://swagger.io/) — API documentation



## Features

The following user stories describe the features planned across Sprint 1, 2, and 3:

### 1. User Registration & Login (Sprint 1)

As a new user, I would like to register an account and log in securely so that I can receive virtual currency and start trading.

### 2. Market Browsing & Price Display (Sprint 1)

As a trader, I would like to browse real-time stock and cryptocurrency prices with interactive charts so that I can discover trading opportunities and make informed decisions.

### 3. Trading — Buy/Sell (Sprint 2)

As a trader, I would like to buy and sell stocks and cryptocurrencies with my virtual currency so that I can build a portfolio and test my trading strategies.

### 4. Trade History (Sprint 2)

As a trader, I would like to view my complete trade history so that I can review past decisions and track my performance over time.

### 5. Portfolio Dashboard (Sprint 2)

As a trader, I would like to view a dashboard showing all my current holdings and total portfolio value so that I can monitor my investments at a glance.

### 6. Portfolio Performance Charts (Sprint 2)

As a trader, I would like to see interactive charts showing my portfolio value over time so that I can visualize my trading performance and identify trends.

### 7. Leaderboards (Sprint 3)

As a competitive trader, I would like to view leaderboards ranking users by portfolio performance so that I can compare my results and stay motivated to improve my trading strategy.

### 8. User Profiles (Sprint 3)

As a user, I would like to view and manage my profile so that I can personalize my account and track my trading identity.

### 9. Watchlists & Alerts (Sprint 3)

As a trader, I would like to add and manage a watchlist of stocks and cryptocurrencies so that I can monitor assets I'm interested in without trading them.

### 10. App Shell & Navigation (Sprint 1)

As a user, I would like a consistent app layout with navigation so that I can easily move between features.