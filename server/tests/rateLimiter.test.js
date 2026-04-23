/**
 * Rate limiter middleware tests — STOCK-164
 *
 * Verifies that generalLimiter and authLimiter enforce their caps
 * and that 429 responses follow the current {error, message} envelope.
 */

const request = require('supertest');

jest.mock('../src/config/db');

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-key';
});

describe('generalLimiter on /api/v1/*', () => {
  let app;

  beforeAll(() => {
    process.env.RATE_LIMIT_MAX = '3';
    process.env.RATE_LIMIT_WINDOW_MS = '60000';
    jest.resetModules();
    app = require('../src/app');
  });

  afterAll(() => {
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_WINDOW_MS;
  });

  test('allows requests under the limit', async () => {
    const res1 = await request(app).get('/api/v1/__probe__');
    const res2 = await request(app).get('/api/v1/__probe__');
    const res3 = await request(app).get('/api/v1/__probe__');
    expect(res1.status).not.toBe(429);
    expect(res2.status).not.toBe(429);
    expect(res3.status).not.toBe(429);
  });

  test('returns 429 with the error envelope once the limit is exceeded', async () => {
    const res = await request(app).get('/api/v1/__probe__');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded. Please try again later.',
    });
  });

  test('health check at /api/health is not affected by the /api/v1 limit', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).not.toBe(429);
  });
});

describe('authLimiter on /api/v1/auth/login and /register', () => {
  let app;

  beforeAll(() => {
    process.env.RATE_LIMIT_MAX = '100';
    process.env.RATE_LIMIT_AUTH_MAX = '2';
    process.env.RATE_LIMIT_AUTH_WINDOW_MS = '60000';
    jest.resetModules();
    app = require('../src/app');

    const db = require('../src/config/db');
    db.query.mockResolvedValue({ rows: [] });
  });

  afterAll(() => {
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_AUTH_MAX;
    delete process.env.RATE_LIMIT_AUTH_WINDOW_MS;
  });

  test('third login attempt returns 429 before reaching the controller', async () => {
    const creds = { email: 'nobody@example.com', password: 'wrong' };
    await request(app).post('/api/v1/auth/login').send(creds);
    await request(app).post('/api/v1/auth/login').send(creds);
    const res = await request(app).post('/api/v1/auth/login').send(creds);

    expect(res.status).toBe(429);
    expect(res.body.error).toBe('Too Many Requests');
    expect(res.body.message).toMatch(/authentication attempts/);
  });
});
