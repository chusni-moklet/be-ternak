'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { MapLocation, UserGeoLocation } from '@/lib/types';
import { Compass, Loader2 } from 'lucide-react';

interface EcosystemMapProps {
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

const DynamicEcosystemMapInner = dynamic(() => import('./EcosystemMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#08120e] flex flex-col items-center justify-center text-slate-400 gap-3 border border-emerald-950/40">
      <div className="relative">
        <Compass className="w-10 h-10 text-emerald-500 animate-spin" />
        <Loader2 className="w-5 h-5 text-emerald-300 absolute inset-0 m-auto animate-pulse" />
      </div>
      <p className="text-xs font-semibold tracking-wide text-emerald-400/90">
        Memuat Peta Ekosistem Rantai Pasok be-ternak...
      </p>
    </div>
  ),
});

export default function EcosystemMap(props: EcosystemMapProps) {
  return (
    <div className="w-full h-full relative overflow-hidden">
      <DynamicEcosystemMapInner {...props} />
    </div>
  );
}
