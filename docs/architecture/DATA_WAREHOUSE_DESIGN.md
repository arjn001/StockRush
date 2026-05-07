# StockRush Data Warehouse & Caching Architecture

**Document Version:** 1.0  
**Created:** Apr 28, 2026  
**Author:** Arjun Gyawali  
**Status:** Design Phase (Before Implementation)

---

## Table of Contents
1. [Overview](#overview)
2. [Architecture Diagram](#architecture-diagram)
3. [How It Works](#how-it-works)
4. [Database Performance Analysis](#database-performance-analysis)
5. [Multi-Tier Caching Strategy](#multi-tier-caching-strategy)
6. [Data Flow Scenarios](#data-flow-scenarios)
7. [Database Schema](#database-schema)
8. [Implementation Details](#implementation-details)
9. [Edge Cases & Failures](#edge-cases--failures)
10. [Monitoring & Observability](#monitoring--observability)

---

## Overview

### The Problem We're Solving

```
OLD APPROACH (Fragile):
Frontend → Yahoo Finance API → If down → App breaks ❌

NEW APPROACH (Resilient):
Frontend → OUR Database ← Background Job ← Yahoo Finance API
                              ↓ (if API fails)
                         Database keeps serving old data ✅
```

### Key Insight

**Our database becomes the "single source of truth" for prices.** External APIs only UPDATE it; they don't power it directly.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     EXTERNAL DATA SOURCES                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │ Yahoo        │  │ CoinGecko    │  │ Finnhub      │           │
│  │ Finance API  │  │ API          │  │ (Fallback)   │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└────────────┬──────────────┬──────────────┬──────────────────────┘
             │              │              │
             └──────────────┼──────────────┘
                            │ (every 60 seconds)
                            │ [Circuit Breaker + Retry Logic]
                            ▼
        ┌──────────────────────────────────┐
        │   BACKGROUND JOB (Node-Cron)     │
        │  - Fetch from APIs               │
        │  - Handle failures gracefully    │
        │  - Log to Pino                   │
        └──────────────┬───────────────────┘
                       │ INSERT/UPDATE
                       ▼
    ┌─────────────────────────────────────────────┐
    │        PostgreSQL DATABASE (Source of Truth)│
    │  ┌────────────────────────────────────────┐ │
    │  │  market_data table:                    │ │
    │  │  - id, symbol, price, timestamp        │ │
    │  │  - source, is_stale                    │ │
    │  │  Indexes: (symbol, timestamp DESC)     │ │
    │  └────────────────────────────────────────┘ │
    │                                             │
    │  ┌────────────────────────────────────────┐ │
    │  │  price_history table:                  │ │
    │  │  - Daily aggregates for charts         │ │
    │  │  - open, high, low, close, volume      │ │
    │  └────────────────────────────────────────┘ │
    └─────────────────┬──────────────────────────┘
                      │ SELECT (latest price)
         ┌────────────┴─────────────┬──────────────┐
         │                          │              │
         ▼                          ▼              ▼
    ┌─────────┐              ┌──────────┐    ┌─────────────┐
    │  Redis  │              │ Backend  │    │   Frontend  │
    │ (1 min) │              │ API      │    │   (React)   │
    │ Cache   │◄─────────────►│ Server   │◄───┤  /api/docs │
    └─────────┘              └──────────┘    └─────────────┘
    (Optional layer
     for ultra-fast reads)
```

---

## How It Works

### Step 1: Data Ingestion (Every 60 Seconds)

**Background Job runs on a schedule:**
```
Minute 0:00 → Fetch AAPL, GOOGL, TSLA, BTC, ETH → Insert into DB
Minute 1:00 → Fetch again → Insert into DB
Minute 2:00 → Fetch again → Insert into DB
...continues forever
```

**Each fetch:**
- Contacts external API (Yahoo Finance, CoinGecko, Finnhub)
- If successful → Insert price into `market_data` table
- If failed → Log error, skip this symbol, try again in 60 seconds
- Database still has previous price (might be 1-60 min old)

### Step 2: Frontend Reads from Database

```javascript
// User clicks "View AAPL price"
// Frontend: GET /api/v1/markets/AAPL/price

// Backend queries database:
SELECT price, timestamp, source 
FROM market_data 
WHERE symbol = 'AAPL' 
ORDER BY timestamp DESC 
LIMIT 1;

// Returns immediately (< 10ms) because index exists
```

### Step 3: Caching Layer (Optional but Recommended)

```
First request for AAPL:
  → Query database (10ms)
  → Store in Redis (1 min TTL)
  → Return to user

Second request for AAPL (within 1 min):
  → Redis hit (< 1ms)
  → Return cached price
  → No database query needed

Redis expires after 60 seconds:
  → Next request queries fresh DB data
```

---

## Database Performance Analysis

### Query Performance

**Question:** How fast will the database be with millions of price records?

**Answer:** **VERY fast** (< 10ms per query) because of indexing.

#### Scenario: 100,000 stocks × 365 days × 10 years = 365 Million Records

```sql
-- Without index (BAD)
SELECT price FROM market_data 
WHERE symbol = 'AAPL' 
ORDER BY timestamp DESC LIMIT 1;
-- Time: ~5000ms (SLOW) ❌ Scans all 365M records

-- With index (GOOD - what we'll use)
CREATE INDEX idx_symbol_timestamp ON market_data(symbol, timestamp DESC);

SELECT price FROM market_data 
WHERE symbol = 'AAPL' 
ORDER BY timestamp DESC LIMIT 1;
-- Time: ~2-10ms (FAST) ✅ Uses index, finds instantly
```

### Storage Space

```
Per price record:
- symbol: 10 bytes
- price: 10 bytes
- timestamp: 8 bytes
- source: 20 bytes
- Other columns: ~50 bytes
= ~100 bytes per record

100,000 stocks × 365 days × 1 year = 36.5M records
36.5M × 100 bytes = 3.65 GB per year

With 10 years of data: ~36 GB (small for modern servers)
```

### Write Performance

```
Inserts per minute: 100-1000 (depending on how many assets)
Database can handle: 100,000+ inserts/min
Your load: 0.1-1% of capacity

✅ No problem at all
```

---

## Multi-Tier Caching Strategy

### Tier 1: Database (Source of Truth)
```
When to use: Always query first
Speed: ~5-10ms
Freshness: Latest data we have
Reliability: Very high (indexed, fast)

SELECT price FROM market_data WHERE symbol = ? ORDER BY timestamp DESC LIMIT 1;
```

### Tier 2: Redis Cache (Optional Ultra-Fast Layer)
```
When to use: For frequently accessed prices (top 10 stocks)
Speed: <1ms
Freshness: Up to 1 minute stale
TTL: 60 seconds
Reliability: Good (but cache can be cleared)

// First request: DB hit (10ms), then cache it
// Second request (within 60s): Redis hit (<1ms)
// After 60s: Cache expires, next request hits DB again
```

### Tier 3: Browser Cache (JavaScript/SessionStorage)
```
When to use: For prices shown in current page
Speed: <1ms (in-memory)
Freshness: While user is on the page
Reliability: Only if user doesn't reload

// Frontend caches last fetched prices in memory
// Reduces API calls while user browses
```

### Caching Decision Tree

```
User requests price for AAPL
    │
    ├─ Check Redis cache
    │   └─ HIT? Return immediately <1ms ✅
    │   └─ MISS? Continue...
    │
    ├─ Query PostgreSQL
    │   └─ Found? (Yes, always) Return ~5-10ms ✅
    │   └─ Update Redis (store for 60s)
    │
    └─ Return to user
```

---

## Data Flow Scenarios

### Scenario 1: Normal Operation (Happy Path)

```
Timeline:
0:00 → Background job fetches AAPL: $150.00 → Insert into DB
0:30 → User A requests AAPL price
       → Query DB: gets $150.00 (10 min old, but fresh)
       → Redis caches it (1 min)
0:35 → User B requests AAPL price
       → Redis HIT: gets $150.00 (<1ms)
1:00 → Background job fetches AAPL: $150.50 → Insert into DB
1:05 → User C requests AAPL price
       → Query DB: gets $150.50 (5 min old)
       → Redis updates it (1 min)

Result: ✅ All users happy, database responsive
```

### Scenario 2: External API Temporarily Down (1 hour)

```
Timeline:
10:00 → Background job tries to fetch AAPL
        ❌ Yahoo Finance API timeout
        → Log error
        → Skip this fetch
        → Database still has last price: $150.00 from 10:00

10:10 → User A requests AAPL
        → Query DB: gets $150.00 (10 min old)
        → Return successfully ✅

10:30 → User B requests AAPL
        → Query DB: gets $150.00 (30 min old)
        → Return successfully ✅

11:00 → Background job tries again
        ✅ Yahoo Finance recovers
        → Fetches AAPL: $150.75
        → Insert into DB
        → Resume normal updates

Result: ✅ App never broke, users still saw prices (just 1 hour stale)
```

### Scenario 3: Database Goes Down (Rare)

```
Timeline:
15:00 → PostgreSQL crashes
        → Background job fails to insert (will retry)
        → Redis still has cached prices (up to 1 min old)

15:05 → User A requests AAPL price
        → Database: ❌ Connection failed
        → Redis HIT: returns cached $150.00 ✅

15:30 → PostgreSQL comes back online
        → Background job successfully inserts new prices
        → Database queries resume

Result: ⚠️ Brief degradation (1 min old prices), then recovery
```

### Scenario 4: All Systems Fail (Catastrophic)

```
Timeline:
20:00 → Yahoo Finance API: ❌ DOWN
        → PostgreSQL: ❌ DOWN  
        → Redis: ❌ DOWN

20:05 → User requests AAPL price
        → All 3 layers failed
        → Show error: "Price temporarily unavailable"
        → Suggest: "Try again in 5 minutes"

20:10 → One system recovers (let's say Redis)
        → Still can't query fresh data, but cache might exist
        
20:15 → All systems recover
        → Resume normal operation

Result: ❌ Brief outage, but graceful degradation
```

---

## Database Schema

### Table 1: market_data (Real-Time Prices)

```sql
CREATE TABLE market_data (
  id BIGSERIAL PRIMARY KEY,
  
  -- Identifiers
  symbol VARCHAR(20) NOT NULL,
  asset_type VARCHAR(20) NOT NULL,  -- 'stock', 'crypto'
  
  -- Price Data
  price DECIMAL(15, 6) NOT NULL,  -- $1234.567890
  
  -- Metadata
  source VARCHAR(50) NOT NULL,  -- 'yahoo_finance', 'coingecko', 'finnhub'
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW(),
  
  -- Flags
  is_stale BOOLEAN DEFAULT FALSE,  -- true if API down for >1 hour
  fetch_duration_ms INT,  -- How long did the API call take?
  
  -- Audit trail
  job_run_id UUID,  -- Which background job inserted this?
  error_count INT DEFAULT 0  -- How many times did we fail to fetch this?
);

-- Indexes (CRITICAL for performance)
CREATE INDEX idx_symbol_timestamp 
  ON market_data(symbol, timestamp DESC);

CREATE INDEX idx_source_timestamp 
  ON market_data(source, timestamp DESC);

CREATE INDEX idx_asset_type 
  ON market_data(asset_type);

-- Storage estimate: ~36GB for 10 years of 100k assets
```

### Table 2: price_history (Daily Aggregates)

```sql
CREATE TABLE price_history (
  id BIGSERIAL PRIMARY KEY,
  
  symbol VARCHAR(20) NOT NULL,
  date DATE NOT NULL,
  
  -- OHLC (Open, High, Low, Close)
  open_price DECIMAL(15, 6),
  high_price DECIMAL(15, 6),
  low_price DECIMAL(15, 6),
  close_price DECIMAL(15, 6),
  volume BIGINT,
  
  -- Computed fields
  change_percent DECIMAL(7, 4),  -- Daily change %
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_symbol_date 
  ON price_history(symbol, date);

-- For charting queries
CREATE INDEX idx_symbol_date_range 
  ON price_history(symbol, date DESC);
```

### Table 3: job_runs (Background Job Tracking)

```sql
CREATE TABLE job_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  job_name VARCHAR(100) NOT NULL,  -- 'update_stock_prices'
  status VARCHAR(20) NOT NULL,     -- 'running', 'success', 'partial', 'failed'
  
  -- Timing
  started_at TIMESTAMP NOT NULL,
  ended_at TIMESTAMP,
  duration_ms INT,
  
  -- Stats
  records_inserted INT DEFAULT 0,
  records_failed INT DEFAULT 0,
  symbols_processed INT DEFAULT 0,
  
  -- Errors
  error_message TEXT,
  error_log JSONB,
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_job_name_status ON job_runs(job_name, status);
```

---

## Implementation Details

### Step 1: Background Job (Runs Every 60 Seconds)

**File:** `server/src/jobs/priceUpdateJob.js`

```javascript
const nodeCron = require('node-cron');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const db = require('../config/db');
const yahooFinance = require('../services/yahooFinanceAdapter');
const coinGecko = require('../services/coinGeckoAdapter');

const SYMBOLS_TO_TRACK = {
  stocks: ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'META'],
  crypto: ['BTC', 'ETH', 'ADA', 'SOL', 'XRP']
};

async function updatePrices() {
  const jobRunId = uuidv4();
  const startTime = Date.now();
  
  logger.info({ jobRunId }, 'Starting price update job');
  
  let recordsInserted = 0;
  let recordsFailed = 0;
  
  try {
    // Update stock prices
    for (const symbol of SYMBOLS_TO_TRACK.stocks) {
      try {
        const apiStartTime = Date.now();
        const priceData = await yahooFinance.fetch(symbol);
        const apiDuration = Date.now() - apiStartTime;
        
        // Insert into database
        await db.query(
          `INSERT INTO market_data 
           (symbol, asset_type, price, source, fetch_duration_ms, job_run_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [symbol, 'stock', priceData.price, 'yahoo_finance', apiDuration, jobRunId]
        );
        
        recordsInserted++;
        logger.info({ symbol, price: priceData.price }, `Updated ${symbol}`);
      } catch (error) {
        recordsFailed++;
        logger.error({ symbol, error: error.message }, `Failed to update ${symbol}`);
      }
    }
    
    // Update crypto prices (similar loop)
    for (const symbol of SYMBOLS_TO_TRACK.crypto) {
      try {
        const priceData = await coinGecko.fetch(symbol);
        
        await db.query(
          `INSERT INTO market_data 
           (symbol, asset_type, price, source, job_run_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [symbol, 'crypto', priceData.price, 'coingecko', jobRunId]
        );
        
        recordsInserted++;
      } catch (error) {
        recordsFailed++;
        logger.error({ symbol: symbol, error: error.message });
      }
    }
    
    // Log job completion
    const duration = Date.now() - startTime;
    await db.query(
      `INSERT INTO job_runs 
       (job_name, status, started_at, ended_at, duration_ms, records_inserted, records_failed)
       VALUES ($1, $2, NOW() - INTERVAL '1 minute', NOW(), $3, $4, $5)`,
      ['update_prices', recordsFailed === 0 ? 'success' : 'partial', duration, recordsInserted, recordsFailed]
    );
    
    logger.info({ 
      recordsInserted, 
      recordsFailed, 
      duration: `${duration}ms` 
    }, 'Price update job completed');
    
  } catch (error) {
    logger.error({ error: error.message }, 'Price update job failed');
  }
}

// Schedule: Run every 60 seconds
nodeCron.schedule('* * * * *', updatePrices);

logger.info('Price update job scheduled (every 60 seconds)');
```

### Step 2: API Endpoint (Frontend Calls This)

**File:** `server/src/routes/markets.js`

```javascript
router.get('/:symbol/price', async (req, res) => {
  const { symbol } = req.params;
  const cacheKey = `price:${symbol}`;
  
  try {
    // Tier 1: Check Redis cache
    const cached = await cache.get(cacheKey);
    if (cached) {
      logger.debug({ symbol }, 'Price from cache');
      return res.json({
        symbol,
        ...cached,
        source: 'cache'
      });
    }
    
    // Tier 2: Query database
    const result = await db.query(
      `SELECT price, timestamp, source, is_stale 
       FROM market_data 
       WHERE symbol = $1 
       ORDER BY timestamp DESC 
       LIMIT 1`,
      [symbol]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Price not found' });
    }
    
    const priceData = result.rows[0];
    
    // Cache in Redis for 60 seconds
    await cache.set(cacheKey, priceData, 60);
    
    // Return with metadata
    res.json({
      symbol,
      price: priceData.price,
      timestamp: priceData.timestamp,
      is_stale: priceData.is_stale,
      age_seconds: Math.floor((Date.now() - priceData.timestamp) / 1000),
      source: 'database'
    });
    
  } catch (error) {
    logger.error({ symbol, error: error.message });
    res.status(500).json({ error: 'Failed to fetch price' });
  }
});
```

---

## Edge Cases & Failures

### Edge Case 1: What if the background job crashes?

```
Solution:
- Wrap entire job in try-catch
- Log failures with Pino
- Store error in job_runs table
- Set up monitoring alert (Slack)
- System continues: users see 1-hour-old prices (acceptable)
```

### Edge Case 2: What if someone queries for a symbol we don't track?

```
Solution:
- Query returns empty result
- API endpoint returns 404: "Price not found for symbol XYZ"
- Tell frontend: "Add this symbol to watchlist?"
```

### Edge Case 3: What if Redis goes down?

```
Solution:
- cache.get() throws error
- Catch error: query database directly
- No caching benefit for this request, but app still works
- Database is the fallback
```

### Edge Case 4: Duplicate prices (same timestamp)?

```
Solution:
- Index ensures we get latest
- SELECT ... ORDER BY timestamp DESC LIMIT 1
- Always returns most recent record
```

### Edge Case 5: Database disk is full?

```
Solution:
- Implement data retention policy
- Archive prices > 5 years old to cold storage
- Keep hot data (last 2 years) for fast queries
```

---

## Monitoring & Observability

### Metrics to Track

```
// Job health
- Job success rate (target: >99%)
- Records inserted per hour
- API response times (Yahoo Finance, CoinGecko)
- Failed symbols per run

// Database performance
- Query latency p99 (target: <10ms)
- Insert latency (target: <5ms)
- Table size growth

// Cache performance
- Cache hit ratio (target: >80%)
- Cache miss count
```

### Alerts to Set Up

```
- Alert: Job failure rate > 10% in 10 minutes
- Alert: Query latency p99 > 50ms
- Alert: Cache hit ratio < 60%
- Alert: Database disk usage > 80%
- Alert: API response time > 5s
```

---

## Summary Table

| Aspect | Value | Status |
|--------|-------|--------|
| **Query Speed** | 5-10ms (with index) | ✅ Very fast |
| **Data Freshness** | 0-60 seconds old | ✅ Good enough |
| **Reliability** | Works even if API down | ✅ Resilient |
| **Storage** | ~36GB for 10 years | ✅ Manageable |
| **Complexity** | Medium | ✅ Worth it |
| **Scalability** | 100k+ assets | ✅ Ready |

---

## Next Steps

1. ✅ **Review this document**
2. **Create database schema** (Tables 1-3)
3. **Implement background job** (60-second loop)
4. **Add API endpoint** (query database)
5. **Test thoroughly** (simulate API failures)
6. **Monitor performance**

---

**Ready to start implementing?**
