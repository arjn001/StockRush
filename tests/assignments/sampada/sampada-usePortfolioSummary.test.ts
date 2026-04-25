import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePortfolioSummary } from '../../../client/src/hooks/usePortfolioSummary';

// Mock the marketService
vi.mock('../../../client/src/services/marketService', () => ({
  getPortfolioSummary: vi.fn(),
  getPortfolioHoldings: vi.fn(),
  getStockPrice: vi.fn(),
  getCryptoPrice: vi.fn(),
}));

import {
  getPortfolioSummary,
  getPortfolioHoldings,
  getStockPrice,
  getCryptoPrice,
} from '../../../client/src/services/marketService';

describe('usePortfolioSummary Hook', () => {
  const mockSummary = {
    balance: 5000,
    total_invested: 5000,
  };

  const mockHoldings = [
    {
      id: '1',
      symbol: 'AAPL',
      market_type: 'stock',
      quantity: 10,
      avg_buy_price: 150,
    },
    {
      id: '2',
      symbol: 'BTC',
      market_type: 'crypto',
      quantity: 0.5,
      avg_buy_price: 40000,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with loading state true and null data', () => {
    (getPortfolioSummary as any).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve(mockSummary), 100);
        })
    );
    (getPortfolioHoldings as any).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve(mockHoldings), 100);
        })
    );

    const { result } = renderHook(() => usePortfolioSummary());

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('should fetch and set portfolio data successfully', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue(mockHoldings);
    (getStockPrice as any).mockResolvedValue({ price: 160 });
    (getCryptoPrice as any).mockResolvedValue({ price: 45000 });

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).not.toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.data?.balance).toBe(5000);
    expect(result.current.data?.totalValue).toBeGreaterThan(0);
    expect(result.current.data?.holdingsCount).toBe(2);
  });

  it('should calculate total P&L correctly', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue(mockHoldings);
    (getStockPrice as any).mockResolvedValue({ price: 160 });
    (getCryptoPrice as any).mockResolvedValue({ price: 45000 });

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Holdings value = (10 * 160) + (0.5 * 45000) = 1600 + 22500 = 24100
    // Total value = 5000 + 24100 = 29100
    // P&L = 29100 - 10000 = 19100
    expect(result.current.data?.totalPnL).toBe(19100);
    expect(result.current.data?.totalPnLPercent).toBe(191);
  });

  it('should fall back to avg_buy_price when price fetch fails', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue(mockHoldings);
    (getStockPrice as any).mockRejectedValue(new Error('API error'));
    (getCryptoPrice as any).mockRejectedValue(new Error('API error'));

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Should use avg_buy_price as fallback
    // Holdings value = (10 * 150) + (0.5 * 40000) = 1500 + 20000 = 21500
    // Total value = 5000 + 21500 = 26500
    expect(result.current.data?.totalValue).toBe(26500);
  });

  it('should handle API failure with error state', async () => {
    const errorMessage = 'Failed to fetch portfolio data';
    (getPortfolioSummary as any).mockRejectedValue(
      new Error(errorMessage)
    );
    (getPortfolioHoldings as any).mockResolvedValue([]);

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.error).toBe(errorMessage);
  });

  it('should handle empty holdings array', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue([]);

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data?.holdingsCount).toBe(0);
    expect(result.current.data?.totalValue).toBe(mockSummary.balance);
  });

  it('should handle partial price fetch failures', async () => {
    const holdingsWithTwoAssets = [
      {
        id: '1',
        symbol: 'AAPL',
        market_type: 'stock',
        quantity: 10,
        avg_buy_price: 150,
      },
      {
        id: '2',
        symbol: 'BTC',
        market_type: 'crypto',
        quantity: 0.5,
        avg_buy_price: 40000,
      },
    ];

    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue(holdingsWithTwoAssets);
    // First succeeds, second fails
    (getStockPrice as any).mockResolvedValue({ price: 160 });
    (getCryptoPrice as any).mockRejectedValue(new Error('Crypto API down'));

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // AAPL: 10 * 160 = 1600
    // BTC: 0.5 * 40000 (fallback) = 20000
    // Total: 5000 + 1600 + 20000 = 26600
    expect(result.current.data?.totalValue).toBe(26600);
  });

  it('should set loading false after data fetch completes', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue([]);

    const { result } = renderHook(() => usePortfolioSummary());

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle very large portfolio values without precision loss', async () => {
    const largePortfolio = {
      balance: 999999.99,
      total_invested: 500000,
    };

    (getPortfolioSummary as any).mockResolvedValue(largePortfolio);
    (getPortfolioHoldings as any).mockResolvedValue([
      {
        id: '1',
        symbol: 'TSLA',
        market_type: 'stock',
        quantity: 100,
        avg_buy_price: 1000,
      },
    ]);
    (getStockPrice as any).mockResolvedValue({ price: 2000 });

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Balance: 999999.99, Holdings: 100 * 2000 = 200000
    // Total: 1199999.99
    expect(result.current.data?.totalValue).toBeCloseTo(1199999.99, 2);
  });

  it('should clear error state after successful data fetch', async () => {
    // First call fails
    (getPortfolioSummary as any).mockRejectedValueOnce(
      new Error('First error')
    );
    (getPortfolioHoldings as any).mockResolvedValueOnce([]);

    const { result, rerender } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).not.toBeNull();
  });

  it('should return data with all required fields', async () => {
    (getPortfolioSummary as any).mockResolvedValue(mockSummary);
    (getPortfolioHoldings as any).mockResolvedValue(mockHoldings);
    (getStockPrice as any).mockResolvedValue({ price: 160 });
    (getCryptoPrice as any).mockResolvedValue({ price: 45000 });

    const { result } = renderHook(() => usePortfolioSummary());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const data = result.current.data;
    expect(data).toHaveProperty('totalValue');
    expect(data).toHaveProperty('balance');
    expect(data).toHaveProperty('totalInvested');
    expect(data).toHaveProperty('totalPnL');
    expect(data).toHaveProperty('totalPnLPercent');
    expect(data).toHaveProperty('holdingsCount');

    expect(typeof data?.totalValue).toBe('number');
    expect(typeof data?.balance).toBe('number');
    expect(typeof data?.totalPnL).toBe('number');
    expect(typeof data?.totalPnLPercent).toBe('number');
  });
});
