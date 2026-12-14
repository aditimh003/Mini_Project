import React from 'react';

export type StatusTone = 'live' | 'forecast' | 'experimental' | 'warning' | 'unavailable';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  detail?: string;
}

const TONE_MAP: Record<StatusTone, { glyph: string; textClass: string }> = {
  live: { glyph: '●', textClass: 'text-emerald-400' },
  forecast: { glyph: '◆', textClass: 'text-cyan-400' },
  experimental: { glyph: '▲', textClass: 'text-amber-400' },
  warning: { glyph: '▲', textClass: 'text-orange-400' },
  unavailable: { glyph: '○', textClass: 'text-slate-400' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ tone, label, detail }) => {
  const cfg = TONE_MAP[tone];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0">
      <span className={cfg.textClass} aria-hidden="true">
        {cfg.glyph}
      </span>
      <span className={cfg.textClass}>{label}</span>
      {detail ? (
        <>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-400 font-normal">{detail}</span>
        </>
      ) : null}
    </span>
  );
};
