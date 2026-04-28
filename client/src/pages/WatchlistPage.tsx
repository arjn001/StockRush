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
import { getWatchlist, removeFromWatchlist, setAlertThreshold } from '../services/watchlistService';
import { getStockMarkets, getCryptoMarkets } from '../services/marketService';
import { toast } from 'sonner';
import type { WatchlistItem } from '../types/watchlist';
import type { StockQuote } from '../services/marketService';

function WatchlistPage() {
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>([]);
  const [pricesMap, setPricesMap] = useState<Record<string, StockQuote>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertPrices, setAlertPrices] = useState<Record<string, string>>({});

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
      const stockArray = stockData.markets || [];
      stockArray.forEach((quote: StockQuote) => {
        prices[quote.symbol] = quote;
      });
    }

    if (cryptos.length > 0) {
      const cryptoData = await getCryptoMarkets(1);
      const cryptoArray = cryptoData.markets || [];
      cryptoArray.forEach((quote: StockQuote) => {
        prices[quote.symbol] = quote;
      });
    }
    
    setPricesMap(prices);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to load watchlist');
  } finally {
    setLoading(false);
  }
};

const handleRemove = async (symbol: string) => {
  try {
    // Remove from local state immediately
    setWatchlistItems((prev) => prev.filter((item) => item.symbol !== symbol));
    await removeFromWatchlist(symbol);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to remove item');
  }
};

const handleSetAlert = async (symbol: string) => {
  const price = parseFloat(alertPrices[symbol]);
  if (isNaN(price) || price <= 0) {
    toast.error('Enter a valid price');
    return;
  }

  try {
    await setAlertThreshold(symbol, price);
    toast.success(`Alert set for ${symbol} at $${price.toFixed(2)}`);
    // Clear the input after successful alert
    setAlertPrices((prev) => ({ ...prev, [symbol]: '' }));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to set alert';
    toast.error(message);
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
          {watchlistItems.map((item) => {
            const priceKey = item.symbol;
            const priceData = pricesMap[priceKey];

            return (
              <div
                key={item.id}
                className="rounded-lg border border-border bg-surface p-4 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-semibold text-text">{item.symbol}</p>
                      <p className="text-xs text-muted capitalize">{item.market_type}</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 text-right">
                  {priceData ? (
                    <div>
                      <p className="font-semibold text-text">
                        ${priceData.price?.toFixed(2) || 'N/A'}
                      </p>
                      <p className="text-xs text-muted">
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ) : (
                    <p className="text-muted text-sm">Loading price...</p>
                  )}
                </div>
                
                <div className= "ml-4 flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Alert $"
                    value={alertPrices[item.symbol] ?? ''}
                    onChange={(e) => setAlertPrices((prev) => ({ ...prev, [item.symbol]: e.target.value }))}
                    className="w-20 rounded-lg bg-transparent border border-border px-2 py-1 text-xs text-text placeholder:text-muted focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue"
                  />
                  <button
                    onClick={() => handleSetAlert(item.symbol)}
                    className="px-2 py-1 text-xs bg-blue/15 text-blue rounded hover:bg-blue/25 transition"
                  >
                    Set Alert
                  </button>
                </div>

                <button
                  onClick={() => handleRemove(item.symbol)}
                  className="ml-4 px-3 py-1 text-xs bg-red-500/15 text-red-500 rounded hover:bg-red-500/25 transition"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default WatchlistPage;