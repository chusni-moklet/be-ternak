'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Circle,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  MapLocation,
  UserGeoLocation,
} from '@/lib/types';
import {
  createEcosystemCenterMarker,
  createEcosystemGpsMarker,
  createEcosystemMarkerIcon,
} from './EcosystemMarkers';
import { getEcosystemTypeColor } from '@/lib/ecosystem-mock-data';
import { formatRupiah } from '@/lib/utils';
import {
  MapPin,
  Moon,
  Sun,
  Satellite,
  Navigation,
  ShieldCheck,
  Egg,
  Store,
  Sprout,
  Truck,
  Plus,
  Minus,
  Crosshair,
  Info,
} from 'lucide-react';

type MapStyle = 'dark-osm' | 'light-osm' | 'satellite';

interface EcosystemMapInnerProps {
  center: [number, number];
  radiusKm: number;
  locations: MapLocation[];
  selectedLocationId?: string | null;
  onSelectLocation: (location: MapLocation) => void;
  userLocation: UserGeoLocation | null;
  isLocating: boolean;
  onRequestGps: () => void;
  onLocationSelect?: (lat: number, lng: number) => void;
}

// Controller to smoothly pan & zoom map when center changes
function MapCenterController({
  center,
  radiusKm,
}: {
  center: [number, number];
  radiusKm: number;
}) {
  const map = useMap();

  useEffect(() => {
    const idealZoom = radiusKm >= 40 ? 10 : radiusKm >= 20 ? 11 : 12;
    map.flyTo(center, idealZoom, {
      duration: 1.0,
      easeLinearity: 0.25,
    });
  }, [center, map, radiusKm]);

  return null;
}

// Click event handler on map surface
function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function EcosystemMapInner({
  center,
  radiusKm,
  locations,
  selectedLocationId,
  onSelectLocation,
  userLocation,
  isLocating,
  onRequestGps,
  onLocationSelect,
}: EcosystemMapInnerProps) {
  const [mapStyle, setMapStyle] = useState<MapStyle>('dark-osm');

  // Tile layers definition
  const tileConfig = useMemo(() => {
    switch (mapStyle) {
      case 'satellite':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP',
        };
      case 'light-osm':
        return {
          url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        };
      case 'dark-osm':
      default:
        return {
          url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        };
    }
  }, [mapStyle]);

  return (
    <div className="w-full h-full relative select-none">
      <MapContainer
        center={center}
        zoom={radiusKm >= 30 ? 10 : 11}
        scrollWheelZoom={true}
        className="w-full h-full z-0"
        zoomControl={false}
      >
        <MapCenterController center={center} radiusKm={radiusKm} />
        <MapClickHandler onLocationSelect={onLocationSelect} />

        {/* Base Tile Layer */}
        <TileLayer
          attribution={tileConfig.attribution}
          url={tileConfig.url}
          maxZoom={19}
        />

        {/* Focal Center Search Radius Circle */}
        <Circle
          center={center}
          radius={radiusKm * 1000}
          pathOptions={{
            color: '#10b981',
            fillColor: '#10b981',
            fillOpacity: 0.05,
            weight: 1.5,
            dashArray: '6, 6',
          }}
        />

        {/* Center Marker */}
        <Marker position={center} icon={createEcosystemCenterMarker()}>
          <Popup className="custom-popup">
            <div className="p-2 text-xs font-sans space-y-1">
              <strong className="text-emerald-400 block font-bold">
                Pusat Pencarian Spasial
              </strong>
              <span className="text-slate-300 block">
                Radius filter: {radiusKm} km
              </span>
              <span className="text-[10px] text-slate-400 block font-mono">
                {center[0].toFixed(4)}, {center[1].toFixed(4)}
              </span>
            </div>
          </Popup>
        </Marker>

        {/* User GPS Marker (if available) */}
        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={createEcosystemGpsMarker()}
          >
            <Popup className="custom-popup">
              <div className="p-2 text-xs font-sans space-y-0.5">
                <span className="font-extrabold text-sky-400 block">
                  Lokasi GPS Anda
                </span>
                <span className="text-slate-300 text-[11px] block">
                  Akurasi: ±{Math.round(userLocation.accuracy || 10)} meter
                </span>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Ecosystem Locations Rendering */}
        {locations.map((loc) => {
          const isSelected = selectedLocationId === loc.id;
          const isBiosecurity = loc.precision_mode === 'radius_area';
          const typeColor = getEcosystemTypeColor(loc.location_type);

          return (
            <React.Fragment key={loc.id}>
              {/* Biosecurity Circle Polygon (Radius 1.5 km) */}
              {isBiosecurity && (
                <Circle
                  center={[loc.latitude, loc.longitude]}
                  radius={loc.radius_meters || 1500}
                  eventHandlers={{
                    click: () => onSelectLocation(loc),
                  }}
                  pathOptions={{
                    color: typeColor.hex,
                    fillColor: typeColor.hex,
                    fillOpacity: isSelected ? 0.25 : 0.14,
                    weight: isSelected ? 2.5 : 1.5,
                    dashArray: '5, 5',
                  }}
                />
              )}

              {/* Marker Pin */}
              <Marker
                position={[loc.latitude, loc.longitude]}
                icon={createEcosystemMarkerIcon(loc, isSelected)}
                eventHandlers={{
                  click: () => onSelectLocation(loc),
                }}
              >
                <Popup className="custom-popup">
                  <div className="p-2.5 text-xs font-sans space-y-2 min-w-48 max-w-64">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${typeColor.badgeClass}`}
                      >
                        {typeColor.name}
                      </span>
                      {loc.distance_km !== undefined && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {loc.distance_km} km
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-black text-white text-xs leading-snug">
                        {loc.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                        {loc.address_summary}
                      </p>
                    </div>

                    {/* Category specific snippet in popup */}
                    {loc.location_type === 'egg_producer' && (
                      <div className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-300">
                        Stok Ready: <strong>{(loc.metadata.available_stock_kg || 0)} kg</strong>
                      </div>
                    )}

                    {loc.location_type === 'local_feed_potential' && (
                      <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-300">
                        {loc.metadata.ingredients?.length || 0} Bahan Baku Lokal
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectLocation(loc)}
                      className="w-full py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px] transition-colors cursor-pointer"
                    >
                      Buka Detail Lengkap &rarr;
                    </button>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Floating Bottom Left: Map Style & Controls Switcher */}
      <div className="absolute bottom-5 right-4 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        <div className="glass-panel-elevated p-1 rounded-2xl border border-emerald-900/80 shadow-xl flex items-center gap-1 bg-[#091511]/90">
          <button
            type="button"
            title="Dark GIS Theme"
            onClick={() => setMapStyle('dark-osm')}
            className={`p-2 rounded-xl text-xs transition-colors cursor-pointer ${
              mapStyle === 'dark-osm'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Light Map"
            onClick={() => setMapStyle('light-osm')}
            className={`p-2 rounded-xl text-xs transition-colors cursor-pointer ${
              mapStyle === 'light-osm'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Citra Satelit"
            onClick={() => setMapStyle('satellite')}
            className={`p-2 rounded-xl text-xs transition-colors cursor-pointer ${
              mapStyle === 'satellite'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Satellite className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>
  );
}
