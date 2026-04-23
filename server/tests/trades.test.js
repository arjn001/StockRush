const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../src/config/db');

jest.mock('../src/config/db');
jest.mock('../src/services/tradeService');
jest.mock('../src/services/cacheService');

const tradeService = require('../src/services/tradeService');

let app;
let validToken;

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-key';
  app = require('../src/app');

  validToken = jwt.sign(
    { id: '123e4567-e89b-12d3-a456-426614174000', email: 'test@example.com' },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
});

afterEach(() => {
  jest.clearAllMocks();
});

// ─── BUY TESTS ───────────────────────────────────────────────────────────────

describe('POST /api/v1/trades/buy', () => {

  test('Should execute a buy trade successfully', async () => {
    tradeService.executeBuy.mockResolvedValueOnce({
      trade: {
        id: 'trade-123',
        symbol: 'AAPL',
        market_type: 'stock',
        side: 'buy',
        quantity: 2,
        price: 150.00,
        total: 300.00
      },
      balance: 9700.00
    });

    const response = await request(app)
      .post('/api/v1/trades/buy')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 2,
        price: 150.00
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Successfully bought 2 AAPL');
    expect(response.body.trade).toHaveProperty('id');
    expect(response.body.balance).toBe(9700.00);
  });

  test('Should return 400 if required fields are missing', async () => {
    const response = await request(app)
      .post('/api/v1/trades/buy')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL'
        // missing market_type, quantity, price
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    const paths = response.body.details.map((d) => d.path);
    expect(paths).toEqual(
      expect.arrayContaining(['market_type', 'quantity', 'price'])
    );
  });

  test('Should return 400 if quantity is 0 or negative', async () => {
    const response = await request(app)
      .post('/api/v1/trades/buy')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: -1,
        price: 150.00
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    expect(response.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'quantity' })])
    );
  });

  test('Should return 400 if market_type is invalid', async () => {
    const response = await request(app)
      .post('/api/v1/trades/buy')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'invalid',
        quantity: 2,
        price: 150.00
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    expect(response.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'market_type' })])
    );
  });

  test('Should return 400 if user has insufficient balance', async () => {
    tradeService.executeBuy.mockRejectedValueOnce(
      new Error('Insufficient balance')
    );

    const response = await request(app)
      .post('/api/v1/trades/buy')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 1000,
        price: 150.00
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Insufficient balance');
    expect(response.body.code).toBe('INSUFFICIENT_BALANCE');
  });

  test('Should return 401 if no token is provided', async () => {
    const response = await request(app)
      .post('/api/v1/trades/buy')
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 2,
        price: 150.00
      });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });
});

// ─── SELL TESTS ──────────────────────────────────────────────────────────────

describe('POST /api/v1/trades/sell', () => {

  test('Should execute a sell trade successfully', async () => {
    tradeService.executeSell.mockResolvedValueOnce({
      trade: {
        id: 'trade-456',
        symbol: 'AAPL',
        market_type: 'stock',
        side: 'sell',
        quantity: 1,
        price: 160.00,
        total: 160.00
      },
      balance: 10160.00
    });

    const response = await request(app)
      .post('/api/v1/trades/sell')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 1,
        price: 160.00
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('Successfully sold 1 AAPL');
    expect(response.body.balance).toBe(10160.00);
  });

  test('Should return 400 if user does not own the asset', async () => {
    tradeService.executeSell.mockRejectedValueOnce(
      new Error("You don't own any AAPL")
    );

    const response = await request(app)
      .post('/api/v1/trades/sell')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 1,
        price: 160.00
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("don't own");
    expect(response.body.code).toBe('INSUFFICIENT_HOLDINGS');
  });

  test('Should return 400 if insufficient holdings', async () => {
    tradeService.executeSell.mockRejectedValueOnce(
      new Error('Insufficient holdings')
    );

    const response = await request(app)
      .post('/api/v1/trades/sell')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 999,
        price: 160.00
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Insufficient holdings');
    expect(response.body.code).toBe('INSUFFICIENT_HOLDINGS');
  });

  test('Should return 400 if required fields are missing', async () => {
    const response = await request(app)
      .post('/api/v1/trades/sell')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        symbol: 'AAPL'
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
    const paths = response.body.details.map((d) => d.path);
    expect(paths).toEqual(
      expect.arrayContaining(['market_type', 'quantity', 'price'])
    );
  });

  test('Should return 401 if no token provided', async () => {
    const response = await request(app)
      .post('/api/v1/trades/sell')
      .send({
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 1,
        price: 160.00
      });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });
});