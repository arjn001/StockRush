import { usePortfolioSummary } from '../../../hooks/usePortfolioSummary';

interface PortfolioSummaryWidgetProps {
  config: {
    // Can be extended later with user preferences
  };
}

export const PortfolioSummaryWidget = ({ config }: PortfolioSummaryWidgetProps) => {
  const { data, loading, error } = usePortfolioSummary();

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-navy-800 rounded-lg border border-navy-700">
        <p className="text-text-secondary">Loading portfolio...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-navy-800 rounded-lg border border-navy-700">
        <p className="text-red-400">{error || 'Failed to load portfolio'}</p>
      </div>
    );
  }

  const isPositive = data.totalPnL >= 0;
  const pnlColor = isPositive ? 'text-green-400' : 'text-red-400';
  const pnlBgColor = isPositive ? 'bg-green-900/20' : 'bg-red-900/20';

  return (
    <div className="w-full h-full flex items-center justify-center p-2">
      <div className="flex flex-col justify-between h-full w-full">
        {/* Header */}
        <div className="mb-4">
          <p className="text-text-secondary text-sm font-medium">Portfolio Summary</p>
        </div>

        {/* Total Value */}
        <div className="mb-6">
          <p className="text-text-secondary text-xs mb-1">Total Value</p>
          <p className="text-4xl font-bold text-text">
            ${data.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {/* P&L */}
        <div className={`mb-6 p-3 rounded ${pnlBgColor}`}>
          <p className="text-text-secondary text-xs mb-1">Today's P&L</p>
          <p className={`text-2xl font-bold ${pnlColor}`}>
            {isPositive ? '+' : ''} ${data.totalPnL.toFixed(2)} ({data.totalPnLPercent}%)
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-navy-600">
          <div>
            <p className="text-text-secondary text-xs mb-2">Cash</p>
            <p className="text-lg font-semibold text-text">
              ${data.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-text-secondary text-xs mb-2">Holdings</p>
            <p className="text-lg font-semibold text-text">{data.holdingsCount} assets</p>
          </div>
        </div>
      </div>
    </div>
  );
};