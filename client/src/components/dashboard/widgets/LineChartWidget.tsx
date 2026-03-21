/**
 * LineChartWidget — Dashboard widget that renders an AssetChart inside a grid cell.
 *
 * Fetches historical price data for a given symbol and delegates all chart
 * rendering to the existing AssetChart component.
 *
 * **Expected config keys:**
 *   - `symbol`     (string)              — Ticker symbol, e.g. 'SPY', 'AAPL', 'bitcoin'
 *   - `marketType` ('stock' | 'crypto')  — Determines which service endpoint to call
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import AssetChart from '../../AssetChart';
import type { TimeframeLabel } from '../../AssetChart';
import { CHART_TIMEFRAMES } from '../../AssetChart';
import {
  getCryptoMarkets,
  getStockHistory,
  getStockMarkets,
  getCryptoHistory,
} from '../../../services/marketService';
import type { PricePoint, StockQuote } from '../../../services/marketService';
import { getPortfolioHoldings, type Holding } from '../../../services/portfolioService';

// ── Props ───────────────────────────────────────────────────────────

interface LineChartWidgetProps {
  config: Record<string, unknown>;
}

const CRYPTO_RANGE_BY_TIMEFRAME: Record<TimeframeLabel, '7d' | '30d' | '90d' | '1y'> = {
  '1W': '7d',
  '1M': '30d',
  '3M': '90d',
  '1Y': '1y',
  'ALL': '1y',
};

const OVERLAY_COLORS = ['#60A5FA', '#F59E0B', '#A78BFA', '#34D399'];

interface OverlayAsset {
  symbol: string;
  label: string;
  marketType: 'stock' | 'crypto';
}

interface OverlaySeries {
  id: string;
  label: string;
  prices: PricePoint[];
  color: string;
}

// ── Component ───────────────────────────────────────────────────────

function LineChartWidget({ config }: LineChartWidgetProps) {
  const symbol = (config.symbol as string) ?? 'SPY';
  const marketType = (config.marketType as 'stock' | 'crypto') ?? 'stock';
  const initialTimeframe = (config.timeframe as TimeframeLabel) ?? '3M';
  const initialOverlays = useMemo<OverlayAsset[]>(
    () =>
      Array.isArray(config.overlays)
        ? (config.overlays as OverlayAsset[])
        : [],
    [config.overlays]
  );

  const [prices, setPrices] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<TimeframeLabel>(initialTimeframe);
  const [overlays, setOverlays] = useState<OverlayAsset[]>(initialOverlays);
  const [overlaySeries, setOverlaySeries] = useState<OverlaySeries[]>([]);
  const [showOverlayPicker, setShowOverlayPicker] = useState(false);
  const [overlaySearch, setOverlaySearch] = useState('');
  const [overlayResults, setOverlayResults] = useState<StockQuote[]>([]);
  const [overlaySearchLoading, setOverlaySearchLoading] = useState(false);
  const [overlaySearchError, setOverlaySearchError] = useState<string | null>(null);
  const [holding, setHolding] = useState<Holding | null>(null);

  // Track the outer div so we can derive a chart height that fills the cell
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartHeight, setChartHeight] = useState(0);

  // ── Fetch price history ─────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const res =
          marketType === 'crypto'
            ? await getCryptoHistory(symbol, CRYPTO_RANGE_BY_TIMEFRAME[timeframe])
            : await getStockHistory(symbol);

        if (!cancelled) {
          setPrices(res.prices);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [marketType, symbol, timeframe]);

  useEffect(() => {
    let cancelled = false;

    async function fetchOverlayData() {
      if (overlays.length === 0) {
        setOverlaySeries([]);
        return;
      }

      try {
        const results = await Promise.all(
          overlays.map(async (overlay, index) => {
            const response =
              overlay.marketType === 'crypto'
                ? await getCryptoHistory(overlay.symbol, CRYPTO_RANGE_BY_TIMEFRAME[timeframe])
                : await getStockHistory(overlay.symbol);

            return {
              id: overlay.symbol,
              label: overlay.label,
              prices: response.prices,
              color: OVERLAY_COLORS[index % OVERLAY_COLORS.length],
            };
          })
        );

        if (!cancelled) {
          setOverlaySeries(results);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load comparison data');
          setOverlaySeries([]);
        }
      }
    }

    fetchOverlayData();
    return () => {
      cancelled = true;
    };
  }, [overlays, timeframe]);

  useEffect(() => {
    if (!showOverlayPicker) return;

    const timeout = setTimeout(async () => {
      try {
        setOverlaySearchLoading(true);
        setOverlaySearchError(null);

        const result =
          marketType === 'stock'
            ? await getStockMarkets(overlaySearch || undefined)
            : await getCryptoMarkets(1, 10, overlaySearch || undefined);

        setOverlayResults(
          result.markets.filter((asset) => {
            const assetSymbol =
              marketType === 'crypto'
                ? (asset.id ?? asset.symbol.toLowerCase())
                : asset.symbol;

            return assetSymbol !== symbol && !overlays.some((overlay) => overlay.symbol === assetSymbol);
          })
        );
      } catch (err) {
        setOverlaySearchError(err instanceof Error ? err.message : 'Search failed');
        setOverlayResults([]);
      } finally {
        setOverlaySearchLoading(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [marketType, overlaySearch, overlays, showOverlayPicker, symbol]);

  useEffect(() => {
    let cancelled = false;

    async function fetchHolding() {
      try {
        const holdings = await getPortfolioHoldings();
        const activeSymbol = marketType === 'crypto'
          ? symbol.toLowerCase()
          : symbol.toUpperCase();

        const matchingHolding = holdings.find((entry: Holding) => {
          const holdingSymbol = entry.market_type === 'crypto'
            ? entry.symbol.toLowerCase()
            : entry.symbol.toUpperCase();

          return entry.market_type === marketType && holdingSymbol === activeSymbol;
        });

        if (!cancelled) {
          setHolding(matchingHolding ?? null);
        }
      } catch {
        if (!cancelled) {
          setHolding(null);
        }
      }
    }

    const refreshHolding = () => {
      fetchHolding();
    };

    fetchHolding();
    window.addEventListener('stockrush:trade-executed', refreshHolding as EventListener);
    window.addEventListener('storage', refreshHolding);

    return () => {
      cancelled = true;
      window.removeEventListener('stockrush:trade-executed', refreshHolding as EventListener);
      window.removeEventListener('storage', refreshHolding);
    };
  }, [marketType, symbol]);

  const position = useMemo(() => {
    if (!holding || prices.length === 0) return null;

    const quantity = Number(holding.quantity);
    const avgBuyPrice = Number(holding.avg_buy_price);
    const currentPrice = prices[prices.length - 1]?.price ?? 0;

    if (!Number.isFinite(quantity) || !Number.isFinite(avgBuyPrice) || !Number.isFinite(currentPrice)) {
      return null;
    }

    const marketValue = quantity * currentPrice;
    const costBasis = quantity * avgBuyPrice;
    const unrealizedPnL = marketValue - costBasis;

    return {
      quantity,
      avgBuyPrice,
      marketValue,
      unrealizedPnL,
      unrealizedPnLPercent: costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0,
    };
  }, [holding, prices]);

  const formatPositionCurrency = (amount: number) =>
    amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: amount >= 1 ? 2 : 4,
      maximumFractionDigits: amount >= 1 ? 2 : 6,
    });

  const handleAddOverlay = (asset: StockQuote) => {
    const overlaySymbol =
      marketType === 'crypto'
        ? (asset.id ?? asset.symbol.toLowerCase())
        : asset.symbol;

    setOverlays((current) => [
      ...current,
      {
        symbol: overlaySymbol,
        label: asset.symbol.toUpperCase(),
        marketType,
      },
    ]);
    setOverlaySearch('');
    setShowOverlayPicker(false);
  };

  const handleRemoveOverlay = (overlaySymbol: string) => {
    setOverlays((current) => current.filter((overlay) => overlay.symbol !== overlaySymbol));
  };

  // ── Measure container to keep chart fluid ───────────────────────

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(([entry]) => {
      setChartHeight(entry.contentRect.height);
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [loading]);

  // ── Render states ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-5 w-5 border-2 border-muted border-t-blue rounded-full animate-spin" />
          <span className="text-xs text-muted">Loading {symbol.toUpperCase()}…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-xs text-red-400 mb-1">Failed to load {symbol.toUpperCase()}</p>
          <p className="text-[10px] text-muted">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-3 pt-2 pb-1 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-text tracking-wide">
            {symbol.toUpperCase()}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOverlayPicker((current) => !current)}
              className="rounded-md bg-surface-alt px-2 py-1 text-[10px] font-semibold text-muted transition-colors hover:text-text"
            >
              Compare +
            </button>
            <span className="text-[10px] text-muted uppercase">{marketType}</span>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-5 gap-1">
          {CHART_TIMEFRAMES.map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setTimeframe(option.label)}
              className={`rounded-md px-1 py-1 text-[10px] font-semibold transition-colors ${
                timeframe === option.label
                  ? 'bg-blue/15 text-blue'
                  : 'bg-surface-alt text-muted hover:text-text'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        {overlays.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {overlays.map((overlay, index) => (
              <button
                key={overlay.symbol}
                type="button"
                onClick={() => handleRemoveOverlay(overlay.symbol)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-text"
                style={{ backgroundColor: `${OVERLAY_COLORS[index % OVERLAY_COLORS.length]}22` }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: OVERLAY_COLORS[index % OVERLAY_COLORS.length] }}
                />
                {overlay.label}
                <span className="text-muted">x</span>
              </button>
            ))}
          </div>
        )}
        {showOverlayPicker && (
          <div className="mt-2 rounded-lg border border-border bg-surface-alt/80 p-2">
            <input
              type="text"
              value={overlaySearch}
              onChange={(event) => setOverlaySearch(event.target.value)}
              placeholder={`Compare with another ${marketType}...`}
              className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs text-text placeholder-muted focus:outline-none focus:border-blue"
            />
            <div className="mt-2 max-h-28 overflow-y-auto rounded-md bg-surface">
              {overlaySearchLoading ? (
                <div className="px-2 py-2 text-[10px] text-muted">Searching...</div>
              ) : overlaySearchError ? (
                <div className="px-2 py-2 text-[10px] text-red-400">{overlaySearchError}</div>
              ) : overlayResults.length === 0 ? (
                <div className="px-2 py-2 text-[10px] text-muted">No matching assets</div>
              ) : (
                overlayResults.slice(0, 5).map((asset) => {
                  const overlaySymbol =
                    marketType === 'crypto'
                      ? (asset.id ?? asset.symbol.toLowerCase())
                      : asset.symbol;

                  return (
                    <button
                      key={overlaySymbol}
                      type="button"
                      onClick={() => handleAddOverlay(asset)}
                      className="flex w-full items-center justify-between px-2 py-1.5 text-left text-xs text-text transition-colors hover:bg-surface-alt"
                    >
                      <span className="font-semibold">{asset.symbol.toUpperCase()}</span>
                      <span className="ml-2 truncate text-[10px] text-muted">{asset.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
        {position && (
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <div className="rounded-lg bg-surface-alt px-2 py-1.5">
              <div className="text-[9px] uppercase tracking-wide text-muted">Owned</div>
              <div className="text-xs font-semibold text-text">
                {position.quantity < 0.01 ? position.quantity.toFixed(6) : position.quantity.toFixed(4)} {symbol.toUpperCase()}
              </div>
            </div>
            <div className="rounded-lg bg-surface-alt px-2 py-1.5">
              <div className="text-[9px] uppercase tracking-wide text-muted">Position Value</div>
              <div className="text-xs font-semibold text-text">{formatPositionCurrency(position.marketValue)}</div>
            </div>
            <div className="rounded-lg bg-surface-alt px-2 py-1.5">
              <div className="text-[9px] uppercase tracking-wide text-muted">Avg Cost</div>
              <div className="text-xs font-semibold text-text">{formatPositionCurrency(position.avgBuyPrice)}</div>
            </div>
            <div className="rounded-lg bg-surface-alt px-2 py-1.5">
              <div className="text-[9px] uppercase tracking-wide text-muted">Unrealized P&amp;L</div>
              <div className={`text-xs font-semibold ${position.unrealizedPnL >= 0 ? 'text-green' : 'text-red'}`}>
                {position.unrealizedPnL >= 0 ? '+' : ''}
                {formatPositionCurrency(position.unrealizedPnL)} ({position.unrealizedPnLPercent.toFixed(2)}%)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Chart — fills remaining space */}
      <div ref={containerRef} className="flex-1 min-h-0 px-1">
        {chartHeight > 0 && (
          <AssetChart
            prices={prices}
            overlaySeries={overlaySeries}
            height={chartHeight}
            compact
            timeframe={timeframe}
            hideTimeframeControls
          />
        )}
      </div>
    </div>
  );
}

export default LineChartWidget;
