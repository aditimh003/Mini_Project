import React, { useEffect, useMemo, useState } from 'react';
import { Download, Info } from 'lucide-react';
import type {
  EarthquakeResponse,
  HistoricalWeatherResponse,
  MonitoredLocation,
} from '../types/hazard';
import { fetchHistoricalWeather, formatUtcTimestamp } from '../services/weatherService';
import { TrendChart } from '../components/TrendChart';
import { StatusBadge } from '../components/StatusBadge';

interface HistoricalAnalysisPageProps {
  location: MonitoredLocation;
  earthquakes: EarthquakeResponse | null;
}

function getDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const HistoricalAnalysisPage: React.FC<HistoricalAnalysisPageProps> = ({
  location,
  earthquakes,
}) => {
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [startDate, setStartDate] = useState<string>(() => getDateDaysAgo(32));
  const [endDate, setEndDate] = useState<string>(() => getDateDaysAgo(2));
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'weather' | 'earthquake'>('all');

  const [historical, setHistorical] = useState<HistoricalWeatherResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const applyPresetRange = (days: number) => {
    setRangeDays(days);
    setEndDate(getDateDaysAgo(2));
    setStartDate(getDateDaysAgo(days + 2));
  };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchHistoricalWeather(location.latitude, location.longitude, startDate, endDate, controller.signal)
      .then((res) => {
        setHistorical(res);
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Failed to load historical archive.');
        }
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [location.latitude, location.longitude, startDate, endDate]);

  const weatherSeries = useMemo(() => {
    const d = historical?.daily;
    if (!d?.time) return [];
    return d.time.map((dateStr, idx) => ({
      date: dateStr,
      precipitation: d.precipitation_sum[idx] ?? 0,
      rain: d.rain_sum[idx] ?? 0,
      tempMax: d.temperature_2m_max[idx] ?? null,
      tempMean: d.temperature_2m_mean[idx] ?? null,
      tempMin: d.temperature_2m_min[idx] ?? null,
      windMax: d.wind_speed_10m_max[idx] ?? null,
    }));
  }, [historical]);

  const eqDistributionByPlace = useMemo(() => {
    const counts: Record<string, number> = {};
    (earthquakes?.events ?? []).forEach((ev) => {
      const parts = ev.place.split(',');
      const regionName = (parts[parts.length - 1] || ev.place).trim();
      counts[regionName] = (counts[regionName] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([region, count]) => ({ region, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [earthquakes]);

  const eqTimeline = useMemo(() => {
    const byDay: Record<string, { date: string; count: number }> = {};
    (earthquakes?.events ?? []).forEach((ev) => {
      if (!ev.time) return;
      const day = ev.time.slice(0, 10);
      if (!byDay[day]) byDay[day] = { date: day, count: 0 };
      byDay[day].count += 1;
    });
    return Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
  }, [earthquakes]);

  const handleDownloadCsv = () => {
    const rows: string[] = [];
    rows.push('dataset_type,location_or_place,date_or_time,metric_1_label,metric_1_value,metric_2_label,metric_2_value,source');

    weatherSeries.forEach((w) => {
      rows.push(
        [
          'historical_weather_reanalysis',
          `"${location.name}"`,
          w.date,
          'precipitation_sum_mm',
          String(w.precipitation ?? ''),
          'temp_mean_c',
          String(w.tempMean ?? ''),
          '"Open-Meteo ERA5 Archive"',
        ].join(','),
      );
    });

    (earthquakes?.events ?? []).forEach((eq) => {
      rows.push(
        [
          'observed_earthquake_event',
          `"${eq.place.replaceAll('"', '""')}"`,
          eq.time || '',
          'magnitude',
          String(eq.magnitude ?? ''),
          'depth_km',
          String(eq.depthKm ?? ''),
          '"USGS FDSNWS"',
        ].join(','),
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hazard_historical_${location.id}_${startDate}_to_${endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-semibold text-slate-100">
              Historical Environmental &amp; Event Analysis — {location.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Open-Meteo ERA5 Reanalysis Archive ({startDate} to {endDate}) paired with USGS source-reported seismic event history.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge tone="live" label="Historical Reanalysis" />
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={weatherSeries.length === 0 && (earthquakes?.events?.length ?? 0) === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        <div className="p-3 rounded-md bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            <strong>Historical Weather vs Disaster Labels:</strong> Historical rainfall and temperature records from Open-Meteo ERA5 represent past atmospheric conditions—they are not disaster-occurrence labels. Confirmed flood or landslide catalogs require authoritative ground event inventories (such as NDMA, CWC, or GSI archives).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800 text-xs">
            {[
              { label: 'Last 30 Days', days: 30 },
              { label: 'Last 90 Days', days: 90 },
              { label: 'Last 180 Days', days: 180 },
            ].map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => applyPresetRange(p.days)}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  rangeDays === p.days ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="hist-start" className="text-slate-400">
              From:
            </label>
            <input
              id="hist-start"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => {
                setRangeDays(0);
                setStartDate(e.target.value);
              }}
              className="bg-slate-900 border border-slate-700 text-slate-100 rounded px-2 py-1 text-xs font-mono"
            />
            <label htmlFor="hist-end" className="text-slate-400">
              To:
            </label>
            <input
              id="hist-end"
              type="date"
              value={endDate}
              max={getDateDaysAgo(1)}
              min={startDate}
              onChange={(e) => {
                setRangeDays(0);
                setEndDate(e.target.value);
              }}
              className="bg-slate-900 border border-slate-700 text-slate-100 rounded px-2 py-1 text-xs font-mono"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800 text-xs">
            {[
              { id: 'all', label: 'All Categories' },
              { id: 'weather', label: 'Weather Reanalysis' },
              { id: 'earthquake', label: 'Seismic Events' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id as 'all' | 'weather' | 'earthquake')}
                className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === tab.id ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error ? (
        <div className="p-4 rounded-lg border border-rose-900/60 bg-rose-950/30 text-xs text-rose-200">
          {error}
        </div>
      ) : null}

      {categoryFilter !== 'earthquake' ? (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <TrendChart
            title="Historical Daily Rainfall & Precipitation (ERA5)"
            subtitle="Open-Meteo Historical Weather API (Historical Observations)"
            data={weatherSeries}
            xKey="date"
            variant="bar"
            leftUnit="mm"
            loading={loading}
            series={[
              { dataKey: 'precipitation', name: 'Total Precip', color: '#06B6D4', unit: 'mm' },
            ]}
          />
          <TrendChart
            title="Historical Daily Temperature Envelope (ERA5)"
            subtitle="Max / Mean / Min Air Temperature (°C)"
            data={weatherSeries}
            xKey="date"
            variant="line"
            leftUnit="°C"
            loading={loading}
            series={[
              { dataKey: 'tempMax', name: 'Temp Max', color: '#F97316', unit: '°C' },
              { dataKey: 'tempMean', name: 'Temp Mean', color: '#FBBF24', unit: '°C' },
              { dataKey: 'tempMin', name: 'Temp Min', color: '#38BDF8', unit: '°C' },
            ]}
          />
        </section>
      ) : null}

      {categoryFilter !== 'weather' ? (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <TrendChart
            title="Recent USGS Seismic Event Timeline"
            subtitle={earthquakes?.query ? `Observed events (${formatUtcTimestamp(earthquakes.query.startTime)} – present)` : undefined}
            data={eqTimeline}
            xKey="date"
            variant="bar"
            emptyMessage="No USGS seismic events in current filter window."
            series={[{ dataKey: 'count', name: 'Observed Events', color: '#F59E0B' }]}
          />
          <TrendChart
            title="Seismic Event Distribution by Sub-Region"
            subtitle="USGS Catalog Counts"
            data={eqDistributionByPlace}
            xKey="region"
            variant="bar"
            emptyMessage="No regional event distribution available."
            series={[{ dataKey: 'count', name: 'Event Count', color: '#3B82F6' }]}
          />
        </section>
      ) : null}
    </div>
  );
};
