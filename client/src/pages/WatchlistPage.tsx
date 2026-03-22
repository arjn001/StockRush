/**
 * WatchlistPage — View and manage saved assets
 *
 * Features:
 *   - Display all watchlist items
 *   - Show live prices for each asset
 *   - Remove items from watchlist
 *   - Loading and error states
 */

import { useState, useEffect } from 'react';
import { getWatchlist } from '../services/watchlistService';
import { getStockMarkets, getCryptoMarkets } from '../services/marketService';
import type { WatchlistItem } from '../types/watchlist';
import type { StockQuote } from '../services/marketService';

function WatchlistPage() {
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>([]);
  const [pricesMap, setPricesMap] = useState<Record<string, StockQuote>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWatchlistAndPrices();
  }, []);

  const fetchWatchlistAndPrices = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch watchlist items
      const items = await getWatchlist();
      setWatchlistItems(items);

      // Group items by type
      const stocks = items.filter((item) => item.market_type === 'stock');
      const cryptos = items.filter((item) => item.market_type === 'crypto');

      // Fetch prices for both
      const prices: Record<string, StockQuote> = {};

      if (stocks.length > 0) {
        const stockData = await getStockMarkets();
        stockData.forEach((quote) => {
          prices[`${quote.symbol}-stock`] = quote;
        });
      }

      if (cryptos.length > 0) {
        const cryptoData = await getCryptoMarkets();
        cryptoData.forEach((quote) => {
          prices[`${quote.symbol}-crypto`] = quote;
        });
      }

      setPricesMap(prices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load watchlist');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-surface-alt rounded w-1/3"></div>
          <div className="space-y-3">
            <div className="h-16 bg-surface-alt rounded"></div>
            <div className="h-16 bg-surface-alt rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4">
          <p className="text-red-500">{error}</p>
          <button
            onClick={fetchWatchlistAndPrices}
            className="mt-2 px-4 py-2 bg-blue text-white rounded-lg hover:bg-blue/90"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text">Watchlist</h1>
        <p className="text-muted mt-1">
          {watchlistItems.length === 0
            ? 'Add assets from Markets page'
            : `${watchlistItems.length} ${watchlistItems.length === 1 ? 'asset' : 'assets'} saved`}
        </p>
      </div>

      {watchlistItems.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center">
          <p className="text-muted mb-4">Your watchlist is empty</p>
          <a
            href="/markets"
            className="inline-block px-6 py-2 bg-blue text-white rounded-lg hover:bg-blue/90"
          >
            Browse Markets
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Items will go here in next commit */}
        </div>
      )}
    </div>
  );
}

export default WatchlistPage;