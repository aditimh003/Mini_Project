import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type {
  FloodPredictionResult,
  ModelStatusResponse,
  MonitoredLocation,
  WeatherResponse,
} from '../types/hazard';
import { requestFloodPrediction } from '../services/hazardService';
import { formatUtcTimestamp } from '../services/weatherService';
import { MetricCard } from '../components/MetricCard';
import { TrendChart } from '../components/TrendChart';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface FloodIntelligencePageProps {
  location: MonitoredLocation;
  weather: WeatherResponse | null;
  weatherLoading: boolean;
  modelStatus: ModelStatusResponse | null;
}

export const FloodIntelligencePage: React.FC<FloodIntelligencePageProps> = ({
  location,
  weather,
  weatherLoading,
  modelStatus,
}) => {
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState<FloodPredictionResult | null>(null);

  const hourlyFloodSeries = useMemo(() => {
    if (!weather?.hourly?.time) return [];
    return weather.hourly.time.slice(0, 72).map((iso, idx) => ({
      time: new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        hour12: false,
      }),
      rain: weather.hourly.rain[idx] ?? 0,
      humidity: weather.hourly.relative_humidity_2m[idx] ?? 0,
    }));
  }, [weather]);

  const dischargeSeries = useMemo(() => {
    const daily = weather?.riverDischarge?.daily;
    if (!weather?.riverDischarge?.available || !daily?.time) return [];
    return daily.time.map((dateStr, idx) => ({
      date: dateStr,
      discharge: daily.river_discharge[idx] ?? null,
      dischargeMax: daily.river_discharge_max?.[idx] ?? null,
    }));
  }, [weather]);

  const latestDischarge = useMemo(() => {
    const arr = weather?.riverDischarge?.daily?.river_discharge;
    if (!weather?.riverDischarge?.available || !arr) return null;
    return arr.find((v) => v !== null && v !== undefined) ?? null;
  }, [weather]);

  const dailyRainSum = useMemo(() => {
    if (!weather?.daily?.rain_sum) return null;
    return weather.daily.rain_sum.slice(0, 3).reduce((acc, v) => acc + (v || 0), 0);
  }, [weather]);

  const current = weather?.current;
  const timestamp = current?.time ? formatUtcTimestamp(current.time) : undefined;

  // Map feature availability honestly without substituting zeros
  const featureInputs = useMemo(() => {
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      rainfall: current ? current.rain : null,
      temperature: current ? current.temperature_2m : null,
      humidity: current ? current.relative_humidity_2m : null,
      riverDischarge: latestDischarge,
      waterLevel: null, // Ground river gauge unavailable
      elevation: weather?.coordinates?.elevationMeters ?? null,
      populationDensity: null,
      infrastructure: null,
      historicalFloods: null,
      landCover: null,
      soilType: null,
    };
  }, [location, current, latestDischarge, weather]);

  const handleTestInference = async () => {
    setPredictionLoading(true);
    try {
      const result = await requestFloodPrediction(featureInputs);
      setPredictionResult(result);
    } catch (err) {
      setPredictionResult({
        status: 'unavailable',
        experimentalWarning: 'Experimental model interface only — unsuitable for emergency decision-making.',
        message: err instanceof Error ? err.message : 'Model prediction endpoint failed.',
      });
    } finally {
      setPredictionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Honest Warning */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-display font-semibold text-slate-100">
              Flood Intelligence — {location.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Combines Open-Meteo meteorological forecasts, GloFAS hydrological discharge estimates, and the experimental Kaggle ML integration contract.
            </p>
          </div>
          <StatusBadge
            tone="experimental"
            label={modelStatus?.flood.modelConnected ? 'Experimental Model Connected' : 'Model Offline · Pending Schema/Artifact'}
          />
        </div>

        <div className="p-3.5 rounded-md bg-amber-950/30 border border-amber-800/50 flex items-start gap-3 text-xs text-amber-200/90">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-amber-300">
              Data-Quality &amp; Uncertainty Notice
            </div>
            <p className="leading-relaxed">
              Rainfall forecasts alone do not confirm a flood event. Furthermore, the initial offline experiment on{' '}
              <span className="font-mono">flood_risk_dataset_india.csv</span> achieved only{' '}
              <span className="font-mono">51.45%</span> accuracy and <span className="font-mono">51.71%</span> ROC-AUC with XGBoost — close to random guessing. This module is strictly academic and unsuitable for operational flood warning.
            </p>
          </div>
        </div>
      </section>

      {/* Live Weather & Hydrological Inputs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Current Rain (Hourly)"
          value={current ? current.rain.toFixed(1) : '—'}
          unit="mm"
          source="Open-Meteo Forecast (Estimate)"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Forecast"
          loading={weatherLoading}
        />
        <MetricCard
          label="72-Hour Forecast Rain"
          value={dailyRainSum !== null ? dailyRainSum.toFixed(1) : '—'}
          unit="mm"
          source="Open-Meteo 3-Day Sum"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Forecast"
          loading={weatherLoading}
        />
        <MetricCard
          label="Relative Humidity"
          value={current ? String(Math.round(current.relative_humidity_2m)) : '—'}
          unit="%"
          source="Open-Meteo Forecast (Estimate)"
          timestamp={timestamp}
          tone="forecast"
          statusLabel="Forecast"
          loading={weatherLoading}
        />
        <MetricCard
          label="River Discharge (GloFAS)"
          value={latestDischarge !== null ? latestDischarge.toFixed(2) : 'Unavailable'}
          unit={latestDischarge !== null ? 'm³/s' : undefined}
          source="Open-Meteo GloFAS Model"
          tone={latestDischarge !== null ? 'forecast' : 'unavailable'}
          statusLabel={latestDischarge !== null ? 'Hydro Model' : 'Unavailable'}
          footnote="Basin-scale model output, not CWC sensor"
          loading={weatherLoading}
        />
        <MetricCard
          label="River Water Level"
          value="Unavailable"
          source="Ground Gauge Required"
          tone="unavailable"
          statusLabel="Missing Input"
          footnote="Requires CWC / ground telemetry feed"
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TrendChart
          title="72-Hour Rainfall & Humidity Forecast"
          subtitle="Open-Meteo Forecast Model"
          data={hourlyFloodSeries}
          xKey="time"
          dualAxis
          leftUnit="mm"
          rightUnit="%"
          loading={weatherLoading}
          series={[
            { dataKey: 'rain', name: 'Rain', color: '#06B6D4', unit: 'mm', yAxisId: 'left' },
            { dataKey: 'humidity', name: 'Humidity', color: '#60A5FA', unit: '%', yAxisId: 'right' },
          ]}
        />
        <TrendChart
          title="7-Day River Discharge Projection (GloFAS)"
          subtitle={weather?.riverDischarge?.available ? 'Open-Meteo Flood API (m³/s)' : 'Basin data unavailable for coordinates'}
          data={dischargeSeries}
          xKey="date"
          variant="line"
          leftUnit="m³/s"
          loading={weatherLoading}
          emptyMessage="GloFAS river discharge grid is unavailable for this exact coordinate."
          series={[
            { dataKey: 'discharge', name: 'Mean Discharge', color: '#38BDF8', unit: 'm³/s' },
            { dataKey: 'dischargeMax', name: 'Max Ensemble', color: '#F59E0B', unit: 'm³/s' },
          ]}
        />
      </section>

      {/* Model Prediction Interface & Schema Inspection */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100 font-display">
                ML Model Integration Contract (`flood_xgboost_model.pkl`)
              </h3>
              <p className="text-xs text-slate-400">
                Dataset: <span className="font-mono">flood_risk_dataset_india.csv</span> (~10,000 rows × 14 cols) · Target:{' '}
                <span className="font-mono">Flood Occurred</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestInference}
              disabled={predictionLoading || !modelStatus?.flood.pythonServiceConfigured}
              title={
                modelStatus?.flood.pythonServiceConfigured
                  ? 'Send feature vector to connected Python ML backend'
                  : 'Disabled until an optional Python FastAPI backend is connected'
              }
              className="px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap"
            >
              {!modelStatus?.flood.pythonServiceConfigured
                ? 'Predictions Disabled (No Python Backend)'
                : predictionLoading
                  ? 'Running Inference...'
                  : 'Run Model Prediction'}
            </button>
          </div>

          {!modelStatus?.flood.pythonServiceConfigured ? (
            <div className="p-3.5 rounded-md bg-slate-900/90 border border-slate-700/80 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-200">
                <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Optional Python ML Backend Not Connected</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Live flood predictions are gracefully disabled because no external Python FastAPI service is deployed yet. Open-Meteo weather forecasts, GloFAS river discharge projections, and USGS earthquake monitoring continue operating normally.
              </p>
            </div>
          ) : null}

          {predictionResult ? (
            <div className="p-3.5 rounded-md bg-slate-900/90 border border-slate-700/80 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <Info className="w-4 h-4 shrink-0" />
                <span>{predictionResult.message}</span>
              </div>
              {predictionResult.missingInputs && predictionResult.missingInputs.length > 0 ? (
                <div className="text-slate-400">
                  Missing required inputs ({predictionResult.missingInputs.length}):{' '}
                  <span className="font-mono text-slate-300">
                    {predictionResult.missingInputs.join(', ')}
                  </span>
                </div>
              ) : null}
              <div className="text-[11px] text-slate-400">{predictionResult.experimentalWarning}</div>
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="text-left py-2 font-medium">Expected Feature</th>
                  <th className="text-left py-2 font-medium">Current Value</th>
                  <th className="text-left py-2 font-medium">Data Source / Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(modelStatus?.flood.expectedFeatures ?? []).map((feat) => {
                  const val = featureInputs[feat.key as keyof typeof featureInputs];
                  const hasVal = val !== null && val !== undefined;
                  return (
                    <tr key={feat.key}>
                      <td className="py-2 text-slate-200 font-medium">{feat.label}</td>
                      <td className="py-2 font-mono tabular-nums text-slate-300">
                        {hasVal ? `${typeof val === 'number' ? val.toFixed(2) : val} ${feat.unit}` : 'Missing'}
                      </td>
                      <td className="py-2 text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          {hasVal ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span>{feat.source}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 space-y-4">
          <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100 font-display">
              Recorded Baseline Evaluation (Offline Kaggle Study)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Before deploying <span className="font-mono">flood_xgboost_model.pkl</span>, schema alignment, unit conversions, and dataset label quality must be audited. Missing features such as water level or land cover are never zero-filled.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="text-left py-1.5 font-medium">Model</th>
                    <th className="text-right py-1.5 font-medium">Acc.</th>
                    <th className="text-right py-1.5 font-medium">F1</th>
                    <th className="text-right py-1.5 font-medium">ROC-AUC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                  {(modelStatus?.flood.recordedEvaluation ?? []).map((m) => (
                    <tr key={m.model} className="text-slate-200">
                      <td className="py-1.5 font-sans">{m.model}</td>
                      <td className="py-1.5 text-right">{m.accuracy.toFixed(2)}%</td>
                      <td className="py-1.5 text-right">{m.f1Score.toFixed(2)}%</td>
                      <td className="py-1.5 text-right text-amber-300">{m.rocAuc.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <RiskMap
            selectedLocation={location}
            showWeatherStations={false}
            showEarthquakes={false}
            showModelReference
            height={250}
            zoom={7}
          />
        </div>
      </section>
    </div>
  );
};
