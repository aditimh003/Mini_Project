import React, { useMemo } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import type { EarthquakeResponse, MonitoredLocation } from '../types/hazard';
import type { EarthquakeQueryOptions } from '../services/earthquakeService';
import { haversineKm } from '../services/earthquakeService';
import { formatUtcTimestamp } from '../services/weatherService';
import { MetricCard } from '../components/MetricCard';
import { TrendChart } from '../components/TrendChart';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface EarthquakeMonitoringPageProps {
  location: MonitoredLocation;
  earthquakes: EarthquakeResponse | null;
  loading: boolean;
  error: string | null;
  filters: EarthquakeQueryOptions;
  onChangeFilters: (next: EarthquakeQueryOptions) => void;
  onRetry: () => void;
}

export const EarthquakeMonitoringPage: React.FC<EarthquakeMonitoringPageProps> = ({
  location,
  earthquakes,
  loading,
  error,
  filters,
  onChangeFilters,
  onRetry,
}) => {
  const events = earthquakes?.events ?? [];

  const stats = useMemo(() => {
    if (events.length === 0) {
      return { maxMag: null, avgDepth: null, nearestKm: null };
    }
    let maxMag = -Infinity;
    let depthSum = 0;
    let depthCount = 0;
    let nearest = Infinity;

    events.forEach((e) => {
      if (e.magnitude !== null && e.magnitude > maxMag) maxMag = e.magnitude;
      if (e.depthKm !== null) {
        depthSum += e.depthKm;
        depthCount += 1;
      }
      if (e.latitude !== null && e.longitude !== null) {
        const dist = haversineKm(location.latitude, location.longitude, e.latitude, e.longitude);
        if (dist < nearest) nearest = dist;
      }
    });

    return {
      maxMag: maxMag === -Infinity ? null : maxMag,
      avgDepth: depthCount > 0 ? depthSum / depthCount : null,
      nearestKm: nearest === Infinity ? null : nearest,
    };
  }, [events, location]);

  const magnitudeDistribution = useMemo(() => {
    const buckets = [
      { range: 'M < 3.0', count: 0 },
      { range: 'M 3.0–3.9', count: 0 },
      { range: 'M 4.0–4.9', count: 0 },
      { range: 'M 5.0–5.9', count: 0 },
      { range: 'M 6.0+', count: 0 },
    ];
    events.forEach((e) => {
      const m = e.magnitude;
      if (m === null) return;
      if (m < 3.0) buckets[0].count += 1;
      else if (m < 4.0) buckets[1].count += 1;
      else if (m < 5.0) buckets[2].count += 1;
      else if (m < 6.0) buckets[3].count += 1;
      else buckets[4].count += 1;
    });
    return buckets;
  }, [events]);

  const timelineSeries = useMemo(() => {
    const byDate: Record<string, { date: string; count: number; maxMag: number }> = {};
    events.forEach((e) => {
      if (!e.time) return;
      const d = e.time.slice(0, 10);
      if (!byDate[d]) byDate[d] = { date: d, count: 0, maxMag: 0 };
      byDate[d].count += 1;
      if (e.magnitude !== null && e.magnitude > byDate[d].maxMag) {
        byDate[d].maxMag = e.magnitude;
      }
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [events]);

  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-semibold text-slate-100">
              Earthquake Monitoring (USGS Feed)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Source: USGS Earthquake Hazards Program FDSNWS API · {earthquakes?.region || 'India & Surrounding Region'}
            </p>
          </div>
          <StatusBadge
            tone={error ? 'unavailable' : 'live'}
            label={error ? 'USGS Unavailable' : 'Source-Reported Events'}
            detail={earthquakes?.fetchedAt ? formatUtcTimestamp(earthquakes.fetchedAt) : undefined}
          />
        </div>

        {/* Scientific Non-Prediction Notice */}
        <div className="p-3 rounded-md bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            <strong>Monitoring vs Prediction:</strong> Earthquake event monitoring displays verified historical and near-real-time seismic occurrences reported by USGS. This application does not claim to predict the time, epicenter, or magnitude of future earthquakes.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Time Range:</span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800">
              {[
                { label: '24 Hours', days: 1 },
                { label: '7 Days', days: 7 },
                { label: '30 Days', days: 30 },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, days: opt.days })}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    filters.days === opt.days
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="min-mag-select" className="text-slate-400">
              Min Magnitude:
            </label>
            <select
              id="min-mag-select"
              value={filters.minMagnitude}
              onChange={(e) => onChangeFilters({ ...filters, minMagnitude: Number(e.target.value) })}
              className="bg-slate-900 border border-slate-700 text-slate-100 rounded px-2.5 py-1.5 text-xs font-mono"
            >
              <option value={1.0}>M 1.0+</option>
              <option value={2.5}>M 2.5+</option>
              <option value={4.0}>M 4.0+</option>
              <option value={5.0}>M 5.0+</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Region:</span>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800">
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, region: 'india' })}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  filters.region === 'india'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                India Region
              </button>
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, region: 'global' })}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  filters.region === 'global'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Global
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Reported Events"
          value={earthquakes ? String(earthquakes.count) : '—'}
          unit="events"
          source="USGS FDSNWS"
          tone="live"
          statusLabel={`${filters.days}d · M${filters.minMagnitude}+`}
          loading={loading}
        />
        <MetricCard
          label="Largest Magnitude"
          value={stats.maxMag !== null ? `M ${stats.maxMag.toFixed(1)}` : 'None'}
          source="USGS Catalog"
          tone={stats.maxMag !== null ? 'warning' : 'unavailable'}
          statusLabel="Peak"
          loading={loading}
        />
        <MetricCard
          label="Mean Focal Depth"
          value={stats.avgDepth !== null ? stats.avgDepth.toFixed(1) : '—'}
          unit={stats.avgDepth !== null ? 'km' : undefined}
          source="USGS Hypocenter"
          tone="live"
          statusLabel="Depth"
          loading={loading}
        />
        <MetricCard
          label={`Nearest to ${location.name}`}
          value={stats.nearestKm !== null ? String(Math.round(stats.nearestKm)) : '—'}
          unit={stats.nearestKm !== null ? 'km' : undefined}
          source="Geodesic Distance"
          tone="live"
          statusLabel="Distance"
          loading={loading}
        />
      </section>

      {/* Map & Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <RiskMap
            selectedLocation={location}
            earthquakes={events}
            showWeatherStations={false}
            height={370}
            zoom={filters.region === 'global' ? 2 : 4}
          />
        </div>
        <div className="xl:col-span-5 space-y-4">
          <TrendChart
            title="Magnitude Distribution"
            subtitle="Event Count by Magnitude Band"
            data={magnitudeDistribution}
            xKey="range"
            variant="bar"
            height={175}
            loading={loading}
            series={[{ dataKey: 'count', name: 'Events', color: '#F97316' }]}
          />
          <TrendChart
            title="Daily Event Timeline"
            subtitle="Events per UTC Day"
            data={timelineSeries}
            xKey="date"
            variant="bar"
            height={175}
            loading={loading}
            emptyMessage="No events in selected time window."
            series={[{ dataKey: 'count', name: 'Events', color: '#06B6D4' }]}
          />
        </div>
      </section>

      {/* Event Table */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100 font-display">
            Source-Reported Seismic Catalog ({events.length})
          </h3>
          <span className="text-xs text-slate-400">Sorted by most recent UTC timestamp</span>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-10 rounded bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-4 rounded border border-rose-900/60 bg-rose-950/30 flex items-center justify-between gap-3 text-xs text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded bg-rose-900/70 hover:bg-rose-800 text-white"
            >
              Retry USGS
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded">
            No earthquakes matched M ≥ {filters.minMagnitude} over the past {filters.days} days in this region. Try lowering the minimum magnitude or switching to Global.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="text-left py-2.5 font-medium">Magnitude</th>
                  <th className="text-left py-2.5 font-medium">Location Description</th>
                  <th className="text-right py-2.5 font-medium">Depth</th>
                  <th className="text-right py-2.5 font-medium">Coordinates</th>
                  <th className="text-right py-2.5 font-medium">Event Time</th>
                  <th className="text-right py-2.5 font-medium">USGS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 font-mono tabular-nums font-semibold">
                      <span
                        className={
                          (ev.magnitude ?? 0) >= 5
                            ? 'text-rose-400'
                            : (ev.magnitude ?? 0) >= 4
                              ? 'text-orange-400'
                              : 'text-amber-300'
                        }
                      >
                        M {ev.magnitude !== null ? ev.magnitude.toFixed(1) : '—'}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-200">{ev.place}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
                      {ev.depthKm !== null ? `${ev.depthKm.toFixed(1)} km` : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-400">
                      {ev.latitude !== null && ev.longitude !== null
                        ? `${ev.latitude.toFixed(2)}°, ${ev.longitude.toFixed(2)}°`
                        : '—'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-400">
                      {formatUtcTimestamp(ev.time)}
                    </td>
                    <td className="py-2.5 text-right">
                      {ev.url ? (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                        >
                          <span>Details</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
