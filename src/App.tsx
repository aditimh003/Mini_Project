/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { PRESET_LOCATIONS } from './data/locations';
import type {
  EarthquakeResponse,
  EonetResponse,
  ModelStatusResponse,
  MonitoredLocation,
  NavPageId,
  SystemHealthResponse,
  WeatherResponse,
} from './types/hazard';
import { fetchWeatherForLocation } from './services/weatherService';
import { fetchEarthquakes, type EarthquakeQueryOptions } from './services/earthquakeService';
import { fetchEonetEvents, fetchModelStatus, fetchSystemHealth } from './services/hazardService';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { HazardAssistantDrawer } from './components/HazardAssistantDrawer';
import { OverviewPage } from './pages/OverviewPage';
import { FloodIntelligencePage } from './pages/FloodIntelligencePage';
import { LandslideIntelligencePage } from './pages/LandslideIntelligencePage';
import { CycloneMonitoringPage } from './pages/CycloneMonitoringPage';
import { EarthquakeMonitoringPage } from './pages/EarthquakeMonitoringPage';
import { InteractiveRiskMapPage } from './pages/InteractiveRiskMapPage';
import { HistoricalAnalysisPage } from './pages/HistoricalAnalysisPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { AboutProjectPage } from './pages/AboutProjectPage';

export default function App() {
  const [activePage, setActivePage] = useState<NavPageId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const [selectedLocation, setSelectedLocation] = useState<MonitoredLocation>(PRESET_LOCATIONS[0]);

  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [eqFilters, setEqFilters] = useState<EarthquakeQueryOptions>({
    days: 7,
    minMagnitude: 2.5,
    region: 'india',
    limit: 150,
  });
  const [earthquakes, setEarthquakes] = useState<EarthquakeResponse | null>(null);
  const [eqLoading, setEqLoading] = useState(true);
  const [eqError, setEqError] = useState<string | null>(null);

  const [eonet, setEonet] = useState<EonetResponse | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatusResponse | null>(null);
  const [health, setHealth] = useState<SystemHealthResponse | null>(null);

  const loadWeather = useCallback(
    async (signal?: AbortSignal) => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetchWeatherForLocation(
          selectedLocation.latitude,
          selectedLocation.longitude,
          signal,
        );
        setWeather(res);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setWeatherError(err instanceof Error ? err.message : 'Unable to fetch weather data.');
        }
      } finally {
        setWeatherLoading(false);
      }
    },
    [selectedLocation.latitude, selectedLocation.longitude],
  );

  const loadEarthquakes = useCallback(
    async (signal?: AbortSignal) => {
      setEqLoading(true);
      setEqError(null);
      try {
        const res = await fetchEarthquakes(eqFilters, signal);
        setEarthquakes(res);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setEqError(err instanceof Error ? err.message : 'Unable to fetch USGS earthquake feed.');
        }
      } finally {
        setEqLoading(false);
      }
    },
    [eqFilters],
  );

  const loadSystemMetadata = useCallback(async (signal?: AbortSignal) => {
    const [healthRes, modelRes, eonetRes] = await Promise.allSettled([
      fetchSystemHealth(signal),
      fetchModelStatus(signal),
      fetchEonetEvents('all', 60, signal),
    ]);
    if (healthRes.status === 'fulfilled') setHealth(healthRes.value);
    if (modelRes.status === 'fulfilled') setModelStatus(modelRes.value);
    if (eonetRes.status === 'fulfilled') setEonet(eonetRes.value);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadWeather(controller.signal);
    return () => controller.abort();
  }, [loadWeather]);

  useEffect(() => {
    const controller = new AbortController();
    loadEarthquakes(controller.signal);
    return () => controller.abort();
  }, [loadEarthquakes]);

  useEffect(() => {
    const controller = new AbortController();
    loadSystemMetadata(controller.signal);
    return () => controller.abort();
  }, [loadSystemMetadata]);

  const handleRefreshAll = () => {
    loadWeather();
    loadEarthquakes();
    loadSystemMetadata();
  };

  const combinedError = weatherError || eqError;
  const lastUpdated = weather?.fetchedAt || earthquakes?.fetchedAt || null;

  const assistantContext = useMemo(
    () => ({
      activePage,
      selectedLocation: {
        name: selectedLocation.name,
        state: selectedLocation.state,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
      },
      weatherSummary: weather
        ? {
            source: weather.source,
            observationType: weather.observationType,
            fetchedAt: weather.fetchedAt,
            elevationMeters: weather.coordinates.elevationMeters,
            terrainSlopeDegrees: weather.coordinates.terrainSlopeDegrees,
            current: weather.current,
            riverDischargeAvailable: weather.riverDischarge.available,
            latestRiverDischargeM3s: weather.riverDischarge.daily?.river_discharge?.[0] ?? null,
            marine: weather.marine ?? null,
          }
        : { status: weatherError || 'Loading' },
      earthquakeSummary: earthquakes
        ? {
            source: earthquakes.source,
            region: earthquakes.region,
            count: earthquakes.count,
            query: earthquakes.query,
            topEvents: earthquakes.events.slice(0, 5),
          }
        : { status: eqError || 'Loading' },
      eonetSummary: eonet
        ? {
            source: eonet.source,
            activeCount: eonet.count,
            sampleEvents: eonet.events.slice(0, 6),
          }
        : null,
      modelStatus: modelStatus
        ? {
            floodConnected: modelStatus.flood.modelConnected,
            floodDataset: modelStatus.flood.datasetName,
            floodRecordedEvaluation: modelStatus.flood.recordedEvaluation,
            landslideStatus: modelStatus.landslide.status,
            cycloneStatus: modelStatus.cyclone.status,
            earthquakeStatus: modelStatus.earthquake.status,
          }
        : null,
    }),
    [activePage, selectedLocation, weather, weatherError, earthquakes, eqError, eonet, modelStatus],
  );

  const appShell = (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      {gmpQuotaExceeded ? (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      ) : null}

      <div className="flex-1 flex min-w-0">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          selectedLocation={selectedLocation}
          onSelectLocation={setSelectedLocation}
          lastUpdated={lastUpdated}
          weatherOk={!weatherError && Boolean(weather)}
          earthquakeOk={!eqError && Boolean(earthquakes)}
          eonetOk={Boolean(eonet)}
          loading={weatherLoading || eqLoading}
          errorMessage={combinedError}
          onRefresh={handleRefreshAll}
          onOpenAssistant={() => setAssistantOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {activePage === 'overview' ? (
            <OverviewPage
              location={selectedLocation}
              weather={weather}
              weatherLoading={weatherLoading}
              weatherError={weatherError}
              earthquakes={earthquakes}
              eqLoading={eqLoading}
              eqError={eqError}
              eonet={eonet}
              modelStatus={modelStatus}
              health={health}
              onNavigate={setActivePage}
              onSelectLocation={setSelectedLocation}
            />
          ) : null}

          {activePage === 'flood' ? (
            <FloodIntelligencePage
              location={selectedLocation}
              weather={weather}
              weatherLoading={weatherLoading}
              modelStatus={modelStatus}
            />
          ) : null}

          {activePage === 'landslide' ? (
            <LandslideIntelligencePage
              location={selectedLocation}
              weather={weather}
              weatherLoading={weatherLoading}
              modelStatus={modelStatus}
              eonet={eonet}
            />
          ) : null}

          {activePage === 'cyclone' ? (
            <CycloneMonitoringPage
              location={selectedLocation}
              weather={weather}
              weatherLoading={weatherLoading}
              modelStatus={modelStatus}
              eonet={eonet}
            />
          ) : null}

          {activePage === 'earthquake' ? (
            <EarthquakeMonitoringPage
              location={selectedLocation}
              earthquakes={earthquakes}
              loading={eqLoading}
              error={eqError}
              filters={eqFilters}
              onChangeFilters={setEqFilters}
              onRetry={() => loadEarthquakes()}
            />
          ) : null}

          {activePage === 'map' ? (
            <InteractiveRiskMapPage
              location={selectedLocation}
              weather={weather}
              earthquakes={earthquakes}
              eonet={eonet}
              onSelectLocation={setSelectedLocation}
            />
          ) : null}

          {activePage === 'historical' ? (
            <HistoricalAnalysisPage
              location={selectedLocation}
              earthquakes={earthquakes}
            />
          ) : null}

          {activePage === 'models' ? (
            <ModelPerformancePage modelStatus={modelStatus} />
          ) : null}

          {activePage === 'about' ? <AboutProjectPage /> : null}
        </main>

        <footer className="px-4 lg:px-6 py-4 border-t border-slate-800/70 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 max-w-[1440px] w-full mx-auto">
          <span>
            AI-Driven Multi-Hazard Prediction &amp; Risk Assessment · B.Tech CSE (AI &amp; ML) Prototype
          </span>
          <span>
            Data Sources: Google Maps Platform · Open-Meteo (Forecast, Elevation, Marine, Geocoding, GloFAS, ERA5) · USGS FDSNWS · NASA EONET v3
          </span>
        </footer>
        </div>
      </div>

      <HazardAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        contextSnapshot={assistantContext}
      />
    </div>
  );

  if (googleMapsApiKey) {
    return (
      <APIProvider
        apiKey={googleMapsApiKey}
        libraries={['marker']}
        language="en"
        region="IN"
      >
        {appShell}
      </APIProvider>
    );
  }

  return appShell;
}
