import { useEffect, useState } from 'react';
import { getIndicators } from '../services/marketService';
import type { TechnicalIndicators } from '../services/marketService';

interface Props {
  symbol: string;
  assetType?: 'stock' | 'crypto';
}

type Signal = 'bullish' | 'bearish' | 'overbought' | 'oversold' | 'neutral';

function SignalBadge({ signal }: { signal: Signal }) {
  const styles: Record<Signal, string> = {
    bullish:   'bg-green/10 text-green border-green/20',
    bearish:   'bg-red/10 text-red border-red/20',
    overbought:'bg-red/10 text-red border-red/20',
    oversold:  'bg-green/10 text-green border-green/20',
    neutral:   'bg-surface-alt text-muted border-border',
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${styles[signal]}`}>
      {signal}
    </span>
  );
}

interface IndicatorRowProps {
  label: string;
  value: string;
  signal: Signal;
  subtext?: string;
}

function IndicatorRow({ label, value, signal, subtext }: IndicatorRowProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
      <div>
        <p className="text-sm font-semibold text-text">{label}</p>
        {subtext && <p className="text-[11px] text-muted mt-0.5">{subtext}</p>}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-mono text-text">{value}</span>
        <SignalBadge signal={signal} />
      </div>
    </div>
  );
}

export function TechnicalIndicatorsPanel({ symbol, assetType = 'stock' }: Props) {
  const [data, setData] = useState<TechnicalIndicators | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetch() {
      try {
        setLoading(true);
        setError(null);
        const result = await getIndicators(symbol, assetType);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load indicators');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetch();
    return () => { cancelled = true; };
  }, [symbol, assetType]);

  return (
    <div className="rounded-[28px] border border-border bg-surface p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted font-semibold">Technical Analysis</p>
          <h2 className="text-lg font-bold text-text mt-0.5">Indicators</h2>
        </div>
        <span className="text-[10px] text-muted">Cached · 60s</span>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-surface-alt" />
          ))}
        </div>
      )}

      {error && (
        <p className="text-sm text-red py-4">{error}</p>
      )}

      {data && (
        <div>
          <IndicatorRow
            label="RSI (14)"
            value={data.rsi14.value.toString()}
            signal={data.rsi14.signal}
            subtext="Relative Strength Index · >70 overbought, <30 oversold"
          />
          <IndicatorRow
            label="SMA (20)"
            value={`$${data.sma20.value.toLocaleString()}`}
            signal={data.sma20.signal}
            subtext="20-day Simple Moving Average"
          />
          <IndicatorRow
            label="MACD"
            value={`${data.macd.macd > 0 ? '+' : ''}${data.macd.macd}`}
            signal={data.macd.trend}
            subtext={`Signal: ${data.macd.signal} · Histogram: ${data.macd.histogram}`}
          />
          <IndicatorRow
            label="Bollinger Bands"
            value={`$${data.bollingerBands.lower} – $${data.bollingerBands.upper}`}
            signal={data.bollingerBands.signal}
            subtext={`Bandwidth: ${data.bollingerBands.bandwidth}% · Middle: $${data.bollingerBands.middle}`}
          />
          <p className="text-[10px] text-muted mt-3">
            Calculated at {new Date(data.calculatedAt).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
