import { useEffect, useRef, useState } from 'react';
import { Bot, Send, ShieldAlert, X } from 'lucide-react';
import { api } from '../services/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  riskScore?: number | null;
  riskLevel?: string | null;
  actions?: string[];
}

const QUICK_PROMPTS = [
  'What if I already shared my OTP?',
  'Explain the 0-100 risk score',
  'URGENT: Verify SBI KYC at http://sbi-kyc-check.xyz with your OTP',
];

export function SafetyChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Paste any suspicious SMS, email, or URL for an instant 5-layer check, or ask what to do if you shared an OTP or clicked a scam link.',
      actions: ['Paste a suspicious message', 'Ask about India 1930 helpline'],
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setTimeout(() => toggleBtnRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await api.chatWithAssistant({ message: trimmed });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          riskScore: res.detected_risk_score,
          riskLevel: res.detected_risk_level,
          actions: res.suggested_actions,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assistant request failed');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <section
          id="scamshield-chatbot-dialog"
          role="dialog"
          aria-label="ScamShield AI Safety Assistant"
          className="w-[min(92vw,380px)] h-[490px] surface-card rounded-2xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden"
        >
          <header className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <Bot className="w-4 h-4 text-sky-400" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">ScamShield Assistant</h2>
                <p className="text-[11px] text-[var(--text-secondary)]">5-layer scam &amp; 1930 guidance</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Safety Assistant"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          <div
            aria-live="polite"
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--bg-primary)]/40"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {typeof m.riskScore === 'number' && m.riskLevel && (
                    <div className="mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 font-semibold text-[11px]">
                      <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {m.riskLevel} Risk ({m.riskScore}/100)
                      </span>
                    </div>
                  )}
                  <p>{m.text}</p>
                  {m.actions && m.actions.length > 0 && (
                    <ul className="mt-2 pt-2 border-t border-[var(--border-subtle)] space-y-1 text-[11px] text-[var(--text-secondary)]">
                      {m.actions.map((a) => (
                        <li key={a}>• {a}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <p className="text-xs text-[var(--text-secondary)] font-mono">Analyzing...</p>
            )}
            {error && (
              <div
                role="alert"
                className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2"
              >
                {error}
              </div>
            )}
          </div>

          <div className="px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="shrink-0 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-sky-500/50 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                {q.length > 28 ? `${q.slice(0, 28)}...` : q}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center gap-2"
          >
            <label htmlFor="chatbot-input" className="sr-only">
              Ask ScamShield AI Safety Assistant
            </label>
            <input
              ref={inputRef}
              id="chatbot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste suspicious text/URL or ask..."
              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      ) : (
        <button
          ref={toggleBtnRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="scamshield-chatbot-dialog"
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-lg transition-colors"
        >
          <Bot className="w-4 h-4" aria-hidden="true" />
          <span>AI Safety Assistant</span>
        </button>
      )}
    </div>
  );
}
