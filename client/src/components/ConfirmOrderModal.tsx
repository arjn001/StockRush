interface ConfirmOrderModalProps {
  isOpen: boolean;
  side: 'buy' | 'sell';
  symbol: string;
  dollars: string;
  quantity: number;
  currentPrice: number;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function formatUSD(amount: number): string {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function ConfirmOrderModal({
  isOpen,
  side,
  symbol,
  dollars,
  quantity,
  currentPrice,
  loading,
  onConfirm,
  onCancel,
}: ConfirmOrderModalProps) {
  if (!isOpen) return null;

  const isBuy = side === 'buy';
  const total = parseFloat(dollars);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-sm rounded-[28px] border border-border bg-surface p-6 shadow-xl">
        <h2 className="text-lg font-bold text-text">Confirm Order</h2>
        <p className="mt-1 text-sm text-muted">Review your order before submitting</p>

        <div className="mt-4 space-y-3 rounded-2xl border border-border bg-surface-alt p-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Action</span>
            <span className={`font-semibold ${isBuy ? 'text-green' : 'text-red'}`}>
              {isBuy ? 'Buy' : 'Sell'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Asset</span>
            <span className="font-semibold text-text">{symbol.toUpperCase()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Price</span>
            <span className="text-text">{formatUSD(currentPrice)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Quantity</span>
            <span className="text-text">{quantity < 0.01 ? quantity.toFixed(6) : quantity.toFixed(4)}</span>
          </div>
          <div className="flex justify-between text-sm border-t border-border pt-3">
            <span className="text-muted font-semibold">Estimated Total</span>
            <span className="font-bold text-text">{formatUSD(total)}</span>
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border px-4 py-2 text-sm text-muted hover:text-text hover:bg-surface-alt transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-40 ${
              isBuy ? 'bg-green hover:bg-green/90' : 'bg-red hover:bg-red/80'
            }`}
          >
            {loading ? 'Processing...' : `Confirm ${isBuy ? 'Buy' : 'Sell'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmOrderModal;