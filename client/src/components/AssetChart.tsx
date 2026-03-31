/**
 * AssetChart — Interactive line chart for any stock or crypto asset.
 *
 * Uses TradingView's Lightweight Charts library. Supports timeframe
 * selection and crosshair hover with price display.
 *
 * Based on the SPChart component pattern but generalized for any symbol.
 */

import { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, LineSeries, ColorType } from 'lightweight-charts';
import type { IChartApi, Time } from 'lightweight-charts';
import type { PricePoint } from '../services/marketService';

// ── Props ───────────────────────────────────────────────────────────

interface AssetChartProps {
  /** Historical price data to plot */
  prices: PricePoint[];
  /** Additional price series rendered on top of the primary line */
  overlaySeries?: {
    id: string;
    label: string;
    prices: PricePoint[];
    color?: string;
  }[];
  /** Chart height in pixels */
  height?: number;
  /** Shrinks chart chrome to fit dashboard widgets */
  compact?: boolean;
  /** Externally controlled timeframe */
  timeframe?: TimeframeLabel;
  /** Called when the selected timeframe changes */
  onTimeframeChange?: (timeframe: TimeframeLabel) => void;
  /** Hides the built-in timeframe controls */
  hideTimeframeControls?: boolean;
}

// ── Timeframe Options ───────────────────────────────────────────────

export const CHART_TIMEFRAMES = [
  { label: '1W', days: 5 },
  { label: '1M', days: 22 },
  { label: '3M', days: 66 },
  { label: '1Y', days: 252 },
  { label: 'ALL', days: Infinity },
] as const;

export type TimeframeLabel = (typeof CHART_TIMEFRAMES)[number]['label'];

// ── Chart Data Format ───────────────────────────────────────────────

interface ChartDataPoint {
  time: string;
  value: number;
}

interface ChartSeriesData {
  id: string;
  label: string;
  data: ChartDataPoint[];
  color?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────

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

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function chartTimeToString(time: Time): string {
  if (typeof time === 'string') return time;
  if (typeof time === 'number') {
    return new Date(time * 1000).toISOString().split('T')[0];
  }
  const bd = time as { year: number; month: number; day: number };
  return `${bd.year}-${String(bd.month).padStart(2, '0')}-${String(bd.day).padStart(2, '0')}`;
}

function toChartData(prices: PricePoint[]): ChartDataPoint[] {
  const seen = new Set<string>();
  return prices
    .map((point) => ({
      time: point.timestamp.split('T')[0],
      value: typeof point.price === 'string' ? parseFloat(point.price) : point.price,
    }))
    .filter((point) => {
      if (seen.has(point.time)) return false;
      seen.add(point.time);
      return true;
    })
    .sort((a, b) => (a.time > b.time ? 1 : -1));
}

// ── Component ───────────────────────────────────────────────────────

function AssetChart({
  prices,
  overlaySeries = [],
  height = 300,
  compact = false,
  timeframe,
  onTimeframeChange,
  hideTimeframeControls = false,
}: AssetChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const [internalTimeframe, setInternalTimeframe] = useState<TimeframeLabel>('3M');
  const [hoverPrice, setHoverPrice] = useState<number | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const selectedTimeframe = timeframe ?? internalTimeframe;

  const handleTimeframeChange = (nextTimeframe: TimeframeLabel) => {
    if (timeframe === undefined) {
      setInternalTimeframe(nextTimeframe);
    }
    onTimeframeChange?.(nextTimeframe);
  };

  // Transform API data → chart format, deduplicate and sort by time
  const allData: ChartDataPoint[] = useMemo(() => toChartData(prices), [prices]);

  const allSeries = useMemo<ChartSeriesData[]>(
    () => [
      { id: 'primary', label: 'Primary', data: allData },
      ...overlaySeries.map((series) => ({
        id: series.id,
        label: series.label,
        color: series.color,
        data: toChartData(series.prices),
      })),
    ],
    [allData, overlaySeries]
  );

  // Slice to selected timeframe
  const filteredData = useMemo(() => {
    const tf = CHART_TIMEFRAMES.find((t) => t.label === selectedTimeframe);
    if (!tf || tf.days === Infinity) return allData;
    return allData.slice(-tf.days);
  }, [allData, selectedTimeframe]);

  const filteredSeries = useMemo(() => {
    const tf = CHART_TIMEFRAMES.find((t) => t.label === selectedTimeframe);
    return allSeries
      .map((series) => ({
        ...series,
        data: !tf || tf.days === Infinity ? series.data : series.data.slice(-tf.days),
      }))
      .filter((series) => series.data.length > 0);
  }, [allSeries, selectedTimeframe]);

  // Period return calculation
  const periodReturn = useMemo(() => {
    if (filteredData.length < 2) return null;
    const start = filteredData[0].value;
    const end = filteredData[filteredData.length - 1].value;
    const changePct = ((end - start) / start) * 100;
    return { changePct, isPositive: end >= start };
  }, [filteredData]);

  // Display values
  const displayPrice = hoverPrice ?? (filteredData.length > 0 ? filteredData[filteredData.length - 1].value : 0);
  const displayDate = hoverDate ? formatDate(hoverDate) : 'Latest';
  const compactHeaderHeight = hoverPrice ? 44 : 36;
  const compactControlsHeight = hideTimeframeControls ? 0 : 34;
  const compactVerticalGap = hideTimeframeControls ? 8 : 14;
  const chartCanvasHeight = compact
    ? Math.max(height - compactHeaderHeight - compactControlsHeight - compactVerticalGap, 120)
    : height;

  // Create / recreate the chart
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || filteredData.length === 0) return;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const priceByDate = new Map(filteredData.map((d) => [d.time, d.value]));

    const startPrice = filteredData[0].value;
    const endPrice = filteredData[filteredData.length - 1].value;
    const isPositive = endPrice >= startPrice;
    const lineColor = isPositive ? '#10B981' : '#EF4444'; // green / red

    const chart = createChart(container, {
      width: container.clientWidth,
      height: chartCanvasHeight,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#F9FAFB',
        fontSize: 11,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: '#1F2D40' },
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

    filteredSeries.forEach((series, index) => {
      const chartSeries = chart.addSeries(LineSeries, {
        color: index === 0 ? lineColor : (series.color ?? '#93C5FD'),
        lineWidth: index === 0 ? 2 : 1,
        crosshairMarkerVisible: index === 0,
        crosshairMarkerRadius: 4,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      chartSeries.setData(
        series.data.map((d) => ({ time: d.time as Time, value: d.value }))
      );
    });

    chart.timeScale().fitContent();

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHoverPrice(null);
        setHoverDate(null);
        return;
      }
      const timeStr = chartTimeToString(param.time);
      const price = priceByDate.get(timeStr);
      if (price !== undefined) {
        setHoverPrice(price);
        setHoverDate(timeStr);
      }
    });

    chartRef.current = chart;

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [chartCanvasHeight, filteredData, filteredSeries]);

  if (prices.length === 0) {
    return (
      <div className={`flex items-center justify-center text-muted ${compact ? 'h-full text-xs' : 'h-48 text-sm'}`}>
        No price history available
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Price + Change Header */}
      <div className={compact ? 'mb-2' : 'mb-3'}>
        <div className={`flex items-baseline ${compact ? 'gap-2' : 'gap-3'}`}>
          <span className={`${compact ? 'text-lg' : 'text-3xl'} font-bold text-text`}>
            {formatUSD(displayPrice)}
          </span>

          {periodReturn && !hoverPrice && (
            <span
              className={`text-sm font-medium ${
                periodReturn.isPositive ? 'text-green' : 'text-red'
              }`}
            >
              {periodReturn.isPositive ? '▲' : '▼'}{' '}
              {periodReturn.changePct >= 0 ? '+' : ''}
              {periodReturn.changePct.toFixed(2)}%
            </span>
          )}
        </div>

        {hoverPrice && (
          <p className={`${compact ? 'text-[10px]' : 'text-xs'} text-muted mt-0.5`}>{displayDate}</p>
        )}
      </div>

      {/* Chart */}
      <div ref={chartContainerRef} className="w-full" />

      {/* Timeframe Buttons */}
      {!hideTimeframeControls && (
        <div className={`flex gap-1.5 ${compact ? 'mt-2' : 'mt-3'}`}>
          {CHART_TIMEFRAMES.map((tf) => (
            <button
              key={tf.label}
              onClick={() => handleTimeframeChange(tf.label)}
              className={`flex-1 ${compact ? 'py-1.5 text-[10px]' : 'py-2 text-xs'} font-semibold rounded-lg transition-colors ${
                selectedTimeframe === tf.label
                  ? 'bg-green/20 text-green'
                  : 'bg-navy text-muted hover:bg-surface-alt hover:text-text'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default AssetChart;
