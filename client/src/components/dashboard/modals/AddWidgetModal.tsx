import { useState, useEffect } from 'react';
import { getStockMarkets, getCryptoMarkets } from '../../../services/marketService';
import type { StockQuote } from '../../../services/marketService';
import type { WidgetType } from '../../../types/dashboard';

interface AddWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (type: WidgetType, config: Record<string, unknown>) => void;
}

export default function AddWidgetModal({ isOpen, onClose, onAdd }: AddWidgetModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<WidgetType | null>(null);

  // Search Step State
  const [marketType, setMarketType] = useState<'stock' | 'crypto'>('stock');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<StockQuote | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedType(null);
      setMarketType('stock');
      setSearch('');
      setResults([]);
      setSelectedAsset(null);
      setError(null);
    }
  }, [isOpen]);

  // Fetch results based on search input
  useEffect(() => {
    if (step !== 2) return;

    const timeout = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        let res;
        if (marketType === 'stock') {
          res = await getStockMarkets(search || undefined);
        } else {
          res = await getCryptoMarkets(1, 10, search || undefined);
        }
        setResults(res.markets || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [search, marketType, step]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (!selectedType) return;
    if (
      selectedType === 'learn-module' ||
      selectedType === 'portfolio-summary' ||
      selectedType === 'approved-reading'
    ) {
      onAdd(selectedType, {});
      return;
    }
    setStep(2);
  };

  const handleAdd = () => {
    if (selectedType && selectedAsset) {
      // Use the id for crypto if available, otherwise fallback to lowercase symbol
      const symbol = marketType === 'crypto' 
        ? (selectedAsset.id ?? selectedAsset.symbol.toLowerCase()) 
        : selectedAsset.symbol;
      
      onAdd(selectedType, { symbol, marketType });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface-alt">
          <h2 className="text-lg font-bold text-text">
            {step === 1 ? 'Choose a Widget' : 'Select an Asset'}
          </h2>
          <button
            onClick={onClose}
            className="text-muted hover:text-text transition-colors p-1"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto flex-1">
          {step === 1 ? (
            <div className="space-y-3">
              <button
                onClick={() => setSelectedType('price-card')}
                className={`w-full flex items-center p-4 rounded-xl border transition-all text-left ${
                  selectedType === 'price-card'
                    ? 'border-blue bg-blue/10'
                    : 'border-border bg-surface-alt/50 hover:border-muted'
                }`}
              >
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-text">Price Card</h3>
                  <p className="text-xs text-muted mt-1">A compact card displaying the current price and 24h change.</p>
                </div>
              </button>
              
              <button
                onClick={() => setSelectedType('line-chart')}
                className={`w-full flex items-center p-4 rounded-xl border transition-all text-left ${
                  selectedType === 'line-chart'
                    ? 'border-blue bg-blue/10'
                    : 'border-border bg-surface-alt/50 hover:border-muted'
                }`}
              >
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-text">Line Chart</h3>
                  <p className="text-xs text-muted mt-1">An interactive historical price chart with timeframes.</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedType('learn-module')}
                className={`w-full flex items-center p-4 rounded-xl border transition-all text-left ${
                  selectedType === 'learn-module'
                    ? 'border-blue bg-blue/10'
                    : 'border-border bg-surface-alt/50 hover:border-muted'
                }`}
              >
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-text">Learning Lab</h3>
                  <p className="text-xs text-muted mt-1">A dashboard entry point into the current lesson path and learning panel.</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedType('approved-reading')}
                className={`w-full flex items-center p-4 rounded-xl border transition-all text-left ${
                  selectedType === 'approved-reading'
                    ? 'border-blue bg-blue/10'
                    : 'border-border bg-surface-alt/50 hover:border-muted'
                }`}
              >
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-text">Approved Reading</h3>
                  <p className="text-xs text-muted mt-1">A compact feed of moderator-approved educational market articles.</p>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-4 flex flex-col h-full">
              {/* Asset Type Toggle */}
              <div className="flex rounded-lg bg-surface-alt/50 border border-border p-1">
                <button
                  onClick={() => { setMarketType('stock'); setSearch(''); setSelectedAsset(null); }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    marketType === 'stock' ? 'bg-celadon/20 text-celadon' : 'text-muted hover:text-text'
                  }`}
                >
                  Stocks
                </button>
                <button
                  onClick={() => { setMarketType('crypto'); setSearch(''); setSelectedAsset(null); }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    marketType === 'crypto' ? 'bg-celadon/20 text-celadon' : 'text-muted hover:text-text'
                  }`}
                >
                  Crypto
                </button>
              </div>

              {/* Search Bar */}
              <input
                type="text"
                placeholder={`Search ${marketType}…`}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setSelectedAsset(null); }}
                className="w-full bg-surface-alt border border-border rounded-lg px-3 py-2 text-sm text-text placeholder-muted focus:outline-none focus:border-blue"
              />

              {/* Results List */}
              <div className="flex-1 overflow-y-auto border border-border rounded-lg bg-surface-alt/30 min-h-[200px]">
                {loading ? (
                  <div className="p-4 text-center text-xs text-muted">Searching...</div>
                ) : error ? (
                  <div className="p-4 text-center text-xs text-peony">{error}</div>
                ) : results.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted">No results found</div>
                ) : (
                  <ul className="divide-y divide-border">
                    {results.map((asset) => {
                      const isSelected = selectedAsset?.symbol === asset.symbol;
                      return (
                        <li key={asset.symbol}>
                          <button
                            onClick={() => setSelectedAsset(asset)}
                            className={`w-full text-left px-3 py-2 text-sm flex justify-between items-center transition-colors ${
                              isSelected ? 'bg-blue/20 text-blue font-medium' : 'hover:bg-surface-alt text-text'
                            }`}
                          >
                            <div>
                              <span className="font-bold">{asset.symbol.toUpperCase()}</span>
                              <span className="text-xs text-muted ml-2">{asset.name}</span>
                            </div>
                            {isSelected && <span className="text-blue">✓</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface-alt flex justify-between">
          {step === 2 ? (
            <button
              onClick={() => { setStep(1); setSelectedAsset(null); }}
              className="px-4 py-2 text-sm text-text bg-surface border border-border rounded-lg hover:bg-surface-alt"
            >
              Back
            </button>
          ) : (
            <div /> // Spacer
          )}

          {step === 1 ? (
            <button
              onClick={handleNext}
              disabled={!selectedType}
              className={`px-4 py-2 text-sm font-semibold rounded-lg ${
                selectedType
                  ? 'bg-blue text-white hover:bg-blue/90'
                  : 'bg-surface-alt text-muted cursor-not-allowed border border-border'
              }`}
            >
              Continue
            </button>
          ) : (
            <button
              onClick={handleAdd}
              disabled={!selectedAsset}
              className={`px-4 py-2 text-sm font-semibold rounded-lg ${
                selectedAsset
                  ? 'bg-blue text-white hover:bg-blue/90'
                  : 'bg-surface-alt text-muted cursor-not-allowed border border-border'
              }`}
            >
              Add to Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
