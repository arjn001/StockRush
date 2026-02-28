jest.mock('axios');
jest.mock('../src/services/cacheService', () => ({
  get: jest.fn(),
  set: jest.fn(),
}));

const axios = require('axios');
const cache = require('../src/services/cacheService');
const alphaVantageService = require('../src/services/alphaVantageService');
const coinGeckoService = require('../src/services/coinGeckoService');

afterEach(() => {
  jest.clearAllMocks();
});

// ─── alphaVantageService ──────────────────────────────────────────────────────

//  1. Cache hit — cache.get returns data, assert the result matches and axios.get was never called.    
//   This proves the cache short-circuits the API call.

describe('alphaVantageService.getStockPrice', () => {
  test('returns cached data without calling axios', async () => {
    cache.get.mockResolvedValue({ symbol: 'AAPL', price: 150 });

    const result = await alphaVantageService.getStockPrice('AAPL');

    expect(result).toEqual({ symbol: 'AAPL', price: 150 });
    expect(axios.get).not.toHaveBeenCalled();
  });

  //   2. Cache miss — cache.get returns null, axios.get returns mock API data, assert the normalized      
  // result comes back and cache.set was called with the right key/TTL. This proves the fetch-then-store 
  // flow works.

  test('fetches from API and caches on miss', async () => {
    cache.get.mockResolvedValue(null);
    axios.get.mockResolvedValue({
      data: {
        'Global Quote': {
          '01. symbol': 'AAPL',
          '05. price': '150.00',
          '06. volume': '50000000',
          '10. change percent': '1.5%',
        },
      },
    });

    const result = await alphaVantageService.getStockPrice('AAPL');

    expect(result.symbol).toBe('AAPL');
    expect(cache.set).toHaveBeenCalledWith('stock:price:AAPL', expect.any(Object), 60);
  });
});

// ─── coinGeckoService ─────────────────────────────────────────────────────────

describe('coinGeckoService.getCryptoList', () => {
  test('returns cached data without calling axios', async () => {
    cache.get.mockResolvedValue([{ symbol: 'BTC', price: 50000 }]);

    const result = await coinGeckoService.getCryptoList(1, 20, '');

    expect(result).toEqual([{ symbol: 'BTC', price: 50000 }]);
    expect(axios.get).not.toHaveBeenCalled();
  });

  test('fetches from API and caches on miss', async () => {
    cache.get.mockResolvedValue(null);
    axios.get.mockResolvedValue({
      data: [{
        symbol: 'btc', name: 'Bitcoin', current_price: 50000,
        price_change_percentage_24h: 2.5, market_cap: 900000000000,
        total_volume: 30000000000, image: '',
      }],
    });

    const result = await coinGeckoService.getCryptoList(1, 20, '');

    expect(result[0].symbol).toBe('BTC');
    expect(cache.set).toHaveBeenCalled();
  });
});
