const cacheService = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  getClient: jest.fn()
};

module.exports = cacheService;