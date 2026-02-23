/**
 * SPChart — S&P 500 Interactive Line Chart
 *
 * Displays an interactive line chart of S&P 500 (SPY ETF) historical prices
 * using TradingView's Lightweight Charts library. Features:
 *
 *   1. Line chart rendered with real market data from our backend
 *   2. Timeframe selector buttons (1W, 1M, 3M, ALL)
 *   3. Crosshair hover — shows price and date at any point on the chart
 *   4. Investment return calculator — shows what $100,000 would be worth
 *      if invested at the hovered (or earliest visible) date
 *
 * Data Flow:
 *   SPChart → marketService.ts → GET /api/v1/markets/SPY/* →
 *     backend marketService.js → Redis cache → alphaVantageAdapter.js →
 *       Alpha Vantage API (TIME_SERIES_DAILY)
 *
 * Used on the Login and Register pages to engage visitors before sign-up.
 */

import { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, LineSeries, ColorType } from 'lightweight-charts';
import type { IChartApi, Time } from 'lightweight-charts';
import { getStockHistory, getStockPrice } from '../services/marketService';
import type { StockQuote } from '../services/marketService';

// ── Constants ───────────────────────────────────────────────────────

/** Every new StockRush user receives this amount in virtual currency */
const STARTING_BALANCE = 100_000;

/** SPY ETF tracks the S&P 500 index — available on Alpha Vantage */
const SP500_SYMBOL = 'SPY';

/**
 * Timeframe options displayed as buttons below the chart.
 * `days` = number of trading days to keep from the end of the data.
 * With Alpha Vantage "compact" output we get ~100 trading days (~5 months).
 */
const TIMEFRAMES = [
  { label: '1W', days: 5 },
  { label: '1M', days: 22 },
  { label: '3M', days: 66 },
  { label: 'ALL', days: Infinity },
] as const;

type TimeframeLabel = (typeof TIMEFRAMES)[number]['label'];

// ── Chart Data Format ───────────────────────────────────────────────

/**
 * Lightweight Charts expects data as { time, value } objects.
 * `time` is a 'YYYY-MM-DD' string (business day format).
 */
interface ChartDataPoint {
  time: string;
  value: number;
}

// ── Helpers ─────────────────────────────────────────────────────────

/** Format a number as USD currency: $1,234.56 */
function formatUSD(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Format a 'YYYY-MM-DD' string as a readable date: "Feb 20, 2026" */
function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Convert a Lightweight Charts `Time` value back to a 'YYYY-MM-DD' string.
 *
 * The chart may return time as:
 *   - string:      '2026-02-20'  (pass-through)
 *   - number:      UTC timestamp in seconds
 *   - BusinessDay: { year: 2026, month: 2, day: 20 }
 */
function chartTimeToString(time: Time): string {
  if (typeof time === 'string') return time;
  if (typeof time === 'number') {
    return new Date(time * 1000).toISOString().split('T')[0];
  }
  // BusinessDay object
  const bd = time as { year: number; month: number; day: number };
  return `${bd.year}-${String(bd.month).padStart(2, '0')}-${String(bd.day).padStart(2, '0')}`;
}

// ── Component ───────────────────────────────────────────────────────

function SPChart() {
  // ── Refs ────────────────────────────────────────
  // DOM element where the chart is mounted
  const chartContainerRef = useRef<HTMLDivElement>(null);
  // Chart instance ref — needed for cleanup on unmount / re-render
  const chartRef = useRef<IChartApi | null>(null);

  // ── Data State ─────────────────────────────────
  // Full dataset (~100 trading days) fetched once on mount
  const [allData, setAllData] = useState<ChartDataPoint[]>([]);
  // Latest quote (current price + daily change)
  const [currentQuote, setCurrentQuote] = useState<StockQuote | null>(null);
  // Which timeframe button is active
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeLabel>('3M');

  // ── Hover State ────────────────────────────────
  // Updated in real time as the user moves their cursor over the chart.
  // When null, the UI falls back to default values (latest price, period start).
  const [hoverPrice, setHoverPrice] = useState<number | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  // ── Loading / Error ────────────────────────────
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ────────────────────────────────────────────────────────────────────
  // STEP 1 — Fetch S&P 500 data on component mount
  // ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Guard against setting state after unmount (React strict mode double-mount)
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        // Fire both requests in parallel — they hit different endpoints
        const [historyRes, quoteRes] = await Promise.all([
          getStockHistory(SP500_SYMBOL),
          getStockPrice(SP500_SYMBOL),
        ]);

        if (cancelled) return;

        // Transform backend format → Lightweight Charts format
        //   Backend:  { timestamp: "2026-02-20T00:00:00.000Z", price: 503.42 }
        //   Chart:    { time: "2026-02-20", value: 503.42 }
        const chartData: ChartDataPoint[] = historyRes.prices.map((point) => ({
          time: point.timestamp.split('T')[0],
          value: point.price,
        }));

        setAllData(chartData);
        setCurrentQuote(quoteRes);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load market data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  // ────────────────────────────────────────────────────────────────────
  // STEP 2 — Slice data to the selected timeframe
  // ────────────────────────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    const tf = TIMEFRAMES.find((t) => t.label === selectedTimeframe);
    if (!tf || tf.days === Infinity) return allData;
    // Take the last N trading days
    return allData.slice(-tf.days);
  }, [allData, selectedTimeframe]);

  // ────────────────────────────────────────────────────────────────────
  // STEP 3 — Create (or recreate) the Lightweight Chart
  // ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || filteredData.length === 0) return;

    // Tear down previous chart instance (happens on timeframe change)
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    // Build a lookup map: date string → price
    // Used by the crosshair handler to find the price at a hovered date.
    // This is more robust than accessing param.seriesData across LW Chart versions.
    const priceByDate = new Map(filteredData.map((d) => [d.time, d.value]));

    // Determine trend direction to pick green (up) or red (down)
    const startPrice = filteredData[0].value;
    const endPrice = filteredData[filteredData.length - 1].value;
    const isPositive = endPrice >= startPrice;
    const lineColor = isPositive ? '#22c55e' : '#ef4444'; // Tailwind green-500 / red-500

    // ── Create the chart ──────────────────────────
    const chart = createChart(container, {
      width: container.clientWidth,
      height: 200,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af', // gray-400
        fontSize: 11,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: '#1f2937' }, // gray-800
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      crosshair: {
        vertLine: { labelVisible: false },
        horzLine: { labelVisible: true },
      },
      handleScroll: false,
      handleScale: false,
    });

    // ── Add the line series ───────────────────────
    const lineSeries = chart.addSeries(LineSeries, {
      color: lineColor,
      lineWidth: 2,
      crosshairMarkerVisible: true,
      crosshairMarkerRadius: 4,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Cast the time field to the expected Time type (string dates are accepted at runtime)
    lineSeries.setData(
      filteredData.map((d) => ({ time: d.time as Time, value: d.value }))
    );

    // Fit the chart so all data is visible
    chart.timeScale().fitContent();

    // ── STEP 4 — Crosshair hover handler ──────────
    // When the user moves their mouse over the chart, update hover state
    // so the investment calculator and price display react in real time.
    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        // Cursor left the chart area → reset to defaults
        setHoverPrice(null);
        setHoverDate(null);
        return;
      }

      // Convert the chart's Time value to a 'YYYY-MM-DD' string
      const timeStr = chartTimeToString(param.time);
      const price = priceByDate.get(timeStr);

      if (price !== undefined) {
        setHoverPrice(price);
        setHoverDate(timeStr);
      }
    });

    // Store ref for cleanup
    chartRef.current = chart;

    // ── Handle window resize ──────────────────────
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };
    window.addEventListener('resize', handleResize);

    // ── Cleanup ───────────────────────────────────
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [filteredData]);

  // ────────────────────────────────────────────────────────────────────
  // STEP 5 — Calculate hypothetical investment return
  // ────────────────────────────────────────────────────────────────────
  const investmentCalc = useMemo(() => {
    if (filteredData.length === 0 || !currentQuote) return null;

    // Entry point: hovered date's price, or the first visible date's price
    const entryPrice = hoverPrice ?? filteredData[0].value;
    const entryDate = hoverDate ?? filteredData[0].time;
    const currentPriceVal = currentQuote.price;

    // How many shares could $100,000 buy at the entry price?
    const shares = STARTING_BALANCE / entryPrice;

    // What would those shares be worth at today's price?
    const currentValue = shares * currentPriceVal;
    const profit = currentValue - STARTING_BALANCE;
    const returnPct = (profit / STARTING_BALANCE) * 100;

    return {
      entryDate,
      currentValue,
      profit,
      returnPct,
      isPositive: profit >= 0,
    };
  }, [filteredData, currentQuote, hoverPrice, hoverDate]);

  // ── Period return for header (full visible range) ──
  const periodReturn = useMemo(() => {
    if (filteredData.length < 2) return null;

    const start = filteredData[0].value;
    const end = filteredData[filteredData.length - 1].value;
    const changePct = ((end - start) / start) * 100;

    return { changePct, isPositive: end >= start };
  }, [filteredData]);

  // ── Display values (hover overrides defaults) ──
  const displayPrice = hoverPrice ?? currentQuote?.price ?? 0;
  const displayDate = hoverDate ? formatDate(hoverDate) : 'Latest';

  // ────────────────────────────────────────────────────────────────────
  // RENDER
  // ────────────────────────────────────────────────────────────────────

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
        <div className="animate-pulse text-lg">Loading S&P 500 data…</div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-red-400 text-sm mb-2">Unable to load market data</p>
        <p className="text-gray-500 text-xs">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Branding ─────────────────────────────────── */}
      <h2 className="text-3xl font-bold mb-4">
        Stock<span className="text-green-500">Rush</span>
      </h2>

      {/* ── Symbol + Price Header ────────────────────── */}
      <div className="mb-3">
        <span className="text-sm text-gray-400">S&P 500 (SPY)</span>

        <div className="flex items-baseline gap-2 mt-1">
          {/* Price updates on hover; falls back to latest quote */}
          <span className="text-2xl font-semibold text-white">
            {formatUSD(displayPrice)}
          </span>

          {/* Show period % change only when NOT hovering */}
          {periodReturn && !hoverPrice && (
            <span
              className={`text-sm font-medium ${
                periodReturn.isPositive ? 'text-green-500' : 'text-red-500'
              }`}
            >
              {periodReturn.isPositive ? '▲' : '▼'}{' '}
              {periodReturn.changePct >= 0 ? '+' : ''}
              {periodReturn.changePct.toFixed(2)}%
            </span>
          )}
        </div>

        {/* Show the hovered date when actively hovering */}
        {hoverPrice && (
          <p className="text-xs text-gray-500 mt-0.5">{displayDate}</p>
        )}
      </div>

      {/* ── Chart ────────────────────────────────────── */}
      <div ref={chartContainerRef} className="w-full" />

      {/* ── Timeframe Buttons ────────────────────────── */}
      <div className="flex gap-1 mt-3">
        {TIMEFRAMES.map((tf) => (
          <button
            key={tf.label}
            onClick={() => setSelectedTimeframe(tf.label)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              selectedTimeframe === tf.label
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-gray-200'
            }`}
          >
            {tf.label}
          </button>
        ))}
      </div>

      {/* ── Investment Return Calculator ──────────────── */}
      {investmentCalc && (
        <div className="mt-4 p-3 rounded-lg bg-gray-800/50 border border-gray-700/50">
          <p className="text-xs text-gray-400 mb-1">
            If you invested{' '}
            <span className="text-white font-medium">
              {formatUSD(STARTING_BALANCE)}
            </span>{' '}
            on {formatDate(investmentCalc.entryDate)}:
          </p>

          <div className="flex items-baseline justify-between mt-2">
            <span className="text-lg font-semibold text-white">
              {formatUSD(investmentCalc.currentValue)}
            </span>

            <span
              className={`text-sm font-medium ${
                investmentCalc.isPositive ? 'text-green-500' : 'text-red-500'
              }`}
            >
              {investmentCalc.isPositive ? '+' : ''}
              {formatUSD(investmentCalc.profit)}{' '}
              ({investmentCalc.isPositive ? '+' : ''}
              {investmentCalc.returnPct.toFixed(2)}%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default SPChart;
