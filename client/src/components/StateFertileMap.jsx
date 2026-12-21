import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polygon, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Map as MapIcon, Satellite, Layers } from 'lucide-react';
import '../lib/leafletSetup';
import { getStateGeo } from '../data/indiaStatesGeo';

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

function FitStateBounds({ stateName, center, zoom, belts }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();

    const allPoints = [];
    if (Array.isArray(belts) && belts.length > 0) {
      for (const belt of belts) {
        if (Array.isArray(belt.polygon)) {
          for (const pt of belt.polygon) {
            if (Array.isArray(pt) && pt.length === 2) {
              allPoints.push(pt);
            }
          }
        }
      }
    }

    if (Array.isArray(center) && center.length === 2) {
      allPoints.push(center);
    }

    if (allPoints.length >= 2) {
      const bounds = L.latLngBounds(allPoints);
      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: [30, 30],
          maxZoom: 7,
          animate: true,
        });
        return;
      }
    }

    if (Array.isArray(center) && center.length === 2) {
      map.flyTo(center, Math.min(zoom || 7, 7), { duration: 1.0 });
    }
  }, [map, stateName, center, zoom, belts]);

  return null;
}

function getFertileStyle(fertilePercent) {
  if (fertilePercent >= 65) {
    return { color: '#14532d', fillColor: '#15803d', fillOpacity: 0.45, weight: 2 };
  }
  if (fertilePercent >= 40) {
    return { color: '#15803d', fillColor: '#22c55e', fillOpacity: 0.38, weight: 2 };
  }
  return { color: '#16a34a', fillColor: '#4ade80', fillOpacity: 0.3, weight: 2 };
}

export default function StateFertileMap({ stateName, fertility = [], soil = [] }) {
  const [layerMode, setLayerMode] = useState('standard');

  const geo = getStateGeo(stateName) || {
    name: stateName || 'India',
    center: [22.9734, 78.6569],
    zoom: 5,
    belts: [],
  };

  const fertileVal = Number(
    fertility.find((f) => String(f.name || '').toLowerCase() === 'fertile')?.value ?? 0
  );
  const nonFertileVal = Number(
    fertility.find((f) => String(f.name || '').toLowerCase().includes('non'))?.value ?? 0
  );
  const totalArea = fertileVal + nonFertileVal;
  const fertilePct = totalArea > 0 ? Math.round((fertileVal / totalArea) * 100) : 0;
  const nonFertilePct = totalArea > 0 ? 100 - fertilePct : 0;

  const dominantSoils =
    Array.isArray(soil) && soil.length > 0
      ? soil.map((s) => s.soil || s.name).filter(Boolean).join(', ')
      : 'Data not available';

  const beltStyle = getFertileStyle(fertilePct);
  const activeTile = TILE_LAYERS[layerMode];

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-green-50 text-green-700 rounded-lg">
            <MapIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-gray-900">
              State Fertile Land Map — {geo.name}
            </h3>
            <p className="text-xs text-gray-500">
              Primary agricultural belts highlighted by state fertile land share ({fertilePct}% fertile)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Interactive Leaflet Map */}
      <div className="relative w-full h-80 sm:h-96 rounded-xl overflow-hidden border border-gray-200 z-0 isolate">
        <MapContainer
          center={geo.center}
          zoom={Math.min(geo.zoom || 7, 7)}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <TileLayer key={layerMode} url={activeTile.url} attribution={activeTile.attribution} />
          <FitStateBounds
            stateName={geo.name}
            center={geo.center}
            zoom={geo.zoom}
            belts={geo.belts}
          />

          {/* State Center Marker */}
          <Marker position={geo.center}>
            <Popup>
              <div className="text-xs space-y-1 min-w-[180px]">
                <p className="font-bold text-green-800 text-sm">{geo.name}</p>
                <p>
                  <span className="font-semibold text-gray-700">Fertile Land:</span>{' '}
                  <span className="text-green-700 font-bold">{fertilePct}%</span>
                </p>
                <p>
                  <span className="font-semibold text-gray-700">Non-Fertile Land:</span>{' '}
                  <span className="text-amber-700 font-bold">{nonFertilePct}%</span>
                </p>
                <p>
                  <span className="font-semibold text-gray-700">Dominant Soil:</span>{' '}
                  {dominantSoils}
                </p>
              </div>
            </Popup>
          </Marker>

          {/* Highlighted Fertile Belt Polygons */}
          {geo.belts.map((belt, idx) => (
            <Polygon key={`${geo.name}-belt-${idx}`} positions={belt.polygon} pathOptions={beltStyle}>
              <Popup>
                <div className="text-xs space-y-1 min-w-[190px]">
                  <p className="font-bold text-green-800 text-sm">{belt.name}</p>
                  <p className="text-gray-500">{geo.name} Primary Agricultural Zone</p>
                  <div className="border-t border-gray-100 pt-1 mt-1 space-y-0.5">
                    <p>
                      <span className="font-semibold text-gray-700">Fertile Land:</span>{' '}
                      <span className="text-green-700 font-bold">{fertilePct}%</span>
                    </p>
                    <p>
                      <span className="font-semibold text-gray-700">Non-Fertile:</span>{' '}
                      <span className="text-amber-700 font-bold">{nonFertilePct}%</span>
                    </p>
                    <p>
                      <span className="font-semibold text-gray-700">Dominant Soil Types:</span>{' '}
                      {dominantSoils}
                    </p>
                  </div>
                </div>
              </Popup>
            </Polygon>
          ))}
        </MapContainer>
      </div>

      {/* Legend Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center space-x-1.5">
            <span
              className="w-3 h-3 rounded-sm inline-block border border-green-800"
              style={{ backgroundColor: beltStyle.fillColor, opacity: 0.7 }}
            />
            <span>Highlighted Fertile Agricultural Belt ({geo.belts.length} zone{geo.belts.length === 1 ? '' : 's'})</span>
          </span>
          <span className="text-gray-400">• Click any highlighted zone or pin for details</span>
        </div>
        <span className="font-medium text-green-800">
          Dominant Soil: {dominantSoils}
        </span>
      </div>
    </div>
  );
}
