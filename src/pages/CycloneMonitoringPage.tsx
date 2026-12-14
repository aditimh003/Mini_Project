import React, { useMemo } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import type {
  EonetResponse,
  ModelStatusResponse,
  MonitoredLocation,
  WeatherResponse,
} from '../types/hazard';
import { degreesToCompass, formatUtcTimestamp } from '../services/weatherService';
import { MetricCard } from '../components/MetricCard';
import { TrendChart } from '../components/TrendChart';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface CycloneMonitoringPageProps {
  location: MonitoredLocation;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  modelStatus: ModelStatusResponse | null;
  eonet: EonetResponse | null;
}

export const CycloneMonitoringPage: React.FC<CycloneMonitoringPageProps> = ({
  location,
  weather,
  weatherLoading,
  modelStatus,
  eonet,
}) => {
  const hourlyWindPressure = useMemo(() => {
    if (!weather?.hourly?.time) return [];
    return weather.hourly.time.slice(0, 72).map((iso, idx) => ({
      time: new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        hour12: false,
      }),
      windSpeed: weather.hourly.wind_speed_10m[idx] ?? 0,
      windGusts: weather.hourly.wind_gusts_10m[idx] ?? null,
      pressureMsl: weather.hourly.pressure_msl[idx] ?? null,
    }));
  }, [weather]);

  const activeStorms = useMemo(() => {
    return (eonet?.events ?? []).filter((e) => e.categoryId === 'severeStorms');
  }, [eonet]);

  const current = weather?.current;
  const marine = weather?.marine;
  const timestamp = current?.time ? formatUtcTimestamp(current.time) : undefined;
  const compassDir = degreesToCompass(current?.wind_direction_10m);

  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-display font-semibold text-slate-100">
            Cyclone &amp; Synoptic Wind Monitoring — {location.name}
          </h2>
          <p className="text-xs text-slate-400">
            Monitors Open-Meteo surface wind, MSL pressure, coastal marine wave conditions, and active NASA EONET severe storm events.
          </p>
        </div>
        <StatusBadge tone="unavailable" label={modelStatus?.cyclone.status || 'Predictive Model Pending'} />
      </section>

      <div className="p-3.5 rounded-md bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Distinction Between High Winds &amp; Cyclones:</strong> Localized gusty winds or monsoon squalls do not constitute an officially classified tropical cyclone. Official cyclonic storm categorization and coastal warnings for India are issued exclusively by the India Meteorological Department (IMD / RSMC New Delhi). Active storm locations below come directly from NASA EONET v3.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Wind Speed (10m)"
          value={current ? current.wind_speed_10m.toFixed(1) : '—'}
          unit="km/h"
          source="Open-Meteo Forecast"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Estimate"
          loading={weatherLoading}
        />
        <MetricCard
          label="Wind Gusts (10m)"
          value={current?.wind_gusts_10m !== null && current?.wind_gusts_10m !== undefined ? current.wind_gusts_10m.toFixed(1) : '—'}
          unit="km/h"
          source="Open-Meteo Forecast"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Estimate"
          loading={weatherLoading}
        />
        <MetricCard
          label="Wind Direction"
          value={current ? `${Math.round(current.wind_direction_10m)}°` : '—'}
          unit={current ? compassDir : undefined}
          source="Open-Meteo Forecast"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Vector"
          loading={weatherLoading}
        />
        <MetricCard
          label="Pressure (MSL)"
          value={current?.pressure_msl ? current.pressure_msl.toFixed(1) : 'Unavailable'}
          unit={current?.pressure_msl ? 'hPa' : undefined}
          source="Open-Meteo Forecast"
          timestamp={timestamp}
          tone={current?.pressure_msl ? 'forecast' : 'unavailable'}
          statusLabel={current?.pressure_msl ? 'Estimate' : 'Missing'}
          loading={weatherLoading}
        />
        <MetricCard
          label="Coastal Wave Height"
          value={
            marine?.available && marine.current?.wave_height !== null && marine.current?.wave_height !== undefined
              ? marine.current.wave_height.toFixed(2)
              : 'Inland'
          }
          unit={marine?.available && marine.current?.wave_height !== null ? 'm' : undefined}
          source="Open-Meteo Marine API"
          tone={marine?.available ? 'forecast' : 'unavailable'}
          statusLabel={marine?.available ? 'Marine Grid' : 'Inland Site'}
          footnote={
            marine?.available && marine.current?.swell_wave_height !== null && marine.current?.swell_wave_height !== undefined
              ? `Swell: ${marine.current.swell_wave_height.toFixed(2)} m · Period: ${marine.current.wave_period?.toFixed(1) ?? '—'} s`
              : 'Available for coastal coordinates'
          }
          loading={weatherLoading}
        />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <TrendChart
            title="72-Hour Wind Speed, Gusts & Mean Sea-Level Pressure"
            subtitle="Open-Meteo Hourly Forecast"
            data={hourlyWindPressure}
            xKey="time"
            variant="line"
            dualAxis
            leftUnit="km/h"
            rightUnit="hPa"
            loading={weatherLoading}
            series={[
              { dataKey: 'windSpeed', name: 'Wind Speed', color: '#06B6D4', unit: 'km/h', yAxisId: 'left' },
              { dataKey: 'windGusts', name: 'Wind Gusts', color: '#F97316', unit: 'km/h', yAxisId: 'left' },
              { dataKey: 'pressureMsl', name: 'Pressure MSL', color: '#A78BFA', unit: 'hPa', yAxisId: 'right' },
            ]}
          />
        </div>
        <div className="xl:col-span-5">
          <RiskMap
            selectedLocation={location}
            eonetEvents={activeStorms}
            showWeatherStations={false}
            showEarthquakes={false}
            showEonetEvents
            height={325}
            zoom={4}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Active Severe Storms &amp; Cyclones (NASA EONET)
            </h3>
            <StatusBadge tone={activeStorms.length > 0 ? 'live' : 'unavailable'} label={`${activeStorms.length} Active`} />
          </div>
          {activeStorms.length === 0 ? (
            <p className="text-xs text-slate-400">
              No open severe storm events reported in the latest NASA EONET feed.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-52 overflow-y-auto text-xs">
              {activeStorms.map((storm) => (
                <div key={storm.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-100 truncate">{storm.title}</div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400">
                      {storm.latitude.toFixed(2)}°, {storm.longitude.toFixed(2)}°
                      {storm.date ? ` · ${formatUtcTimestamp(storm.date)}` : ''}
                    </div>
                  </div>
                  {storm.sourceUrl ? (
                    <a
                      href={storm.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 shrink-0"
                    >
                      <span>{storm.sourceId}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Cyclone Predictive Modeling Status
            </h3>
            <StatusBadge tone="unavailable" label="Pending Dataset & Model" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            No cyclone track or intensity ML model is connected yet. Implementing cyclone genesis or wind-intensity prediction requires historical best-track archives (such as IBTrACS / IMD North Indian Ocean best-track data) alongside sea-surface temperature (SST), vertical wind shear, and mid-tropospheric humidity fields.
          </p>
        </div>
      </section>
    </div>
  );
};
