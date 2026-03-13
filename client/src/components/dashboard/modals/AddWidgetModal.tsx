// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import { useState, useEffect } from 'react';
import type { WidgetType } from '../../../types/dashboard';

interface AddWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onAdd: (type: WidgetType, config: Record<string, unknown>) => void;
}

export default function AddWidgetModal({ isOpen, onClose }: AddWidgetModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedType, setSelectedType] = useState<WidgetType | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep(1);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedType(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (selectedType) setStep(2);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface-alt">
          <h2 className="text-lg font-bold text-text">
            {step === 1 ? 'Choose a Widget' : 'Configure Widget'}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-text p-1">✕</button>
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
            </div>
          ) : (
            <div className="min-h-[200px] flex items-center justify-center">
              <p className="text-muted text-sm">Step 2: Asset Search UI goes here.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface-alt flex justify-between">
          {step === 2 ? (
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 text-sm text-text bg-surface border border-border rounded-lg hover:bg-surface-alt"
            >
              Back
            </button>
          ) : (
            <div /> // Spacer
          )}

          {step === 1 && (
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
          )}
        </div>
      </div>
    </div>
  );
}
