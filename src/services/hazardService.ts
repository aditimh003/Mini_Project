import type {
  EonetResponse,
  FloodPredictionResult,
  ModelStatusResponse,
  SystemHealthResponse,
} from '../types/hazard';

export async function fetchEonetEvents(
  category = 'all',
  limit = 60,
  signal?: AbortSignal,
): Promise<EonetResponse> {
  const params = new URLSearchParams({ category, limit: String(limit) });
  const res = await fetch(`/api/events/eonet?${params.toString()}`, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `NASA EONET request failed (HTTP ${res.status})`);
  }
  return data as EonetResponse;
}

export async function fetchSystemHealth(signal?: AbortSignal): Promise<SystemHealthResponse> {
  const res = await fetch('/api/health', { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Health check failed (HTTP ${res.status})`);
  }
  return data as SystemHealthResponse;
}

export async function fetchModelStatus(signal?: AbortSignal): Promise<ModelStatusResponse> {
  const res = await fetch('/api/models/status', { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Model status request failed (HTTP ${res.status})`);
  }
  return data as ModelStatusResponse;
}

export async function requestFloodPrediction(
  features: Record<string, number | string | null | undefined>,
): Promise<FloodPredictionResult> {
  const res = await fetch('/api/models/flood/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(features),
  });
  const data = await res.json().catch(() => ({}));
  return data as FloodPredictionResult;
}

export async function askHazardAssistant(
  question: string,
  context: Record<string, unknown>,
): Promise<{ answer: string; model: string; generatedAt: string }> {
  const res = await fetch('/api/gemini/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, context }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Assistant error (HTTP ${res.status})`);
  }
  return data as { answer: string; model: string; generatedAt: string };
}
