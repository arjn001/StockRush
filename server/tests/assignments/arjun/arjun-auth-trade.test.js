/**
 * Arjun's Unit Tests for Auth & Trade APIs
 * Spring Assignment 14 - STOCK-182
 * 
 * Tests:
 * 1. Auth Login Endpoint
 * 2. Auth Register Endpoint
 * 3. Buy Trade Endpoint
 */

const request = require('supertest');
const app = require('../../server/src/app');
const db = require('../../server/src/config/db');

describe('Authentication APIs', () => {
  
  describe('POST /api/v1/auth/login', () => {
    
    beforeEach(async () => {
      // Setup: Create test user
      await db.query(
        'INSERT INTO users (email, username, password_hash, balance) VALUES ($1, $2, $3, $4)',
        ['test@example.com', 'testuser', '$2a$10$abcdefghijklmnopqrstuvwxyz', 10000]
      );
    });
    
    afterEach(async () => {
      // Cleanup
      await db.query('DELETE FROM users WHERE email = $1', ['test@example.com']);
    });

    test('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.user.balance).toBe(10000);
    });

    test('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 for missing password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 401 for non-existent user', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/v1/auth/register', () => {
    
    afterEach(async () => {
      // Cleanup
      await db.query('DELETE FROM users WHERE email = $1', ['newuser@example.com']);
    });

    test('should register new user with initial balance', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          username: 'newuser',
          password: 'SecurePassword123!'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe('newuser@example.com');
      expect(response.body.user.username).toBe('newuser');
      expect(response.body.user.balance).toBeGreaterThan(0);
    });

    test('should prevent duplicate email registration', async () => {
      // First registration
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          username: 'newuser',
          password: 'SecurePassword123!'
        });

      // Attempt duplicate
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          username: 'differentuser',
          password: 'SecurePassword123!'
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalidemail',
          username: 'testuser',
          password: 'SecurePassword123!'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 for missing username', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'SecurePassword123!'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should return 400 for weak password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'newuser@example.com',
          username: 'testuser',
          password: 'weak'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });
});

describe('Trading APIs', () => {
  
  let testToken;
  let testUserId;

  beforeEach(async () => {
    // Setup: Create test user and get token
    const registerResponse = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'trader@example.com',
        username: 'trader',
        password: 'SecurePassword123!'
      });

    testToken = registerResponse.body.token;
    testUserId = registerResponse.body.user.id;
  });

  afterEach(async () => {
    // Cleanup
    await db.query('DELETE FROM trades WHERE user_id = $1', [testUserId]);
    await db.query('DELETE FROM users WHERE id = $1', [testUserId]);
  });

  describe('POST /api/v1/trades/buy', () => {
    
    test('should execute buy trade successfully', async () => {
      const response = await request(app)
        .post('/api/v1/trades/buy')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          symbol: 'AAPL',
          market_type: 'stock',
          quantity: 10,
          price: 150.00
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('trade');
      expect(response.body.trade.symbol).toBe('AAPL');
      expect(response.body.trade.quantity).toBe(10);
      expect(response.body.trade.price).toBe(150.00);
      expect(response.body).toHaveProperty('balance');
    });

    test('should reject buy with insufficient balance', async () => {
      const response = await request(app)
        .post('/api/v1/trades/buy')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          symbol: 'BRK.A',
          market_type: 'stock',
          quantity: 1000,
          price: 10000.00  // Way too expensive
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Insufficient balance');
    });

    test('should reject buy with invalid symbol', async () => {
      const response = await request(app)
        .post('/api/v1/trades/buy')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          symbol: '',
          market_type: 'stock',
          quantity: 10,
          price: 150.00
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should reject buy with zero quantity', async () => {
      const response = await request(app)
        .post('/api/v1/trades/buy')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          symbol: 'AAPL',
          market_type: 'stock',
          quantity: 0,
          price: 150.00
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('should update user balance after successful buy', async () => {
      const initialUser = await db.query('SELECT balance FROM users WHERE id = $1', [testUserId]);
      const initialBalance = initialUser.rows[0].balance;

      await request(app)
        .post('/api/v1/trades/buy')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          symbol: 'AAPL',
          market_type: 'stock',
          quantity: 10,
          price: 150.00
        });

      const updatedUser = await db.query('SELECT balance FROM users WHERE id = $1', [testUserId]);
      const updatedBalance = updatedUser.rows[0].balance;

      const expectedDeduction = 10 * 150.00;
      expect(updatedBalance).toBe(initialBalance - expectedDeduction);
    });
  });
});