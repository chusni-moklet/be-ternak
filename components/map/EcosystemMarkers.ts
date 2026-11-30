import L from 'leaflet';
import { MapLocation, MapLocationType } from '@/lib/types';
import { getEcosystemTypeColor } from '@/lib/ecosystem-mock-data';

// Marker untuk titik fokus pusat radius (User Center Focal Marker)
export function createEcosystemCenterMarker() {
  return L.divIcon({
    className: 'custom-eco-center-marker',
    html: `
      <div class="relative flex items-center justify-center w-8 h-8">
        <div class="absolute w-8 h-8 rounded-full bg-emerald-500/30 animate-ping"></div>
        <div class="relative w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 border-2 border-white flex items-center justify-center shadow-lg shadow-emerald-500/60">
          <div class="w-2.5 h-2.5 rounded-full bg-slate-950"></div>
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
}

// Marker untuk lokasi GPS pengguna
export function createEcosystemGpsMarker() {
  return L.divIcon({
    className: 'custom-eco-gps-marker',
    html: `
      <div class="relative flex items-center justify-center w-9 h-9" title="Lokasi GPS Anda">
        <div class="absolute w-9 h-9 rounded-full bg-sky-400/40 animate-ping"></div>
        <div class="relative w-5 h-5 rounded-full bg-sky-500 border-2 border-white flex items-center justify-center shadow-lg shadow-sky-500/60">
          <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
}

// Custom Marker untuk 4 Layer Ekosistem
export function createEcosystemMarkerIcon(
  location: MapLocation,
  isSelected: boolean = false
) {
  const color = getEcosystemTypeColor(location.location_type);
  const isBiosecurity = location.precision_mode === 'radius_area';

  let iconSvg = '';
  switch (location.location_type) {
    case 'feed_store':
      // Toko / Bangunan Toko Pakan
      iconSvg = `
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      `;
      break;

    case 'local_feed_potential':
      // Daun / Sprout Potensi Lokal
      iconSvg = `
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      `;
      break;

    case 'egg_producer':
      // Telur / Kandang Peternak
      iconSvg = `
        <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.5 2 5.5 8 5.5 14a6.5 6.5 0 0 0 13 0C18.5 8 15.5 2 12 2zm0 17a4.5 4.5 0 0 1-4.5-4.5c0-4.2 2-9 4.5-10.2 2.5 1.2 4.5 6 4.5 10.2A4.5 4.5 0 0 1 12 19z" />
        </svg>
      `;
      break;

    case 'egg_distributor':
      // Truk / Agen Distribusi Telur
      iconSvg = `
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 17l4-4-4-4m5 8l4-4-4-4" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      `;
      break;
  }

  // Stock ready badge dot
  const hasReadyStock =
    location.location_type === 'egg_producer' &&
    (location.metadata.available_stock_kg ?? 0) > 0;

  const markerSize = isSelected ? 42 : isBiosecurity ? 38 : 34;
  const anchor = markerSize / 2;

  const html = `
    <div class="relative flex items-center justify-center transition-all duration-300 ${
      isSelected ? 'scale-125 z-50' : 'hover:scale-110'
    }">
      ${
        isSelected
          ? `<div class="absolute -inset-2 rounded-full animate-ping opacity-60" style="background-color: ${color.hex}"></div>`
          : ''
      }
      ${
        isBiosecurity
          ? `<div class="absolute -inset-1.5 rounded-full border-2 border-dashed animate-spin-slow opacity-80" style="border-color: ${color.hex}"></div>`
          : ''
      }
      <div 
        class="relative flex items-center justify-center rounded-2xl border-2 border-white/90 shadow-xl cursor-pointer"
        style="
          width: ${markerSize}px;
          height: ${markerSize}px;
          background: linear-gradient(135deg, ${color.hex} 0%, #06110d 120%);
          box-shadow: 0 4px 14px ${color.hexGlow};
        "
      >
        ${iconSvg}

        ${
          hasReadyStock
            ? `<span class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border border-slate-950 animate-pulse"></span>`
            : ''
        }
        ${
          location.is_verified
            ? `<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-slate-950 flex items-center justify-center text-[8px] font-black text-slate-950">✓</span>`
            : ''
        }
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'custom-eco-marker',
    html,
    iconSize: [markerSize, markerSize],
    iconAnchor: [anchor, anchor],
    popupAnchor: [0, -anchor - 4],
  });
}
