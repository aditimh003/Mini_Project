import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export interface ChartSeriesConfig {
  dataKey: string;
  name: string;
  color: string;
  unit?: string;
  yAxisId?: 'left' | 'right';
}

interface TrendChartProps {
  title: string;
  subtitle?: string;
  data: Record<string, string | number | null>[];
  xKey: string;
  series: ChartSeriesConfig[];
  variant?: 'area' | 'bar' | 'line';
  height?: number;
  dualAxis?: boolean;
  leftUnit?: string;
  rightUnit?: string;
  loading?: boolean;
  emptyMessage?: string;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  title,
  subtitle,
  data,
  xKey,
  series,
  variant = 'area',
  height = 260,
  dualAxis = false,
  leftUnit,
  rightUnit,
  loading = false,
  emptyMessage = 'No data available for the selected range.',
}) => {
  return (
    <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
        <h3 className="text-sm font-semibold text-slate-100 font-display">{title}</h3>
        {subtitle ? <span className="text-xs text-slate-400">{subtitle}</span> : null}
      </div>

      {loading ? (
        <div
          style={{ height }}
          className="w-full rounded bg-slate-900/60 border border-slate-800/50 animate-pulse"
        />
      ) : data.length === 0 ? (
        <div
          style={{ height }}
          className="w-full rounded border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-400 px-4 text-center"
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            {variant === 'bar' ? (
              <BarChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  unit={leftUnit ? ` ${leftUnit}` : undefined}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B111E',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
                {series.map((s) => (
                  <Bar
                    key={s.dataKey}
                    yAxisId={s.yAxisId || 'left'}
                    dataKey={s.dataKey}
                    name={s.unit ? `${s.name} (${s.unit})` : s.name}
                    fill={s.color}
                    radius={[3, 3, 0, 0]}
                  />
                ))}
              </BarChart>
            ) : variant === 'line' ? (
              <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  unit={leftUnit ? ` ${leftUnit}` : undefined}
                />
                {dualAxis ? (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#64748B"
                    tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                    unit={rightUnit ? ` ${rightUnit}` : undefined}
                  />
                ) : null}
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B111E',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
                {series.map((s) => (
                  <Line
                    key={s.dataKey}
                    yAxisId={s.yAxisId || 'left'}
                    type="monotone"
                    dataKey={s.dataKey}
                    name={s.unit ? `${s.name} (${s.unit})` : s.name}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            ) : (
              <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <defs>
                  {series.map((s) => (
                    <linearGradient key={`grad-${s.dataKey}`} id={`grad-${s.dataKey}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={s.color} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                  unit={leftUnit ? ` ${leftUnit}` : undefined}
                />
                {dualAxis ? (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#64748B"
                    tick={{ fill: '#94A3B8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    tickLine={false}
                    axisLine={false}
                    unit={rightUnit ? ` ${rightUnit}` : undefined}
                  />
                ) : null}
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B111E',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#E2E8F0',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#CBD5E1' }} />
                {series.map((s) => (
                  <Area
                    key={s.dataKey}
                    yAxisId={s.yAxisId || 'left'}
                    type="monotone"
                    dataKey={s.dataKey}
                    name={s.unit ? `${s.name} (${s.unit})` : s.name}
                    stroke={s.color}
                    strokeWidth={2}
                    fill={`url(#grad-${s.dataKey})`}
                  />
                ))}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
