/**
 * Market Sync Scheduler
 * Author: Aleena
 * STOCK-155
 *
 * Runs the market data sync on a schedule using node-cron.
 * Every 5 minutes keeps prices fresh for both crypto (24/7) and stocks
 * without hammering the free-tier API limits (one batch call per cycle).
 *
 * Also runs once on startup with a 10s delay — after the snapshot job's
 * 5s grace period — so the DB and Redis connections are ready before the
 * first sync fires.
 */

const cron = require('node-cron');
const { runMarketSync } = require('../services/marketSyncService');

const SYNC_SCHEDULE = '*/5 * * * *'; // every 5 minutes

const startMarketSyncJob = () => {
  cron.schedule(SYNC_SCHEDULE, async () => {
    console.log('[MarketSyncJob] Triggered by cron');
    try {
      await runMarketSync();
    } catch (err) {
      console.error('[MarketSyncJob] Sync failed:', err.message);
    }
  });

  console.log('[MarketSyncJob] Scheduled — runs every 5 minutes');

  // Startup sync — 10s delay so DB/Redis are fully ready
  setTimeout(async () => {
    console.log('[MarketSyncJob] Running startup sync...');
    try {
      await runMarketSync();
    } catch (err) {
      console.error('[MarketSyncJob] Startup sync failed:', err.message);
    }
  }, 10_000);
};

module.exports = { startMarketSyncJob };
