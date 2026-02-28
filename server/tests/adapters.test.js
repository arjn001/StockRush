/* running adapter tests to see whether api data is turned into expected output,
run the following command: npx jest tests/adapters.test.js
Shall there be any changes on the adapter, update this file as well */

jest.mock('axios');

const axios = require('axios');
const coinGeckoAdapter = require('../src/services/coinGeckoAdapter');
const alphaVantageAdapter = require('../src/services/alphaVantageAdapter');

afterEach(() => {
  jest.clearAllMocks();
});

// ─── CoinGecko Adapter ────────────────────────────────────────────────────────

describe('coinGeckoAdapter', () => {
  describe('fetchCryptoList', () => {
    const mockApiResponse = [
      {
        symbol: 'btc',
        name: 'Bitcoin',
        current_price: 50000,
        price_change_percentage_24h: 2.5,
        market_cap: 900000000000,
        total_volume: 30000000000,
        image: 'https://example.com/btc.png',
      },
    ];

    test('normalizes coin list data correctly', async () => {
      axios.get.mockResolvedValue({ data: mockApiResponse });

      const result = await coinGeckoAdapter.fetchCryptoList(1, 1);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        symbol: 'BTC',
        name: 'Bitcoin',
        price: 50000,
        change_24h: 2.5,
        market_cap: 900000000000,
        volume_24h: 30000000000,
        image: 'https://example.com/btc.png',
        market_type: 'crypto',
      });
    });

    test('uppercases coin symbols', async () => {
      axios.get.mockResolvedValue({
        data: [{ symbol: 'eth', name: 'Ethereum', current_price: 3000, price_change_percentage_24h: 1, market_cap: 0, total_volume: 0, image: '' }],
      });

      const result = await coinGeckoAdapter.fetchCryptoList();
      expect(result[0].symbol).toBe('ETH');
    });

    test('passes page and limit params to axios', async () => {
      axios.get.mockResolvedValue({ data: [] });

      await coinGeckoAdapter.fetchCryptoList(2, 10);

      expect(axios.get).to
      HaveBeenCalledWith(
        'https://api.coingecko.com/api/v3/coins/markets',
        expect.objectContaining({
          params: expect.objectContaining({ vs_currency: 'usd', per_page: 10, page: 2 }),
        })
      );
    });

    test('propagates axios errors', async () => {
      axios.get.mockRejectedValue(new Error('Network error'));
      await expect(coinGeckoAdapter.fetchCryptoList()).rejects.toThrow('Network error');
    });
  });

  describe('fetchCryptoPrice', () => {
    const mockCoin = {
      symbol: 'btc',
      name: 'Bitcoin',


      market_data: {
        current_price: { usd: 50000 },
        price_change_percentage_24h: 2.5,
        high_24h: { usd: 52000 },
        low_24h: { usd: 48000 },
      },
      last_updated: '2024-01-01T00:00:00Z',
    };

    test('normalizes coin price data correctly', async () => {
      axios.get.mockResolvedValue({ data: mockCoin });

      const result = await coinGeckoAdapter.fetchCryptoPrice('bitcoin');

      expect(result).toEqual({
        symbol: 'BTC',
        name: 'Bitcoin',
        price: 50000,
        change_24h: 2.5,
        high_24h: 52000,
        low_24h: 48000,
        market_type: 'crypto',
        last_updated: '2024-01-01T00:00:00Z',
      });
    });

    test('calls the correct endpoint with coin id', async () => {
      axios.get.mockResolvedValue({ data: mockCoin });

      await coinGeckoAdapter.fetchCryptoPrice('bitcoin');

      expect(axios.get).toHaveBeenCalledWith(
        'https://api.coingecko.com/api/v3/coins/bitcoin',
        expect.any(Object)
      );
    });

    test('propagates axios errors', async () => {
      axios.get.mockRejectedValue(new Error('Not found'));
      await expect(coinGeckoAdapter.fetchCryptoPrice('unknown')).rejects.toThrow('Not found');
    });
  });
});

// ─── Alpha Vantage Adapter ────────────────────────────────────────────────────

describe('alphaVantageAdapter', () => {
  describe('fetchStockPrice', () => {
    const mockQuote = {
      'Global Quote': {
        '01. symbol': 'AAPL',
        '05. price': '150.00',
        '06. volume': '50000000',
        '07. latest trading day': '2024-01-01',
        '10. change percent': '1.5%',
      },
    };

    test('normalizes stock data correctly', async () => {
      axios.get.mockResolvedValue({ data: mockQuote });

      const result = await alphaVantageAdapter.fetchStockPrice('AAPL');

      expect(result).toEqual({
        symbol: 'AAPL',
        name: 'AAPL',
        price: 150.0,
        change_24h: 1.5,
        volume_24h: 50000000,
        market_type: 'stock',
        last_updated: '2024-01-01',
      });
    });

    test('returns null when Global Quote is empty', async () => {
      axios.get.mockResolvedValue({ data: { 'Global Quote': {} } });

      const result = await alphaVantageAdapter.fetchStockPrice('INVALID');
      expect(result).toBeNull();
    });

    test('returns null when Global Quote key is missing', async () => {
      axios.get.mockResolvedValue({ data: {} });

      const result = await alphaVantageAdapter.fetchStockPrice('INVALID');
      expect(result).toBeNull();
    });

    test('passes correct function and symbol params to axios', async () => {
      axios.get.mockResolvedValue({ data: mockQuote });

      await alphaVantageAdapter.fetchStockPrice('AAPL');

      expect(axios.get).toHaveBeenCalledWith(
        'https://www.alphavantage.co/query',
        expect.objectContaining({
          params: expect.objectContaining({ function: 'GLOBAL_QUOTE', symbol: 'AAPL' }),
        })
      );
    });

    test('propagates axios errors', async () => {
      axios.get.mockRejectedValue(new Error('API error'));
      await expect(alphaVantageAdapter.fetchStockPrice('AAPL')).rejects.toThrow('API error');
    });
  });
});
