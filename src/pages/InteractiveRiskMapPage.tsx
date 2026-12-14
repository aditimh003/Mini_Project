import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type {
  EarthquakeEvent,
  EarthquakeResponse,
  EonetEvent,
  EonetResponse,
  MonitoredLocation,
  WeatherResponse,
} from '../types/hazard';
import { PRESET_LOCATIONS } from '../data/locations';
import { describeWeatherCode, formatUtcTimestamp } from '../services/weatherService';
import { RiskMap } from '../components/RiskMap';
import { StatusBadge } from '../components/StatusBadge';

interface InteractiveRiskMapPageProps {
  location: MonitoredLocation;
  weather: WeatherResponse | null;
  earthquakes: EarthquakeResponse | null;
  eonet: EonetResponse | null;
  onSelectLocation: (loc: MonitoredLocation) => void;
}

export const InteractiveRiskMapPage: React.FC<InteractiveRiskMapPageProps> = ({
  location,
  weather,
  earthquakes,
  eonet,
  onSelectLocation,
}) => {
  const [showStations, setShowStations] = useState(true);
  const [showEarthquakes, setShowEarthquakes] = useState(true);
  const [showEonet, setShowEonet] = useState(true);
  const [showExperimentalZone, setShowExperimentalZone] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<EarthquakeEvent | null>(null);
  const [selectedEonet, setSelectedEonet] = useState<EonetEvent | null>(null);

  return (
    <div className="space-y-4">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-semibold text-slate-100">
            Interactive Multi-Hazard Geospatial Map
          </h2>
          <p className="text-xs text-slate-400">
            Click any city marker, USGS seismic circle, or NASA EONET hazard marker to inspect coordinates, source attribution, and telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showStations}
              onChange={(e) => setShowStations(e.target.checked)}
              className="accent-cyan-500"
            />
            <span>City Forecast Points</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showEarthquakes}
              onChange={(e) => setShowEarthquakes(e.target.checked)}
              className="accent-orange-500"
            />
            <span>USGS Earthquakes</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showEonet}
              onChange={(e) => setShowEonet(e.target.checked)}
              className="accent-violet-500"
            />
            <span>NASA EONET Active Hazards</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showExperimentalZone}
              onChange={(e) => setShowExperimentalZone(e.target.checked)}
              className="accent-amber-500"
            />
            <span>Experimental ML Zone</span>
          </label>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-9">
          <RiskMap
            selectedLocation={location}
            presetLocations={PRESET_LOCATIONS}
            earthquakes={earthquakes?.events ?? []}
            eonetEvents={eonet?.events ?? []}
            showWeatherStations={showStations}
            showEarthquakes={showEarthquakes}
            showEonetEvents={showEonet}
            showModelReference={showExperimentalZone}
            height={540}
            zoom={5}
            onSelectLocation={onSelectLocation}
            onSelectEarthquake={(ev) => {
              setSelectedEonet(null);
              setSelectedEvent(ev);
            }}
            onSelectEonetEvent={(ev) => {
              setSelectedEvent(null);
              setSelectedEonet(ev);
            }}
          />
        </div>

        <div className="xl:col-span-3 space-y-4">
          {/* Selected Location Telemetry Panel */}
          <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Selected Location
              </h3>
              <StatusBadge tone="forecast" label="Open-Meteo" />
            </div>
            <div>
              <div className="text-base font-display font-semibold text-slate-100">
                {location.name}
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                {location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E
              </div>
            </div>
            {weather?.current ? (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/70 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Condition</span>
                  <span className="text-slate-200 font-sans">
                    {describeWeatherCode(weather.current.weather_code)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Temperature</span>
                  <span className="text-slate-100">{weather.current.temperature_2m.toFixed(1)} °C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Humidity</span>
                  <span className="text-slate-100">{Math.round(weather.current.relative_humidity_2m)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Rainfall</span>
                  <span className="text-slate-100">{weather.current.rain.toFixed(1)} mm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Wind Speed</span>
                  <span className="text-slate-100">{weather.current.wind_speed_10m.toFixed(1)} km/h</span>
                </div>
                {weather.coordinates.terrainSlopeDegrees !== null ? (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">DEM Slope</span>
                    <span className="text-slate-100">{weather.coordinates.terrainSlopeDegrees.toFixed(2)}°</span>
                  </div>
                ) : null}
                <div className="text-[11px] text-slate-500 pt-1">
                  Updated: {formatUtcTimestamp(weather.current.time)}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">Weather data unavailable.</div>
            )}
          </div>

          {/* Selected Event Inspector (USGS or NASA EONET) */}
          <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Event Inspector
              </h3>
              <StatusBadge
                tone="live"
                label={selectedEonet ? 'NASA EONET' : 'USGS'}
              />
            </div>

            {selectedEvent ? (
              <div className="space-y-2 text-xs">
                <div className="text-base font-mono font-semibold text-orange-400">
                  M {selectedEvent.magnitude !== null ? selectedEvent.magnitude.toFixed(1) : '—'}
                </div>
                <div className="text-slate-100 font-medium">{selectedEvent.place}</div>
                <div className="space-y-1 font-mono tabular-nums text-slate-400 text-[11px]">
                  <div>
                    Coords: {selectedEvent.latitude?.toFixed(3)}°, {selectedEvent.longitude?.toFixed(3)}°
                  </div>
                  <div>Depth: {selectedEvent.depthKm?.toFixed(1) ?? '—'} km</div>
                  <div>Time: {formatUtcTimestamp(selectedEvent.time)}</div>
                </div>
                {selectedEvent.url ? (
                  <a
                    href={selectedEvent.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 pt-1"
                  >
                    <span>View Official USGS Report</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            ) : selectedEonet ? (
              <div className="space-y-2 text-xs">
                <div className="text-xs font-semibold text-violet-300">
                  {selectedEonet.categoryTitle}
                </div>
                <div className="text-slate-100 font-medium">{selectedEonet.title}</div>
                <div className="space-y-1 font-mono tabular-nums text-slate-400 text-[11px]">
                  <div>
                    Coords: {selectedEonet.latitude.toFixed(3)}°, {selectedEonet.longitude.toFixed(3)}°
                  </div>
                  {selectedEonet.date ? <div>Reported: {formatUtcTimestamp(selectedEonet.date)}</div> : null}
                  {selectedEonet.magnitudeValue !== null ? (
                    <div>
                      Intensity: {selectedEonet.magnitudeValue} {selectedEonet.magnitudeUnit || ''}
                    </div>
                  ) : null}
                </div>
                {selectedEonet.sourceUrl ? (
                  <a
                    href={selectedEonet.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 pt-1"
                  >
                    <span>View {selectedEonet.sourceId} Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Click any USGS seismic circle or NASA EONET hazard marker on the map to inspect source-reported event metadata.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
