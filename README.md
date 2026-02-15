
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

These are the initial features planned for our first sprint:

### 1. User Registration & Authentication

Allows users to create an account and log in securely. Each new user receives a virtual wallet with a $10,000 starting balance. The system uses JWT tokens for session management and bcrypt for password hashing. All users must authenticate before accessing the platform.

### 2. Application Shell & Navigation

The core layout and navigation structure of the platform including the top navigation bar, sidebar, and client-side routing between all major pages (Dashboard, Markets, Portfolio, Leaderboard). This establishes the dark-themed, trading-platform-inspired visual identity of StockRush with responsive design.

### 3. Database Schema & API Foundation

The relational database architecture and foundational REST API that all other features build upon. Includes PostgreSQL tables for users, wallets, trades, and portfolios, along with the Express.js server setup with input validation, error handling, and Swagger API documentation.

### 4. Development Environment & DevOps Setup (Tentative)

A fully containerized development environment using Docker Compose that any team member can start with a single command. Includes containers for the React frontend, Express API, PostgreSQL database, and Redis cache. Also includes a Bitbucket Pipelines CI/CD configuration and a Git branching strategy managed through GitKraken.

### 5. Market Data Integration & Display

Connects StockRush to real financial data by integrating the CoinGecko API for cryptocurrency prices and the Alpha Vantage API for stock prices. Displays live market data as browsable cards with prices, percentage changes, and interactive charts powered by TradingView's Lightweight Charts library. Includes a Redis caching layer to handle free-tier API rate limits.
