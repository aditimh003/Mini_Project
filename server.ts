import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const RECORDED_FLOOD_METRICS = [
  {
    model: 'Logistic Regression',
    accuracy: 49.65,
    f1Score: 53.49,
    rocAuc: 49.85,
    precision: null,
    recall: null,
    source: 'Previously recorded offline Kaggle experiment',
  },
  {
    model: 'Decision Tree',
    accuracy: 50.55,
    f1Score: 43.45,
    rocAuc: 51.18,
    precision: null,
    recall: null,
    source: 'Previously recorded offline Kaggle experiment',
  },
  {
    model: 'Random Forest',
    accuracy: 51.45,
    f1Score: 52.05,
    rocAuc: 50.52,
    precision: null,
    recall: null,
    source: 'Previously recorded offline Kaggle experiment',
  },
  {
    model: 'Gradient Boosting',
    accuracy: 51.35,
    f1Score: 53.24,
    rocAuc: 51.12,
    precision: null,
    recall: null,
    source: 'Previously recorded offline Kaggle experiment',
  },
  {
    model: 'XGBoost',
    accuracy: 51.45,
    f1Score: 54.13,
    rocAuc: 51.71,
    precision: null,
    recall: null,
    source: 'Previously recorded offline Kaggle experiment',
  },
];

const FLOOD_EXPECTED_FEATURES = [
  { key: 'latitude', label: 'Latitude', unit: 'deg', source: 'Selected coordinate / Open-Meteo' },
  { key: 'longitude', label: 'Longitude', unit: 'deg', source: 'Selected coordinate / Open-Meteo' },
  { key: 'rainfall', label: 'Rainfall', unit: 'mm', source: 'Open-Meteo Forecast API (estimate)' },
  { key: 'temperature', label: 'Temperature', unit: '°C', source: 'Open-Meteo Forecast API (estimate)' },
  { key: 'humidity', label: 'Relative Humidity', unit: '%', source: 'Open-Meteo Forecast API (estimate)' },
  { key: 'riverDischarge', label: 'River Discharge', unit: 'm³/s', source: 'Open-Meteo GloFAS Flood API (model output, basin-dependent)' },
  { key: 'waterLevel', label: 'Water Level', unit: 'm', source: 'Missing — requires hydrological ground gauge (CWC)' },
  { key: 'elevation', label: 'Elevation', unit: 'm', source: 'Open-Meteo Elevation API (DEM estimate)' },
  { key: 'populationDensity', label: 'Population Density', unit: 'people/km²', source: 'Missing — requires census / geospatial layer' },
  { key: 'infrastructure', label: 'Infrastructure Index', unit: 'score/category', source: 'Missing — requires dataset schema inspection' },
  { key: 'historicalFloods', label: 'Historical Flood Occurrences', unit: 'count/flag', source: 'Missing — requires historical flood inventory' },
  { key: 'landCover', label: 'Land Cover', unit: 'category', source: 'Missing — requires LULC classification' },
  { key: 'soilType', label: 'Soil Type', unit: 'category', source: 'Missing — requires soil taxonomy dataset' },
];

function parseCoordinate(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = Date.parse(value);
  return !Number.isNaN(parsed);
}

function checkArtifactExists(filenames: string[]): string | null {
  const candidateDirs = [
    __dirname,
    path.join(__dirname, 'models'),
    path.join(__dirname, 'data'),
    path.join(__dirname, 'ml'),
  ];
  for (const dir of candidateDirs) {
    for (const file of filenames) {
      const target = path.join(dir, file);
      if (fs.existsSync(target)) {
        return path.relative(__dirname, target);
      }
    }
  }
  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MultiHazardIntelligencePrototype/1.0',
    },
  });
  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Upstream HTTP ${response.status}: ${bodyText.slice(0, 200)}`);
  }
  return response.json();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & artifact discovery endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const floodModelPath = checkArtifactExists(['flood_xgboost_model.pkl']);
    const floodDatasetPath = checkArtifactExists(['flood_risk_dataset_india.csv']);
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const geminiConfigured = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');
    const pythonServiceUrl = process.env.PYTHON_ML_SERVICE_URL?.trim() || null;

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        openMeteo: { provider: 'Open-Meteo Forecast, Elevation, Historical, Marine & GloFAS Flood APIs', status: 'available' },
        openMeteoGeocoding: { provider: 'Open-Meteo Geocoding API', status: 'available' },
        usgsEarthquake: { provider: 'USGS Earthquake Hazards Program (FDSNWS)', status: 'available' },
        nasaEonet: { provider: 'NASA EONET v3 Active Natural Events API', status: 'available' },
        geminiAssistant: {
          provider: 'Gemini API (server-side)',
          configured: geminiConfigured,
        },
        mlPipeline: {
          floodModelArtifact: floodModelPath,
          floodDatasetArtifact: floodDatasetPath,
          pythonServiceConfigured: Boolean(pythonServiceUrl),
        },
      },
    });
  });

  // Open-Meteo Geocoding API
  app.get('/api/geocode', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 80) {
      res.status(400).json({ error: 'Search query q must be between 2 and 80 characters.' });
      return;
    }

    try {
      const params = new URLSearchParams({
        name: rawQuery,
        count: '8',
        language: 'en',
        format: 'json',
      });
      const data = await fetchJsonWithTimeout(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`, 8000);
      const results = Array.isArray(data?.results)
        ? data.results.map((r: Record<string, unknown>) => ({
            id: Number(r.id),
            name: String(r.name || ''),
            state: typeof r.admin1 === 'string' ? r.admin1 : typeof r.country === 'string' ? r.country : '',
            country: typeof r.country === 'string' ? r.country : '',
            countryCode: typeof r.country_code === 'string' ? r.country_code : '',
            latitude: Number(r.latitude),
            longitude: Number(r.longitude),
            elevation: typeof r.elevation === 'number' ? r.elevation : null,
          }))
        : [];

      res.json({
        fetchedAt: new Date().toISOString(),
        source: 'Open-Meteo Geocoding API',
        results,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Geocoding lookup failed.';
      res.status(502).json({ error: message });
    }
  });

  // NASA EONET v3 Active Natural Hazard Events API
  app.get('/api/events/eonet', async (req: Request, res: Response) => {
    const limitRaw = Number(req.query.limit ?? 50);
    const limit = Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 100 ? Math.floor(limitRaw) : 50;
    const category = typeof req.query.category === 'string' && req.query.category !== 'all' ? req.query.category.trim() : '';

    try {
      const params = new URLSearchParams({
        status: 'open',
        limit: String(limit),
      });
      if (category) {
        params.set('category', category);
      }

      const data = await fetchJsonWithTimeout(`https://eonet.gsfc.nasa.gov/api/v3/events?${params.toString()}`, 10000);
      const events = Array.isArray(data?.events)
        ? data.events
            .map((ev: Record<string, unknown>) => {
              const categories = Array.isArray(ev.categories) ? ev.categories : [];
              const firstCat = (categories[0] || {}) as Record<string, unknown>;
              const geometryList = Array.isArray(ev.geometry) ? ev.geometry : [];
              const latestGeom = (geometryList[geometryList.length - 1] || {}) as Record<string, unknown>;
              const coords = Array.isArray(latestGeom.coordinates) ? latestGeom.coordinates : [null, null];
              const sources = Array.isArray(ev.sources) ? ev.sources : [];
              const firstSource = (sources[0] || {}) as Record<string, unknown>;

              const lon = typeof coords[0] === 'number' ? coords[0] : null;
              const lat = typeof coords[1] === 'number' ? coords[1] : null;

              return {
                id: String(ev.id || ''),
                title: String(ev.title || 'Unnamed Natural Event'),
                categoryId: typeof firstCat.id === 'string' ? firstCat.id : 'other',
                categoryTitle: typeof firstCat.title === 'string' ? firstCat.title : 'Natural Event',
                date: typeof latestGeom.date === 'string' ? latestGeom.date : null,
                longitude: lon,
                latitude: lat,
                magnitudeValue: typeof latestGeom.magnitudeValue === 'number' ? latestGeom.magnitudeValue : null,
                magnitudeUnit: typeof latestGeom.magnitudeUnit === 'string' ? latestGeom.magnitudeUnit : null,
                sourceId: typeof firstSource.id === 'string' ? firstSource.id : 'NASA EONET',
                sourceUrl: typeof firstSource.url === 'string' ? firstSource.url : typeof ev.link === 'string' ? ev.link : null,
                eonetLink: typeof ev.link === 'string' ? ev.link : null,
              };
            })
            .filter((e: { latitude: number | null; longitude: number | null }) => e.latitude !== null && e.longitude !== null)
        : [];

      res.json({
        fetchedAt: new Date().toISOString(),
        source: 'NASA Earth Observatory Natural Event Tracker (EONET v3)',
        count: events.length,
        events,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch NASA EONET events.';
      res.status(502).json({ error: message });
    }
  });

  // Open-Meteo Forecast + 5-Point DEM Slope + GloFAS Flood Discharge + Marine API
  app.get('/api/weather', async (req: Request, res: Response) => {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lon = parseCoordinate(req.query.lon, -180, 180);

    if (lat === null || lon === null) {
      res.status(400).json({ error: 'Valid numeric lat (-90..90) and lon (-180..180) query parameters are required.' });
      return;
    }

    try {
      const forecastParams = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        current: [
          'temperature_2m',
          'relative_humidity_2m',
          'apparent_temperature',
          'precipitation',
          'rain',
          'weather_code',
          'pressure_msl',
          'surface_pressure',
          'wind_speed_10m',
          'wind_direction_10m',
          'wind_gusts_10m',
        ].join(','),
        hourly: [
          'temperature_2m',
          'relative_humidity_2m',
          'precipitation_probability',
          'precipitation',
          'rain',
          'pressure_msl',
          'wind_speed_10m',
          'wind_gusts_10m',
          'wind_direction_10m',
          'soil_moisture_0_to_7cm',
          'soil_moisture_7_to_28cm',
        ].join(','),
        daily: [
          'temperature_2m_max',
          'temperature_2m_min',
          'precipitation_sum',
          'rain_sum',
          'wind_speed_10m_max',
          'wind_gusts_10m_max',
        ].join(','),
        timezone: 'auto',
        forecast_days: '7',
      });

      // 5-point DEM micro-grid (center, N, S, E, W at ±0.005°) for local terrain slope estimation
      const deltaDeg = 0.005;
      const latN = Math.min(90, lat + deltaDeg).toFixed(4);
      const latS = Math.max(-90, lat - deltaDeg).toFixed(4);
      const lonE = Math.min(180, lon + deltaDeg).toFixed(4);
      const lonW = Math.max(-180, lon - deltaDeg).toFixed(4);
      const elevationUrl = `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)},${latN},${latS},${lat.toFixed(4)},${lat.toFixed(4)}&longitude=${lon.toFixed(4)},${lon.toFixed(4)},${lon.toFixed(4)},${lonE},${lonW}`;

      const floodParams = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        daily: 'river_discharge,river_discharge_mean,river_discharge_max',
        forecast_days: '7',
      });

      const marineParams = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        current: 'wave_height,wave_direction,wave_period,swell_wave_height',
        timezone: 'auto',
      });

      const [forecastResult, elevationResult, floodResult, marineResult] = await Promise.allSettled([
        fetchJsonWithTimeout(`https://api.open-meteo.com/v1/forecast?${forecastParams.toString()}`),
        fetchJsonWithTimeout(elevationUrl, 8000),
        fetchJsonWithTimeout(`https://flood-api.open-meteo.com/v1/flood?${floodParams.toString()}`, 8000),
        fetchJsonWithTimeout(`https://marine-api.open-meteo.com/v1/marine?${marineParams.toString()}`, 8000),
      ]);

      if (forecastResult.status === 'rejected') {
        throw new Error(`Open-Meteo forecast request failed: ${forecastResult.reason?.message || 'Unknown error'}`);
      }

      const forecastData = forecastResult.value;
      const elevArr =
        elevationResult.status === 'fulfilled' && Array.isArray(elevationResult.value?.elevation)
          ? elevationResult.value.elevation
          : null;

      const elevationMeters = elevArr && typeof elevArr[0] === 'number' ? elevArr[0] : forecastData.elevation ?? null;

      let terrainSlopeDegrees: number | null = null;
      if (elevArr && elevArr.length === 5 && elevArr.every((v: unknown) => typeof v === 'number')) {
        const [, elevN, elevS, elevE, elevW] = elevArr as number[];
        const dyMeters = 2 * deltaDeg * 111320;
        const dxMeters = Math.max(100, 2 * deltaDeg * 111320 * Math.cos((lat * Math.PI) / 180));
        const dzDy = (elevN - elevS) / dyMeters;
        const dzDx = (elevE - elevW) / dxMeters;
        const slopeRad = Math.atan(Math.sqrt(dzDx * dzDx + dzDy * dzDy));
        terrainSlopeDegrees = Number(((slopeRad * 180) / Math.PI).toFixed(2));
      }

      const floodData =
        floodResult.status === 'fulfilled' && floodResult.value?.daily
          ? {
              available: true,
              source: 'Open-Meteo GloFAS Flood API (Hydrological Reanalysis/Forecast Model)',
              units: floodResult.value.daily_units || { river_discharge: 'm³/s' },
              daily: floodResult.value.daily,
            }
          : {
              available: false,
              source: 'Open-Meteo GloFAS Flood API',
              reason: floodResult.status === 'rejected' ? floodResult.reason?.message : 'No basin discharge grid available',
              daily: null,
            };

      const marineCurrent = marineResult.status === 'fulfilled' ? marineResult.value?.current : null;
      const marineHasValues =
        marineCurrent &&
        (marineCurrent.wave_height !== null || marineCurrent.swell_wave_height !== null);

      const marineData = marineHasValues
        ? {
            available: true,
            source: 'Open-Meteo Marine Weather API',
            units: marineResult.status === 'fulfilled' ? marineResult.value?.current_units : {},
            current: marineCurrent,
          }
        : {
            available: false,
            source: 'Open-Meteo Marine Weather API',
            reason: 'Inland coordinate (no marine wave grid at this point)',
            current: null,
          };

      res.json({
        fetchedAt: new Date().toISOString(),
        source: 'Open-Meteo Forecast API',
        observationType: 'Numerical weather prediction / forecast model estimate (not direct ground sensor observation)',
        coordinates: {
          requestedLat: lat,
          requestedLon: lon,
          gridLat: forecastData.latitude,
          gridLon: forecastData.longitude,
          elevationMeters,
          terrainSlopeDegrees,
          timezone: forecastData.timezone,
          timezoneAbbreviation: forecastData.timezone_abbreviation,
        },
        currentUnits: forecastData.current_units,
        current: forecastData.current,
        hourlyUnits: forecastData.hourly_units,
        hourly: forecastData.hourly,
        dailyUnits: forecastData.daily_units,
        daily: forecastData.daily,
        riverDischarge: floodData,
        marine: marineData,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to retrieve Open-Meteo weather data.';
      res.status(502).json({ error: message });
    }
  });

  // Open-Meteo Historical Weather API (ERA5 reanalysis)
  app.get('/api/weather/historical', async (req: Request, res: Response) => {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lon = parseCoordinate(req.query.lon, -180, 180);
    const startDate = req.query.start_date;
    const endDate = req.query.end_date;

    if (lat === null || lon === null) {
      res.status(400).json({ error: 'Valid lat and lon parameters are required.' });
      return;
    }

    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      res.status(400).json({ error: 'Valid YYYY-MM-DD start_date and end_date parameters are required.' });
      return;
    }

    const startMs = Date.parse(startDate);
    const endMs = Date.parse(endDate);
    if (endMs < startMs) {
      res.status(400).json({ error: 'end_date must be on or after start_date.' });
      return;
    }
    const diffDays = (endMs - startMs) / (1000 * 60 * 60 * 24);
    if (diffDays > 366) {
      res.status(400).json({ error: 'Historical query range cannot exceed 366 days.' });
      return;
    }

    try {
      const params = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        start_date: startDate,
        end_date: endDate,
        daily: [
          'temperature_2m_max',
          'temperature_2m_min',
          'temperature_2m_mean',
          'precipitation_sum',
          'rain_sum',
          'wind_speed_10m_max',
        ].join(','),
        timezone: 'auto',
      });

      const data = await fetchJsonWithTimeout(`https://archive-api.open-meteo.com/v1/archive?${params.toString()}`);

      res.json({
        fetchedAt: new Date().toISOString(),
        source: 'Open-Meteo Historical Weather API (ERA5 Reanalysis)',
        disclaimer: 'Historical meteorological reanalysis records only; these values are not disaster-occurrence labels.',
        coordinates: {
          lat: data.latitude,
          lon: data.longitude,
          elevationMeters: data.elevation ?? null,
          timezone: data.timezone,
        },
        dailyUnits: data.daily_units,
        daily: data.daily,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch historical weather archive.';
      res.status(502).json({ error: message });
    }
  });

  // USGS Earthquake Hazards Program API
  app.get('/api/earthquakes', async (req: Request, res: Response) => {
    const daysRaw = Number(req.query.days ?? 7);
    const days = Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 365 ? Math.floor(daysRaw) : 7;

    const minMagRaw = Number(req.query.minmagnitude ?? 2.5);
    const minMagnitude = Number.isFinite(minMagRaw) && minMagRaw >= 0 && minMagRaw <= 9 ? minMagRaw : 2.5;

    const limitRaw = Number(req.query.limit ?? 100);
    const limit = Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 500 ? Math.floor(limitRaw) : 100;

    const region = typeof req.query.region === 'string' ? req.query.region : 'india';

    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - days * 24 * 60 * 60 * 1000);

    try {
      const params = new URLSearchParams({
        format: 'geojson',
        starttime: startTime.toISOString(),
        endtime: endTime.toISOString(),
        minmagnitude: String(minMagnitude),
        limit: String(limit),
        orderby: 'time',
      });

      if (region === 'india') {
        // India + Himalayan & Indian Ocean seismic belt bounding box
        params.set('minlatitude', '5.0');
        params.set('maxlatitude', '38.5');
        params.set('minlongitude', '66.0');
        params.set('maxlongitude', '99.5');
      }

      const usgsUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?${params.toString()}`;
      const geojson = await fetchJsonWithTimeout(usgsUrl);

      const events = Array.isArray(geojson?.features)
        ? geojson.features.map((f: Record<string, unknown>) => {
            const props = (f.properties || {}) as Record<string, unknown>;
            const geom = (f.geometry || {}) as Record<string, unknown>;
            const coords = Array.isArray(geom.coordinates) ? geom.coordinates : [null, null, null];
            return {
              id: String(f.id ?? ''),
              magnitude: typeof props.mag === 'number' ? props.mag : null,
              magType: typeof props.magType === 'string' ? props.magType : null,
              place: typeof props.place === 'string' ? props.place : 'Unknown location',
              time: typeof props.time === 'number' ? new Date(props.time).toISOString() : null,
              updated: typeof props.updated === 'number' ? new Date(props.updated).toISOString() : null,
              url: typeof props.url === 'string' ? props.url : null,
              tsunami: Number(props.tsunami ?? 0) === 1,
              felt: typeof props.felt === 'number' ? props.felt : null,
              alert: typeof props.alert === 'string' ? props.alert : null,
              status: typeof props.status === 'string' ? props.status : null,
              longitude: typeof coords[0] === 'number' ? coords[0] : null,
              latitude: typeof coords[1] === 'number' ? coords[1] : null,
              depthKm: typeof coords[2] === 'number' ? coords[2] : null,
            };
          })
        : [];

      res.json({
        fetchedAt: new Date().toISOString(),
        source: 'USGS Earthquake Hazards Program (FDSNWS Event API)',
        region: region === 'india' ? 'India & Surrounding Seismic Region (5°N–38.5°N, 66°E–99.5°E)' : 'Global Feed',
        query: {
          days,
          minMagnitude,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
        },
        count: events.length,
        disclaimer: 'Observed seismic catalog data only. Does not predict future earthquakes.',
        events,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch USGS earthquake catalog.';
      res.status(502).json({ error: message });
    }
  });

  // Model status & integration schema contract
  app.get('/api/models/status', (_req: Request, res: Response) => {
    const floodModelPath = checkArtifactExists(['flood_xgboost_model.pkl']);
    const floodDatasetPath = checkArtifactExists(['flood_risk_dataset_india.csv']);
    const pythonServiceUrl = process.env.PYTHON_ML_SERVICE_URL?.trim() || null;

    res.json({
      checkedAt: new Date().toISOString(),
      flood: {
        datasetName: 'flood_risk_dataset_india.csv',
        datasetShape: '~10,000 rows × 14 columns',
        targetColumn: 'Flood Occurred',
        modelArtifact: 'flood_xgboost_model.pkl',
        modelConnected: Boolean(floodModelPath && pythonServiceUrl),
        artifactDetectedOnDisk: Boolean(floodModelPath),
        artifactPath: floodModelPath,
        datasetDetectedOnDisk: Boolean(floodDatasetPath),
        datasetPath: floodDatasetPath,
        pythonServiceConfigured: Boolean(pythonServiceUrl),
        operationalStatus: 'Experimental / Offline — Not suitable for emergency decision-making',
        expectedFeatures: FLOOD_EXPECTED_FEATURES,
        recordedEvaluation: RECORDED_FLOOD_METRICS,
      },
      landslide: {
        modelConnected: false,
        status: 'Model not connected',
        notes: 'No validated landslide dataset or trained model artifact is present. Schema inspection is required before connecting any dataset.',
      },
      cyclone: {
        modelConnected: false,
        status: 'Predictive model pending',
        notes: 'Monitoring live Open-Meteo wind speed, gusts, direction, and MSL pressure only. Official warnings require IMD/RSMC bulletins.',
      },
      earthquake: {
        modelConnected: false,
        status: 'Monitoring only (prediction not supported)',
        notes: 'Real-time event catalog via USGS FDSNWS. Deterministic earthquake prediction is scientifically unavailable.',
      },
    });
  });

  // Optional Flood Model Prediction Integration Endpoint
  app.post('/api/models/flood/predict', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const requiredKeys = FLOOD_EXPECTED_FEATURES.map((f) => f.key);
    const missingInputs = requiredKeys.filter((key) => {
      const val = body[key];
      return val === undefined || val === null || val === '';
    });

    const floodModelPath = checkArtifactExists(['flood_xgboost_model.pkl']);
    const pythonServiceUrl = process.env.PYTHON_ML_SERVICE_URL?.trim() || '';

    if (!pythonServiceUrl) {
      res.status(200).json({
        status: 'disabled',
        experimentalWarning: 'Experimental model interface only — unsuitable for emergency decision-making.',
        message:
          'Live flood ML predictions are currently disabled because no external Python FastAPI inference service is connected. Live Open-Meteo weather and USGS earthquake monitoring remain active.',
        missingInputs,
        modelConnected: false,
      });
      return;
    }

    if (missingInputs.length > 0) {
      res.status(422).json({
        status: 'unavailable',
        experimentalWarning: 'Experimental model interface only — unsuitable for emergency decision-making.',
        message: 'Prediction unavailable: required model inputs are missing.',
        missingInputs,
        modelConnected: Boolean(floodModelPath && pythonServiceUrl),
      });
      return;
    }

    try {
      const parsedServiceUrl = new URL(pythonServiceUrl);
      if (parsedServiceUrl.protocol !== 'http:' && parsedServiceUrl.protocol !== 'https:') {
        throw new Error('Invalid Python ML service URL protocol');
      }
      const upstream = await fetch(`${parsedServiceUrl.origin}/predict/flood`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
      if (!upstream.ok) {
        throw new Error(`Python ML service returned HTTP ${upstream.status}`);
      }
      const prediction = await upstream.json();
      res.json({
        status: 'experimental_output',
        experimentalWarning:
          'Experimental output from flood_xgboost_model.pkl (baseline ROC-AUC 51.71%). Unsuitable for emergency decision-making.',
        prediction,
      });
    } catch (err) {
      res.status(200).json({
        status: 'unavailable',
        experimentalWarning: 'Experimental model interface only — unsuitable for emergency decision-making.',
        message: err instanceof Error ? err.message : 'Python ML service invocation failed.',
        modelConnected: false,
      });
    }
  });

  // Server-side Gemini AI "Hazard Insights Assistant"
  app.post('/api/gemini/explain', async (req: Request, res: Response) => {
    const { question, context } = (req.body || {}) as {
      question?: unknown;
      context?: unknown;
    };

    if (typeof question !== 'string' || question.trim().length === 0) {
      res.status(400).json({ error: 'Please provide a question for the Hazard Insights Assistant.' });
      return;
    }

    if (question.length > 1500) {
      res.status(400).json({ error: 'Question exceeds maximum length of 1,500 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Set GEMINI_API_KEY in the Secrets panel to enable Hazard Insights Assistant.',
      });
      return;
    }

    const safeContext = JSON.stringify(context ?? {}, null, 2).slice(0, 6000);

    const systemInstruction = [
      'You are "Hazard Insights Assistant", an educational and scientific explanation module inside an academic B.Tech CSE (AI & ML) Multi-Hazard Monitoring & Risk Assessment prototype.',
      'Rules you MUST strictly follow:',
      '1. Ground every explanation strictly in the real telemetry, model metrics, and status metadata supplied in the JSON context.',
      '2. Clearly distinguish between: (a) numerical weather forecasts/reanalysis (Open-Meteo), (b) direct source-reported observations (USGS earthquake catalog), and (c) experimental or unconnected ML model outputs.',
      '3. Never invent real-time hazards, alert counts, river water levels, or cyclone tracks that are not present in the context.',
      '4. Never issue official emergency warnings or evacuation directives; remind users to consult IMD, NDMA, CWC, GSI, or NCS/USGS for official advisories.',
      '5. When discussing the Flood XGBoost experiment (accuracy 51.45%, ROC-AUC 51.71%), honestly explain that this is near chance-level discrimination and requires feature/dataset investigation.',
      '6. Keep responses concise, structured, technically accurate, and understandable for a student demonstration.',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Displayed Application Context (JSON):\n${safeContext}\n\nUser Question:\n${question.trim()}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      res.json({
        answer,
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate Gemini explanation.';
      res.status(502).json({ error: `Gemini request failed: ${message}` });
    }
  });

  // Mount Vite middleware in development or serve production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Multi-Hazard Intelligence server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
