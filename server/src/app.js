const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const marketRoutes = require('./routes/markets');
const tradeRoutes = require('./routes/trades');
const portfolioRoutes = require('./routes/portfolio');
const watchlistRoutes = require('./routes/watchlist');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/markets', marketRoutes);
app.use('/api/v1/trades', tradeRoutes);
app.use('/api/v1/portfolio', portfolioRoutes); 

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/markets', marketRoutes);
app.use('/api/v1/trades', tradeRoutes);
app.use('/api/v1/portfolio', portfolioRoutes);
app.use('/api/v1/watchlist', watchlistRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'stockrush-api' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'stockrush-api' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;

