import type { EarthquakeResponse } from '../types/hazard';

export interface EarthquakeQueryOptions {
  days: number;
  minMagnitude: number;
  region: 'india' | 'global';
  limit?: number;
}

export async function fetchEarthquakes(
  options: EarthquakeQueryOptions,
  signal?: AbortSignal,
): Promise<EarthquakeResponse> {
  const params = new URLSearchParams({
    days: String(options.days),
    minmagnitude: String(options.minMagnitude),
    region: options.region,
    limit: String(options.limit ?? 150),
  });
  const res = await fetch(`/api/earthquakes?${params.toString()}`, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `USGS Earthquake API request failed (HTTP ${res.status})`);
  }
  return data as EarthquakeResponse;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
