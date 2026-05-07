/**
 * AssetDetailPage — Detail view for a single stock or crypto asset.
 *
 * Route: /markets/:type/:symbol
 *   - :type  = 'stock' or 'crypto'
 *   - :symbol = asset symbol (e.g. 'AAPL', 'bitcoin')
 *
 * Features:
 *   - TradingView Lightweight Charts interactive line chart
 *   - Current price with 24h change
 *   - Key stats: volume, market type
 *   - Back button to return to Markets page
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AssetChart from '../components/AssetChart';
import TradePanel from '../components/TradePanel';
import { TechnicalIndicatorsPanel } from '../components/TechnicalIndicatorsPanel';
import { TradingBotPanel } from '../components/TradingBotPanel';
import { FundamentalsWidget } from '../components/FundamentalsWidget';
import { useLivePrice } from '../hooks/useLivePrice';
import {
  getStockPrice,
  getStockHistory,
  getCryptoPrice,
  getCryptoHistory,
} from '../services/marketService';
import type { StockQuote, PricePoint } from '../services/marketService';

/** Format a number as USD currency */
function formatUSD(amount: number): string {
  if (amount >= 1) {
    return amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

/** Format large numbers with suffix */
function formatVolume(volume: number | undefined): string {
  if (volume == null || isNaN(volume)) return '—';
  if (volume >= 1_000_000_000) return `$${(volume / 1_000_000_000).toFixed(2)}B`;
  if (volume >= 1_000_000) return `$${(volume / 1_000_000).toFixed(2)}M`;
  if (volume >= 1_000) return `$${(volume / 1_000).toFixed(2)}K`;
  return `$${volume.toFixed(2)}`;
}

/** Stat card sub-component */
interface StatCardProps {
  label: string;
  value: string;
  valueColor?: string;
}

function StatCard({ label, value, valueColor = 'text-text' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface-alt p-4">
      <p className="text-[10px] uppercase tracking-widest text-muted font-medium mb-1">
        {label}
      </p>
      <p className={`text-lg font-semibold ${valueColor}`}>{value}</p>
    </div>
  );
}

function AssetDetailPage() {
  const params = useParams<{ type: string; symbol: string }>();
  const navigate = useNavigate();

  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [prices, setPrices] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract params with fallback so TypeScript knows they are strings
  const assetType: string = params.type ?? '';
  const assetSymbol: string = params.symbol ?? '';

  // Subscribe to live price updates
  const { price: livePrice } = useLivePrice(assetType, assetSymbol);

  // Update quote price when live price arrives
  useEffect(() => {
    if (livePrice !== null && quote) {
      setQuote((prev) => (prev ? { ...prev, price: livePrice } : null));
    }
  }, [livePrice, quote]);

  useEffect(() => {
    if (!assetSymbol || !assetType) return;

    let cancelled = false;

    async function fetchAssetData() {
      try {
        setLoading(true);
        setError(null);

        let quoteData: StockQuote;
        let historyData: { prices: PricePoint[] };

        if (assetType === 'stock') {
          [quoteData, historyData] = await Promise.all([
            getStockPrice(assetSymbol),
            getStockHistory(assetSymbol),
          ]);
        } else {
          [quoteData, historyData] = await Promise.all([
            getCryptoPrice(assetSymbol),
            getCryptoHistory(assetSymbol, '90d'),
          ]);
        }

        if (cancelled) return;

        setQuote(quoteData);
        setPrices(historyData.prices);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load asset data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchAssetData();
    return () => {
      cancelled = true;
    };
  }, [assetSymbol, assetType]);

  // ── Missing params ────────────────────────────────────────────────

  if (!assetSymbol || !assetType) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <p className="text-muted">Invalid asset URL</p>
        <button
          onClick={() => navigate('/markets')}
          className="mt-4 px-4 py-2 text-sm rounded-lg bg-surface border border-border
                     text-text hover:bg-surface-alt transition-colors"
        >
          Back to Markets
        </button>
      </div>
    );
  }

  // ── Loading ───────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto animate-pulse">
        <div className="h-6 w-32 bg-surface-alt/50 rounded mb-6" />
        <div className="h-8 w-48 bg-surface-alt/50 rounded mb-2" />
        <div className="h-5 w-64 bg-surface-alt/30 rounded mb-8" />
        <div className="h-[300px] bg-surface/50 rounded-xl border border-border" />
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────

  if (error || !quote) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <p className="text-red text-sm mb-2">Unable to load data for {assetSymbol}</p>
        <p className="text-muted text-xs mb-6">{error}</p>
        <button
          onClick={() => navigate('/markets')}
          className="px-4 py-2 text-sm rounded-lg bg-surface border border-border
                     text-text hover:bg-surface-alt transition-colors"
        >
          Back to Markets
        </button>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────

  const isPositive = quote.change_24h >= 0;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/markets')}
        className="flex items-center gap-1.5 text-sm text-muted hover:text-text
                   transition-colors mb-6 group"
      >
        <svg
          className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back to Markets
      </button>

      {/* ── Asset Header ─────────────────────────────────────── */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold text-text">
            {quote.symbol.toUpperCase()}
          </h1>
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              assetType === 'stock' ? 'bg-green' : 'bg-blue'
            }`}
          />
          <span className="text-xs uppercase tracking-widest text-muted font-medium">
            {assetType}
          </span>
        </div>
        <p className="text-muted">{quote.name}</p>
      </div>



      {/* ── Trade Toolbar ──────────────────────────────────────── */}
      <div className="mb-4">
        <TradePanel
          symbol={assetSymbol}
          marketType={assetType as 'stock' | 'crypto'}
          currentPrice={quote.price}
        />
      </div>

      {/* ── Chart Section ────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-surface-alt p-6 mb-6">
        <AssetChart prices={prices} height={350} />
      </div>

      {/* ── Stats Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Current Price"
          value={formatUSD(quote.price)}
        />
        <StatCard
          label="24h Change"
          value={`${isPositive ? '+' : ''}${quote.change_24h.toFixed(2)}%`}
          valueColor={isPositive ? 'text-green' : 'text-red'}
        />
        <StatCard
          label="24h Volume"
          value={formatVolume(quote.volume_24h)}
        />
        <StatCard
          label="Last Updated"
          value={
            quote.last_updated
              ? new Date(quote.last_updated).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—'
          }
        />
      </div>

      {/* ── Fundamentals Widget (stocks only) ───────────────── */}
      {assetType === 'stock' && (
        <div className="mb-6">
          <FundamentalsWidget symbol={assetSymbol} />
        </div>
      )}

      {/* ── Technical Indicators + Trading Bot (stocks only) ─── */}
      {assetType === 'stock' && (
        <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
          <TechnicalIndicatorsPanel symbol={assetSymbol} />
          <TradingBotPanel />
        </div>
      )}
    </div>
  );
}

export default AssetDetailPage;