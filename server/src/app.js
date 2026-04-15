const express = require('express');
const cors = require('cors');
const helmet = require('helmet'); 
require('dotenv').config();

const authRoutes = require('./routes/auth');
const marketRoutes = require('./routes/markets');
const tradeRoutes = require('./routes/trades');
const portfolioRoutes = require('./routes/portfolio');
const watchlistRoutes = require('./routes/watchlist');
const learningRoutes = require('./routes/learning');
const leaderboardRoutes = require('./routes/leaderboard');
const dashboardRoutes = require('./routes/dashboard');
const healthRoutes = require('./routes/health');

const { startSnapshotJob } = require('./jobs/snapshotJob');

const app = express();

// Middleware
app.use(helmet()); 
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/markets', marketRoutes);
app.use('/api/v1/trades', tradeRoutes);
app.use('/api/v1/portfolio', portfolioRoutes);
app.use('/api/v1/watchlist', watchlistRoutes);
app.use('/api/v1/learning', learningRoutes);
app.use('/api/v1/leaderboard', leaderboardRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Health check routes (liveness & readiness probes)
app.use('/api', healthRoutes);


// Error handling middleware
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);


// Start background jobs
startSnapshotJob();

module.exports = app;

