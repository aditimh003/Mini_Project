import React from 'react';
import { Layers, Server, Database, HelpCircle, CheckCircle2, Clock } from 'lucide-react';

const VIVA_QA = [
  {
    q: 'Why does the Flood XGBoost model show 51.45% accuracy and 51.71% ROC-AUC?',
    a: 'An ROC-AUC near 50% means the model performs only slightly better than random guessing on the tested Kaggle dataset. Instead of hiding this or faking higher scores, the prototype explicitly flags it as experimental and highlights the need to audit feature-target correlation, synthetic data noise, and temporal lag features.',
  },
  {
    q: 'What is the difference between Open-Meteo Forecast data and USGS Earthquake data?',
    a: 'Open-Meteo Forecast API provides numerical weather prediction (NWP) estimates on a spatial grid—not direct ground weather-station measurements. USGS FDSNWS provides observed, source-reported seismic event records detected by seismograph networks.',
  },
  {
    q: 'Why does the app refuse to predict floods when water level or soil type is missing?',
    a: 'Silently substituting zeros for missing inputs like river water level or land cover corrupts feature distributions and produces misleading probabilities. The backend validates all 13 required features and transparently reports which inputs are missing.',
  },
  {
    q: 'Can this application predict future earthquakes?',
    a: 'No. Short-term deterministic earthquake prediction (exact time, location, and magnitude) is not scientifically possible. The Earthquake module performs near-real-time monitoring and spatial-temporal analysis of observed events.',
  },
  {
    q: 'How is the Gemini AI assistant secured and prevented from hallucinating alerts?',
    a: 'All Gemini API calls execute exclusively on the Express backend using process.env.GEMINI_API_KEY. The system prompt constrains the assistant to explain only the real JSON telemetry context supplied to it and prohibits issuing emergency warnings.',
  },
];

export const AboutProjectPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-6 space-y-2">
        <div className="text-xs font-medium text-cyan-400">B.Tech CSE (AI &amp; ML) Mini-Project Prototype</div>
        <h2 className="text-xl sm:text-2xl font-display font-semibold text-slate-100">
          AI-Driven Multi-Hazard Prediction and Risk Assessment Using Environmental, Geospatial, Meteorological, and Historical Data
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-4xl">
          This web application integrates live numerical weather forecasts, hydrological discharge estimates, ERA5 historical climate reanalysis, real-time seismic catalogs, interactive geospatial mapping, and transparent machine-learning evaluation into a single academic environmental intelligence platform.
        </p>
      </section>

      {/* Implemented vs Pending Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Implemented Live Features</span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
            <li>Live Open-Meteo Forecast &amp; Elevation integration across Indian cities and custom coordinates.</li>
            <li>Open-Meteo GloFAS hydrological river discharge projection (basin-dependent).</li>
            <li>Real-time USGS Earthquake Hazards Program catalog with magnitude, region, and time filters.</li>
            <li>Interactive Google Maps Platform geospatial map (`@vis.gl/react-google-maps`) with Dark, Terrain, and Satellite layers plus AdvancedMarker inspection.</li>
            <li>Historical ERA5 climate reanalysis trends with CSV report download.</li>
            <li>Server-side Gemini Hazard Insights Assistant grounded in displayed metrics.</li>
            <li>Honest ML evaluation dashboard &amp; strict 13-feature validation contract for Flood XGBoost.</li>
          </ul>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>Pending Model Integrations &amp; Missing Datasets</span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
            <li>
              <strong>Flood Python Service (Optional):</strong> Live flood ML predictions remain gracefully disabled until you deploy a Python FastAPI service for `flood_xgboost_model.pkl`, set `PYTHON_ML_SERVICE_URL` in server secrets, and supply missing gauge/geospatial features.
            </li>
            <li>
              <strong>Landslide ML Model:</strong> Requires GSI historical landslide inventory and high-resolution DEM slope raster data.
            </li>
            <li>
              <strong>Cyclone Track/Intensity Model:</strong> Requires IBTrACS / IMD North Indian Ocean best-track data and SST/shear fields.
            </li>
            <li>
              <strong>Ground Sensor Feeds:</strong> Central Water Commission (CWC) river gauge API and IMD Doppler radar feeds.
            </li>
          </ul>
        </div>
      </section>

      {/* Architecture & API Sources */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
            <Server className="w-4 h-4 text-cyan-400" />
            <span>System Architecture</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Frontend (React + TypeScript + Tailwind + Recharts + Google Maps Platform):</strong> Modular pages and reusable visualization components communicate with internal `/api/*` proxies and render geospatial hazard layers via `@vis.gl/react-google-maps` (display-only; never used for ML training).
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            <strong>Backend (Node.js + Express):</strong> Validates coordinates and date ranges, aggregates Open-Meteo and USGS feeds, enforces ML feature completeness checks, and invokes `@google/genai` (`gemini-4-hydrogen`) server-side so `GEMINI_API_KEY` never reaches the browser.
          </p>
        </div>

        <div className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
            <Database className="w-4 h-4 text-blue-400" />
            <span>Data &amp; API Sources</span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300">
            <li>
              <strong>Open-Meteo Forecast, Elevation &amp; Geocoding:</strong> `api.open-meteo.com/v1/forecast`, `/v1/elevation` (5-point DEM slope), `geocoding-api.open-meteo.com/v1/search`
            </li>
            <li>
              <strong>Open-Meteo GloFAS Flood &amp; Marine APIs:</strong> `flood-api.open-meteo.com/v1/flood` &amp; `marine-api.open-meteo.com/v1/marine`
            </li>
            <li>
              <strong>Open-Meteo Historical Archive:</strong> `archive-api.open-meteo.com/v1/archive`
            </li>
            <li>
              <strong>USGS Earthquake Hazards Program:</strong> `earthquake.usgs.gov/fdsnws/event/1/query`
            </li>
            <li>
              <strong>NASA EONET v3 Natural Events:</strong> `eonet.gsfc.nasa.gov/api/v3/events`
            </li>
            <li>
              <strong>Google Maps Platform:</strong> Maps JavaScript API (`@vis.gl/react-google-maps`, `AdvancedMarkerElement`) for interactive geospatial visualization
            </li>
            <li>
              <strong>Gemini API:</strong> Server-side explanation assistant (`@google/genai`)
            </li>
          </ul>
        </div>
      </section>

      {/* Methodology & Demo Flow */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Methodology &amp; Live Presentation Flow</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300 leading-relaxed">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-200">Methodology Summary</div>
            <p>
              1. Multi-source ingestion via validated REST proxies → 2. Unit &amp; coordinate normalization → 3. Exploratory visual analytics (Recharts + Google Maps Platform) → 4. Strict ML schema verification &amp; metric benchmarking → 5. Grounded AI interpretation via Gemini.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-200">5-Minute Demo Walkthrough</div>
            <p>
              Start on <strong>Overview</strong> (switch between Bengaluru, Guwahati, and Shimla) → Inspect <strong>Earthquake Monitoring</strong> (live USGS filters) → Open <strong>Flood Intelligence</strong> (run the schema completeness check) → Review <strong>Model Performance</strong> (explain ROC-AUC 51.71% honestly) → Export CSV in <strong>Historical Analysis</strong> → Ask the <strong>Insights Assistant</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Viva Q&A */}
      <section className="bg-[#0F1623] border border-slate-800/90 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 font-display">
          <HelpCircle className="w-4 h-4 text-cyan-400" />
          <span>Viva Examination Questions &amp; Concise Answers</span>
        </div>
        <div className="divide-y divide-slate-800/70">
          {VIVA_QA.map((item) => (
            <div key={item.q} className="py-3 space-y-1">
              <div className="text-xs font-semibold text-slate-100">{item.q}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
