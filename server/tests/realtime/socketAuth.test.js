const jwt = require('jsonwebtoken');
const { createSocketAuthMiddleware } = require('../../src/realtime/socketAuth');

jest.mock('jsonwebtoken');

describe('socketAuth', () => {
  const JWT_SECRET = 'test-secret';
  let middleware;
  let next;
  let socket;

  beforeEach(() => {
    jest.clearAllMocks();
    middleware = createSocketAuthMiddleware({ jwtSecret: JWT_SECRET });
    next = jest.fn();
    socket = { handshake: { auth: {} }, data: {} };
  });

  describe('with a valid token', () => {
    test('attaches the decoded payload to socket.data.user and calls next()', () => {
      const decoded = { id: 'user-123', email: 'user@example.com' };
      jwt.verify.mockReturnValue(decoded);
      socket.handshake.auth.token = 'valid-token';

      middleware(socket, next);

      expect(jwt.verify).toHaveBeenCalledTimes(1);
      expect(jwt.verify).toHaveBeenCalledWith('valid-token', JWT_SECRET);
      expect(socket.data.user).toBe(decoded);
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(); // never passed an error
    });
  });

  describe('with an invalid token', () => {
    test('sets socket.data.user = null and still calls next() — anonymous allowed', () => {
      jwt.verify.mockImplementation(() => {
        throw new Error('invalid signature');
      });
      socket.handshake.auth.token = 'tampered-token';

      middleware(socket, next);

      expect(jwt.verify).toHaveBeenCalledWith('tampered-token', JWT_SECRET);
      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    test('expired token is treated identically to invalid — user null, next() called', () => {
      const expired = new Error('jwt expired');
      expired.name = 'TokenExpiredError';
      jwt.verify.mockImplementation(() => {
        throw expired;
      });
      socket.handshake.auth.token = 'expired-token';

      middleware(socket, next);

      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('with a missing token', () => {
    test('no token on handshake → user null, next() called, jwt.verify not called', () => {
      middleware(socket, next);

      expect(jwt.verify).not.toHaveBeenCalled();
      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('empty-string token → user null, next() called, jwt.verify not called', () => {
      socket.handshake.auth.token = '';

      middleware(socket, next);

      expect(jwt.verify).not.toHaveBeenCalled();
      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('handshake.auth missing entirely → user null, next() called', () => {
      socket.handshake = {};

      middleware(socket, next);

      expect(jwt.verify).not.toHaveBeenCalled();
      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('with no jwtSecret configured', () => {
    test('treats every connection as anonymous even if a token is present', () => {
      const mw = createSocketAuthMiddleware({ jwtSecret: undefined });
      socket.handshake.auth.token = 'whatever';

      mw(socket, next);

      expect(jwt.verify).not.toHaveBeenCalled();
      expect(socket.data.user).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('never rejects the connection', () => {
    test('next() is always called with no error argument, regardless of outcome', () => {
      // 1. Invalid token
      jwt.verify.mockImplementation(() => {
        throw new Error('bad');
      });
      socket.handshake.auth.token = 'bad-token';
      middleware(socket, next);
      expect(next).toHaveBeenLastCalledWith();

      // 2. Missing token
      next.mockClear();
      socket = { handshake: { auth: {} }, data: {} };
      middleware(socket, next);
      expect(next).toHaveBeenLastCalledWith();

      // 3. Valid token
      next.mockClear();
      jwt.verify.mockReset();
      jwt.verify.mockReturnValue({ id: 'u' });
      socket = { handshake: { auth: { token: 'good' } }, data: {} };
      middleware(socket, next);
      expect(next).toHaveBeenLastCalledWith();
    });
  });
});
