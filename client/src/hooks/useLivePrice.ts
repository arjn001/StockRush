import { useState, useEffect } from 'react';
import { realtimeService, type PriceUpdate } from '../services/realtimeService';

interface LivePriceData {
  price: number | null;
  timestamp: number | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook to subscribe to live price updates for an asset
 * @param marketType - "stocks" or "crypto"
 * @param symbol - Asset symbol (e.g., "AAPL", "BTC")
 * @returns Object with current price, timestamp, loading, and error states
 */
export const useLivePrice = (marketType: string, symbol: string): LivePriceData => {
  const [priceData, setPriceData] = useState<LivePriceData>({
    price: null,
    timestamp: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!realtimeService.isConnected()) {
      setPriceData((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Not connected to realtime service',
      }));
      return;
    }

    setPriceData((prev) => ({
      ...prev,
      isLoading: true,
      error: null,
    }));

    const unsubscribe = realtimeService.subscribeLivePrice(
      marketType,
      symbol,
      (update: PriceUpdate) => {
        setPriceData({
          price: update.price,
          timestamp: update.timestamp,
          isLoading: false,
          error: null,
        });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [marketType, symbol]);

  return priceData;
};
