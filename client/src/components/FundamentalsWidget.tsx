/**
 * FundamentalsWidget — Display fundamental stock data
 * 2-column grid layout similar to Yahoo Finance
 */

import { useEffect, useState } from 'react';
import type { Fundamentals } from '../services/fundamentalsService';
import { getFundamentals } from '../services/fundamentalsService';

interface FundamentalsWidgetProps {
  symbol: string;
  assetType?: 'stock' | 'crypto';
}

function FundamentalItem({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-muted font-medium mb-1">
        {label}
      </p>
      <p className="text-sm font-semibold text-text">
        {value ?? '—'}
      </p>
    </div>
  );
}

export function FundamentalsWidget({ symbol, assetType = 'stock' }: FundamentalsWidgetProps) {
  const [fundamentals, setFundamentals] = useState<Fundamentals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      const data = await getFundamentals(symbol, assetType);

      if (!data) {
        setError('Unable to load fundamentals');
      } else {
        setFundamentals(data);
      }

      setLoading(false);
    };

    fetchData();
  }, [symbol, assetType]);

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-surface-alt p-6 animate-pulse">
        <div className="h-4 bg-surface/50 rounded w-32 mb-6" />
        <div className="grid grid-cols-3 gap-x-6 gap-y-6">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-surface/50 rounded w-24" />
              <div className="h-4 bg-surface/50 rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !fundamentals) {
    return (
      <div className="rounded-xl border border-border bg-surface-alt p-6 text-center">
        <p className="text-xs text-muted">{error || 'No fundamentals available'}</p>
      </div>
    );
  }

  const fiftyTwoWeekRange =
    fundamentals.fiftyTwoWeekRange?.low && fundamentals.fiftyTwoWeekRange?.high
      ? `$${fundamentals.fiftyTwoWeekRange.low.toFixed(2)} - $${fundamentals.fiftyTwoWeekRange.high.toFixed(2)}`
      : null;

  return (
    <div className="rounded-xl border border-border bg-surface-alt p-6">
      <h3 className="text-xs uppercase tracking-widest text-muted font-bold mb-6">
        {assetType === 'crypto' ? 'Crypto Market Data' : 'Fundamentals'}
      </h3>

      <div className="grid grid-cols-3 gap-x-6 gap-y-6">
        {assetType === 'stock' ? (
          <>
            <FundamentalItem label="Market Cap" value={fundamentals.marketCap} />
            <FundamentalItem
              label="PE Ratio (TTM)"
              value={fundamentals.peRatio ? fundamentals.peRatio.toFixed(2) : null}
            />
            <FundamentalItem
              label="Forward PE"
              value={fundamentals.forwardPE ? fundamentals.forwardPE.toFixed(2) : null}
            />
            <FundamentalItem
              label="EPS (TTM)"
              value={fundamentals.eps ? `$${fundamentals.eps.toFixed(2)}` : null}
            />
            <FundamentalItem
              label="Price to Book"
              value={fundamentals.priceToBook ? fundamentals.priceToBook.toFixed(2) : null}
            />
            <FundamentalItem
              label="Book Value"
              value={fundamentals.bookValue ? `$${fundamentals.bookValue.toFixed(2)}` : null}
            />
            <FundamentalItem label="52W Range" value={fiftyTwoWeekRange} />
            <FundamentalItem
              label="52W Change %"
              value={
                fundamentals.fiftyTwoWeekChangePercent
                  ? `${fundamentals.fiftyTwoWeekChangePercent.toFixed(2)}%`
                  : null
              }
            />
            <FundamentalItem
              label="Dividend Yield"
              value={
                fundamentals.dividendYield
                  ? `${fundamentals.dividendYield.toFixed(2)}%`
                  : null
              }
            />
            <FundamentalItem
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
            <FundamentalItem
              label="Shares Outstanding"
              value={fundamentals.sharesOutstanding}
            />
            <FundamentalItem
              label="Avg Volume (3M)"
              value={fundamentals.averageDailyVolume3Month}
            />
            <FundamentalItem
              label="Analyst Rating"
              value={fundamentals.averageAnalystRating ? fundamentals.averageAnalystRating.toFixed(2) : null}
            />
          </>
        ) : (
          <>
            {fundamentals.marketCap && <FundamentalItem label="Market Cap" value={fundamentals.marketCap} />}
            {fundamentals.marketCapRank && (
              <FundamentalItem label="Market Cap Rank" value={`#${fundamentals.marketCapRank}`} />
            )}
            {fundamentals.volume24h && <FundamentalItem label="24h Volume" value={fundamentals.volume24h} />}
            {fundamentals.athUsd && <FundamentalItem label="ATH" value={fundamentals.athUsd} />}
            {fundamentals.atlUsd && <FundamentalItem label="ATL" value={fundamentals.atlUsd} />}
            {fundamentals.circulatingSupply && (
              <FundamentalItem
                label="Circulating Supply"
                value={fundamentals.circulatingSupply.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              />
            )}
            {fundamentals.totalSupply && (
              <FundamentalItem
                label="Total Supply"
                value={fundamentals.totalSupply.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              />
            )}
            {fundamentals.maxSupply && (
              <FundamentalItem
                label="Max Supply"
                value={fundamentals.maxSupply.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              />
            )}
            {fundamentals.priceChangePercent24h !== undefined && fundamentals.priceChangePercent24h !== null && (
              <FundamentalItem
                label="24h Change %"
                value={`${fundamentals.priceChangePercent24h > 0 ? '+' : ''}${fundamentals.priceChangePercent24h.toFixed(2)}%`}
              />
            )}
            {fundamentals.priceChangePercent7d !== undefined && fundamentals.priceChangePercent7d !== null && (
              <FundamentalItem
                label="7d Change %"
                value={`${fundamentals.priceChangePercent7d > 0 ? '+' : ''}${fundamentals.priceChangePercent7d.toFixed(2)}%`}
              />
            )}
            {fundamentals.priceChangePercent30d !== undefined && fundamentals.priceChangePercent30d !== null && (
              <FundamentalItem
                label="30d Change %"
                value={`${fundamentals.priceChangePercent30d > 0 ? '+' : ''}${fundamentals.priceChangePercent30d.toFixed(2)}%`}
              />
            )}
            {fundamentals.communityScore && (
              <FundamentalItem label="Community Score" value={fundamentals.communityScore.toFixed(2)} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
