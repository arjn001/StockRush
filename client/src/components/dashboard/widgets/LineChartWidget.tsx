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

import { useEffect, useState, useRef } from 'react';
import AssetChart from '../../AssetChart';
import {
  getStockHistory,
  getCryptoHistory,
} from '../../../services/marketService';
import type { PricePoint } from '../../../services/marketService';

// ── Props ───────────────────────────────────────────────────────────

interface LineChartWidgetProps {
  config: Record<string, unknown>;
}

// ── Component ───────────────────────────────────────────────────────

function LineChartWidget({ config }: LineChartWidgetProps) {
  const symbol = (config.symbol as string) ?? 'SPY';
  const marketType = (config.marketType as 'stock' | 'crypto') ?? 'stock';

  const [prices, setPrices] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            ? await getCryptoHistory(symbol, '90d')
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
  }, [symbol, marketType]);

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
      <div className="px-3 pt-2 pb-1 flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold text-text tracking-wide">
          {symbol.toUpperCase()}
        </span>
        <span className="text-[10px] text-muted uppercase">{marketType}</span>
      </div>

      {/* Chart — fills remaining space */}
      <div ref={containerRef} className="flex-1 min-h-0 px-1">
        {chartHeight > 0 && (
          <AssetChart prices={prices} height={chartHeight} compact />
        )}
      </div>
    </div>
  );
}

export default LineChartWidget;
