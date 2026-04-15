/**
 * PriceCard — displays a single asset's price, change, and mini sparkline.
 *
 * Used on the Markets page in a responsive grid layout.
 * Clicking a card navigates to the asset detail page.
 * Heart icon allows quick add/remove from watchlist.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addToWatchlist, removeFromWatchlist, getWatchlist } from '../services/watchlistService';

interface PriceCardProps {
  id?: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  marketType: 'stock' | 'crypto';
}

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

function PriceCard({ id, symbol, name, price, change24h, marketType }: PriceCardProps) {
  const navigate = useNavigate();

  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [isLoadingHeart, setIsLoadingHeart] = useState(false);

  // Debug logging
  useEffect(() => {
    if (marketType === 'crypto') {
      console.log(`[PriceCard] ${symbol}:`, { id, symbol, marketType });
    }
  }, [id, symbol, marketType]);

  useEffect(() => {
    const checkIfInWatchlist = async () => {
      try {
        const items = await getWatchlist();
        const found = items.some((item) => item.symbol === symbol);
        setIsInWatchlist(found);
        console.log(`[PriceCard] ${symbol} in watchlist:`, found);  // ← Debug log
      } catch (err) {
        console.error(`[PriceCard] Failed to check watchlist for ${symbol}:`, err);
      }
    };
  
    checkIfInWatchlist();
  }, [symbol]);

  // Guard: If critical data is missing, don't render
  if (!symbol || !name || price === undefined || price === null || change24h === undefined) {
    return null;
  }

  const isPositive = change24h >= 0;

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.stopPropagation();

    console.log(`[Heart] Clicked for ${symbol}. Current state: ${isInWatchlist}, New state will be: ${!isInWatchlist}`);  
    
    // Update UI immediately (optimistic)
    const newState = !isInWatchlist;
    setIsInWatchlist(newState);
    setIsLoadingHeart(true);
  
    try {
      if (!newState) {
        // Removing from watchlist
        await removeFromWatchlist(symbol);
      } else {
        // Adding to watchlist
        await addToWatchlist({
          symbol,
          market_type: marketType,
        });
      }
      
      // ← NEW: Verify state after API succeeds
      const items = await getWatchlist();
      const found = items.some((item) => item.symbol === symbol);
      setIsInWatchlist(found);
      
    } catch (err) {
      // Revert on error
      setIsInWatchlist(!newState);
      console.error('Watchlist error:', err);
    } finally {
      setIsLoadingHeart(false);
    }
  };


  function handleMouseDown(e: React.MouseEvent) {
    setStartPos({ x: e.clientX, y: e.clientY });
  }

  function handleClick(e: React.MouseEvent) {
    const dx = Math.abs(e.clientX - startPos.x);
    const dy = Math.abs(e.clientY - startPos.y);
    if (dx > 5 || dy > 5) {
      e.preventDefault();
      return;
    }

    const identifier = marketType === 'crypto' ? (id ?? symbol.toLowerCase()) : symbol;
    navigate(`/markets/${marketType}/${identifier}`);
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className="w-full text-left rounded-lg border border-border bg-surface p-4
                 transition-all duration-200 cursor-pointer
                 hover:border-blue/40 hover:bg-surface-alt hover:shadow-lg hover:shadow-blue/10
                 focus-within:outline-none focus-within:ring-2 focus-within:ring-blue/30"
    >
      {/* Symbol + Name + Heart */}
      <div className="flex items-start justify-between mb-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-honeydew tracking-wide">
            {symbol.toUpperCase()}
          </h3>
          <p className="text-xs text-honeydew/50 truncate mt-0.5">{name}</p>
        </div>

        {/* Heart Icon - NOW OUTSIDE THE BUTTON */}
        <button
          onClick={handleHeartClick}
          disabled={isLoadingHeart}
          className="ml-2 p-1.5 rounded transition-all shrink-0 hover:scale-110 active:scale-95"
          title={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        >
          {isLoadingHeart ? (
            <span className="text-lg inline-block animate-pulse">⏳</span>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              className="transition-all duration-300"
            >
                <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={isInWatchlist ? 'white' : 'none'}
                stroke={isInWatchlist ? 'none' : 'white'}
                strokeWidth={isInWatchlist ? '0' : '2'}
                className="transition-all duration-300"
              />
            </svg>
          )}
        </button>
      </div>

      {/* Change badge */}
      <div className="flex flex-col items-end shrink-0 mb-3">
        <span className="text-[9px] uppercase tracking-wider text-muted mb-1">
          Daily Price Change
        </span>
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
            isPositive
              ? 'bg-green-500/15 text-green-500'
              : 'bg-red-500/15 text-red-500'
          }`}
        >
          {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}
          {change24h.toFixed(2)}%
        </span>
      </div>

      {/* Price */}
      <p className="text-xl font-bold text-text">{formatUSD(price)}</p>

      {/* Market type indicator */}
      <div className="mt-3 flex items-center gap-1.5">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            marketType === 'stock' ? 'bg-blue' : 'bg-blue'
          }`}
        />
        <span className="text-[10px] uppercase tracking-widest text-muted font-medium">
          {marketType}
        </span>
      </div>
    </div>
  );
}

export default PriceCard;