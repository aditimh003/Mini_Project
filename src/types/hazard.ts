export type NavPageId =
  | 'overview'
  | 'flood'
  | 'landslide'
  | 'cyclone'
  | 'earthquake'
  | 'map'
  | 'historical'
  | 'models'
  | 'about';

export interface MonitoredLocation {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  zoneNote: string;
  isCustom?: boolean;
}

export interface WeatherCurrent {
  time: string;
  interval: number;
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  precipitation: number;
  rain: number;
  weather_code: number;
  pressure_msl: number | null;
  surface_pressure: number | null;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number | null;
}

export interface WeatherHourly {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  precipitation_probability: (number | null)[];
  precipitation: number[];
  rain: number[];
  pressure_msl: (number | null)[];
  wind_speed_10m: number[];
  wind_gusts_10m: (number | null)[];
  wind_direction_10m: number[];
  soil_moisture_0_to_7cm?: (number | null)[];
  soil_moisture_7_to_28cm?: (number | null)[];
}

export interface WeatherDaily {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_sum: number[];
  rain_sum: number[];
  wind_speed_10m_max: number[];
  wind_gusts_10m_max: (number | null)[];
}

export interface RiverDischargeData {
  available: boolean;
  source: string;
  reason?: string;
  units?: Record<string, string>;
  daily: {
    time: string[];
    river_discharge: (number | null)[];
    river_discharge_mean?: (number | null)[];
    river_discharge_max?: (number | null)[];
  } | null;
}

export interface MarineWeatherData {
  available: boolean;
  source: string;
  reason?: string;
  units?: Record<string, string>;
  current: {
    time: string;
    wave_height: number | null;
    wave_direction: number | null;
    wave_period: number | null;
    swell_wave_height: number | null;
  } | null;
}

export interface WeatherResponse {
  fetchedAt: string;
  source: string;
  observationType: string;
  coordinates: {
    requestedLat: number;
    requestedLon: number;
    gridLat: number;
    gridLon: number;
    elevationMeters: number | null;
    terrainSlopeDegrees: number | null;
    timezone: string;
    timezoneAbbreviation: string;
  };
  currentUnits: Record<string, string>;
  current: WeatherCurrent;
  hourlyUnits: Record<string, string>;
  hourly: WeatherHourly;
  dailyUnits: Record<string, string>;
  daily: WeatherDaily;
  riverDischarge: RiverDischargeData;
  marine?: MarineWeatherData;
}

export interface GeocodingResult {
  id: number;
  name: string;
  state: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
}

export interface EonetEvent {
  id: string;
  title: string;
  categoryId: string;
  categoryTitle: string;
  date: string | null;
  longitude: number;
  latitude: number;
  magnitudeValue: number | null;
  magnitudeUnit: string | null;
  sourceId: string;
  sourceUrl: string | null;
  eonetLink: string | null;
}

export interface EonetResponse {
  fetchedAt: string;
  source: string;
  count: number;
  events: EonetEvent[];
}

export interface HistoricalWeatherResponse {
  fetchedAt: string;
  source: string;
  disclaimer: string;
  coordinates: {
    lat: number;
    lon: number;
    elevationMeters: number | null;
    timezone: string;
  };
  dailyUnits: Record<string, string>;
  daily: {
    time: string[];
    temperature_2m_max: (number | null)[];
    temperature_2m_min: (number | null)[];
    temperature_2m_mean: (number | null)[];
    precipitation_sum: (number | null)[];
    rain_sum: (number | null)[];
    wind_speed_10m_max: (number | null)[];
  };
}

export interface EarthquakeEvent {
  id: string;
  magnitude: number | null;
  magType: string | null;
  place: string;
  time: string | null;
  updated: string | null;
  url: string | null;
  tsunami: boolean;
  felt: number | null;
  alert: string | null;
  status: string | null;
  longitude: number | null;
  latitude: number | null;
  depthKm: number | null;
}

export interface EarthquakeResponse {
  fetchedAt: string;
  source: string;
  region: string;
  query: {
    days: number;
    minMagnitude: number;
    startTime: string;
    endTime: string;
  };
  count: number;
  disclaimer: string;
  events: EarthquakeEvent[];
}

export interface RecordedModelMetric {
  model: string;
  accuracy: number;
  f1Score: number;
  rocAuc: number;
  precision: number | null;
  recall: number | null;
  source: string;
}

export interface FloodFeatureSpec {
  key: string;
  label: string;
  unit: string;
  source: string;
}

export interface ModelStatusResponse {
  checkedAt: string;
  flood: {
    datasetName: string;
    datasetShape: string;
    targetColumn: string;
    modelArtifact: string;
    modelConnected: boolean;
    artifactDetectedOnDisk: boolean;
    artifactPath: string | null;
    datasetDetectedOnDisk: boolean;
    datasetPath: string | null;
    pythonServiceConfigured: boolean;
    operationalStatus: string;
    expectedFeatures: FloodFeatureSpec[];
    recordedEvaluation: RecordedModelMetric[];
  };
  landslide: {
    modelConnected: boolean;
    status: string;
    notes: string;
  };
  cyclone: {
    modelConnected: boolean;
    status: string;
    notes: string;
  };
  earthquake: {
    modelConnected: boolean;
    status: string;
    notes: string;
  };
}

export interface SystemHealthResponse {
  status: string;
  timestamp: string;
  services: {
    openMeteo: { provider: string; status: string };
    openMeteoGeocoding?: { provider: string; status: string };
    usgsEarthquake: { provider: string; status: string };
    nasaEonet?: { provider: string; status: string };
    geminiAssistant: { provider: string; configured: boolean };
    mlPipeline: {
      floodModelArtifact: string | null;
      floodDatasetArtifact: string | null;
      pythonServiceConfigured: boolean;
    };
  };
}

export interface FloodPredictionResult {
  status: 'disabled' | 'unavailable' | 'experimental_output';
  experimentalWarning: string;
  message?: string;
  missingInputs?: string[];
  modelConnected?: boolean;
  prediction?: Record<string, unknown>;
}
