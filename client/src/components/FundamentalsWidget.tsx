/**
 * FundamentalsWidget — Display fundamental stock data
 * Shows PE ratio, EPS, market cap, dividend, etc.
 */

import { useEffect, useState } from 'react';
import type { Fundamentals } from '../services/fundamentalsService';
import { getFundamentals } from '../services/fundamentalsService';

interface FundamentalsWidgetProps {
  symbol: string;
}

function FundamentalRow({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
      <span className="text-xs uppercase tracking-widest text-muted font-medium">
        {label}
      </span>
      <span className="text-sm font-semibold text-text">
        {value ?? '—'}
      </span>
    </div>
  );
}

export function FundamentalsWidget({ symbol }: FundamentalsWidgetProps) {
  const [fundamentals, setFundamentals] = useState<Fundamentals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      const data = await getFundamentals(symbol);

      if (!data) {
        setError('Unable to load fundamentals');
      } else {
        setFundamentals(data);
      }

      setLoading(false);
    };

    fetchData();
  }, [symbol]);

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-surface-alt p-4 animate-pulse">
        <div className="h-4 bg-surface/50 rounded w-20 mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-surface/50 rounded" />
          <div className="h-3 bg-surface/50 rounded" />
          <div className="h-3 bg-surface/50 rounded" />
        </div>
      </div>
    );
  }

  if (error || !fundamentals) {
    return (
      <div className="rounded-xl border border-border bg-surface-alt p-4 text-center">
        <p className="text-xs text-muted">{error || 'No fundamentals available'}</p>
      </div>
    );
  }

  const fiftyTwoWeekRange =
    fundamentals.fiftyTwoWeekRange?.low && fundamentals.fiftyTwoWeekRange?.high
      ? `$${fundamentals.fiftyTwoWeekRange.low.toFixed(2)} - $${fundamentals.fiftyTwoWeekRange.high.toFixed(2)}`
      : null;

  return (
    <div className="rounded-xl border border-border bg-surface-alt p-4">
      <h3 className="text-xs uppercase tracking-widest text-muted font-bold mb-3">
        📊 Fundamentals
      </h3>

      <div className="space-y-0">
        <FundamentalRow label="Market Cap" value={fundamentals.marketCap} />
        <FundamentalRow
          label="PE Ratio (TTM)"
          value={
            fundamentals.peRatio
              ? fundamentals.peRatio.toFixed(2)
              : null
          }
        />
        <FundamentalRow
          label="EPS (TTM)"
          value={
            fundamentals.eps
              ? `$${fundamentals.eps.toFixed(2)}`
              : null
          }
        />
        <FundamentalRow
          label="52W Range"
          value={fiftyTwoWeekRange}
        />
        <FundamentalRow
          label="Dividend Yield"
          value={
            fundamentals.dividendYield
              ? `${fundamentals.dividendYield.toFixed(2)}%`
              : null
          }
        />
        <FundamentalRow
          label="Beta (5Y)"
          value={
            fundamentals.beta
              ? fundamentals.beta.toFixed(2)
              : null
          }
        />
        <FundamentalRow
          label="Earnings Date"
          value={
            fundamentals.earningsDate
              ? new Date(fundamentals.earningsDate).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : null
          }
        />
        <FundamentalRow
          label="1Y Target Est"
          value={
            fundamentals.targetMeanPrice
              ? `$${fundamentals.targetMeanPrice.toFixed(2)}`
              : null
          }
        />
      </div>
    </div>
  );
}
