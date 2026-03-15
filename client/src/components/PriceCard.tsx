/**
 * PriceCard — displays a single asset's price, change, and mini sparkline.
 *
 * Used on the Markets page in a responsive grid layout.
 * Clicking a card navigates to the asset detail page.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface PriceCardProps {
  id?: string;         // ← CoinGecko ID for crypto (e.g. 'bitcoin')
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  marketType: 'stock' | 'crypto';
}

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
  // For tiny crypto prices, show more decimals
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

function PriceCard({ id, symbol, name, price, change24h, marketType }: PriceCardProps) {
  const navigate = useNavigate();
  const isPositive = change24h >= 0;
  
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  function handleMouseDown(e: React.MouseEvent) {
    setStartPos({ x: e.clientX, y: e.clientY });
  }

  function handleClick(e: React.MouseEvent) {
    // Distinguish a drag from a click
    const dx = Math.abs(e.clientX - startPos.x);
    const dy = Math.abs(e.clientY - startPos.y);
    if (dx > 5 || dy > 5) {
      e.preventDefault();
      return;
    }

    // For crypto use the CoinGecko ID (e.g. 'bitcoin'), for stocks use symbol (e.g. 'AAPL')
    const identifier = marketType === 'crypto' ? (id ?? symbol.toLowerCase()) : symbol;
    navigate(`/markets/${marketType}/${identifier}`);
  }

  return (
    <button
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className="w-full text-left rounded-xl border border-grape-light/40 bg-grape/60
                 p-4 transition-all duration-200
                 hover:border-celadon/40 hover:bg-grape/80 hover:shadow-lg hover:shadow-celadon/5
                 focus:outline-none focus:ring-2 focus:ring-celadon/30"
    >
      {/* Symbol + Name */}
      <div className="flex items-start justify-between mb-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-honeydew tracking-wide">
            {symbol.toUpperCase()}
          </h3>
          <p className="text-xs text-honeydew/50 truncate mt-0.5">{name}</p>
        </div>

        {/* Change badge */}
        <div className="flex flex-col items-end shrink-0 ml-2">
          <span className="text-[9px] uppercase tracking-wider text-honeydew/40 mb-1">
            Daily Price Change
          </span>
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
              isPositive
                ? 'bg-celadon/15 text-celadon'
                : 'bg-peony/15 text-peony'
            }`}
          >
            {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}
            {change24h.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Price */}
      <p className="text-xl font-bold text-honeydew">{formatUSD(price)}</p>

      {/* Market type indicator */}
      <div className="mt-3 flex items-center gap-1.5">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            marketType === 'stock' ? 'bg-celadon' : 'bg-peach'
          }`}
        />
        <span className="text-[10px] uppercase tracking-widest text-honeydew/30 font-medium">
          {marketType}
        </span>
      </div>
    </button>
  );
}

export default PriceCard;