import React, { useState } from 'react';
import { X, Send, Sparkles, AlertTriangle } from 'lucide-react';
import { askHazardAssistant } from '../services/hazardService';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  meta?: string;
}

interface HazardAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  contextSnapshot: Record<string, unknown>;
}

const SUGGESTED_PROMPTS = [
  'What do the currently displayed weather variables indicate?',
  'Why is the Flood XGBoost ROC-AUC (51.71%) considered weak?',
  'Explain the difference between a forecast, observation, and ML prediction.',
  'Which inputs are missing before the flood model can run?',
];

export const HazardAssistantDrawer: React.FC<HazardAssistantDrawerProps> = ({
  open,
  onClose,
  contextSnapshot,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the Hazard Insights Assistant. Ask me about the displayed weather variables, USGS earthquake records, model metrics, missing inputs, or how forecasts differ from ground observations.',
    },
  ]);

  if (!open) return null;

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await askHazardAssistant(trimmed, contextSnapshot);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          meta: `Model: ${res.model} · Grounded in live dashboard context`,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: err instanceof Error ? err.message : 'Unable to reach Hazard Insights Assistant.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-[#0B111E] border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <div>
              <h2 className="text-sm font-display font-semibold text-slate-100">
                Hazard Insights Assistant
              </h2>
              <p className="text-[11px] text-slate-400">Educational interpretation via server-side Gemini API</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label="Close assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-amber-950/25 border-b border-amber-900/40 flex items-start gap-2 text-[11px] text-amber-200/90">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Explains displayed data and limitations only. Does not replace official IMD, NDMA, CWC, or USGS emergency guidance.
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-lg p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-cyan-600/20 border border-cyan-500/30 text-slate-100 ml-8'
                  : m.role === 'error'
                    ? 'bg-rose-950/40 border border-rose-800/60 text-rose-200'
                    : 'bg-[#0F1623] border border-slate-800 text-slate-200 mr-4'
              }`}
            >
              <div>{m.text}</div>
              {m.meta ? <div className="mt-2 pt-1.5 border-t border-slate-800 text-[10px] text-slate-400">{m.meta}</div> : null}
            </div>
          ))}

          {loading ? (
            <div className="bg-[#0F1623] border border-slate-800 rounded-lg p-3 text-xs text-slate-400 mr-4 animate-pulse">
              Analyzing current telemetry context...
            </div>
          ) : null}
        </div>

        <div className="p-3 border-t border-slate-800 space-y-2.5 bg-[#070B14]">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => submitQuestion(prompt)}
                disabled={loading}
                className="text-left text-[11px] px-2.5 py-1 rounded border border-slate-800 bg-[#0F1623] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about metrics, uncertainty, or models..."
              className="flex-1 bg-[#0F1623] border border-slate-700 rounded-md px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center px-3 py-2 rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
              aria-label="Send question"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
