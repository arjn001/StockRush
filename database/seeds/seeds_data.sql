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