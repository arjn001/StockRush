-- Seed Script for StockRush
-- Run: psql -d stockrush -f database/seeds/seed_data.sql
-- Docker: docker exec -i stockrush-postgres psql -U postgres -d stockrush < database/seeds/seed_data.sql
-- 
-- Password for all test users: TestPass123

-- Clear existing data (order matters due to foreign keys)
DELETE FROM portfolio_snapshots;
DELETE FROM watchlists;
DELETE FROM portfolios;
DELETE FROM trades;
DELETE FROM users;

-- Insert test users (password: TestPass123)
INSERT INTO users (id, username, email, password_hash, balance, xp, level) VALUES
  ('11111111-1111-1111-1111-111111111111', 'arjun', 'arjun@stockrush.test', '$2b$10$xFfqbU0tnPmLg/Xwwg8q6.QLai4g5qOTNa86.Znp.35jrNCcqzjca', 10000.00, 0, 1),
  ('22222222-2222-2222-2222-222222222222', 'sampada', 'sampada@stockrush.test', '$2b$10$xFfqbU0tnPmLg/Xwwg8q6.QLai4g5qOTNa86.Znp.35jrNCcqzjca', 10000.00, 0, 1),
  ('33333333-3333-3333-3333-333333333333', 'niko', 'niko@stockrush.test', '$2b$10$xFfqbU0tnPmLg/Xwwg8q6.QLai4g5qOTNa86.Znp.35jrNCcqzjca', 10000.00, 0, 1),
  ('44444444-4444-4444-4444-444444444444', 'aleena', 'aleena@stockrush.test', '$2b$10$xFfqbU0tnPmLg/Xwwg8q6.QLai4g5qOTNa86.Znp.35jrNCcqzjca', 10000.00, 0, 1),
  ('55555555-5555-5555-5555-555555555555', 'angelica', 'angelica@stockrush.test', '$2b$10$xFfqbU0tnPmLg/Xwwg8q6.QLai4g5qOTNa86.Znp.35jrNCcqzjca', 10000.00, 0, 1);


-- Sample trades for arjun
INSERT INTO trades (user_id, symbol, market_type, side, quantity, price, total) VALUES
  ('11111111-1111-1111-1111-111111111111', 'BTC', 'crypto', 'buy', 0.05, 65000.00, 3250.00),
  ('11111111-1111-1111-1111-111111111111', 'ETH', 'crypto', 'buy', 1.5, 1850.00, 2775.00),
  ('11111111-1111-1111-1111-111111111111', 'BTC', 'crypto', 'sell', 0.02, 66000.00, 1320.00),
  ('11111111-1111-1111-1111-111111111111', 'SOL', 'crypto', 'buy', 10, 78.00, 780.00);

-- Update arjun balance after trades (10000 - 3250 - 2775 + 1320 - 780 = 4515)
UPDATE users SET balance = 4515.00 WHERE id = '11111111-1111-1111-1111-111111111111';

-- Portfolio holdings for arjun
INSERT INTO portfolios (user_id, symbol, market_type, quantity, avg_buy_price) VALUES
  ('11111111-1111-1111-1111-111111111111', 'BTC', 'crypto', 0.03, 65000.00),
  ('11111111-1111-1111-1111-111111111111', 'ETH', 'crypto', 1.5, 1850.00),
  ('11111111-1111-1111-1111-111111111111', 'SOL', 'crypto', 10, 78.00);

-- Sample trades for sampada
INSERT INTO trades (user_id, symbol, market_type, side, quantity, price, total) VALUES
  ('22222222-2222-2222-2222-222222222222', 'ETH', 'crypto', 'buy', 2.0, 1800.00, 3600.00),
  ('22222222-2222-2222-2222-222222222222', 'DOGE', 'crypto', 'buy', 5000, 0.09, 450.00);

-- Update sampada balance (10000 - 3600 - 450 = 5950)
UPDATE users SET balance = 5950.00 WHERE id = '22222222-2222-2222-2222-222222222222';

-- Portfolio holdings for sampada
INSERT INTO portfolios (user_id, symbol, market_type, quantity, avg_buy_price) VALUES
  ('22222222-2222-2222-2222-222222222222', 'ETH', 'crypto', 2.0, 1800.00),
  ('22222222-2222-2222-2222-222222222222', 'DOGE', 'crypto', 5000, 0.09);

-- Watchlist items
INSERT INTO watchlists (user_id, symbol, market_type) VALUES
  ('11111111-1111-1111-1111-111111111111', 'ADA', 'crypto'),
  ('11111111-1111-1111-1111-111111111111', 'LINK', 'crypto'),
  ('22222222-2222-2222-2222-222222222222', 'BTC', 'crypto'),
  ('33333333-3333-3333-3333-333333333333', 'SOL', 'crypto');

-- Portfolio snapshots (simulating 7 days of tracking for arjun)
INSERT INTO portfolio_snapshots (user_id, total_value, snapshot_date) VALUES
  ('11111111-1111-1111-1111-111111111111', 10000.00, CURRENT_DATE - INTERVAL '7 days'),
  ('11111111-1111-1111-1111-111111111111', 9800.00, CURRENT_DATE - INTERVAL '6 days'),
  ('11111111-1111-1111-1111-111111111111', 10200.00, CURRENT_DATE - INTERVAL '5 days'),
  ('11111111-1111-1111-1111-111111111111', 10150.00, CURRENT_DATE - INTERVAL '4 days'),
  ('11111111-1111-1111-1111-111111111111', 9950.00, CURRENT_DATE - INTERVAL '3 days'),
  ('11111111-1111-1111-1111-111111111111', 10400.00, CURRENT_DATE - INTERVAL '2 days'),
  ('11111111-1111-1111-1111-111111111111', 10350.00, CURRENT_DATE - INTERVAL '1 day');


-- Seed market_data table with crypto and stocks
INSERT INTO market_data (symbol, name, price, change_24h, volume_24h, market_type, last_updated) VALUES
  -- Cryptocurrencies
  ('BTC', 'Bitcoin', 67500.00, 2.45, 28500000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('ETH', 'Ethereum', 3500.00, 1.85, 15200000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('SOL', 'Solana', 192.50, 3.20, 2100000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('ADA', 'Cardano', 1.25, 1.10, 900000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('LINK', 'Chainlink', 28.75, 2.30, 850000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('DOGE', 'Dogecoin', 0.42, 4.50, 650000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('XRP', 'Ripple', 2.85, 0.95, 1200000000.00, 'crypto', CURRENT_TIMESTAMP),
  ('MATIC', 'Polygon', 0.95, 2.15, 450000000.00, 'crypto', CURRENT_TIMESTAMP),
  
  -- Stocks
  ('AAPL', 'Apple Inc.', 247.99, -0.39, 52300000.00, 'stock', CURRENT_TIMESTAMP),
  ('GOOGL', 'Alphabet Inc.', 301.00, -2.00, 18500000.00, 'stock', CURRENT_TIMESTAMP),
  ('MSFT', 'Microsoft Corporation', 381.85, -1.85, 22000000.00, 'stock', CURRENT_TIMESTAMP),
  ('AMZN', 'Amazon.com, Inc.', 205.37, -1.63, 42100000.00, 'stock', CURRENT_TIMESTAMP),
  ('TSLA', 'Tesla, Inc.', 367.96, -3.24, 125000000.00, 'stock', CURRENT_TIMESTAMP),
  ('META', 'Meta Platforms, Inc.', 593.66, -2.15, 18200000.00, 'stock', CURRENT_TIMESTAMP),
  ('NVDA', 'NVIDIA Corporation', 172.93, -3.03, 52500000.00, 'stock', CURRENT_TIMESTAMP),
  ('JPM', 'JPMorgan Chase & Co.', 286.56, -0.49, 8900000.00, 'stock', CURRENT_TIMESTAMP),
  ('V', 'Visa Inc.', 290.45, 1.25, 6200000.00, 'stock', CURRENT_TIMESTAMP),
  ('WMT', 'Walmart Inc.', 98.50, 0.75, 7500000.00, 'stock', CURRENT_TIMESTAMP);