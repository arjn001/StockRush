# STOCK-61: TradingView Lightweight Charts — Research

**Researcher:** Aleena  
**Sprint:** 1  
**Hours:** 2  
**Status:** In Progress  
**Dependent Task:** STOCK-48 — Build market browsing UI with price cards and TradingView Lightweight Charts detail page

---

## 1. What Are Lightweight Charts?

TradingView Lightweight Charts is a **free, open-source** JavaScript library for rendering financial charts. It's the same technology behind TradingView's platform, used by over 100 million traders worldwide, but packaged as a small, standalone library.

**Why we chose it for StockRush:**
- Tiny bundle size (~45KB gzipped) — won't slow down our app
- Built for financial data — candlesticks, line charts, area charts, histograms out of the box
- GPU-accelerated rendering — stays smooth even with thousands of data points
- Touch-optimized — works great on mobile
- No external dependencies — just install and use
- Easy to theme — we can match our dark trading UI

---

## 2. Installation

Since our frontend uses **Vite + React + TypeScript**, installation is simple:

```bash
cd client
npm install lightweight-charts
```

That's it. No additional dependencies needed.

**Current version:** 4.x (as of Feb 2026)

---

## 3. Core Concepts

### 3.1 How It Works

The library follows this hierarchy:

```
Chart (container)
  └── Series (the actual data visualization)
        └── Data (array of price points)
```

1. You create a **chart** and attach it to an HTML element (a `<div>`)
2. You add a **series** to the chart (candlestick, line, area, etc.)
3. You feed **data** into the series

### 3.2 Chart Types We'll Use in StockRush

| Chart Type | Use Case in StockRush | Data Format |
|---|---|---|
| **Candlestick** | Market detail page — shows OHLC price action | `{ time, open, high, low, close }` |
| **Line** | Portfolio value over time | `{ time, value }` |
| **Area** | Market overview cards (mini sparklines) | `{ time, value }` |

### 3.3 Understanding OHLC Data

OHLC stands for **Open, High, Low, Close** — the four key prices for any time period:

- **Open** — price at the start of the period
- **High** — highest price during the period
- **Low** — lowest price during the period
- **Close** — price at the end of the period

A single candlestick visualizes all four values. Green candles mean the price went up (close > open), red means it went down (close < open).

This is important because our APIs (CoinGecko and Alpha Vantage) return data in this format, and Lightweight Charts expects it in a specific structure.

---

## 4. Data Formats

### Candlestick / OHLC Data
```typescript
interface CandlestickData {
  time: string | number;  // '2024-01-15' or Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
}
```

**Example:**
```typescript
const candlestickData = [
  { time: '2024-01-15', open: 150.00, high: 155.50, low: 149.00, close: 153.25 },
  { time: '2024-01-16', open: 153.25, high: 158.00, low: 152.00, close: 157.80 },
  { time: '2024-01-17', open: 157.80, high: 160.00, low: 155.50, close: 156.00 },
];
```

### Line / Area Data
```typescript
interface LineData {
  time: string | number;
  value: number;
}
```

**Example:**
```typescript
const lineData = [
  { time: '2024-01-15', value: 10250.00 },
  { time: '2024-01-16', value: 10480.50 },
  { time: '2024-01-17', value: 10320.75 },
];
```

### Important: Time Format Rules
- Data **must be sorted** from oldest to newest
- Use `'YYYY-MM-DD'` strings for daily data
- Use **Unix timestamps in seconds** (not milliseconds!) for intraday data
- CoinGecko returns timestamps in **milliseconds**, so we need to divide by 1000

---

## 5. React Integration — Building the PriceChart Component

### 5.1 Basic Pattern

The key to using Lightweight Charts in React is:
1. Use a `useRef` to hold the chart container `<div>`
2. Use `useEffect` to create the chart on mount and destroy it on unmount
3. Handle window resizing for responsiveness

### 5.2 Reusable PriceChart Component

This is the component we'll build for STOCK-48. It will live at:  
`client/src/components/PriceChart.tsx`

```tsx
import { useEffect, useRef } from 'react';
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  ColorType,
  IChartApi,
} from 'lightweight-charts';

// Props interface for our reusable chart
interface PriceChartProps {
  data: CandlestickData[] | LineData[];
  chartType?: 'candlestick' | 'line';
  height?: number;
}

interface CandlestickData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface LineData {
  time: string;
  value: number;
}

export default function PriceChart({
  data,
  chartType = 'candlestick',
  height = 400,
}: PriceChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    // Safety check — make sure the container exists
    if (!chartContainerRef.current) return;

    // Create the chart with our dark theme
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0f1729' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      width: chartContainerRef.current.clientWidth,
      height: height,
      timeScale: {
        borderColor: '#334155',
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: '#334155',
      },
      crosshair: {
        mode: 0, // Normal crosshair
      },
    });

    // Store reference for cleanup
    chartRef.current = chart;

    // Add the appropriate series type
    if (chartType === 'candlestick') {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',       // Green for price up
        downColor: '#ef4444',     // Red for price down
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });
      series.setData(data as CandlestickData[]);
    } else {
      const series = chart.addSeries(LineSeries, {
        color: '#22c55e',
        lineWidth: 2,
      });
      series.setData(data as LineData[]);
    }

    // Auto-fit the data to the visible area
    chart.timeScale().fitContent();

    // Handle window resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };
    window.addEventListener('resize', handleResize);

    // Cleanup on unmount
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [data, chartType, height]);

  return <div ref={chartContainerRef} />;
}
```

### 5.3 How to Use the Component

```tsx
// In a market detail page
import PriceChart from '../components/PriceChart';

function MarketDetailPage() {
  const [chartData, setChartData] = useState([]);
  const [timeframe, setTimeframe] = useState('1M');

  // Fetch data from our backend API
  useEffect(() => {
    fetch(`/api/v1/markets/bitcoin/history?timeframe=${timeframe}`)
      .then(res => res.json())
      .then(data => setChartData(data));
  }, [timeframe]);

  return (
    <div>
      {/* Timeframe toggle buttons */}
      <div className="flex gap-2 mb-4">
        {['1D', '1W', '1M', '3M', '1Y'].map(tf => (
          <button
            key={tf}
            onClick={() => setTimeframe(tf)}
            className={`px-3 py-1 rounded ${
              timeframe === tf
                ? 'bg-green-500 text-white'
                : 'bg-gray-800 text-gray-400'
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* The chart */}
      <PriceChart data={chartData} chartType="candlestick" height={500} />
    </div>
  );
}
```

---

## 6. Dark Theme Configuration

Our app uses a dark trading theme. Here's the complete color scheme for charts:

```typescript
const STOCKRUSH_CHART_THEME = {
  // Chart background
  layout: {
    background: { type: ColorType.Solid, color: '#0f1729' },
    textColor: '#d1d5db',
  },
  // Grid lines
  grid: {
    vertLines: { color: '#1e293b' },
    horzLines: { color: '#1e293b' },
  },
  // Candlestick colors
  upColor: '#22c55e',         // Tailwind green-500
  downColor: '#ef4444',       // Tailwind red-500
  // Scale borders
  borderColor: '#334155',     // Tailwind slate-700
};
```

These colors match our Tailwind CSS dark theme so the charts look consistent with the rest of the UI.

---

## 7. Timeframe Toggle Buttons

For the market detail page, users need to switch between timeframes (1D, 1W, 1M, 3M, 1Y). Here's how this works:

1. User clicks a timeframe button
2. We fetch new data from our API for that timeframe
3. We update the chart data via React state
4. The `useEffect` in PriceChart re-renders the chart with new data

The timeframe determines what data granularity we request:

| Button | API Request | Candle Interval |
|--------|-------------|-----------------|
| 1D | Last 24 hours | 5-minute candles |
| 1W | Last 7 days | 1-hour candles |
| 1M | Last 30 days | 4-hour candles |
| 3M | Last 90 days | Daily candles |
| 1Y | Last 365 days | Daily candles |

---

## 8. Connecting to Our API Data

### CoinGecko Data (Crypto)

CoinGecko's `/coins/{id}/ohlc` endpoint returns data as arrays:  
`[timestamp_ms, open, high, low, close]`

We need to transform this for Lightweight Charts:

```typescript
// Transform CoinGecko OHLC response to chart format
function transformCoinGeckoOHLC(apiData: number[][]): CandlestickData[] {
  return apiData.map(([timestamp, open, high, low, close]) => ({
    time: Math.floor(timestamp / 1000) as any, // Convert ms to seconds!
    open,
    high,
    low,
    close,
  }));
}
```

### Alpha Vantage Data (Stocks)

Alpha Vantage's TIME_SERIES_DAILY returns an object with date keys:

```typescript
// Transform Alpha Vantage response to chart format
function transformAlphaVantageDaily(timeSeries: Record<string, any>): CandlestickData[] {
  return Object.entries(timeSeries)
    .map(([date, values]) => ({
      time: date, // Already in 'YYYY-MM-DD' format
      open: parseFloat(values['1. open']),
      high: parseFloat(values['2. high']),
      low: parseFloat(values['3. low']),
      close: parseFloat(values['4. close']),
    }))
    .sort((a, b) => a.time.localeCompare(b.time)); // Must be sorted oldest first!
}
```

---

## 9. Common Pitfalls & Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| Chart is blank | Container div has 0 height | Set explicit height in chart options or CSS |
| "Data is not sorted" error | Data array not in chronological order | Sort by time before passing to `setData()` |
| Timestamps off by 1000x | Using milliseconds instead of seconds | Divide timestamps by 1000 |
| Chart doesn't resize | No resize listener | Add `window.addEventListener('resize', ...)` |
| Memory leak warning | Chart not removed on unmount | Call `chart.remove()` in useEffect cleanup |
| Multiple charts rendering | useEffect re-running without cleanup | Make sure cleanup function removes old chart |

---

## 10. What I Learned & Next Steps

### Key Takeaways
1. Lightweight Charts is straightforward to use in React with `useRef` + `useEffect`
2. The most important thing is getting the **data format right** — especially timestamps
3. The library handles all the complex rendering (zooming, panning, crosshair, tooltips)
4. Dark theming is just a matter of passing the right color options
5. Always clean up the chart instance on component unmount to avoid memory leaks

### How This Applies to My Tasks
- **STOCK-48** (Build market browsing UI): I'll create the `PriceChart.tsx` component based on the pattern above, integrate it into the market detail page, and add timeframe toggle buttons
- The data transformation functions will be used by whichever teammate builds the API adapter layer (Sampada's CoinGecko integration and Arjun's market data API)

### References
- [Official Docs — React Tutorial](https://tradingview.github.io/lightweight-charts/tutorials/react/simple)
- [Official Docs — Advanced React Example](https://tradingview.github.io/lightweight-charts/tutorials/react/advanced)
- [API Reference — CandlestickData Interface](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/CandlestickData)
- [CoinGecko OHLC Endpoint Docs](https://docs.coingecko.com/reference/coins-id-ohlc)
- [GitHub — lightweight-charts (13.8K stars)](https://github.com/tradingview/lightweight-charts)