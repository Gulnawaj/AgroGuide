import React, { useState, useEffect, useCallback } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polygon,
  Circle,
  useMap,
} from 'react-leaflet';
import {
  LocateFixed,
  MapPin,
  Layers,
  Satellite,
  Sprout,
  Compass,
  AlertCircle,
  Loader2,
  Trees,
} from 'lucide-react';
import '../lib/leafletSetup';
import { getStateData } from '../lib/api';
import { getStateGeo, INDIA_STATE_OPTIONS } from '../data/indiaStatesGeo';

const TILE_LAYERS = {
  standard: {
    name: 'Standard Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    name: 'Satellite View',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
  },
};

function MapFlyController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.flyTo(center, zoom, { duration: 1.2 });
    }
  }, [map, center, zoom]);
  return null;
}

/**
 * Haversine distance in kilometers between two [lat, lng] coordinates.
 */
function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getPolygonCenter(coords) {
  if (!coords || coords.length === 0) return [0, 0];
  let sumLat = 0;
  let sumLng = 0;
  for (const [lat, lng] of coords) {
    sumLat += lat;
    sumLng += lng;
  }
  return [sumLat / coords.length, sumLng / coords.length];
}

function formatLanduseLabel(tag) {
  if (!tag) return 'Agricultural Land';
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

export default function AgriMap() {
  const [coords, setCoords] = useState([28.6139, 77.209]); // Sensible default: New Delhi
  const [mapZoom, setMapZoom] = useState(12);
  const [layerMode, setLayerMode] = useState('standard');

  const [locationInfo, setLocationInfo] = useState({
    district: '',
    state: '',
    displayName: 'Detecting your location...',
  });
  const [fallbackState, setFallbackState] = useState('Punjab');
  const [geoStatus, setGeoStatus] = useState('detecting'); // 'detecting' | 'ready' | 'denied' | 'error'
  const [geoMessage, setGeoMessage] = useState('');

  const [stateData, setStateData] = useState(null);
  const [isDbLoading, setIsDbLoading] = useState(false);

  const [farmlandPolygons, setFarmlandPolygons] = useState([]);
  const [isOverpassLoading, setIsOverpassLoading] = useState(false);
  const [overpassError, setOverpassError] = useState('');

  // Fetch nearby agricultural polygons within 5 km via OpenStreetMap Overpass API
  const fetchNearbyFarmland = useCallback(async (lat, lon) => {
    setIsOverpassLoading(true);
    setOverpassError('');

    const query = `
      [out:json][timeout:15];
      (
        way["landuse"~"^(farmland|orchard|meadow)$"](around:5000,${lat},${lon});
        relation["landuse"~"^(farmland|orchard|meadow)$"](around:5000,${lat},${lon});
      );
      out geom 120;
    `;

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });

      if (!response.ok) {
        throw new Error(`Overpass API returned HTTP ${response.status}`);
      }

      const data = await response.json();
      const elements = Array.isArray(data?.elements) ? data.elements : [];

      const parsedPolygons = [];
      for (const el of elements) {
        const landType = el.tags?.landuse || 'farmland';
        const name = el.tags?.name || el.tags?.crop || '';

        if (el.type === 'way' && Array.isArray(el.geometry) && el.geometry.length >= 3) {
          const positions = el.geometry.map((pt) => [pt.lat, pt.lon]);
          const [cLat, cLng] = getPolygonCenter(positions);
          parsedPolygons.push({
            id: `way-${el.id}`,
            landType: formatLanduseLabel(landType),
            name,
            distanceKm: distanceKm(lat, lon, cLat, cLng).toFixed(2),
            positions,
          });
        } else if (el.type === 'relation' && Array.isArray(el.members)) {
          const outer = el.members.find(
            (m) => m.role === 'outer' && Array.isArray(m.geometry) && m.geometry.length >= 3
          );
          if (outer) {
            const positions = outer.geometry.map((pt) => [pt.lat, pt.lon]);
            const [cLat, cLng] = getPolygonCenter(positions);
            parsedPolygons.push({
              id: `rel-${el.id}`,
              landType: formatLanduseLabel(landType),
              name,
              distanceKm: distanceKm(lat, lon, cLat, cLng).toFixed(2),
              positions,
            });
          }
        }
      }

      setFarmlandPolygons(parsedPolygons);
    } catch (err) {
      console.error('Overpass error:', err);
      setOverpassError(
        'Nearby OSM farmland overlay is temporarily busy or timed out. Click "Locate Me" or retry.'
      );
      setFarmlandPolygons([]);
    } finally {
      setIsOverpassLoading(false);
    }
  }, []);

  // Fetch state agricultural metrics from Express backend API
  const fetchStateAgronomics = useCallback(async (rawStateName) => {
    const geo = getStateGeo(rawStateName);
    const canonicalState = geo?.name || rawStateName;
    if (!canonicalState) return;

    setIsDbLoading(true);
    try {
      const response = await getStateData(canonicalState);
      setStateData(response?.data || null);
      setFallbackState(canonicalState);
    } catch (err) {
      console.warn(`Could not fetch dashboard data for state "${canonicalState}":`, err);
      setStateData(null);
    } finally {
      setIsDbLoading(false);
    }
  }, []);

  // Reverse geocode coordinates with OpenStreetMap Nominatim, then load DB + Overpass
  const analyzeCoordinates = useCallback(
    async (lat, lon, overrideLocation = null) => {
      setCoords([lat, lon]);
      setMapZoom(13);

      // Run Overpass nearby farmland search in parallel
      fetchNearbyFarmland(lat, lon);

      if (overrideLocation) {
        setLocationInfo(overrideLocation);
        if (overrideLocation.state) {
          fetchStateAgronomics(overrideLocation.state);
        }
        return;
      }

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
            lat
          )}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1&accept-language=en`
        );
        const geoJson = await res.json();
        const addr = geoJson?.address || {};

        const detectedDistrict =
          addr.state_district || addr.county || addr.city || addr.town || addr.village || 'Unknown District';
        const rawState = addr.state || addr.region || '';
        const matchedGeo = getStateGeo(rawState);
        const resolvedState = matchedGeo?.name || rawState || 'Delhi';

        setLocationInfo({
          district: detectedDistrict,
          state: resolvedState,
          displayName: `${detectedDistrict}${resolvedState ? `, ${resolvedState}` : ''}`,
        });

        fetchStateAgronomics(resolvedState);
      } catch (err) {
        console.error('Nominatim reverse geocode error:', err);
        setLocationInfo({
          district: 'Detected Coordinates',
          state: 'India',
          displayName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        });
      }
    },
    [fetchNearbyFarmland, fetchStateAgronomics]
  );

  // Trigger browser geolocation
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      setGeoMessage('Geolocation is not supported by your browser. Select a state below.');
      const fallback = getStateGeo(fallbackState);
      if (fallback) {
        analyzeCoordinates(fallback.center[0], fallback.center[1], {
          district: fallback.fallbackCity,
          state: fallback.name,
          displayName: `${fallback.fallbackCity}, ${fallback.name}`,
        });
      }
      return;
    }

    setGeoStatus('detecting');
    setGeoMessage('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setGeoStatus('ready');
        analyzeCoordinates(latitude, longitude);
      },
      (err) => {
        console.warn('Geolocation denied or failed:', err.message);
        setGeoStatus('denied');
        setGeoMessage(
          'Location access denied or unavailable. Showing fallback state — choose any Indian state below.'
        );
        const fallback = getStateGeo(fallbackState);
        if (fallback) {
          analyzeCoordinates(fallback.center[0], fallback.center[1], {
            district: fallback.fallbackCity,
            state: fallback.name,
            displayName: `${fallback.fallbackCity}, ${fallback.name}`,
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [analyzeCoordinates, fallbackState]);

  useEffect(() => {
    handleLocateMe();
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFallbackStateChange = (stateName) => {
    setFallbackState(stateName);
    const geo = getStateGeo(stateName);
    if (geo) {
      setGeoStatus('ready');
      analyzeCoordinates(geo.center[0], geo.center[1], {
        district: geo.fallbackCity,
        state: geo.name,
        displayName: `${geo.fallbackCity}, ${geo.name}`,
      });
    }
  };

  // Compute state metrics from dashboard API response
  const fertilityArr = stateData?.fertility || [];
  const fertileArea = Number(
    fertilityArr.find((f) => String(f.name || '').toLowerCase() === 'fertile')?.value ?? 0
  );
  const nonFertileArea = Number(
    fertilityArr.find((f) => String(f.name || '').toLowerCase().includes('non'))?.value ?? 0
  );
  const totalLand = fertileArea + nonFertileArea;
  const fertilePct = totalLand > 0 ? Math.round((fertileArea / totalLand) * 100) : null;

  const dominantSoil =
    Array.isArray(stateData?.soil) && stateData.soil.length > 0
      ? stateData.soil.map((s) => s.soil || s.name).filter(Boolean).join(', ')
      : null;

  const topCrops =
    Array.isArray(stateData?.production) && stateData.production.length > 0
      ? stateData.production.slice(0, 4).map((c) => c.crop)
      : [];

  const activeTile = TILE_LAYERS[layerMode];

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Controls Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 flex items-center space-x-2">
                <Compass className="w-6 h-6 text-green-700" />
                <span>Interactive Agricultural &amp; Farmland Map</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Detect your location, inspect nearby 5 km farmland zones via OpenStreetMap, and view regional soil &amp; crop intelligence.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Locate Me Button */}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={geoStatus === 'detecting'}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm transition-colors"
              >
                {geoStatus === 'detecting' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LocateFixed className="w-4 h-4" />
                )}
                <span>Locate Me</span>
              </button>

              {/* Fallback / Switch State Selector */}
              <select
                aria-label="Fallback State Selector"
                value={fallbackState}
                onChange={(e) => handleFallbackStateChange(e.target.value)}
                className="bg-gray-50 border border-gray-300 text-gray-800 text-xs sm:text-sm font-medium rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
              >
                {INDIA_STATE_OPTIONS.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>

              {/* Standard / Satellite Layer Toggle */}
              <div className="inline-flex bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLayerMode('standard')}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layerMode === 'standard'
                      ? 'bg-green-700 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Standard</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayerMode('satellite')}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layerMode === 'satellite'
                      ? 'bg-green-700 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Satellite className="w-3.5 h-3.5" />
                  <span>Satellite</span>
                </button>
              </div>
            </div>
          </div>

          {geoMessage && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>{geoMessage}</span>
            </div>
          )}
        </div>

        {/* Main Content: Info Sidebar Card + Leaflet Map */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Info Card */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 space-y-4">
              <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                <MapPin className="w-5 h-5 text-green-700" />
                <h2 className="text-base font-bold text-gray-900">Detected Zone Info</h2>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Location
                  </p>
                  <p className="font-bold text-gray-900 mt-0.5">{locationInfo.displayName}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {coords[0].toFixed(4)}° N, {coords[1].toFixed(4)}° E
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    State Fertile Land %
                  </p>
                  {isDbLoading ? (
                    <p className="text-xs text-gray-400 mt-1">Loading from database...</p>
                  ) : fertilePct !== null ? (
                    <div className="mt-1">
                      <p className="text-xl font-extrabold text-green-700">{fertilePct}%</p>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-green-600 rounded-full"
                          style={{ width: `${fertilePct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 mt-1">Not available</p>
                  )}
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Dominant Soil Type
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-gray-800 mt-1">
                    {isDbLoading ? 'Loading...' : dominantSoil || 'Not available'}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Nearby Agricultural Zones (5 km)
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Trees className="w-4 h-4 text-green-600" />
                    {isOverpassLoading ? (
                      <span className="text-xs text-gray-500 flex items-center space-x-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scanning 5 km radius...</span>
                      </span>
                    ) : (
                      <span className="text-lg font-extrabold text-green-700">
                        {farmlandPolygons.length}
                      </span>
                    )}
                  </div>
                </div>

                {topCrops.length > 0 && (
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Top State Crops
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {topCrops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-200"
                        >
                          <Sprout className="w-3 h-3 text-green-600" />
                          <span>{crop}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {overpassError && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-2">
                <p>{overpassError}</p>
                <button
                  type="button"
                  onClick={() => fetchNearbyFarmland(coords[0], coords[1])}
                  className="text-green-800 font-semibold underline"
                >
                  Retry Overpass Scan
                </button>
              </div>
            )}
          </div>

          {/* Interactive Leaflet Map */}
          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-200 p-3">
            <div className="w-full h-[500px] sm:h-[580px] rounded-xl overflow-hidden border border-gray-200 z-0">
              <MapContainer
                center={coords}
                zoom={mapZoom}
                scrollWheelZoom={true}
                className="w-full h-full"
              >
                <TileLayer key={layerMode} url={activeTile.url} attribution={activeTile.attribution} />
                <MapFlyController center={coords} zoom={mapZoom} />

                {/* 5 km Radius Search Circle */}
                <Circle
                  center={coords}
                  radius={5000}
                  pathOptions={{
                    color: '#15803d',
                    weight: 1.5,
                    dashArray: '6 4',
                    fillColor: '#22c55e',
                    fillOpacity: 0.05,
                  }}
                />

                {/* User / Selected Location Marker */}
                <Marker position={coords}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-green-800 text-sm">
                        {locationInfo.displayName}
                      </p>
                      <p className="text-gray-600">
                        Coordinates: {coords[0].toFixed(4)}, {coords[1].toFixed(4)}
                      </p>
                      {fertilePct !== null && (
                        <p className="text-green-700 font-semibold">
                          State Fertile Land: {fertilePct}%
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>

                {/* Nearby Overpass Farmland / Orchard / Meadow Polygons */}
                {farmlandPolygons.map((zone) => (
                  <Polygon
                    key={zone.id}
                    positions={zone.positions}
                    pathOptions={{
                      color: '#16a34a',
                      fillColor: '#22c55e',
                      fillOpacity: 0.35,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-green-800 text-sm">
                          {zone.landType}
                          {zone.name ? ` — ${zone.name}` : ''}
                        </p>
                        <p className="text-gray-600">
                          Approx. Distance: <span className="font-semibold">{zone.distanceKm} km</span>
                        </p>
                      </div>
                    </Popup>
                  </Polygon>
                ))}
              </MapContainer>
            </div>

            <div className="mt-2.5 px-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <div className="flex items-center space-x-4">
                <span className="inline-flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-sm inline-block bg-green-500/50 border border-green-600" />
                  <span>Nearby Farmland / Orchard / Meadow (5 km Overpass)</span>
                </span>
              </div>
              <span>Map data &copy; OpenStreetMap / Esri</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
