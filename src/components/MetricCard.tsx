import React from 'react';
import type { StatusTone } from './StatusBadge';
import { StatusBadge } from './StatusBadge';

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  source: string;
  timestamp?: string;
  tone?: StatusTone;
  statusLabel?: string;
  footnote?: string;
  loading?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  source,
  timestamp,
  tone = 'forecast',
  statusLabel,
  footnote,
  loading = false,
}) => {
  return (
    <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-400 tracking-wide">{label}</span>
        {statusLabel ? <StatusBadge tone={tone} label={statusLabel} /> : null}
      </div>

      {loading ? (
        <div className="h-8 w-28 bg-slate-800/70 rounded animate-pulse" />
      ) : (
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold font-mono tabular-nums text-slate-100 tracking-tight">
            {value}
          </span>
          {unit ? <span className="text-xs font-mono text-slate-400">{unit}</span> : null}
        </div>
      )}

      <div className="pt-2 border-t border-slate-800/70 flex flex-col gap-0.5 text-[11px] text-slate-400">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">{source}</span>
          {timestamp ? <span className="font-mono tabular-nums text-slate-500 shrink-0">{timestamp}</span> : null}
        </div>
        {footnote ? <span className="text-slate-500 truncate">{footnote}</span> : null}
      </div>
    </div>
  );
};
