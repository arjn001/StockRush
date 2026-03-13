import { useEffect, useState } from 'react';
import PriceCard from '../../PriceCard';
import {
  getStockPrice,
  getCryptoPrice,
} from '../../../services/marketService';
import type { StockQuote } from '../../../services/marketService';

// ── Props ───────────────────────────────────────────────────────────

interface PriceCardWidgetProps {
  config: Record<string, unknown>;
}

// ── Component ───────────────────────────────────────────────────────

function PriceCardWidget({ config }: PriceCardWidgetProps) {
  const symbol = (config.symbol as string) ?? 'SPY';
  const marketType = (config.marketType as 'stock' | 'crypto') ?? 'stock';

  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch current price ─────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const res =
          marketType === 'crypto'
            ? await getCryptoPrice(symbol)
            : await getStockPrice(symbol);

        if (!cancelled) {
          setQuote(res);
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

  // ── Render states ─────────────────────────────────────────────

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

  if (error || !quote) {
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
    <div className="w-full h-full flex items-center justify-center p-2">
      <PriceCard
        id={quote.id}
        symbol={quote.symbol}
        name={quote.name}
        price={quote.price}
        change24h={quote.change_24h}
        marketType={marketType}
      />
    </div>
  );
}

export default PriceCardWidget;
