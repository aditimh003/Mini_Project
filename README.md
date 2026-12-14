# AI-Driven Multi-Hazard Prediction and Risk Assessment

An academic **B.Tech CSE (AI & ML)** mini-project prototype for monitoring environmental conditions, analyzing historical reanalysis & seismic records, visualizing geospatial hazard layers, and auditing machine learning models across four hazard domains: **Flood**, **Landslide**, **Cyclone**, and **Earthquake**.

> **Important Disclaimer:** This is a college mini-project prototype for educational demonstration and research. It is **not** an official emergency-warning system. Consult the India Meteorological Department (IMD), National Disaster Management Authority (NDMA), Central Water Commission (CWC), Geological Survey of India (GSI), and National Center for Seismology (NCS) / USGS for official advisories.

---

## 1. Implemented Features (Live Data & Functional UI)

- **Collapsible Multi-Module Command Interface:** 9 dedicated sections (`Overview`, `Flood Intelligence`, `Landslide Intelligence`, `Cyclone Monitoring`, `Earthquake Monitoring`, `Interactive Risk Map`, `Historical Analysis`, `Model Performance`, `About the Project`).
- **Location Selector & Custom Coordinates:** Instant switching across Bengaluru, Guwahati, Chennai, New Delhi, Shimla, Mumbai, and Kochi, plus custom Latitude/Longitude input.
- **Live Open-Meteo Integration (`/api/weather`):**
  - Current & 72-hour forecast variables: temperature, relative humidity, rainfall, precipitation, wind speed, gusts, direction, MSL pressure, and surface soil moisture (`0–7 cm`).
  - DEM site elevation via Open-Meteo Elevation API.
  - Basin-scale GloFAS hydrological river discharge via Open-Meteo Flood API.
  - Clearly distinguished as numerical weather prediction (NWP) / model estimates rather than ground-sensor measurements.
- **Real-Time USGS Earthquake Catalog (`/api/earthquakes`):**
  - Live GeoJSON feed from USGS FDSNWS filtered by time window (`24h`, `7d`, `30d`), minimum magnitude (`M 1.0+` to `M 5.0+`), and region (`India Region` vs `Global`).
  - Magnitude distribution chart, daily timeline, geodesic distance from selected city, and direct links to official USGS event reports.
- **Interactive Geospatial Risk Map (Google Maps Platform · `@vis.gl/react-google-maps`):**
  - Toggleable `AdvancedMarker` layers differentiating forecast points, observed USGS seismic events, NASA EONET hazards, and experimental ML zones across Dark Map, Terrain, and Satellite views.
- **Historical Environmental Analysis (`/api/weather/historical`):**
  - Fetches Open-Meteo ERA5 Historical Weather reanalysis for custom date ranges and pairs it with USGS event history, plus **CSV Report Export**.
- **Model Performance & Schema Readiness (`/api/models/status`, `/api/models/flood/predict`):**
  - Transparently displays the previously recorded offline Kaggle flood benchmark (Logistic Regression, Decision Tree, Random Forest, Gradient Boosting, XGBoost) and highlights why `ROC-AUC 51.71%` is near-random discrimination.
  - Validates the 13 expected inputs for `flood_xgboost_model.pkl` without ever silently substituting zeros for missing fields.
- **Hazard Insights Assistant (`/api/gemini/explain`):**
  - Server-side `@google/genai` (`gemini-4-hydrogen`) assistant grounded in the currently displayed JSON telemetry and model status.

---

## 2. Pending Model Integrations & Missing Datasets

| Module | Current Status | What Is Missing / Required |
| :--- | :--- | :--- |
| **Flood** | Experimental interface ready; artifact offline | `flood_xgboost_model.pkl` + `flood_risk_dataset_india.csv` hosted behind `PYTHON_ML_SERVICE_URL`, plus live CWC water level, population density, infrastructure, land cover, and soil type features. Model also requires retraining/audit due to `51.71%` ROC-AUC. |
| **Landslide** | Model not connected | Verified GSI landslide occurrence inventory (inspected target column schema) and high-resolution DEM slope/aspect rasters. |
| **Cyclone** | Predictive model pending | IBTrACS / IMD North Indian Ocean best-track dataset, sea-surface temperature (SST), and vertical wind shear fields. |
| **Earthquake** | Monitoring only | Deterministic short-term earthquake prediction is scientifically unsupported; module intentionally remains observational. |

---

## 3. System Architecture

```text
React + TypeScript Client (Vite + Tailwind CSS + Recharts + Google Maps Platform)
   │
   ├── GET  /api/health                  -> Service & artifact discovery
   ├── GET  /api/geocode?q=              -> Express proxy -> Open-Meteo Geocoding API
   ├── GET  /api/weather?lat&lon         -> Express proxy -> Open-Meteo Forecast, 5-Point DEM Slope, Marine & GloFAS Flood APIs
   ├── GET  /api/weather/historical      -> Express proxy -> Open-Meteo ERA5 Historical Archive API
   ├── GET  /api/earthquakes             -> Express proxy -> USGS FDSNWS Earthquake Event API
   ├── GET  /api/events/eonet            -> Express proxy -> NASA EONET v3 Active Natural Hazard Events API
   ├── GET  /api/models/status           -> Checks local ML artifacts & returns schema/benchmark contract
   ├── POST /api/models/flood/predict    -> Gracefully disabled unless optional PYTHON_ML_SERVICE_URL is configured
   └── POST /api/gemini/explain          -> Server-side @google/genai (gemini-4-hydrogen) with GEMINI_API_KEY
```

---

## 4. Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   - `GEMINI_API_KEY`: Required for the server-side Hazard Insights Assistant (`/api/gemini/explain`).
   - `VITE_GOOGLE_MAPS_API_KEY`: Configured via the AI Studio Google Maps setup for interactive Maps JavaScript API & Advanced Markers rendering.
   - No Python backend variable is required to run the app—Open-Meteo weather and USGS earthquake monitoring work out of the box, and flood ML predictions are gracefully disabled when no Python service is connected.
3. **Run in development:**
   ```bash
   npm run dev
   ```
   Server listens on port `3000`.
4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## 5. Connecting `flood_xgboost_model.pkl` Later via Python FastAPI

When you are ready to connect your saved model:
1. Create a Python FastAPI service (`main.py`) that loads `flood_xgboost_model.pkl` (e.g., via `joblib.load`) and exposes `POST /predict/flood`:
   ```python
   from fastapi import FastAPI
   from pydantic import BaseModel
   import joblib
   import pandas as pd

   app = FastAPI()
   model = joblib.load("flood_xgboost_model.pkl")

   class FloodFeatures(BaseModel):
       latitude: float
       longitude: float
       rainfall: float
       temperature: float
       humidity: float
       riverDischarge: float
       waterLevel: float
       elevation: float
       populationDensity: float
       infrastructure: float | str
       historicalFloods: float | int
       landCover: str
       soilType: str

   @app.post("/predict/flood")
   def predict_flood(features: FloodFeatures):
       # Map field names to the exact columns expected by your trained pipeline
       df = pd.DataFrame([features.model_dump()])
       pred = int(model.predict(df)[0])
       prob = float(model.predict_proba(df)[0][1]) if hasattr(model, "predict_proba") else None
       return {"flood_occurred": pred, "probability": prob}
   ```
2. Deploy that FastAPI service (e.g., Cloud Run, Render, or Railway).
3. Add `PYTHON_ML_SERVICE_URL="https://your-fastapi-service-url"` to your server environment / Secrets panel—the Express route `/api/models/flood/predict` will automatically enable and forward validated 13-feature requests.

---

## 6. Known Limitations & Future Enhancements

- **Weather Grid Resolution:** Open-Meteo forecast and ERA5 grids represent spatial averages (~9–25 km) rather than point-sensor gauges.
- **Offline Flood Model Discrimination:** The initial Kaggle benchmark achieved ~51.45% accuracy / 51.71% ROC-AUC and requires dataset auditing, feature lag engineering, and re-validation.
- **Future Work:** Integrate CWC telemetry gauges, SRTM/CartoDEM slope rasters, IMD cyclone bulletins, and a verified Python FastAPI microservice.
