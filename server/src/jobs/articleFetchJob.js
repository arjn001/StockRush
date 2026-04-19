const logger = require('../config/logger');
const cron = require('node-cron');
const { fetchAndStoreArticles } = require('../services/articleService');

let articleJob = null;

/**
 * Start the daily article fetch job at 9 AM
 */
function startArticleJob() {
  if (articleJob) {
    logger.info('📰 Article fetch job already running');
    return;
  }

  // Run daily at 9:00 AM
  articleJob = cron.schedule('0 9 * * *', async () => {
    logger.info('📰 [ArticleJob] Starting daily article fetch...');
    try {
      const result = await fetchAndStoreArticles();
      logger.info(` [ArticleJob] Complete — ${result.fetched} fetched, ${result.stored} stored, ${result.duplicates} duplicates skipped`);
    } catch (error) {
      logger.error({ error: error.message }, 'Article fetch failed');
    }
  });

  logger.info('📰 Article fetch job scheduled for 9 AM daily');
}

function stopArticleJob() {
  if (articleJob) {
    articleJob.stop();
    articleJob = null;
    logger.info('📰 Article fetch job stopped');
  }
}

module.exports = {
  startArticleJob,
  stopArticleJob,
};