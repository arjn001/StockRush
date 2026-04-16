/**
 * Market Sync Service
 * Author: Aleena
 * STOCK-155
 *
 * Populates and maintains the market_data table with current prices
 * from Yahoo Finance (stocks) and CoinGecko (crypto).
 *
 * Design principles:
 *   - User-driven symbol list: only syncs symbols users actually hold or watch.
 *     Scales automatically as users add positions — no hardcoded lists.
 *   - Batch API calls: one request per provider per sync cycle regardless of
 *     how many symbols are tracked. Stays well within free-tier rate limits.
 *   - Upsert, not insert: one row per symbol in market_data, always fresh.
 *   - Quality checks: warns on stale or missing entries after every sync.
 */

const db = require('../config/db');
const yahooFinanceAdapter = require('./yahooFinanceAdapter');
const coinGeckoAdapter = require('./coinGeckoAdapter');
const { getSymbolMap } = require('../utils/symbolMapper');

// Warn if a market_data entry hasn't been updated within this window
const STALE_THRESHOLD_MINUTES = 30;

// ─── Symbol Collection ────────────────────────────────────────────────────────

/**
 * Returns all distinct symbols that need syncing, pulled from portfolios and
 * watchlists. Splits them into stocks and cryptos for separate provider calls.
 */
const getSymbolsToSync = async () => {
  const result = await db.query(
    `SELECT DISTINCT symbol, market_type
     FROM (
       SELECT symbol, market_type FROM portfolios
       UNION
       SELECT symbol, market_type FROM watchlists
     ) combined
     WHERE market_type IN ('stock', 'crypto')`
  );

  const stocks  = result.rows.filter(r => r.market_type === 'stock').map(r => r.symbol);
  const cryptos = result.rows.filter(r => r.market_type === 'crypto').map(r => r.symbol);

  return { stocks, cryptos };
};

// ─── DB Upsert ────────────────────────────────────────────────────────────────

/**
 * Upserts one price row into market_data.
 * ON CONFLICT keeps the table at exactly one row per symbol — always current.
 */
const upsertMarketData = async ({ symbol, name, price, change_24h, volume_24h, market_type }) => {
  await db.query(
    `INSERT INTO market_data (symbol, name, price, change_24h, volume_24h, market_type, last_updated)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (symbol)
     DO UPDATE SET
       price        = EXCLUDED.price,
       change_24h   = EXCLUDED.change_24h,
       volume_24h   = EXCLUDED.volume_24h,
       name         = EXCLUDED.name,
       last_updated = NOW()`,
    [symbol, name, price, change_24h ?? 0, volume_24h ?? 0, market_type]
  );
};

// ─── Provider Syncs ───────────────────────────────────────────────────────────

/**
 * Fetches stock prices from Yahoo Finance in a single batch call and upserts
 * each result. Returns success/failed counts for logging.
 */
const syncStocks = async (symbols) => {
  if (symbols.length === 0) return { success: 0, failed: 0 };

  let success = 0;
  let failed  = 0;

  try {
    const quotes     = await yahooFinanceAdapter.fetchStockPriceBatch(symbols);
    const quotesArr  = Array.isArray(quotes) ? quotes : [quotes];

    for (const quote of quotesArr) {
      if (!quote?.regularMarketPrice) { failed++; continue; }

      try {
        await upsertMarketData({
          symbol:     quote.symbol,
          name:       quote.longName || quote.shortName || quote.symbol,
          price:      quote.regularMarketPrice,
          change_24h: quote.regularMarketChangePercent ?? 0,
          volume_24h: quote.regularMarketVolume ?? 0,
          market_type: 'stock',
        });
        success++;
      } catch (err) {
        console.error(`[MarketSync] Upsert failed for stock ${quote.symbol}:`, err.message);
        failed++;
      }
    }
  } catch (err) {
    console.error('[MarketSync] Stock batch fetch failed:', err.message);
    failed += symbols.length;
  }

  return { success, failed };
};

/**
 * Fetches crypto prices from CoinGecko in a single batch call and upserts
 * each result. Converts portfolio symbols (BTC) to CoinGecko IDs (bitcoin)
 * using the cached symbol map so we don't hit the API for each conversion.
 */
const syncCrypto = async (symbols) => {
  if (symbols.length === 0) return { success: 0, failed: 0 };

  let success = 0;
  let failed  = 0;

  try {
    const symbolMap = await getSymbolMap();
    const coinIds   = symbols.map(s => symbolMap[s.toUpperCase()] || s.toLowerCase());

    const coins = await coinGeckoAdapter.fetchCryptoPriceBatch(coinIds);

    for (const coin of coins) {
      if (!coin?.current_price) { failed++; continue; }

      try {
        await upsertMarketData({
          symbol:      coin.symbol.toUpperCase(),
          name:        coin.name,
          price:       coin.current_price,
          change_24h:  coin.price_change_percentage_24h ?? 0,
          volume_24h:  coin.total_volume ?? 0,
          market_type: 'crypto',
        });
        success++;
      } catch (err) {
        console.error(`[MarketSync] Upsert failed for crypto ${coin.symbol}:`, err.message);
        failed++;
      }
    }
  } catch (err) {
    console.error('[MarketSync] Crypto batch fetch failed:', err.message);
    failed += symbols.length;
  }

  return { success, failed };
};

// ─── Data Quality Check ───────────────────────────────────────────────────────

/**
 * Runs after every sync cycle. Logs warnings for:
 *   - Stale entries: market_data rows not updated within STALE_THRESHOLD_MINUTES
 *   - Missing entries: symbols in portfolios/watchlists with no market_data row yet
 *
 * These warnings don't throw — a quality issue is informational, not fatal.
 */
const runQualityCheck = async () => {
  const [staleResult, missingResult] = await Promise.all([
    db.query(
      `SELECT symbol, market_type, last_updated
       FROM market_data
       WHERE last_updated < NOW() - INTERVAL '${STALE_THRESHOLD_MINUTES} minutes'`
    ),
    db.query(
      `SELECT DISTINCT combined.symbol, combined.market_type
       FROM (
         SELECT symbol, market_type FROM portfolios
         UNION
         SELECT symbol, market_type FROM watchlists
       ) combined
       LEFT JOIN market_data md ON md.symbol = combined.symbol
       WHERE md.symbol IS NULL`
    ),
  ]);

  if (staleResult.rows.length > 0) {
    console.warn(
      `[MarketSync] ⚠ ${staleResult.rows.length} stale entries (no update in ${STALE_THRESHOLD_MINUTES}min):`,
      staleResult.rows.map(r => r.symbol).join(', ')
    );
  }

  if (missingResult.rows.length > 0) {
    console.warn(
      `[MarketSync] ⚠ ${missingResult.rows.length} symbols missing from market_data:`,
      missingResult.rows.map(r => r.symbol).join(', ')
    );
  }

  return {
    stale:   staleResult.rows.length,
    missing: missingResult.rows.length,
  };
};

// ─── Main Entry Point ─────────────────────────────────────────────────────────

/**
 * Runs a full sync cycle: collect symbols → batch fetch → upsert → quality check.
 * Each provider runs in parallel. One failure doesn't block the other.
 */
const runMarketSync = async () => {
  console.log('[MarketSync] Starting sync...');
  const startTime = Date.now();

  const { stocks, cryptos } = await getSymbolsToSync();

  if (stocks.length === 0 && cryptos.length === 0) {
    console.log('[MarketSync] No symbols to sync — portfolios and watchlists are empty.');
    return;
  }

  console.log(`[MarketSync] Found ${stocks.length} stock(s), ${cryptos.length} crypto(s).`);

  const [stockResult, cryptoResult] = await Promise.all([
    syncStocks(stocks),
    syncCrypto(cryptos),
  ]);

  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(
    `[MarketSync] Complete — stocks ${stockResult.success}✓ ${stockResult.failed}✗  ` +
    `crypto ${cryptoResult.success}✓ ${cryptoResult.failed}✗  (${duration}s)`
  );

  await runQualityCheck();

  return { stockResult, cryptoResult, duration };
};

module.exports = { runMarketSync, runQualityCheck };
