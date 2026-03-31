/**
 * Snapshot Scheduler
 * Runs the daily portfolio snapshot job using node-cron.
 *
 * Schedule: Every day at 11:59 PM server time.
 * This captures end-of-day portfolio values after markets close.
 *
 * Also runs once on server startup so that if the server was down
 * at midnight, today's snapshot still gets captured.
 *
 * Author: Aleena
 */

const cron = require('node-cron');
const { runDailySnapshot } = require('../services/snapshotService');

// Run every day at 11:59 PM
const CRON_SCHEDULE = '59 23 * * *';

const startSnapshotJob = () => {
  // Schedule the recurring job
  cron.schedule(CRON_SCHEDULE, async () => {
    console.log('[SnapshotJob] Triggered by cron schedule');
    try {
      await runDailySnapshot();
    } catch (err) {
      console.error('[SnapshotJob] Cron execution failed:', err.message);
    }
  });

  console.log('[SnapshotJob] Scheduled — runs daily at 11:59 PM');

  // Run once on startup (catches missed snapshots if server was down at midnight)
  setTimeout(async () => {
    console.log('[SnapshotJob] Running startup snapshot...');
    try {
      await runDailySnapshot();
    } catch (err) {
      console.error('[SnapshotJob] Startup snapshot failed:', err.message);
    }
  }, 5000); // 5 second delay to let DB connections initialize
};

module.exports = { startSnapshotJob };
