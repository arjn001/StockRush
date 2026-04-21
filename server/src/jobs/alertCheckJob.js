/**
 * Price alert checker scheduler.
 *
 * Runs every 60 seconds: reads current prices from market_data and
 * matches them against Redis sorted sets via alertService.checkAlerts.
 * Triggered alerts are dispatched to the user's Socket.IO room.
 *
 * Cold-loads active alerts into Redis on startup with a 15s delay so
 * the market sync (10s startup delay) has populated market_data first.
 */

const cron = require('node-cron');
const logger = require('../config/logger');
const { checkAlerts, loadAlertsIntoRedis } = require('../services/alertService');

const CHECK_SCHEDULE = '* * * * *'; // every 60 seconds

const startAlertCheckJob = ({ broadcast } = {}) => {
  cron.schedule(CHECK_SCHEDULE, async () => {
    try {
      const triggered = await checkAlerts();
      if (triggered.length === 0) return;

      logger.info({ count: triggered.length }, 'Alerts triggered');

      if (!broadcast) return;
      for (const alert of triggered) {
        broadcast.sendAlertToUser(alert.userId, {
          type: 'price_alert',
          symbol: alert.symbol,
          marketType: alert.marketType,
          alertPrice: alert.alertPrice,
          currentPrice: alert.currentPrice,
          direction: alert.direction,
          triggeredAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      logger.error({ error: err.message }, 'Alert check failed');
    }
  });

  logger.info('Alert check scheduled to run every 60 seconds');

  // Startup cold-load — 15s delay so market_data has prices first.
  setTimeout(async () => {
    try {
      await loadAlertsIntoRedis();
    } catch (err) {
      logger.error({ error: err.message }, 'Startup alert load failed');
    }
  }, 15_000);
};

module.exports = { startAlertCheckJob };
