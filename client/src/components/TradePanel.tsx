/**
 * TradePanel — Inline Buy / Sell toolbar for an asset.
 *
 * Renders as a single row above the chart: [Buy] [Sell] [$___] [qty display] [Submit]
 * Dollar-amount input that auto-calculates quantity.
 * No background panel — transparent, sits inline with the page.
 */

import { useState, type FormEvent } from 'react';
import { buyAsset, sellAsset } from '../services/tradeService';
import ConfirmOrderModal from './ConfirmOrderModal';
import type { TradeSide } from '../types/trade';

interface TradePanelProps {
  symbol: string;
  marketType: 'stock' | 'crypto';
  currentPrice: number;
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

function TradePanel({ symbol, marketType, currentPrice }: TradePanelProps) {
  const [side, setSide] = useState<TradeSide>('buy');
  const [dollars, setDollars] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const parsedDollars = parseFloat(dollars);
  const isValid = !isNaN(parsedDollars) && parsedDollars > 0;
  const quantity = isValid ? parsedDollars / currentPrice : 0;

  const isBuy = side === 'buy';

  function handleSideChange(newSide: TradeSide) {
    setSide(newSide);
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValid) {
      setError('Enter a dollar amount greater than $0');
      return;
    }

    setShowModal(true);
  }

  async function handleConfirm() {
    setLoading(true);
   
    try {
      const trade = side === 'buy' ? buyAsset : sellAsset;
      const res = await trade({
        symbol,
        market_type: marketType,
        quantity,
        price: currentPrice,
      });

      // Update balance in localStorage so Navbar reflects new balance immediately
      const raw = localStorage.getItem('user');
      if (raw) {
        const user = JSON.parse(raw);
        localStorage.setItem('user', JSON.stringify({ ...user, balance: res.balance }));
        window.dispatchEvent(new Event('storage'));
      }

      window.dispatchEvent(new CustomEvent('stockrush:trade-executed'));

      setSuccess(
        `${isBuy ? 'Bought' : 'Sold'} ${res.trade.quantity} ${symbol.toUpperCase()} for ${formatUSD(res.trade.total)}`
      );
      setDollars('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Trade failed');
     } finally {
      setShowModal(false);
      setLoading(false);
    }
  }

  function handleCancel() {
    setShowModal(false);
    setLoading(false);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-wrap">
        {/* ── Buy / Sell Toggle ─────────────────────────────── */}
        <div className="flex">
          <button
            type="button"
            onClick={() => handleSideChange('buy')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-l-lg border transition-colors ${
              isBuy
                ? 'bg-green/15 border-green/40 text-green'
                : 'bg-transparent text-muted border-border hover:text-text'
            }`}
          >
            Buy
          </button>
          <button
            type="button"
            onClick={() => handleSideChange('sell')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-r-lg border border-l-0 transition-colors ${
              !isBuy
                ? 'bg-red/15 border-red/40 text-red'
                : 'bg-transparent text-muted border-border hover:text-text'
            }`}
          >
            Sell
          </button>
        </div>

        {/* ── Dollar Amount Input ──────────────────────────── */}
        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted text-xs">$</span>
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Amount"
            value={dollars}
            onChange={(e) => {
              setDollars(e.target.value);
              setError(null);
              setSuccess(null);
            }}
            className="w-28 rounded-lg bg-transparent border border-border pl-6 pr-2 py-1.5 text-xs text-text
                       placeholder:text-muted/40 focus:outline-none focus:border-blue focus:ring-1 focus:ring-blue
                       [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none
                       [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>

        {/* ── Calculated Quantity ───────────────────────────── */}
        {isValid && (
          <span className="text-xs text-muted">
            ≈ {quantity < 0.01 ? quantity.toFixed(6) : quantity.toFixed(4)} {symbol.toUpperCase()}
          </span>
        )}

        {/* ── Submit ───────────────────────────────────────── */}
        <button
          type="submit"
          disabled={loading || !isValid}
          className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors
                      disabled:opacity-40 disabled:cursor-not-allowed ${
            isBuy
              ? 'bg-green hover:bg-green-dim text-white'
              : 'bg-red hover:bg-red/80 text-white'
          }`}
        >
          {loading ? '...' : isBuy ? 'Buy' : 'Sell'}
        </button>
      </form>

      {/* ── Feedback ─────────────────────────────────────── */}
      {error && <p className="mt-2 text-xs text-red">{error}</p>}
      {success && <p className="mt-2 text-xs text-green">{success}</p>}
      <ConfirmOrderModal
        isOpen={showModal}
        side={side}
        symbol={symbol}
        dollars={dollars}
        quantity={quantity}
        currentPrice={currentPrice}
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
}


export default TradePanel;
