const express = require('express');
const cors = require('cors');
const helmet = require('helmet'); 
require('dotenv').config();
const pinoHttp = require('pino-http');
const swaggerUi = require('swagger-ui-express');
const logger = require('./config/logger');
const { buildOpenApiDocument } = require('./docs/openapi');

const authRoutes = require('./routes/auth');
const marketRoutes = require('./routes/markets');
const tradeRoutes = require('./routes/trades');
const portfolioRoutes = require('./routes/portfolio');
const watchlistRoutes = require('./routes/watchlist');
const learningRoutes = require('./routes/learning');
const leaderboardRoutes = require('./routes/leaderboard');
const groupRoutes = require('./routes/groups');
const dashboardRoutes = require('./routes/dashboard');
const healthRoutes = require('./routes/health');
const articleRoutes = require('./routes/articles');
const achievementRoutes = require('./routes/achievements');
const aiRoutes = require('./routes/ai');
const tradingBotRoutes = require('./routes/tradingBot');

const { startSnapshotJob } = require('./jobs/snapshotJob');

const app = express();

// Trust the first proxy hop so req.ip and
// rate-limit keys reflect the real client address, not the proxy.
app.set('trust proxy', 1);

// CORS configuration - restrict to allowed origins only
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:3000',      // Client dev port
      'http://localhost:5173',      // Vite dev port
      process.env.CORS_ORIGIN_STAGING,
      process.env.CORS_ORIGIN_PROD,
    ].filter(Boolean); // Remove undefined values

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

// Middleware
app.use(helmet()); 
app.use(cors(corsOptions));
app.use(pinoHttp({ logger }));
app.use(express.json());

// Rate limit every /api/v1/* request before it reaches a route handler.
const { generalLimiter } = require('./middleware/rateLimiter');
app.use('/api/v1', generalLimiter);

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/markets', marketRoutes);
app.use('/api/v1/trades', tradeRoutes);
app.use('/api/v1/portfolio', portfolioRoutes);
app.use('/api/v1/watchlist', watchlistRoutes);
app.use('/api/v1/learning', learningRoutes);
app.use('/api/v1/leaderboard', leaderboardRoutes);
app.use('/api/v1/groups', groupRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/articles', articleRoutes);
app.use('/api/v1/achievements', achievementRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/trading-bot', tradingBotRoutes);

// Interactive API docs generated from Zod schemas. Mounted under /api
// so it lives outside the /api/v1 rate limiter.
const openApiDocument = buildOpenApiDocument();
app.get('/api/docs/openapi.json', (req, res) => res.json(openApiDocument));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

// Health check routes (liveness & readiness probes)
app.use('/api', healthRoutes);


// Error handling middleware
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);


// Start background jobs
startSnapshotJob();

// Realtime (Socket.IO) bootstrap — the single composition root for the
// realtime subsystem. Every dependency is created here in explicit order and
// injected into the next factory so no module below reaches out for its own
// collaborators. Lazy requires keep the realtime tree (and socket.io itself)
// out of the test-time module graph, since tests never call bootstrap.
function bootstrapRealtime(httpServer) {
  const { Server } = require('socket.io');

  const cache = require('./services/cacheService');
  const yahooFinanceAdapter = require('./services/yahooFinanceAdapter');
  const coinGeckoAdapter = require('./services/coinGeckoAdapter');

  const {
    createSubscriptionRegistry,
  } = require('./realtime/subscriptionRegistry');
  const {
    createStockProvider,
  } = require('./realtime/providers/stockProvider');
  const {
    createCryptoProvider,
  } = require('./realtime/providers/cryptoProvider');
  const { createProviderRegistry } = require('./realtime/providers');
  const { createBroadcastChannel } = require('./realtime/broadcastChannel');
  const {
    createPriceStreamService,
  } = require('./realtime/priceStreamService');
  const {
    createPriceOrchestrator,
  } = require('./realtime/priceOrchestrator');
  const { createSocketAuthMiddleware } = require('./realtime/socketAuth');
  const { createSocketServer } = require('./realtime/socketServer');

  // Pure factories first — no side effects, no network.
  const registry = createSubscriptionRegistry();
  const providers = createProviderRegistry({
    providers: [
      createStockProvider({
        fetchBatch: yahooFinanceAdapter.fetchStockPriceBatch,
      }),
      createCryptoProvider({
        fetchBatch: coinGeckoAdapter.fetchCryptoPriceBatch,
      }),
    ],
  });

  // Socket.IO is mounted under /api/socket.io so the existing nginx upgrade
  // block on /api/ picks up the WebSocket handshake with zero config changes.
  const io = new Server(httpServer, {
    path: '/api/socket.io',
    cors: { origin: process.env.CLIENT_ORIGIN || '*' },
  });
  io.use(createSocketAuthMiddleware({ jwtSecret: process.env.JWT_SECRET }));

  // broadcast and streamService both need io, so they're built after the
  // Socket.IO Server exists. Ordering is strict: broadcast → streamService →
  // socketServer, because each depends on the previous.
  const broadcast = createBroadcastChannel({ io });
  const streamService = createPriceStreamService({
    providers,
    registry,
    cache,
    broadcast,
  });
  createSocketServer({ io, registry, broadcast, streamService });

  const orchestrator = createPriceOrchestrator({
    streamService,
    intervals: {
      stock: 15_000,
      crypto: 20_000,
    },
  });

  // Match snapshotJob's 5s grace period so the Redis connection has time
  // to finish opening before the first tick's cache.get() fires.
  setTimeout(() => orchestrator.start(), 5_000);

  logger.info('Socket.IO attached at /api/socket.io');

  return { io, orchestrator, broadcast };
}

module.exports = app;
module.exports.bootstrapRealtime = bootstrapRealtime;
