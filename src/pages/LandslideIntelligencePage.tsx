import React, { useMemo } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';
import type {
  EonetResponse,
  ModelStatusResponse,
  MonitoredLocation,
  WeatherResponse,
} from '../types/hazard';
import { formatUtcTimestamp } from '../services/weatherService';
import { MetricCard } from '../components/MetricCard';
import { TrendChart } from '../components/TrendChart';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface LandslideIntelligencePageProps {
  location: MonitoredLocation;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  modelStatus: ModelStatusResponse | null;
  eonet: EonetResponse | null;
}

export const LandslideIntelligencePage: React.FC<LandslideIntelligencePageProps> = ({
  location,
  weather,
  weatherLoading,
  modelStatus,
  eonet,
}) => {
  const hourlySeries = useMemo(() => {
    if (!weather?.hourly?.time) return [];
    return weather.hourly.time.slice(0, 72).map((iso, idx) => ({
      time: new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        hour12: false,
      }),
      precipitation: weather.hourly.precipitation[idx] ?? 0,
      soilMoisture: weather.hourly.soil_moisture_0_to_7cm?.[idx] ?? null,
      soilMoistureDeep: weather.hourly.soil_moisture_7_to_28cm?.[idx] ?? null,
    }));
  }, [weather]);

  const rain72h = useMemo(() => {
    if (!weather?.hourly?.precipitation) return null;
    return weather.hourly.precipitation.slice(0, 72).reduce((acc, v) => acc + (v || 0), 0);
  }, [weather]);

  const currentMoisture = useMemo(() => {
    const arr = weather?.hourly?.soil_moisture_0_to_7cm;
    if (!arr) return null;
    return arr.find((v) => v !== null && v !== undefined) ?? null;
  }, [weather]);

  const deepMoisture = useMemo(() => {
    const arr = weather?.hourly?.soil_moisture_7_to_28cm;
    if (!arr) return null;
    return arr.find((v) => v !== null && v !== undefined) ?? null;
  }, [weather]);

  const landslideEonet = useMemo(() => {
    return (eonet?.events ?? []).filter((e) => e.categoryId === 'landslides');
  }, [eonet]);

  const current = weather?.current;
  const timestamp = current?.time ? formatUtcTimestamp(current.time) : undefined;
  const elevation = weather?.coordinates?.elevationMeters;
  const slopeDeg = weather?.coordinates?.terrainSlopeDegrees;

  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-display font-semibold text-slate-100">
            Landslide Intelligence — {location.name}
          </h2>
          <p className="text-xs text-slate-400">
            Tracks forecast precipitation, surface &amp; root-zone soil moisture, 5-point DEM terrain slope, and NASA EONET landslide reports.
          </p>
        </div>
        <StatusBadge tone="unavailable" label={modelStatus?.landslide.status || 'Model Not Connected'} />
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="72-Hour Forecast Precipitation"
          value={rain72h !== null ? rain72h.toFixed(1) : '—'}
          unit="mm"
          source="Open-Meteo Forecast Sum"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Estimate"
          loading={weatherLoading}
        />
        <MetricCard
          label="Soil Moisture (0–7 cm)"
          value={currentMoisture !== null ? currentMoisture.toFixed(3) : 'Unavailable'}
          unit={currentMoisture !== null ? 'm³/m³' : undefined}
          source="Open-Meteo Land Surface Model"
          timestamp={timestamp}
          tone={currentMoisture !== null ? 'forecast' : 'unavailable'}
          statusLabel={currentMoisture !== null ? 'Estimate' : 'Unavailable'}
          footnote={deepMoisture !== null ? `7–28 cm layer: ${deepMoisture.toFixed(3)} m³/m³` : undefined}
          loading={weatherLoading}
        />
        <MetricCard
          label="Site Elevation"
          value={elevation !== null && elevation !== undefined ? String(Math.round(elevation)) : 'Unavailable'}
          unit={elevation !== null && elevation !== undefined ? 'm' : undefined}
          source="Open-Meteo Elevation API"
          tone={elevation !== null && elevation !== undefined ? 'live' : 'unavailable'}
          statusLabel="DEM Estimate"
          loading={weatherLoading}
        />
        <MetricCard
          label="Terrain Slope (DEM Gradient)"
          value={slopeDeg !== null && slopeDeg !== undefined ? slopeDeg.toFixed(2) : 'Unavailable'}
          unit={slopeDeg !== null && slopeDeg !== undefined ? '°' : undefined}
          source="Open-Meteo 5-Point DEM"
          tone={slopeDeg !== null && slopeDeg !== undefined ? 'live' : 'unavailable'}
          statusLabel={slopeDeg !== null && slopeDeg !== undefined ? 'DEM Computed' : 'Unavailable'}
          footnote="Central-difference over ±0.005° (~550m)"
          loading={weatherLoading}
        />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <TrendChart
            title="72-Hour Precipitation & Multi-Layer Soil Moisture"
            subtitle="Open-Meteo Hourly Forecast (0–7 cm & 7–28 cm)"
            data={hourlySeries}
            xKey="time"
            dualAxis
            leftUnit="mm"
            rightUnit="m³/m³"
            loading={weatherLoading}
            series={[
              { dataKey: 'precipitation', name: 'Precipitation', color: '#06B6D4', unit: 'mm', yAxisId: 'left' },
              { dataKey: 'soilMoisture', name: 'Moisture 0–7cm', color: '#10B981', unit: 'm³/m³', yAxisId: 'right' },
              { dataKey: 'soilMoistureDeep', name: 'Moisture 7–28cm', color: '#38BDF8', unit: 'm³/m³', yAxisId: 'right' },
            ]}
          />
        </div>
        <div className="xl:col-span-5">
          <RiskMap
            selectedLocation={location}
            eonetEvents={landslideEonet}
            showWeatherStations={false}
            showEarthquakes={false}
            showEonetEvents
            height={325}
            zoom={7}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              ML Model Integration Status &amp; NASA EONET Feed
            </h3>
            <StatusBadge tone="unavailable" label="Model Not Connected" />
          </div>
          <div className="p-3.5 rounded bg-slate-900/80 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              No validated landslide prediction model or training dataset is connected. Before integrating any dataset, its actual target column (without assuming names like{' '}
              <span className="font-mono">landslide_occurred</span>), coordinate precision, slope features, and class imbalance must be inspected.
            </p>
          </div>
          <div className="text-xs text-slate-400 space-y-1.5">
            <div className="font-medium text-slate-300">
              Active NASA EONET Landslide Events ({landslideEonet.length}):
            </div>
            {landslideEonet.length === 0 ? (
              <p>No active open landslide events reported in the latest NASA EONET v3 feed.</p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {landslideEonet.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">{ev.title}</span>
                    {ev.sourceUrl ? (
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 shrink-0"
                      >
                        <span>NASA EONET</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100 font-display">
            Physical Risk Factors &amp; Data Uncertainty
          </h3>
          <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
            <li>
              <strong>Antecedent Moisture &amp; Pore Pressure:</strong> Prolonged rainfall saturates both surface (0–7 cm) and deeper (7–28 cm) soil layers, reducing shear strength on steep slopes.
            </li>
            <li>
              <strong>DEM Slope Angle Estimation:</strong> Calculated via central difference over a ±0.005° (~550 m) grid from the Open-Meteo Elevation API. Steep micro-slopes (&lt;100 m road cuts) can exceed this mesoscale estimate.
            </li>
            <li>
              <strong>Source Limitations:</strong> Open-Meteo soil moisture represents model estimates rather than localized geotechnical piezometer readings.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
};
