import React, { useEffect, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  ColorScheme,
  APILoadingStatus,
  useMap,
  useApiLoadingStatus,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import type { EarthquakeEvent, EonetEvent, MonitoredLocation } from '../types/hazard';
import { formatUtcTimestamp } from '../services/weatherService';

interface RiskMapProps {
  selectedLocation: MonitoredLocation;
  presetLocations?: MonitoredLocation[];
  earthquakes?: EarthquakeEvent[];
  eonetEvents?: EonetEvent[];
  showWeatherStations?: boolean;
  showEarthquakes?: boolean;
  showEonetEvents?: boolean;
  showModelReference?: boolean;
  height?: number;
  zoom?: number;
  onSelectLocation?: (location: MonitoredLocation) => void;
  onSelectEarthquake?: (event: EarthquakeEvent) => void;
  onSelectEonetEvent?: (event: EonetEvent) => void;
}

type GoogleMapStyleId = 'roadmap' | 'terrain' | 'hybrid';

const CameraSync: React.FC<{ lat: number; lng: number; zoom: number }> = ({ lat, lng, zoom }) => {
  const map = useMap();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!map) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      return;
    }
    map.panTo({ lat, lng });
    map.setZoom(zoom);
  }, [map, lat, lng, zoom]);

  return null;
};

const FloodModelReferenceCircle: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map) return;

    if (circleRef.current) {
      circleRef.current.setCenter({ lat, lng });
      return;
    }

    circleRef.current = new google.maps.Circle({
      map,
      center: { lat, lng },
      radius: 45000,
      strokeColor: '#F59E0B',
      strokeOpacity: 0.75,
      strokeWeight: 1.5,
      fillColor: '#F59E0B',
      fillOpacity: 0.08,
      clickable: false,
    });
  }, [map, lat, lng]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  return null;
};

interface InteractiveMarkerProps {
  position: google.maps.LatLngLiteral;
  title: string;
  zIndex?: number;
  isOpen: boolean;
  onClick: () => void;
  onClose: () => void;
  renderContent: () => React.ReactNode;
  children: React.ReactNode;
}

const InteractiveAdvancedMarker: React.FC<InteractiveMarkerProps> = ({
  position,
  title,
  zIndex,
  isOpen,
  onClick,
  onClose,
  renderContent,
  children,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={title}
        zIndex={zIndex}
        onClick={onClick}
        anchorLeft="-50%"
        anchorTop="-50%"
      >
        {children}
      </AdvancedMarker>
      {isOpen && marker ? (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={260}>
          {renderContent()}
        </InfoWindow>
      ) : null}
    </>
  );
};

interface RiskMapCanvasProps extends RiskMapProps {
  mapStyle: GoogleMapStyleId;
}

const RiskMapCanvas: React.FC<RiskMapCanvasProps> = ({
  selectedLocation,
  presetLocations = [],
  earthquakes = [],
  eonetEvents = [],
  showWeatherStations = true,
  showEarthquakes = true,
  showEonetEvents = true,
  showModelReference = false,
  zoom = 5,
  mapStyle,
  onSelectLocation,
  onSelectEarthquake,
  onSelectEonetEvent,
}) => {
  const apiStatus = useApiLoadingStatus();
  const [activeMarkerKey, setActiveMarkerKey] = useState<string | null>(null);

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#090E1A] text-slate-300 text-xs space-y-1.5">
        <div className="font-semibold text-amber-300">Google Maps Platform unavailable</div>
        <p className="text-slate-400 max-w-md">
          The Google Maps JavaScript API could not be initialized. Check the quota notification or API key configuration.
        </p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      defaultCenter={{ lat: selectedLocation.latitude, lng: selectedLocation.longitude }}
      defaultZoom={zoom}
      mapTypeId={mapStyle}
      colorScheme={ColorScheme.DARK}
      gestureHandling="greedy"
      mapTypeControl={false}
      streetViewControl={false}
      fullscreenControl={true}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
      onClick={() => setActiveMarkerKey(null)}
    >
      <CameraSync
        lat={selectedLocation.latitude}
        lng={selectedLocation.longitude}
        zoom={zoom}
      />

      {showModelReference ? (
        <FloodModelReferenceCircle
          lat={selectedLocation.latitude}
          lng={selectedLocation.longitude}
        />
      ) : null}

      {/* 1. Selected Monitoring Location (Open-Meteo Forecast Point) */}
      <InteractiveAdvancedMarker
        position={{ lat: selectedLocation.latitude, lng: selectedLocation.longitude }}
        title={`${selectedLocation.name} (Selected Forecast Point)`}
        zIndex={100}
        isOpen={activeMarkerKey === `selected:${selectedLocation.id}`}
        onClick={() => setActiveMarkerKey(`selected:${selectedLocation.id}`)}
        onClose={() => setActiveMarkerKey(null)}
        renderContent={() => (
          <div className="bg-[#0F1623] text-slate-100 p-2 rounded text-xs min-w-[190px] space-y-1">
            <div className="font-semibold text-slate-50">{selectedLocation.name}</div>
            <div className="text-cyan-400 text-[11px]">Selected Location · Open-Meteo Point</div>
            <div className="text-slate-400 font-mono text-[11px]">
              {selectedLocation.latitude.toFixed(4)}°N, {selectedLocation.longitude.toFixed(4)}°E
            </div>
          </div>
        )}
      >
        <div className="w-5 h-5 rounded-full bg-cyan-500/40 border-2 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.65)] cursor-pointer" />
      </InteractiveAdvancedMarker>

      {/* 2. Preset Regional Weather Reference Points */}
      {showWeatherStations
        ? presetLocations.map((loc) => {
            if (loc.id === selectedLocation.id) return null;
            const key = `station:${loc.id}`;
            return (
              <InteractiveAdvancedMarker
                key={key}
                position={{ lat: loc.latitude, lng: loc.longitude }}
                title={`${loc.name}, ${loc.state}`}
                zIndex={40}
                isOpen={activeMarkerKey === key}
                onClick={() => {
                  setActiveMarkerKey(key);
                  if (onSelectLocation) {
                    onSelectLocation(loc);
                  }
                }}
                onClose={() => setActiveMarkerKey(null)}
                renderContent={() => (
                  <div className="bg-[#0F1623] text-slate-100 p-2 rounded text-xs min-w-[175px] space-y-1">
                    <div className="font-semibold text-slate-50">
                      {loc.name}, {loc.state}
                    </div>
                    <div className="text-blue-300 text-[11px]">Weather Reference Point</div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                    </div>
                  </div>
                )}
              >
                <div className="w-3 h-3 rounded-full bg-blue-500/75 border border-blue-300 hover:scale-125 transition-transform cursor-pointer" />
              </InteractiveAdvancedMarker>
            );
          })
        : null}

      {/* 3. NASA EONET Active Natural Hazard Events */}
      {showEonetEvents
        ? eonetEvents.map((ev) => {
            const key = `eonet:${ev.id}`;
            const colorHex =
              ev.categoryId === 'severeStorms'
                ? '#A78BFA'
                : ev.categoryId === 'floods'
                  ? '#38BDF8'
                  : ev.categoryId === 'landslides'
                    ? '#FBBF24'
                    : '#E879F9';

            return (
              <InteractiveAdvancedMarker
                key={key}
                position={{ lat: ev.latitude, lng: ev.longitude }}
                title={`${ev.categoryTitle}: ${ev.title}`}
                zIndex={65}
                isOpen={activeMarkerKey === key}
                onClick={() => {
                  setActiveMarkerKey(key);
                  if (onSelectEonetEvent) {
                    onSelectEonetEvent(ev);
                  }
                }}
                onClose={() => setActiveMarkerKey(null)}
                renderContent={() => (
                  <div className="bg-[#0F1623] text-slate-100 p-2 rounded text-xs min-w-[205px] space-y-1">
                    <div className="font-semibold" style={{ color: colorHex }}>
                      {ev.categoryTitle} (NASA EONET)
                    </div>
                    <div className="text-slate-100">{ev.title}</div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      {ev.latitude.toFixed(2)}°, {ev.longitude.toFixed(2)}°
                      {ev.date ? (
                        <>
                          <br />
                          {formatUtcTimestamp(ev.date)}
                        </>
                      ) : null}
                    </div>
                  </div>
                )}
              >
                <div
                  className="w-3.5 h-3.5 rounded-full border-2 cursor-pointer hover:scale-125 transition-transform"
                  style={{
                    borderColor: colorHex,
                    backgroundColor: `${colorHex}55`,
                  }}
                />
              </InteractiveAdvancedMarker>
            );
          })
        : null}

      {/* 4. Source-Reported USGS Earthquakes */}
      {showEarthquakes
        ? earthquakes.map((eq) => {
            if (eq.latitude === null || eq.longitude === null) return null;
            const key = `eq:${eq.id}`;
            const mag = eq.magnitude ?? 2.0;
            const isHigh = mag >= 5.0;
            const isModerate = mag >= 4.0 && mag < 5.0;
            const strokeColor = isHigh ? '#EF4444' : isModerate ? '#F97316' : '#FBBF24';
            const sizePx = Math.round(Math.max(10, Math.min(28, mag * 4.5)));

            return (
              <InteractiveAdvancedMarker
                key={key}
                position={{ lat: eq.latitude, lng: eq.longitude }}
                title={`M ${mag.toFixed(1)} · ${eq.place}`}
                zIndex={isHigh ? 85 : isModerate ? 75 : 55}
                isOpen={activeMarkerKey === key}
                onClick={() => {
                  setActiveMarkerKey(key);
                  if (onSelectEarthquake) {
                    onSelectEarthquake(eq);
                  }
                }}
                onClose={() => setActiveMarkerKey(null)}
                renderContent={() => (
                  <div className="bg-[#0F1623] text-slate-100 p-2 rounded text-xs min-w-[210px] space-y-1">
                    <div className="font-semibold" style={{ color: strokeColor }}>
                      M {mag.toFixed(1)} Earthquake (USGS)
                    </div>
                    <div className="text-slate-200">{eq.place}</div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      Depth: {eq.depthKm !== null ? `${eq.depthKm.toFixed(1)} km` : 'N/A'}
                      <br />
                      Time: {formatUtcTimestamp(eq.time)}
                    </div>
                  </div>
                )}
              >
                <div
                  className="rounded-full border-2 cursor-pointer hover:scale-110 transition-transform"
                  style={{
                    width: sizePx,
                    height: sizePx,
                    borderColor: strokeColor,
                    backgroundColor: `${strokeColor}55`,
                  }}
                />
              </InteractiveAdvancedMarker>
            );
          })
        : null}
    </GoogleMap>
  );
};

export const RiskMap: React.FC<RiskMapProps> = (props) => {
  const {
    selectedLocation,
    eonetEvents = [],
    showWeatherStations = true,
    showEarthquakes = true,
    showEonetEvents = true,
    showModelReference = false,
    height = 380,
  } = props;

  const [mapStyle, setMapStyle] = useState<GoogleMapStyleId>('roadmap');
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  return (
    <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
            <span>Selected Forecast Point</span>
          </span>
          {showWeatherStations ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
              <span>City Stations</span>
            </span>
          ) : null}
          {showEarthquakes ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-orange-500 bg-orange-500/30 inline-block" />
              <span>USGS Seismic</span>
            </span>
          ) : null}
          {showEonetEvents && eonetEvents.length > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-violet-400 bg-violet-400/30 inline-block" />
              <span>NASA EONET Active Hazard</span>
            </span>
          ) : null}
          {showModelReference ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border border-dashed border-amber-400 inline-block" />
              <span>Experimental Model Zone</span>
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1 bg-slate-900/90 p-0.5 rounded border border-slate-800">
          <button
            type="button"
            onClick={() => setMapStyle('roadmap')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${
              mapStyle === 'roadmap' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Dark Map
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('terrain')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${
              mapStyle === 'terrain' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Terrain
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('hybrid')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${
              mapStyle === 'hybrid' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Satellite
          </button>
        </div>
      </div>

      <div style={{ height }} className="w-full relative bg-[#090E1A]">
        {apiKey ? (
          <RiskMapCanvas {...props} mapStyle={mapStyle} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-200">
              Google Maps Platform API Key Pending
            </div>
            <p className="max-w-md">
              Selected coordinate: {selectedLocation.name} ({selectedLocation.latitude.toFixed(4)}°N,{' '}
              {selectedLocation.longitude.toFixed(4)}°E). Configure VITE_GOOGLE_MAPS_API_KEY in Secrets to enable interactive Google Maps tiles.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
