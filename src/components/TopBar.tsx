import React, { useState } from 'react';
import { Menu, RefreshCw, MapPin, MessageSquareText, AlertCircle, Search } from 'lucide-react';
import type { GeocodingResult, MonitoredLocation } from '../types/hazard';
import { PRESET_LOCATIONS } from '../data/locations';
import { formatUtcTimestamp, searchLocations } from '../services/weatherService';

interface TopBarProps {
  selectedLocation: MonitoredLocation;
  onSelectLocation: (loc: MonitoredLocation) => void;
  lastUpdated: string | null;
  weatherOk: boolean;
  earthquakeOk: boolean;
  eonetOk?: boolean;
  loading: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
  onOpenAssistant: () => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  selectedLocation,
  onSelectLocation,
  lastUpdated,
  weatherOk,
  earthquakeOk,
  eonetOk = false,
  loading,
  errorMessage,
  onRefresh,
  onOpenAssistant,
  onOpenMobileMenu,
}) => {
  const [panelMode, setPanelMode] = useState<'none' | 'custom' | 'search'>('none');
  const [customLat, setCustomLat] = useState(String(selectedLocation.latitude));
  const [customLon, setCustomLon] = useState(String(selectedLocation.longitude));
  const [customLabel, setCustomLabel] = useState('Custom Point');
  const [coordError, setCoordError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSelectChange = (value: string) => {
    if (value === 'custom') {
      setCustomLat(String(selectedLocation.latitude));
      setCustomLon(String(selectedLocation.longitude));
      setCoordError(null);
      setPanelMode('custom');
      return;
    }
    if (value === 'search') {
      setSearchError(null);
      setPanelMode('search');
      return;
    }
    const found = PRESET_LOCATIONS.find((l) => l.id === value);
    if (found) {
      setPanelMode('none');
      onSelectLocation(found);
    }
  };

  const applyCustomCoordinates = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(customLat);
    const lon = Number(customLon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCoordError('Latitude must be between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setCoordError('Longitude must be between -180 and 180.');
      return;
    }
    setCoordError(null);
    onSelectLocation({
      id: `custom-${lat.toFixed(3)}-${lon.toFixed(3)}`,
      name: customLabel.trim() || `Point (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      state: 'Custom Coordinates',
      latitude: lat,
      longitude: lon,
      zoneNote: 'User-specified coordinate query via Open-Meteo & USGS feeds',
      isCustom: true,
    });
    setPanelMode('none');
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) {
      setSearchError('Enter at least 2 characters to search.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const results = await searchLocations(searchQuery);
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError('No matching locations found.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'City search failed.');
    } finally {
      setSearching(false);
    }
  };

  const selectGeocodedCity = (item: GeocodingResult) => {
    onSelectLocation({
      id: `geo-${item.id}`,
      name: item.name,
      state: item.state || item.country,
      latitude: item.latitude,
      longitude: item.longitude,
      zoneNote: `Open-Meteo Geocoding selection · ${item.country}`,
      isCustom: true,
    });
    setPanelMode('none');
  };

  const currentSelectValue = selectedLocation.isCustom ? 'custom' : selectedLocation.id;

  return (
    <header className="sticky top-0 z-30 bg-[#070B14]/95 backdrop-blur border-b border-slate-800/80">
      <div className="px-4 lg:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-800 text-slate-300 hover:bg-slate-800/60"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <h1 className="text-sm sm:text-base font-display font-semibold text-slate-100 truncate">
            Multi-Hazard Risk Assessment
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
            <span>Open-Meteo: {weatherOk ? 'Live' : 'Unavailable'}</span>
            <span aria-hidden="true">·</span>
            <span>USGS: {earthquakeOk ? 'Live' : 'Unavailable'}</span>
            <span aria-hidden="true">·</span>
            <span>NASA EONET: {eonetOk ? 'Live' : 'Pending'}</span>
            {lastUpdated ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {formatUtcTimestamp(lastUpdated)}
                </span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 hidden sm:block" />
            <label htmlFor="location-selector" className="sr-only">
              Select Location
            </label>
            <select
              id="location-selector"
              value={currentSelectValue}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="bg-[#0F1623] border border-slate-700/80 text-slate-100 text-xs font-medium rounded-md px-2.5 py-2 focus:outline-none focus:border-cyan-500 max-w-[175px] truncate"
            >
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}, {loc.state}
                </option>
              ))}
              <option value="search">Search Any City...</option>
              <option value="custom">
                {selectedLocation.isCustom
                  ? `${selectedLocation.name} (${selectedLocation.latitude.toFixed(2)}, ${selectedLocation.longitude.toFixed(2)})`
                  : 'Custom Coordinates...'}
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setPanelMode((m) => (m === 'search' ? 'none' : 'search'))}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-700/80 bg-[#0F1623] text-slate-300 hover:bg-slate-800/80 hover:text-cyan-300 transition-colors shrink-0"
            title="Search any city via Open-Meteo Geocoding API"
            aria-label="Search any city"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-700/80 bg-[#0F1623] text-slate-200 hover:bg-slate-800/80 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            title="Refresh live weather, USGS seismic, and NASA EONET feeds"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">{loading ? 'Refreshing' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Insights Assistant</span>
          </button>
        </div>
      </div>

      {panelMode === 'search' ? (
        <div className="px-4 lg:px-6 py-3 bg-[#0B111E] border-t border-slate-800/80 space-y-2.5">
          <form onSubmit={handleCitySearch} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city or town (e.g. Joshimath, Bhubaneswar, Gangtok)..."
              className="bg-[#0F1623] border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-100 w-72 max-w-full focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-3 py-1.5 text-xs font-medium rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white"
            >
              {searching ? 'Searching...' : 'Search Geocoding API'}
            </button>
            <button
              type="button"
              onClick={() => setPanelMode('none')}
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Close
            </button>
            {searchError ? <span className="text-xs text-rose-400">{searchError}</span> : null}
          </form>

          {searchResults.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectGeocodedCity(item)}
                  className="text-left px-2.5 py-1.5 rounded bg-[#0F1623] border border-slate-800 hover:border-cyan-500/50 text-xs text-slate-200 transition-colors"
                >
                  <span className="font-medium">{item.name}</span>
                  <span className="text-slate-400">
                    {' '}
                    · {item.state ? `${item.state}, ` : ''}
                    {item.country}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 ml-1.5">
                    ({item.latitude.toFixed(2)}, {item.longitude.toFixed(2)})
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {panelMode === 'custom' ? (
        <form
          onSubmit={applyCustomCoordinates}
          className="px-4 lg:px-6 py-3 bg-[#0B111E] border-t border-slate-800/80 flex flex-wrap items-end gap-3"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="custom-label" className="text-[11px] text-slate-400">
              Location Label
            </label>
            <input
              id="custom-label"
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              className="bg-[#0F1623] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100 w-36"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="custom-lat" className="text-[11px] text-slate-400">
              Latitude (-90 to 90)
            </label>
            <input
              id="custom-lat"
              type="number"
              step="0.0001"
              value={customLat}
              onChange={(e) => setCustomLat(e.target.value)}
              className="bg-[#0F1623] border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-slate-100 w-28"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="custom-lon" className="text-[11px] text-slate-400">
              Longitude (-180 to 180)
            </label>
            <input
              id="custom-lon"
              type="number"
              step="0.0001"
              value={customLon}
              onChange={(e) => setCustomLon(e.target.value)}
              className="bg-[#0F1623] border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-slate-100 w-28"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-medium rounded bg-cyan-600 hover:bg-cyan-500 text-white"
          >
            Apply Coordinates
          </button>
          <button
            type="button"
            onClick={() => setPanelMode('none')}
            className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          {coordError ? <span className="text-xs text-rose-400">{coordError}</span> : null}
        </form>
      ) : null}

      {errorMessage ? (
        <div className="px-4 lg:px-6 py-2 bg-rose-950/50 border-t border-rose-900/60 flex items-center justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-2.5 py-1 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-100 font-medium whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      ) : null}
    </header>
  );
};
