/**
 * Aleena's Unit Tests — Market Price API & Portfolio Analytics APIs
 * Spring Assignment 14 — STOCK-185
 *
 * Test 1: GET /api/v1/markets/:symbol/price   (marketController.getPrice)
 * Test 2: GET /api/v1/portfolio/analytics/pnl  (analyticsController.pnlOverTime)
 * Test 3: GET /api/v1/portfolio/analytics/top-assets (analyticsController.topAssets)
 */

// ─── Mocks (must be declared before any require) ─────────────────────────────

jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
    get: jest.fn().mockResolvedValue(null),
    setEx: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
  })),
}));

jest.mock('../../../src/config/db');
jest.mock('../../../src/services/coinGeckoService');
jest.mock('../../../src/services/yahooFinanceAdapter');
jest.mock('../../../src/services/analyticsService');
jest.mock('../../../src/middleware/rateLimiter', () => ({
  generalLimiter: (_req, _res, next) => next(),
  authLimiter: (_req, _res, next) => next(),
}));
jest.mock('../../../src/jobs/snapshotJob', () => ({
  startSnapshotJob: jest.fn(),
}));

// ─── Imports ──────────────────────────────────────────────────────────────────

const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-aleena-unit';

const coinGeckoService = require('../../../src/services/coinGeckoService');
const yahooFinanceAdapter = require('../../../src/services/yahooFinanceAdapter');
const analyticsService = require('../../../src/services/analyticsService');

const TEST_USER_ID = 42;
const TEST_JWT = jwt.sign({ id: TEST_USER_ID }, 'test-secret-aleena-unit');

let app;

beforeAll(() => {
  app = require('../../../src/app');
});

afterEach(() => {
  jest.clearAllMocks();
});

// ─── Test 1: GET /api/v1/markets/:symbol/price ────────────────────────────────

describe('Test 1 — GET /api/v1/markets/:symbol/price (marketController.getPrice)', () => {

  test('1a: returns 400 with error message for invalid type parameter', async () => {
    const res = await request(app).get('/api/v1/markets/AAPL/price?type=invalid');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toBe("Type must be 'crypto' or 'stock'");
  });

  test('1b: returns 404 when crypto symbol is not found (service returns null)', async () => {
    coinGeckoService.getCryptoPrice.mockResolvedValue(null);

    const res = await request(app).get('/api/v1/markets/unknowncoin/price?type=crypto');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
    expect(coinGeckoService.getCryptoPrice).toHaveBeenCalledWith('unknowncoin');
  });

  test('1c: returns 200 with all expected crypto price fields', async () => {
    const mockCryptoData = {
      id: 'bitcoin',
      symbol: 'BTC',
      name: 'Bitcoin',
      price: 65000.50,
      change_24h: 2.35,
      high_24h: 66000,
      low_24h: 64000,
      volume_24h: 35000000000,
      market_type: 'crypto',
      last_updated: '2026-04-24T00:00:00.000Z',
    };
    coinGeckoService.getCryptoPrice.mockResolvedValue(mockCryptoData);

    const res = await request(app).get('/api/v1/markets/bitcoin/price?type=crypto');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id', 'bitcoin');
    expect(res.body).toHaveProperty('symbol', 'BTC');
    expect(res.body).toHaveProperty('name', 'Bitcoin');
    expect(res.body).toHaveProperty('price', 65000.50);
    expect(res.body).toHaveProperty('change_24h', 2.35);
    expect(res.body).toHaveProperty('market_type', 'crypto');
    expect(res.body).toHaveProperty('last_updated');
    expect(coinGeckoService.getCryptoPrice).toHaveBeenCalledWith('bitcoin');
  });

  test('1d: returns 200 with all expected stock price fields', async () => {
    const mockStockData = {
      symbol: 'AAPL',
      name: 'Apple Inc.',
      price: 175.50,
      change_24h: -0.82,
      volume_24h: 85000000,
      market_type: 'stock',
      last_updated: '2026-04-24T00:00:00.000Z',
    };
    yahooFinanceAdapter.fetchStockPrice.mockResolvedValue(mockStockData);

    const res = await request(app).get('/api/v1/markets/AAPL/price?type=stock');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('symbol', 'AAPL');
    expect(res.body).toHaveProperty('name', 'Apple Inc.');
    expect(res.body).toHaveProperty('price', 175.50);
    expect(res.body).toHaveProperty('change_24h', -0.82);
    expect(res.body).toHaveProperty('market_type', 'stock');
    expect(yahooFinanceAdapter.fetchStockPrice).toHaveBeenCalledWith('AAPL');
  });
});

// ─── Test 2: GET /api/v1/portfolio/analytics/pnl ─────────────────────────────

describe('Test 2 — GET /api/v1/portfolio/analytics/pnl (analyticsController.pnlOverTime)', () => {

  test('2a: returns 401 with error when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/v1/portfolio/analytics/pnl');

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  test('2b: returns 200 with pnl array containing all expected fields', async () => {
    const mockPnlData = [
      { snapshot_date: '2026-04-01', total_value: '9800.00', return_pct: '-2.00' },
      { snapshot_date: '2026-04-15', total_value: '10500.00', return_pct: '5.00' },
      { snapshot_date: '2026-04-24', total_value: '11200.00', return_pct: '12.00' },
    ];
    analyticsService.getPnLOverTime.mockResolvedValue(mockPnlData);

    const res = await request(app)
      .get('/api/v1/portfolio/analytics/pnl')
      .set('Authorization', `Bearer ${TEST_JWT}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('pnl');
    expect(res.body.pnl).toHaveLength(3);

    const firstRow = res.body.pnl[0];
    expect(firstRow).toHaveProperty('snapshot_date', '2026-04-01');
    expect(firstRow).toHaveProperty('total_value', '9800.00');
    expect(firstRow).toHaveProperty('return_pct', '-2.00');

    expect(analyticsService.getPnLOverTime).toHaveBeenCalledWith(TEST_USER_ID);
  });

  test('2c: returns 500 with error message when analytics service throws', async () => {
    analyticsService.getPnLOverTime.mockRejectedValue(new Error('Database connection lost'));

    const res = await request(app)
      .get('/api/v1/portfolio/analytics/pnl')
      .set('Authorization', `Bearer ${TEST_JWT}`);

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error', 'Failed to fetch P&L data');
  });
});

// ─── Test 3: GET /api/v1/portfolio/analytics/top-assets ──────────────────────

describe('Test 3 — GET /api/v1/portfolio/analytics/top-assets (analyticsController.topAssets)', () => {

  test('3a: returns 401 with error when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/v1/portfolio/analytics/top-assets');

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  test('3b: returns 200 with assets array containing all expected financial fields', async () => {
    const mockAssets = [
      {
        symbol: 'NVDA',
        market_type: 'stock',
        quantity: '5',
        avg_buy_price: '400.00',
        current_price: '650.00',
        current_value: '3250.00',
        cost_basis: '2000.00',
        return_pct: '62.50',
      },
      {
        symbol: 'BTC',
        market_type: 'crypto',
        quantity: '0.1',
        avg_buy_price: '50000.00',
        current_price: '65000.00',
        current_value: '6500.00',
        cost_basis: '5000.00',
        return_pct: '30.00',
      },
    ];
    analyticsService.getTopAssets.mockResolvedValue(mockAssets);

    const res = await request(app)
      .get('/api/v1/portfolio/analytics/top-assets')
      .set('Authorization', `Bearer ${TEST_JWT}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('assets');
    expect(res.body.assets).toHaveLength(2);

    const topAsset = res.body.assets[0];
    expect(topAsset).toHaveProperty('symbol', 'NVDA');
    expect(topAsset).toHaveProperty('market_type', 'stock');
    expect(topAsset).toHaveProperty('quantity', '5');
    expect(topAsset).toHaveProperty('avg_buy_price', '400.00');
    expect(topAsset).toHaveProperty('current_price', '650.00');
    expect(topAsset).toHaveProperty('current_value', '3250.00');
    expect(topAsset).toHaveProperty('cost_basis', '2000.00');
    expect(topAsset).toHaveProperty('return_pct', '62.50');

    expect(analyticsService.getTopAssets).toHaveBeenCalledWith(TEST_USER_ID);
  });

  test('3c: returns 200 with empty assets array when user has no holdings', async () => {
    analyticsService.getTopAssets.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/v1/portfolio/analytics/top-assets')
      .set('Authorization', `Bearer ${TEST_JWT}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('assets');
    expect(res.body.assets).toEqual([]);
    expect(res.body.assets).toHaveLength(0);
  });
});
