/**
 * MarketsPage — Browse stocks and crypto with price cards.
 *
 * Features:
 *   - Stocks / Crypto tab switcher
 *   - Search bar to filter by symbol or name
 *   - Responsive grid of PriceCards
 *   - Loading skeleton and error states
 *   - Click any card → navigates to /markets/:type/:symbol detail page
 */

import { useState, useEffect, useCallback } from 'react';
import PriceCard from '../components/PriceCard';
import {
  getStockMarkets,
  getCryptoMarkets,
  searchAssets,
} from '../services/marketService';
import type { StockQuote } from '../services/marketService';

type MarketTab = 'stocks' | 'crypto';

function MarketsPage() {
  const [activeTab, setActiveTab] = useState<MarketTab>('stocks');
  const [search, setSearch] = useState('');
  const [assets, setAssets] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMarkets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let result;
      // If user is searching, use dynamic global search
      if (search.trim().length > 0) {
        const searchType = activeTab === 'stocks' ? 'stock' : 'crypto';
        const searchResults = await searchAssets(search, searchType);
        setAssets(searchResults);
      } else {
        // Otherwise, fetch default markets for the active tab
        if (activeTab === 'stocks') {
          result = await getStockMarkets();
          console.log('Stocks result:', result);
        } else {
          result = await getCryptoMarkets(1);
          console.log('Crypto result:', result); // DEBUG HERE
          console.log('Crypto markets array:', result?.markets); // DEBUG HERE
        }
        setAssets(result.markets);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load market data');
      console.error('Fetch error:', err); // DEBUG HERE
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, search]);

  useEffect(() => {
    const timeout = setTimeout(fetchMarkets, 300);
    return () => clearTimeout(timeout);
  }, [fetchMarkets]);

  return (
    <div className="max-w-7xl mx-auto">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text">Markets</h1>
        <p className="text-muted mt-1">
          Browse live prices for stocks and cryptocurrencies.
        </p>
      </div>

      {/* ── Controls: Tabs + Search ─────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        {/* Tab Switcher */}
        <div className="flex rounded-lg bg-surface border border-border p-1">
          <button
            onClick={() => { setActiveTab('stocks'); setSearch(''); }}
            className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors ${
              activeTab === 'stocks'
                ? 'bg-blue/20 text-blue'
                : 'text-muted hover:text-text'
            }`}
          >
            Stocks
          </button>
          <button
            onClick={() => { setActiveTab('crypto'); setSearch(''); }}
            className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors ${
              activeTab === 'crypto'
                ? 'bg-blue/20 text-blue'
                : 'text-muted hover:text-text'
            }`}
          >
            Crypto
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${activeTab === 'stocks' ? 'stocks' : 'cryptocurrencies'}…`}
            className="w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-4
                       text-sm text-text placeholder-muted
                       focus:outline-none focus:border-blue/40 focus:ring-1 focus:ring-blue/20
                       transition-colors"
          />
        </div>
      </div>

      {/* ── Asset Count ─────────────────────────────────────── */}
      {!loading && !error && (
        <p className="text-xs text-muted mb-4 uppercase tracking-widest">
          {assets.length} {activeTab === 'stocks' ? 'stocks' : 'cryptocurrencies'}
        </p>
      )}

      {/* ── Loading State ───────────────────────────────────── */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-surface p-4 animate-pulse"
            >
              <div className="flex justify-between mb-3">
                <div>
                  <div className="h-4 w-16 bg-surface-alt rounded mb-2" />
                  <div className="h-3 w-24 bg-surface-alt rounded" />
                </div>
                <div className="h-5 w-14 bg-surface-alt rounded-md" />
              </div>
              <div className="h-6 w-24 bg-surface-alt rounded mt-2" />
              <div className="h-2 w-12 bg-surface-alt rounded mt-4" />
            </div>
          ))}
        </div>
      )}

      {/* ── Error State ─────────────────────────────────────── */}
      {error && (
        <div className="text-center py-16">
          <p className="text-red text-sm mb-2">Unable to load market data</p>
          <p className="text-muted text-xs mb-4">{error}</p>
          <button
            onClick={fetchMarkets}
            className="px-4 py-2 text-sm rounded-lg bg-surface border border-border
                       text-text hover:bg-surface-alt transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ── Price Cards Grid ────────────────────────────────── */}
      {!loading && !error && assets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {assets.map((asset) => (
            <PriceCard
              key={asset.symbol}
              id={asset.id}
              symbol={asset.symbol}
              name={asset.name}
              price={asset.price}
              change24h={asset.change_24h}
              marketType={asset.market_type as 'stock' | 'crypto'}
              category={asset.category}
            />
          ))}
        </div>
      )}

      {/* ── Empty State ─────────────────────────────────────── */}
      {!loading && !error && assets.length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted text-sm">
            No {activeTab === 'stocks' ? 'stocks' : 'cryptocurrencies'} found
            {search ? ` matching "${search}"` : ''}.
          </p>
        </div>
      )}
    </div>
  );
}

export default MarketsPage;
