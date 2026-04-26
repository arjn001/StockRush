import { useState, useRef, useEffect } from 'react';
import { askAI } from '../../services/aiService';
import type { AISource } from '../../services/aiService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AISource[];
}

const SUGGESTED_QUESTIONS = [
  'What is a stock?',
  'Why does diversification matter?',
  'How do I read a price chart?',
  'What is risk in investing?',
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full bg-blue/60 animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}

function SourceBadge({ source }: { source: AISource }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-blue/20 bg-blue/5 px-2 py-0.5 text-[10px] font-semibold text-blue">
      {source.type === 'lesson' ? '📖' : '📄'} {source.title}
    </span>
  );
}

export function AIChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { answer, sources } = await askAI(trimmed);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', content: answer, sources },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <div className="rounded-[28px] border border-border bg-surface flex flex-col h-[640px]">

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-4 rounded-t-[28px]">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue/10 text-lg">
          ✦
        </div>
        <div>
          <p className="text-sm font-bold text-text">StockRush AI</p>
          <p className="text-[10px] uppercase tracking-widest text-muted">Trading Education Bot</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-green">
          <span className="h-1.5 w-1.5 rounded-full bg-green animate-pulse" />
          Online
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

        {/* Empty state */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue/10 text-3xl">
              ✦
            </div>
            <div>
              <p className="text-base font-bold text-text">Ask me anything about trading</p>
              <p className="mt-1 text-sm text-muted">Trained on StockRush learning content</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-border bg-surface-alt px-4 py-2 text-xs font-medium text-muted hover:border-blue/40 hover:text-text transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message bubbles */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                msg.role === 'user'
                  ? 'bg-blue text-white'
                  : 'bg-surface-alt border border-border text-blue'
              }`}
            >
              {msg.role === 'user' ? 'U' : '✦'}
            </div>

            <div className={`max-w-[75%] flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
                  msg.role === 'user'
                    ? 'bg-blue text-white rounded-tr-sm'
                    : 'bg-surface-alt border border-border text-text rounded-tl-sm'
                }`}
              >
                {msg.content}
              </div>

              {msg.sources && msg.sources.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-1">
                  <span className="text-[10px] uppercase tracking-widest text-muted">Based on:</span>
                  {msg.sources.map((source) => (
                    <SourceBadge key={source.title} source={source} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-alt border border-border text-blue text-xs font-bold">
              ✦
            </div>
            <div className="rounded-2xl rounded-tl-sm bg-surface-alt border border-border">
              <TypingIndicator />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-end gap-3 rounded-2xl border border-border bg-surface-alt px-4 py-2 focus-within:border-blue/40 transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a trading question..."
            rows={1}
            disabled={loading}
            className="flex-1 resize-none bg-transparent text-sm text-text placeholder:text-muted outline-none disabled:opacity-50 max-h-28 leading-6 py-1"
          />
          <button
            type="button"
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue text-white hover:bg-blue/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="h-4 w-4 rotate-90" fill="currentColor" viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-muted">
          Enter to send · Shift+Enter for new line · 10 messages/min
        </p>
      </div>
    </div>
  );
}
