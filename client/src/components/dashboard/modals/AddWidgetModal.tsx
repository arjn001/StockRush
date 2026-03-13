import type { WidgetType } from '../../../types/dashboard';

interface AddWidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (type: WidgetType, config: Record<string, unknown>) => void;
}

export default function AddWidgetModal({ isOpen, onClose }: AddWidgetModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface-alt">
          <h2 className="text-lg font-bold text-text">Add Widget</h2>
          <button onClick={onClose} className="text-muted hover:text-text p-1">✕</button>
        </div>

        {/* Body */}
        <div className="p-8 text-center min-h-[200px] flex items-center justify-center">
          <p className="text-muted text-sm">Modal UI will go here.</p>
        </div>
      </div>
    </div>
  );
}
