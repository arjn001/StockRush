# STOCK-66: CoinGecko & Alpha Vantage API — Research

**Researcher:** Angelica Gonzalez  
**Sprint:** 1  
**Hours:** 3  
**Status:** In Progress  
**Dependent Task:** STOCK-66 — Market data integration (backend + SQL storage)

---

## 1. What Problem Are We Solving?

StockRush needs market data for:
- **Crypto** (CoinGecko)
- **Stocks** (Alpha Vantage)

Main constraints:
- APIs have **rate limits**
- We should **avoid calling APIs on every request**
- We should store recent results in **SQL** and refresh on a timer (cache-like behavior)

Goal of this doc:
- Identify the endpoints we’ll use
- Note rate limits + what happens when exceeded
- Define a simple SQL storage approach to reduce API calls

---
## 2. CoinGecko — Cryptocurrency Data

### 2.1 What is CoinGecko?

CoinGecko is a free service that provides cryptocurrency market data such as:
- Current prices
- Market rankings
- Historical price data

**Why we use CoinGecko for StockRush:**
- No API key required
- High free usage limits
- Supports many cryptocurrencies

---

### 2.2 What Data We Will Use

We will use CoinGecko to get:
- Current cryptocurrency prices
- A list of popular coins for the market page
- Historical price data for charts

This data will be used to:
- Calculate portfolio values
- Display market prices
- Show price history

---

### 2.3 Rate Limits

CoinGecko allows about **50 requests per minute**.
If too many requests are made, the API will return a **429 error** and temporarily block requests.
To avoid this, we should not request data every time a user refreshes the page.

---

### 2.4 How We Handle This

Instead of calling the API every time:

- Store recent price data in the database
- Include a timestamp for when the data was last updated
- If the data is still recent, return the stored value
- Only call the API when the stored data is outdated

This reduces API usage and prevents rate limit issues.

---

## 3. Alpha Vantage — Stock Data

### 3.1 What is Alpha Vantage?

Alpha Vantage provides stock market data such as:
- Current stock prices
- Historical data
- Symbol search

Unlike CoinGecko, Alpha Vantage has strict usage limits.

---

### 3.2 What Data We Will Use

We will use Alpha Vantage to get:
- Current stock prices
- Daily historical prices for charts
- Stock search results

This supports:
- Portfolio tracking
- Stock detail pages
- Search functionality

---

### 3.3 Rate Limits

Free tier limits:
- **5 requests per minute**
- **500 requests per day**

If these limits are exceeded, the API may stop returning data.

---

### 3.4 How We Handle This

Because the limits are strict:

- Store stock data in the database
- Refresh the data every few minutes instead of every request
- Always return stored data if available
- Only call the API when the stored data is outdated

This prevents hitting rate limits and improves performance.

---

## 4. Key Takeaways

- CoinGecko is flexible but still requires caching
- Alpha Vantage has strict limits and must be used carefully
- Storing recent data in the database reduces API calls
- Always check stored data before requesting new data