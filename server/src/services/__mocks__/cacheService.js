const cacheService = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  client: {
    zAdd: jest.fn(),
    zRangeByScoreWithScores: jest.fn().mockResolvedValue([]),
    zRem: jest.fn(),
    del: jest.fn(),
  },
};

module.exports = cacheService;
