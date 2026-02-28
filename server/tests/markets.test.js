const request = require('supertest');

jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn(), on: jest.fn(), get: jest.fn(), setEx: jest.fn(), del: jest.fn(),
  })),
}));
jest.mock('../src/config/db');
// using new endpoint logic
jest.mock('../src/services/alphaVantageService');
jest.mock('../src/services/coinGeckoService');

const alphaVantageService = require('../src/services/alphaVantageService');
const coinGeckoService = require('../src/services/coinGeckoService');

/*
A real call goes: client → Express → controller → service → cache/Redis →
  external API (CoinGecko/Alpha Vantage) → back through everything.

This file mocks the service layer and tests the HTTP layer in isolation:
  request → Express → controller → mocked service → response
It verifies routing, status codes, and response shapes — not real data.
*/


let app;
beforeAll(() => {
  app = require('../src/app');
});

afterEach(() => {
  jest.clearAllMocks();
});

// ─── GET /api/v1/markets/crypto ───────────────────────────────────────────────

describe('GET /api/v1/markets/crypto', () => {
  test('returns 200 with crypto list', async () => {
    coinGeckoService.getCryptoList.mockResolvedValue([
      { symbol: 'BTC', name: 'Bitcoin', price: 50000 },
    ]);

    const res = await request(app).get('/api/v1/markets/crypto');

    expect(res.status).toBe(200);
    expect(res.body.markets).toHaveLength(1);
    expect(res.body.markets[0].symbol).toBe('BTC');
  });

  test('returns 500 when service throws', async () => {
    coinGeckoService.getCryptoList.mockRejectedValue(new Error('fail'));

    const res = await request(app).get('/api/v1/markets/crypto');

    expect(res.status).toBe(500);
  });
});

// ─── GET /api/v1/markets/stocks ───────────────────────────────────────────────

describe('GET /api/v1/markets/stocks', () => {
  test('returns 200 with stock list', async () => {
    alphaVantageService.getStockPrice.mockResolvedValue(
      { symbol: 'AAPL', name: 'AAPL', price: 150 }
    );

    const res = await request(app).get('/api/v1/markets/stocks');

    expect(res.status).toBe(200);
    expect(res.body.markets.length).toBeGreaterThan(0);
  });

  test('skips stocks that return null', async () => {
    alphaVantageService.getStockPrice
      .mockResolvedValueOnce({ symbol: 'AAPL', name: 'AAPL', price: 150 })
      .mockResolvedValue(null);

    const res = await request(app).get('/api/v1/markets/stocks');

    expect(res.body.markets).toHaveLength(1);
  });
});

// ─── GET /api/v1/markets/:symbol/price ────────────────────────────────────────

describe('GET /api/v1/markets/:symbol/price', () => {
  test('returns crypto price when type=crypto', async () => {
    coinGeckoService.getCryptoPrice.mockResolvedValue({ symbol: 'BTC', price: 50000 });

    const res = await request(app).get('/api/v1/markets/bitcoin/price?type=crypto');

    expect(res.status).toBe(200);
    expect(res.body.symbol).toBe('BTC');
  });

  test('returns stock price when type=stock', async () => {
    alphaVantageService.getStockPrice.mockResolvedValue({ symbol: 'AAPL', price: 150 });

    const res = await request(app).get('/api/v1/markets/AAPL/price?type=stock');

    expect(res.status).toBe(200);
    expect(res.body.symbol).toBe('AAPL');
  });

  test('returns 400 for invalid type', async () => {
    const res = await request(app).get('/api/v1/markets/AAPL/price?type=invalid');
    expect(res.status).toBe(400);
  });

  test('returns 404 when symbol not found', async () => {
    coinGeckoService.getCryptoPrice.mockResolvedValue(null);

    const res = await request(app).get('/api/v1/markets/unknown/price?type=crypto');
    expect(res.status).toBe(404);
  });
});

// ─── GET /api/v1/markets/:symbol/history ──────────────────────────────────────

describe('GET /api/v1/markets/:symbol/history', () => {
  test('returns crypto history', async () => {
    coinGeckoService.getCryptoHistory.mockResolvedValue([{ timestamp: '2024-01-01', price: 50000 }]);

    const res = await request(app).get('/api/v1/markets/bitcoin/history?type=crypto&range=7d');

    expect(res.status).toBe(200);
    expect(res.body.prices).toHaveLength(1);
    expect(res.body.market_type).toBe('crypto');
  });

  test('returns stock history', async () => {
    alphaVantageService.getStockHistory.mockResolvedValue([{ timestamp: '2024-01-01', price: 150 }]);

    const res = await request(app).get('/api/v1/markets/AAPL/history?type=stock');

    expect(res.status).toBe(200);
    expect(res.body.prices).toHaveLength(1);
  });

  test('returns 400 for invalid type', async () => {
    const res = await request(app).get('/api/v1/markets/AAPL/history?type=invalid');
    expect(res.status).toBe(400);
  });
});
