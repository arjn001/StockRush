const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../src/config/db');

// Mock the database module
jest.mock('../src/config/db');


let app;

beforeAll(() => {
  // Set test environment variables
  process.env.JWT_SECRET = 'test-secret-key';
  process.env.JWT_EXPIRES_IN = '24h';
  
  // Import app after setting env variables
  app = require('../src/app');
});

afterEach(() => {
  // Clear all mocks after each test
  jest.clearAllMocks();
});

// Tests for the registration endpoint

describe('POST /api/v1/auth/register', () => {
  
    test('Should register a new user successfully', async () => {
      // Mock database responses
      db.query
        .mockResolvedValueOnce({ rows: [] }) // Email check - not found
        .mockResolvedValueOnce({ rows: [] }) // Username check - not found
        .mockResolvedValueOnce({ // User creation
          rows: [{
            id: '123e4567-e89b-12d3-a456-426614174000',
            username: 'testuser',
            email: 'test@example.com',
            balance: 10000.00,
            xp: 0,
            level: 1,
            created_at: new Date()
          }]
        });
  
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'SecurePass123!'
        });
  
      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Registration successful');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.user.balance).toBe(10000);
      expect(response.body).toHaveProperty('token');
    });
  
    test('Should return 400 if required fields are missing', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@example.com'
          // Missing username and password
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      const paths = response.body.details.map((d) => d.path);
      expect(paths).toEqual(expect.arrayContaining(['username', 'password']));
    });

    test('Should return 400 if username format is invalid', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'ab', // Too short
          email: 'test@example.com',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'username' })])
      );
    });

    test('Should return 400 if email format is invalid', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'invalid-email', // Invalid format
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'email' })])
      );
    });

    test('Should return 400 if password is too weak', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'test@example.com',
          password: 'weak' // No uppercase, no number, too short
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'password' })])
      );
    });

    test('Should return 409 if email already exists', async () => {
      // Mock email already exists
      db.query.mockResolvedValueOnce({
        rows: [{ id: 'existing-id' }]
      });

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'testuser',
          email: 'existing@example.com',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('An account with this email already exists');
      expect(response.body.code).toBe('CONFLICT');
    });

    test('Should return 409 if username already exists', async () => {
      // Mock email check passes, username exists
      db.query
        .mockResolvedValueOnce({ rows: [] }) // Email not found
        .mockResolvedValueOnce({ rows: [{ id: 'existing-id' }] }); // Username found

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'existinguser',
          email: 'test@example.com',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toBe('This username is already taken');
      expect(response.body.code).toBe('CONFLICT');
    });
  });

  // Tests for the login endpoint

  describe('POST /api/v1/auth/login', () => {

    test('Should login successfully with correct credentials', async () => {
      const hashedPassword = await bcrypt.hash('SecurePass123!', 10);
      
      // Mock database returning a user
      db.query.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          username: 'testuser',
          email: 'test@example.com',
          password_hash: hashedPassword,
          balance: 10000.00,
          xp: 0,
          level: 1,
          created_at: new Date()
        }]
      });
  
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'SecurePass123!'
        });
  
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Login successful');
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.user.balance).toBe(10000);
      expect(response.body).toHaveProperty('token');
      
      // Verify the token is valid
      const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);
      expect(decoded.email).toBe('test@example.com');
    });
  
    test('Should return 400 if email or password is missing', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com'
          // Missing password
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'password' })])
      );
    });

    test('Should return 400 if email format is invalid', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'invalid-email',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'email' })])
      );
    });

    test('Should return 401 if email does not exist', async () => {
      // Mock no user found
      db.query.mockResolvedValueOnce({ rows: [] });

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid email or password');
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
    });

    test('Should return 401 if password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPass123!', 10);

      // Mock database returning a user
      db.query.mockResolvedValueOnce({
        rows: [{
          id: '123e4567-e89b-12d3-a456-426614174000',
          username: 'testuser',
          email: 'test@example.com',
          password_hash: hashedPassword,
          balance: 10000.00,
          xp: 0,
          level: 1,
          created_at: new Date()
        }]
      });

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword123!' // Wrong password
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid email or password');
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
    });
  
    test('Should not reveal whether email or password was wrong', async () => {
      // Test 1: Wrong email
      db.query.mockResolvedValueOnce({ rows: [] });
      
      const response1 = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'wrong@example.com',
          password: 'SecurePass123!'
        });
  
      // Test 2: Wrong password
      const hashedPassword = await bcrypt.hash('CorrectPass123!', 10);
      db.query.mockResolvedValueOnce({
        rows: [{
          id: '123',
          email: 'test@example.com',
          password_hash: hashedPassword
        }]
      });
  
      const response2 = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPass123!'
        });
  
      // Both should return the same generic error message
      expect(response1.body.error).toBe(response2.body.error);
      expect(response1.body.error).toBe('Invalid email or password');
    });
  });

  // Tests for the authentication middleware
  
  describe('Auth Middleware', () => {

    test('Should allow access with valid JWT token', async () => {
      // Create a valid token
      const token = jwt.sign(
        { id: '123e4567-e89b-12d3-a456-426614174000', email: 'test@example.com' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
  
      // Mock a protected route to test the middleware
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {
          authorization: `Bearer ${token}`
        }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(next).toHaveBeenCalled();
      expect(req.user).toBeDefined();
      expect(req.user.email).toBe('test@example.com');
      expect(res.status).not.toHaveBeenCalled();
    });
  
    test('Should return 401 if no token is provided', async () => {
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {}
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Access denied. No token provided.' });
      expect(next).not.toHaveBeenCalled();
    });
  
    test('Should return 401 if Authorization header is malformed', async () => {
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {
          authorization: 'InvalidFormat'
        }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Access denied. No token provided.' });
      expect(next).not.toHaveBeenCalled();
    });
  
    test('Should return 401 if token is invalid', async () => {
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {
          authorization: 'Bearer invalid.token.here'
        }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
      expect(next).not.toHaveBeenCalled();
    });
  
    test('Should return 401 if token is expired', async () => {
      // Create an expired token
      const expiredToken = jwt.sign(
        { id: '123', email: 'test@example.com' },
        process.env.JWT_SECRET,
        { expiresIn: '-1h' } // Already expired
      );
  
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {
          authorization: `Bearer ${expiredToken}`
        }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
      expect(next).not.toHaveBeenCalled();
    });
  
    test('Should return 401 if token uses wrong secret', async () => {
      // Create token with different secret
      const wrongToken = jwt.sign(
        { id: '123', email: 'test@example.com' },
        'wrong-secret-key',
        { expiresIn: '24h' }
      );
  
      const authMiddleware = require('../src/middleware/authMiddleware');
      
      const req = {
        headers: {
          authorization: `Bearer ${wrongToken}`
        }
      };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
  
      authMiddleware(req, res, next);
  
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
      expect(next).not.toHaveBeenCalled();
    });
  });