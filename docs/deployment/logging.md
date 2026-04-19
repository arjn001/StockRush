# Structured Logging Guide

## Overview

StockRush uses **Pino** for structured, JSON-based logging. This guide explains logging standards and best practices for the team.

## What is Structured Logging?

**Traditional logging:**
```
User registered: john_doe
Failed to fetch price: 404
```

**Structured logging (Pino):**
```json
{
  "level": 30,
  "time": "2026-04-18T10:30:45.123Z",
  "username": "john_doe",
  "msg": "User registered"
}
{
  "level": 50,
  "time": "2026-04-18T10:30:46.456Z",
  "symbol": "BTC",
  "error": "404 Not Found",
  "msg": "Failed to fetch price"
}
```

**Benefits:**
- ✅ Searchable and filterable
- ✅ Consistent format across all logs
- ✅ Easy to parse in production monitoring tools
- ✅ Includes context and metadata
- ✅ Better for debugging

---

## Setup

### Installation

Pino is already installed in `server/package.json`:

```bash
npm install pino pino-http pino-pretty
```

### Logger Configuration

Logger is configured in `server/src/config/logger.js`:

```javascript
const pino = require('pino');

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  },
});

module.exports = logger;
```

---

## Usage

### Importing Logger

In any file that needs logging:

```javascript
const logger = require('../config/logger');
```

### Log Levels

Pino supports standard log levels (from least to most severe):

```javascript
logger.debug({ data }, 'Debug message');     // level 20 - detailed debugging
logger.info({ data }, 'Info message');       // level 30 - informational
logger.warn({ data }, 'Warning message');    // level 40 - warning
logger.error({ data }, 'Error message');     // level 50 - error
logger.fatal({ data }, 'Fatal message');     // level 60 - fatal error
```

---

## Examples

### 1. User Registration

**Before (Bad):**
```javascript
console.log('User registered:', username);
```

**After (Good):**
```javascript
logger.info({ userId, username, email }, 'User registered');
```

**Output:**
```json
{
  "level": 30,
  "time": "2026-04-18T10:30:45.123Z",
  "userId": 123,
  "username": "john_doe",
  "email": "john@example.com",
  "msg": "User registered"
}
```

---

### 2. Error Handling

**Before (Bad):**
```javascript
console.error('Login failed:', error);
```

**After (Good):**
```javascript
logger.error(
  { userId, email, errorMessage: error.message, errorCode: error.code },
  'Login failed'
);
```

**Output:**
```json
{
  "level": 50,
  "time": "2026-04-18T10:30:46.456Z",
  "userId": 456,
  "email": "user@example.com",
  "errorMessage": "Invalid password",
  "errorCode": "AUTH_001",
  "msg": "Login failed"
}
```

---

### 3. Cache Hits

**Before (Bad):**
```javascript
console.log('Cache hit: user data');
```

**After (Good):**
```javascript
logger.debug({ cacheKey, userId }, 'Cache hit: user data');
```

**Output:**
```json
{
  "level": 20,
  "time": "2026-04-18T10:30:47.789Z",
  "cacheKey": "user:123",
  "userId": 123,
  "msg": "Cache hit: user data"
}
```

---

### 4. API Requests (Auto-logged by pino-http)

Pino-http automatically logs all HTTP requests/responses:

```json
{
  "level": 30,
  "time": "2026-04-18T10:30:48.000Z",
  "req": {
    "id": "req-123",
    "method": "POST",
    "url": "/api/v1/auth/register",
    "remoteAddress": "127.0.0.1"
  },
  "res": {
    "statusCode": 201,
    "responseTime": 125
  },
  "msg": "request completed"
}
```

---

## Best Practices

### ✅ DO

1. **Include relevant context** in every log:
   ```javascript
   logger.info({ userId, action: 'trade', symbol: 'AAPL' }, 'User executed trade');
   ```

2. **Use consistent message format** - be clear and descriptive:
   ```javascript
   logger.error({ symbol }, 'Failed to fetch crypto price');
   ```

3. **Use appropriate log levels:**
   ```javascript
   logger.debug({ cached }, 'Cache operation');           // Debug details
   logger.info({ userId }, 'User action completed');      // Important events
   logger.warn({ threshold }, 'Approaching rate limit');  // Warnings
   logger.error({ error }, 'Operation failed');           // Errors
   logger.fatal({ error }, 'Critical failure');           // Fatal errors
   ```

4. **Log at entry and exit points** for important operations:
   ```javascript
   logger.info({ userId }, 'Starting portfolio calculation');
   try {
     const result = calculatePortfolio(userId);
     logger.info({ userId, totalValue: result }, 'Portfolio calculated');
     return result;
   } catch (err) {
     logger.error({ userId, error: err.message }, 'Portfolio calculation failed');
     throw err;
   }
   ```

### ❌ DON'T

1. **Don't use console.log/error/warn** - always use logger:
   ```javascript
   // ❌ BAD
   console.log('User logged in');
   
   // ✅ GOOD
   logger.info({ userId }, 'User logged in');
   ```

2. **Don't include sensitive data** in logs:
   ```javascript
   // ❌ BAD - exposes password
   logger.info({ password }, 'User registered');
   
   // ✅ GOOD - only relevant data
   logger.info({ userId, username }, 'User registered');
   ```

3. **Don't use string concatenation** - use object properties:
   ```javascript
   // ❌ BAD
   logger.info('User ' + username + ' executed trade on ' + symbol);
   
   // ✅ GOOD
   logger.info({ username, symbol }, 'User executed trade');
   ```

4. **Don't ignore errors** - always log them:
   ```javascript
   // ❌ BAD - silent failure
   try {
     fetchData();
   } catch (err) {
     // Ignored!
   }
   
   // ✅ GOOD - logged
   try {
     fetchData();
   } catch (err) {
     logger.error({ error: err.message }, 'Failed to fetch data');
   }
   ```

---

## Environment Variables

### LOG_LEVEL

Control the minimum log level in production:

```bash
# Development - show all logs
LOG_LEVEL=debug

# Production - only errors and above
LOG_LEVEL=warn
```

Set in `server/.env`:

```bash
LOG_LEVEL=info
```

---

## Production Logging

In production, pino outputs JSON (not pretty-printed) which is easily parsed by monitoring tools like:

- **Datadog** - Aggregate and search logs
- **CloudWatch** - AWS log monitoring
- **Splunk** - Enterprise log management
- **ELK Stack** - Elasticsearch, Logstash, Kibana

Example production flow:

```
App (pino logger)
  ↓
JSON logs to stdout
  ↓
Log aggregation service (Datadog/CloudWatch/etc.)
  ↓
Search, filter, alert on logs
```

---

## Debugging with Logs

### Find all errors for a user:

```bash
# In your log aggregation tool, filter by:
userId: 123
level: >= 50  # errors and above
```

### Track request flow:

```bash
# All logs from a single request:
req.id: "req-123"
```

### Monitor specific actions:

```bash
# All trades executed:
action: "trade"
level: 30  # info level
```

---

## Files Using Structured Logging

The following files have been updated to use pino:

### Core & Configuration
- `server/server.js` - Server initialization
- `server/src/app.js` - Express app setup with pino-http middleware
- `server/src/config/logger.js` - Logger configuration
- `server/src/middleware/errorHandler.js` - Centralized error logging

### Services
- `server/src/services/snapshotService.js` - Portfolio snapshots
- `server/src/services/coinGeckoService.js` - Crypto price fetching
- `server/src/services/searchService.js` - Asset search
- `server/src/services/externalLearningService.js` - Learning resources
- `server/src/services/articleService.js` - Article fetching
- `server/src/services/marketSyncService.js` - Market data synchronization
- `server/src/services/cacheService.js` - Redis caching

### Jobs & Scheduled Tasks
- `server/src/jobs/articleFetchJob.js` - Article fetch job scheduling
- `server/src/jobs/marketSyncJob.js` - Market sync cron job
- `server/src/jobs/snapshotJob.js` - Daily snapshot cron job

### Utilities
- `server/src/utils/cache.js` - Redis cache utilities
- `server/src/utils/symbolMapper.js` - Crypto symbol mapping

### Controllers (API Endpoints)
- `server/src/controllers/authController.js` - User authentication
- `server/src/controllers/articleController.js` - Article endpoints
- `server/src/controllers/analyticsController.js` - Portfolio analytics
- `server/src/controllers/dashboardController.js` - Dashboard management
- `server/src/controllers/leaderboardController.js` - Leaderboard data
- `server/src/controllers/learningController.js` - Learning resources
- `server/src/controllers/marketController.js` - Market data endpoints
- `server/src/controllers/portfolioController.js` - Portfolio management
- `server/src/controllers/tradeController.js` - Trade execution
- `server/src/controllers/watchlistController.js` - Watchlist management
- `server/src/controllers/healthController.js` - Health check endpoints

---

## Adding Logging to New Code

When writing new features, follow this pattern:

```javascript
const logger = require('../config/logger');

const myFunction = async (userId, data) => {
  logger.info({ userId, action: 'myAction' }, 'Starting operation');
  
  try {
    const result = await doSomething(data);
    logger.info({ userId, result }, 'Operation succeeded');
    return result;
  } catch (err) {
    logger.error({ userId, error: err.message }, 'Operation failed');
    throw err;
  }
};
```

---

## Questions?

- Check existing files for examples: `server/src/services/`
- Review Pino docs: https://getpino.io/
- Ask in #engineering Slack channel
