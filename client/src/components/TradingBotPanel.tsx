import { useState } from 'react';
import { getTradingBotSuggestions } from '../services/marketService';
import type { TradeSuggestion } from '../services/marketService';

type Action = 'BUY' | 'SELL' | 'HOLD';
type Confidence = 'high' | 'medium' | 'low';

function ActionBadge({ action }: { action: Action }) {
  const styles: Record<Action, string> = {
    BUY:  'bg-green/10 text-green border-green/20',
    SELL: 'bg-red/10 text-red border-red/20',
    HOLD: 'bg-blue/10 text-blue border-blue/20',
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-widest ${styles[action]}`}>
      {action}
    </span>
  );
}

function ConfidenceDots({ confidence }: { confidence: Confidence }) {
  const filled = { high: 3, medium: 2, low: 1 }[confidence];
  const colors: Record<Confidence, string> = {
    high:   'bg-green',
    medium: 'bg-blue',
    low:    'bg-muted',
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 rounded-full ${i <= filled ? colors[confidence] : 'bg-border'}`}
        />
      ))}
      <span className="ml-1 text-[10px] uppercase tracking-widest text-muted">{confidence}</span>
    </div>
  );
}

function SuggestionCard({ suggestion }: { suggestion: TradeSuggestion }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-alt p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ActionBadge action={suggestion.action} />
          <span className="text-sm font-bold text-text">{suggestion.symbol}</span>
        </div>
        <ConfidenceDots confidence={suggestion.confidence} />
      </div>
      <p className="text-sm leading-6 text-muted">{suggestion.reasoning}</p>
      <p className="text-[11px] text-muted">
        Suggested quantity: <span className="text-text font-semibold">{suggestion.suggestedQuantity} shares</span>
      </p>
    </div>
  );
}

export function TradingBotPanel() {
  const [suggestions, setSuggestions] = useState<TradeSuggestion[] | null>(null);
  const [analysedSymbols, setAnalysedSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runAnalysis() {
    try {
      setLoading(true);
      setError(null);
      const result = await getTradingBotSuggestions();
      setSuggestions(result.suggestions);
      setAnalysedSymbols(result.analysedSymbols ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get suggestions');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[28px] border border-border bg-surface p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted font-semibold">AI-Powered</p>
          <h2 className="text-lg font-bold text-text mt-0.5">Trading Bot</h2>
        </div>
        <button
          type="button"
          onClick={runAnalysis}
          disabled={loading}
          className="flex items-center gap-2 rounded-full bg-blue px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <>
              <span className="h-3 w-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Analysing...
            </>
          ) : (
            <>✦ {suggestions ? 'Re-run Analysis' : 'Run Analysis'}</>
          )}
        </button>
      </div>

      {/* Empty state */}
      {!suggestions && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue/10 text-xl">✦</div>
          <p className="text-sm font-semibold text-text">Get AI trade suggestions</p>
          <p className="text-xs text-muted max-w-xs">
            The bot analyses your portfolio + technical indicators and suggests up to 3 trades with reasoning.
          </p>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-surface-alt" />
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="text-sm text-red py-4">{error}</p>
      )}

      {/* Suggestions */}
      {suggestions && !loading && (
        <div className="space-y-3">
          {suggestions.length === 0 ? (
            <p className="text-sm text-muted py-4 text-center">No trade suggestions at this time.</p>
          ) : (
            suggestions.map((s, i) => <SuggestionCard key={i} suggestion={s} />)
          )}
          {analysedSymbols.length > 0 && (
            <p className="text-[10px] text-muted pt-1">
              Analysed: {analysedSymbols.join(', ')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
