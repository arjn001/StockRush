require('dotenv').config();

const http = require('http');
const app = require('./src/app');
const { startArticleJob } = require('./src/jobs/articleFetchJob');
const { startMarketSyncJob } = require('./src/jobs/marketSyncJob');
const { bootstrapRealtime } = app;

const PORT = process.env.PORT || 3001;
const httpServer = http.createServer(app);

// Attach Socket.IO and start the price stream orchestrator before listening
// so that the first incoming connection finds the realtime subsystem ready.
bootstrapRealtime(httpServer);

httpServer.listen(PORT, () => {
  console.log(`StockRush API running on port ${PORT}`);
});

// Start background jobs
startArticleJob();
startMarketSyncJob();
