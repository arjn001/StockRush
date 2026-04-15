const cron = require('node-cron');
const { fetchAndStoreArticles } = require('../services/articleService');

let articleJob = null;

/**
 * Start the daily article fetch job at 9 AM
 */
function startArticleJob() {
  if (articleJob) {
    console.log('📰 Article fetch job already running');
    return;
  }

  // Run daily at 9:00 AM
  articleJob = cron.schedule('0 9 * * *', async () => {
    console.log('📰 [ArticleJob] Starting daily article fetch...');
    try {
      const result = await fetchAndStoreArticles();
      console.log(` [ArticleJob] Complete — ${result.fetched} fetched, ${result.stored} stored, ${result.duplicates} duplicates skipped`);
    } catch (error) {
      console.error('[ArticleJob] Failed:', error.message);
    }
  });

  console.log('📰 Article fetch job scheduled for 9 AM daily');
}

function stopArticleJob() {
  if (articleJob) {
    articleJob.stop();
    articleJob = null;
    console.log('📰 Article fetch job stopped');
  }
}

module.exports = {
  startArticleJob,
  stopArticleJob,
};