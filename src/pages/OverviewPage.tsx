import React, { useMemo } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type {
  EarthquakeResponse,
  EonetResponse,
  ModelStatusResponse,
  MonitoredLocation,
  NavPageId,
  SystemHealthResponse,
  WeatherResponse,
} from '../types/hazard';
import { PRESET_LOCATIONS } from '../data/locations';
import { describeWeatherCode, formatUtcTimestamp } from '../services/weatherService';
import { MetricCard } from '../components/MetricCard';
import { TrendChart } from '../components/TrendChart';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface OverviewPageProps {
  location: MonitoredLocation;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  earthquakes: EarthquakeResponse | null;
  eqLoading: boolean;
  eqError: string | null;
  eonet: EonetResponse | null;
  modelStatus: ModelStatusResponse | null;
  health: SystemHealthResponse | null;
  onNavigate: (page: NavPageId) => void;
  onSelectLocation: (loc: MonitoredLocation) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  location,
  weather,
  weatherLoading,
  weatherError,
  earthquakes,
  eqLoading,
  eqError,
  eonet,
  modelStatus,
  health,
  onNavigate,
  onSelectLocation,
}) => {
  const hourlyChartData = useMemo(() => {
    if (!weather?.hourly?.time) return [];
    return weather.hourly.time.slice(0, 48).map((iso, idx) => ({
      time: new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        hour12: false,
      }),
      precipitation: weather.hourly.precipitation[idx] ?? 0,
      humidity: weather.hourly.relative_humidity_2m[idx] ?? 0,
      temperature: weather.hourly.temperature_2m[idx] ?? 0,
      windSpeed: weather.hourly.wind_speed_10m[idx] ?? 0,
    }));
  }, [weather]);

  const next24hRain = useMemo(() => {
    if (!weather?.hourly?.precipitation) return null;
    return weather.hourly.precipitation.slice(0, 24).reduce((sum, v) => sum + (v || 0), 0);
  }, [weather]);

  const latestSoilMoisture = useMemo(() => {
    const arr = weather?.hourly?.soil_moisture_0_to_7cm;
    if (!arr || arr.length === 0) return null;
    const valid = arr.find((v) => v !== null && v !== undefined);
    return valid ?? null;
  }, [weather]);

  const latestDischarge = useMemo(() => {
    const arr = weather?.riverDischarge?.daily?.river_discharge;
    if (!weather?.riverDischarge?.available || !arr) return null;
    const valid = arr.find((v) => v !== null && v !== undefined);
    return valid ?? null;
  }, [weather]);

  const maxEqMagnitude = useMemo(() => {
    if (!earthquakes?.events?.length) return null;
    return earthquakes.events.reduce(
      (max, e) => (e.magnitude !== null && e.magnitude > max ? e.magnitude : max),
      0,
    );
  }, [earthquakes]);

  const current = weather?.current;
  const weatherTimeLabel = current?.time ? formatUtcTimestamp(current.time) : undefined;

  return (
    <div className="space-y-6">
      {/* Location & Operational Context Header */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-cyan-400 font-medium">Selected Region</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
            </span>
            {weather?.coordinates?.elevationMeters !== null && weather?.coordinates?.elevationMeters !== undefined ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Elev. {Math.round(weather.coordinates.elevationMeters)} m
                </span>
              </>
            ) : null}
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-semibold text-slate-100">
            {location.name}, {location.state}
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl">{location.zoneNote}</p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5 text-xs">
          <StatusBadge
            tone={weatherError ? 'unavailable' : 'forecast'}
            label={weatherError ? 'Weather Feed Unavailable' : 'Open-Meteo Forecast Estimate'}
            detail={current ? describeWeatherCode(current.weather_code) : undefined}
          />
          <span className="text-slate-400">
            Weather model estimates are distinct from ground-sensor observations and official warnings.
          </span>
        </div>
      </section>

      {/* Four Hazard Summary Cards */}
      <section aria-label="Hazard Category Overview">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200 font-display">
            Hazard Domain Summary
          </h3>
          <span className="text-xs text-slate-400">
            Click a hazard module for detailed diagnostics
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Flood Summary */}
          <button
            type="button"
            onClick={() => onNavigate('flood')}
            className="text-left bg-[#0F1623] border border-slate-800/90 hover:border-cyan-500/40 rounded-lg p-4 transition-colors flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-sm font-semibold text-slate-100 font-display">Flood</span>
              <StatusBadge
                tone="experimental"
                label={modelStatus?.flood.modelConnected ? 'Experimental ML' : 'Model Offline'}
              />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-mono tabular-nums font-semibold text-slate-100">
                {next24hRain !== null ? `${next24hRain.toFixed(1)} mm` : '—'}
                <span className="text-xs font-normal text-slate-400 ml-1.5">24h forecast rain</span>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                GloFAS discharge: {latestDischarge !== null ? `${latestDischarge.toFixed(1)} m³/s` : 'Unavailable'}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
              <span>XGBoost baseline ROC-AUC: 51.71%</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </button>

          {/* Landslide Summary */}
          <button
            type="button"
            onClick={() => onNavigate('landslide')}
            className="text-left bg-[#0F1623] border border-slate-800/90 hover:border-cyan-500/40 rounded-lg p-4 transition-colors flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-sm font-semibold text-slate-100 font-display">Landslide</span>
              <StatusBadge tone="unavailable" label="Model Not Connected" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-mono tabular-nums font-semibold text-slate-100">
                {latestSoilMoisture !== null ? `${latestSoilMoisture.toFixed(3)} m³/m³` : '—'}
                <span className="text-xs font-normal text-slate-400 ml-1.5">soil moisture</span>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Elevation:{' '}
                {weather?.coordinates?.elevationMeters !== null && weather?.coordinates?.elevationMeters !== undefined
                  ? `${Math.round(weather.coordinates.elevationMeters)} m`
                  : '—'}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
              <span>Monitoring rainfall &amp; moisture only</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </button>

          {/* Cyclone Summary */}
          <button
            type="button"
            onClick={() => onNavigate('cyclone')}
            className="text-left bg-[#0F1623] border border-slate-800/90 hover:border-cyan-500/40 rounded-lg p-4 transition-colors flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-sm font-semibold text-slate-100 font-display">Cyclone</span>
              <StatusBadge tone="unavailable" label="Model Pending" />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-mono tabular-nums font-semibold text-slate-100">
                {current ? `${current.wind_speed_10m.toFixed(1)} km/h` : '—'}
                <span className="text-xs font-normal text-slate-400 ml-1.5">10m wind</span>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                MSL Pressure: {current?.pressure_msl ? `${current.pressure_msl.toFixed(1)} hPa` : 'Unavailable'}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
              <span>Surface wind tracking · Not IMD track</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </button>

          {/* Earthquake Summary */}
          <button
            type="button"
            onClick={() => onNavigate('earthquake')}
            className="text-left bg-[#0F1623] border border-slate-800/90 hover:border-cyan-500/40 rounded-lg p-4 transition-colors flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-sm font-semibold text-slate-100 font-display">Earthquake</span>
              <StatusBadge
                tone={eqError ? 'unavailable' : 'live'}
                label={eqError ? 'Feed Error' : 'USGS Catalog'}
              />
            </div>
            <div className="space-y-1">
              <div className="text-lg font-mono tabular-nums font-semibold text-slate-100">
                {earthquakes ? `${earthquakes.count}` : '—'}
                <span className="text-xs font-normal text-slate-400 ml-1.5">events (7d · M2.5+)</span>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Peak Mag: {maxEqMagnitude ? `M ${maxEqMagnitude.toFixed(1)}` : 'None in range'}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
              <span>Observed events only · Not prediction</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
            </div>
          </button>
        </div>
      </section>

      {/* Current Weather Conditions */}
      <section aria-label="Current Meteorological Conditions">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200 font-display">
            Current Weather Conditions — {location.name}
          </h3>
          <span className="text-xs text-slate-400">
            Source: Open-Meteo Forecast API (Grid {weather?.coordinates?.gridLat?.toFixed(2) ?? '—'}°,{' '}
            {weather?.coordinates?.gridLon?.toFixed(2) ?? '—'}°)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricCard
            label="Air Temperature (2m)"
            value={current ? current.temperature_2m.toFixed(1) : '—'}
            unit="°C"
            source="Open-Meteo Forecast"
            timestamp={weatherTimeLabel}
            tone="forecast"
            statusLabel="Estimate"
            footnote={current ? `Feels like ${current.apparent_temperature.toFixed(1)} °C` : undefined}
            loading={weatherLoading}
          />
          <MetricCard
            label="Relative Humidity (2m)"
            value={current ? String(Math.round(current.relative_humidity_2m)) : '—'}
            unit="%"
            source="Open-Meteo Forecast"
            timestamp={weatherTimeLabel}
            tone="forecast"
            statusLabel="Estimate"
            loading={weatherLoading}
          />
          <MetricCard
            label="Current Rainfall"
            value={current ? current.rain.toFixed(1) : '—'}
            unit="mm"
            source="Open-Meteo Forecast"
            timestamp={weatherTimeLabel}
            tone="forecast"
            statusLabel="Estimate"
            footnote={`Total precip: ${current ? current.precipitation.toFixed(1) : '—'} mm`}
            loading={weatherLoading}
          />
          <MetricCard
            label="Wind Speed (10m)"
            value={current ? current.wind_speed_10m.toFixed(1) : '—'}
            unit="km/h"
            source="Open-Meteo Forecast"
            timestamp={weatherTimeLabel}
            tone="forecast"
            statusLabel="Estimate"
            footnote={current?.wind_gusts_10m ? `Gusts up to ${current.wind_gusts_10m.toFixed(1)} km/h` : undefined}
            loading={weatherLoading}
          />
          <MetricCard
            label="Atmospheric Pressure (MSL)"
            value={current?.pressure_msl ? current.pressure_msl.toFixed(1) : 'Unavailable'}
            unit={current?.pressure_msl ? 'hPa' : undefined}
            source="Open-Meteo Forecast"
            timestamp={weatherTimeLabel}
            tone={current?.pressure_msl ? 'forecast' : 'unavailable'}
            statusLabel={current?.pressure_msl ? 'Estimate' : 'Missing'}
            loading={weatherLoading}
          />
        </div>
      </section>

      {/* Environmental Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TrendChart
          title="48-Hour Precipitation & Humidity Forecast"
          subtitle="Open-Meteo Hourly Model Output"
          data={hourlyChartData}
          xKey="time"
          dualAxis
          leftUnit="mm"
          rightUnit="%"
          loading={weatherLoading}
          series={[
            { dataKey: 'precipitation', name: 'Precipitation', color: '#06B6D4', unit: 'mm', yAxisId: 'left' },
            { dataKey: 'humidity', name: 'Humidity', color: '#3B82F6', unit: '%', yAxisId: 'right' },
          ]}
        />
        <TrendChart
          title="48-Hour Temperature & Wind Speed Forecast"
          subtitle="Open-Meteo Hourly Model Output"
          data={hourlyChartData}
          xKey="time"
          variant="line"
          dualAxis
          leftUnit="°C"
          rightUnit="km/h"
          loading={weatherLoading}
          series={[
            { dataKey: 'temperature', name: 'Temperature', color: '#F59E0B', unit: '°C', yAxisId: 'left' },
            { dataKey: 'windSpeed', name: 'Wind Speed', color: '#38BDF8', unit: 'km/h', yAxisId: 'right' },
          ]}
        />
      </section>

      {/* Map + Recent Verified Seismic Events */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200 font-display">
              Geospatial Context &amp; Recent Seismic Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Open Full Risk Map →
            </button>
          </div>
          <RiskMap
            selectedLocation={location}
            presetLocations={PRESET_LOCATIONS}
            earthquakes={earthquakes?.events ?? []}
            eonetEvents={eonet?.events ?? []}
            showEonetEvents
            height={360}
            zoom={5}
            onSelectLocation={onSelectLocation}
          />
        </div>

        <div className="xl:col-span-5 bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100 font-display">
                Recent Source-Reported Earthquakes
              </h3>
              <p className="text-xs text-slate-400">
                USGS FDSNWS · Past 7 days · M ≥ 2.5 · India region
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('earthquake')}
              className="text-xs text-cyan-400 hover:text-cyan-300 shrink-0"
            >
              View All →
            </button>
          </div>

          {eqLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-11 rounded bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : eqError ? (
            <div className="p-4 rounded border border-rose-900/50 bg-rose-950/30 text-xs text-rose-200">
              {eqError}
            </div>
          ) : !earthquakes || earthquakes.events.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded">
              No USGS events ≥ M2.5 reported in this regional window.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 overflow-y-auto max-h-[290px]">
              {earthquakes.events.slice(0, 7).map((ev) => (
                <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-medium text-slate-100 truncate">{ev.place}</div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Depth {ev.depthKm !== null ? `${ev.depthKm.toFixed(1)} km` : '—'} ·{' '}
                      {formatUtcTimestamp(ev.time)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono tabular-nums text-xs font-semibold ${
                        (ev.magnitude ?? 0) >= 5
                          ? 'text-rose-400'
                          : (ev.magnitude ?? 0) >= 4
                            ? 'text-orange-400'
                            : 'text-amber-300'
                      }`}
                    >
                      M {ev.magnitude !== null ? ev.magnitude.toFixed(1) : '—'}
                    </span>
                    {ev.url ? (
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-cyan-400"
                        title="Open official USGS event page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Data Freshness & Model Evaluation Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Data Source Freshness &amp; Integration Status
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {health?.timestamp ? formatUtcTimestamp(health.timestamp) : '—'}
            </span>
          </div>
          <div className="divide-y divide-slate-800/70 text-xs">
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">Open-Meteo Weather, Marine, Slope &amp; GloFAS</span>
              <StatusBadge tone={weather ? 'forecast' : 'unavailable'} label={weather ? 'Active' : 'Pending'} />
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">USGS Earthquake Catalog (FDSNWS)</span>
              <StatusBadge tone={earthquakes ? 'live' : 'unavailable'} label={earthquakes ? 'Active' : 'Pending'} />
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">NASA EONET Active Natural Events (v3)</span>
              <StatusBadge
                tone={eonet ? 'live' : 'unavailable'}
                label={eonet ? `${eonet.count} Open Events` : 'Pending'}
              />
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">Flood XGBoost Pipeline (`flood_xgboost_model.pkl`)</span>
              <StatusBadge
                tone={modelStatus?.flood.modelConnected ? 'experimental' : 'unavailable'}
                label={modelStatus?.flood.modelConnected ? 'Connected' : 'Optional Python Backend Off'}
              />
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">Google Maps Platform (Maps JS &amp; Advanced Markers)</span>
              <StatusBadge
                tone={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'live' : 'unavailable'}
                label={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'API Key Linked' : 'Key Missing'}
              />
            </div>
            <div className="py-2 flex items-center justify-between gap-2">
              <span className="text-slate-300">Hazard Insights Assistant (Gemini Server API)</span>
              <StatusBadge
                tone={health?.services.geminiAssistant.configured ? 'live' : 'unavailable'}
                label={health?.services.geminiAssistant.configured ? 'Configured' : 'API Key Required'}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Recorded Flood ML Baseline Summary
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="text-xs text-cyan-400 hover:text-cyan-300"
            >
              Full Evaluation →
            </button>
          </div>
          <p className="text-xs text-slate-400">
            Previously recorded offline Kaggle experiment (`flood_risk_dataset_india.csv`). Metrics are near chance level (~0.50 ROC-AUC) and require dataset/feature investigation before deployment.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="text-left py-2 font-medium">Model</th>
                  <th className="text-right py-2 font-medium">Accuracy</th>
                  <th className="text-right py-2 font-medium">F1-Score</th>
                  <th className="text-right py-2 font-medium">ROC-AUC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                {(modelStatus?.flood.recordedEvaluation ?? []).map((row) => (
                  <tr key={row.model} className="text-slate-200">
                    <td className="py-1.5 font-sans">{row.model}</td>
                    <td className="py-1.5 text-right">{row.accuracy.toFixed(2)}%</td>
                    <td className="py-1.5 text-right">{row.f1Score.toFixed(2)}%</td>
                    <td className="py-1.5 text-right text-amber-300">{row.rocAuc.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
