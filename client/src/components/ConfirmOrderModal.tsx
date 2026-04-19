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