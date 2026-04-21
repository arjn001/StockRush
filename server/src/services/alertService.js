/**
 * Price alert engine — Redis sorted sets for threshold matching,
 * PostgreSQL as source of truth for alert state.
 */

const logger = require('../config/logger');
const db = require('../config/db');
const { client } = require('./cacheService');

const sortedSetKey = (direction, symbol) => `alerts:${direction}:${symbol}`;

/**
 * Cold-load all active alerts from the DB into Redis sorted sets.
 * Called once on startup; idempotent (ZADD overwrites existing scores).
 */
const loadAlertsIntoRedis = async () => {
  const { rows } = await db.query(
    `SELECT id, user_id, symbol, market_type, alert_price, alert_direction
     FROM watchlists
     WHERE alert_price IS NOT NULL
       AND alert_direction IS NOT NULL
       AND triggered_at IS NULL`
  );

  for (const row of rows) {
    await client.zAdd(sortedSetKey(row.alert_direction, row.symbol), {
      score: parseFloat(row.alert_price),
      value: row.id,
    });
  }

  logger.info({ count: rows.length }, 'Loaded active alerts into Redis');
};

/**
 * Sync a single alert to Redis after a watchlist mutation.
 * Auto-detects direction when alertDirection is null.
 */
const syncAlert = async ({ watchlistId, userId, symbol, marketType, alertPrice, alertDirection }) => {
  if (alertPrice == null) {
    await Promise.all([
      client.zRem(sortedSetKey('above', symbol), watchlistId),
      client.zRem(sortedSetKey('below', symbol), watchlistId),
    ]);
    return;
  }

  let direction = alertDirection;
  if (!direction) {
    const { rows } = await db.query(
      'SELECT price FROM market_data WHERE symbol = $1',
      [symbol]
    );
    if (rows.length === 0) {
      logger.warn({ symbol }, 'No market data for alert auto-detect, defaulting to above');
      direction = 'above';
    } else {
      direction = alertPrice >= parseFloat(rows[0].price) ? 'above' : 'below';
    }
  }

  // Remove from opposite direction in case direction changed on update
  const opposite = direction === 'above' ? 'below' : 'above';
  await client.zRem(sortedSetKey(opposite, symbol), watchlistId);

  await client.zAdd(sortedSetKey(direction, symbol), {
    score: alertPrice,
    value: watchlistId,
  });

  await db.query(
    'UPDATE watchlists SET alert_direction = $1 WHERE id = $2',
    [direction, watchlistId]
  );

  logger.info({ watchlistId, symbol, direction, alertPrice }, 'Alert synced to Redis');
};

/**
 * Remove an alert from Redis sorted sets.
 * When direction is unknown, removes from both sets defensively.
 */
const removeAlert = async (watchlistId, symbol, direction) => {
  if (direction) {
    await client.zRem(sortedSetKey(direction, symbol), watchlistId);
  } else {
    await Promise.all([
      client.zRem(sortedSetKey('above', symbol), watchlistId),
      client.zRem(sortedSetKey('below', symbol), watchlistId),
    ]);
  }
};

/**
 * Main check loop — compare current prices against Redis sorted sets,
 * mark triggered alerts in the DB, and return the list for notification.
 *
 * @returns {Array<{watchlistId, userId, symbol, marketType, alertPrice, currentPrice, direction}>}
 */
const checkAlerts = async () => {
  // 1. All active alerts from DB (source of truth for metadata)
  const { rows: alerts } = await db.query(
    `SELECT id, user_id, symbol, market_type, alert_price, alert_direction
     FROM watchlists
     WHERE alert_price IS NOT NULL
       AND alert_direction IS NOT NULL
       AND triggered_at IS NULL`
  );

  if (alerts.length === 0) return [];

  const alertMap = new Map();
  const symbols = new Set();
  for (const alert of alerts) {
    alertMap.set(alert.id, alert);
    symbols.add(alert.symbol);
  }

  // 2. Current prices for relevant symbols
  const { rows: prices } = await db.query(
    'SELECT symbol, price FROM market_data WHERE symbol = ANY($1)',
    [Array.from(symbols)]
  );

  const priceMap = new Map();
  for (const row of prices) {
    priceMap.set(row.symbol, parseFloat(row.price));
  }

  // 3. Range-query sorted sets per symbol
  const triggered = [];

  for (const symbol of symbols) {
    const currentPrice = priceMap.get(symbol);
    if (currentPrice == null) continue;

    // "above" alerts fire when score (alertPrice) <= currentPrice
    const aboveHits = await client.zRangeByScore(
      sortedSetKey('above', symbol),
      '-inf',
      currentPrice.toString()
    );

    // "below" alerts fire when score (alertPrice) >= currentPrice
    const belowHits = await client.zRangeByScore(
      sortedSetKey('below', symbol),
      currentPrice.toString(),
      '+inf'
    );

    // 4. Process each triggered alert
    for (const watchlistId of [...aboveHits, ...belowHits]) {
      const alert = alertMap.get(watchlistId);
      if (!alert) continue;

      // Race-safe: only the first concurrent tick marks the alert
      const { rows: updated } = await db.query(
        'UPDATE watchlists SET triggered_at = NOW() WHERE id = $1 AND triggered_at IS NULL RETURNING id',
        [watchlistId]
      );
      if (updated.length === 0) continue;

      await client.zRem(sortedSetKey(alert.alert_direction, symbol), watchlistId);

      triggered.push({
        watchlistId,
        userId: alert.user_id,
        symbol: alert.symbol,
        marketType: alert.market_type,
        alertPrice: parseFloat(alert.alert_price),
        currentPrice,
        direction: alert.alert_direction,
      });
    }
  }

  return triggered;
};

module.exports = { loadAlertsIntoRedis, syncAlert, removeAlert, checkAlerts };
