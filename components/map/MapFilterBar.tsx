'use client';

import React, { useState } from 'react';
import {
  MapLocationType,
  LocalFeedZoneType,
} from '@/lib/types';
import {
  Search,
  Sliders,
  Store,
  Sprout,
  Egg,
  Truck,
  PlusCircle,
  Crosshair,
  Filter,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface MapFilterBarProps {
  selectedLayers: Set<MapLocationType>;
  onToggleLayer: (type: MapLocationType) => void;
  selectedZone: LocalFeedZoneType | 'all';
  onSelectZone: (zone: LocalFeedZoneType | 'all') => void;
  readyStockOnly: boolean;
  onToggleReadyStock: () => void;
  verifiedOnly: boolean;
  onToggleVerifiedOnly: () => void;
  radiusKm: number;
  onRadiusChange: (radius: number) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onRequestGps: () => void;
  isLocating: boolean;
  onOpenAddModal: () => void;
  counts: Record<MapLocationType, number>;
}

export default function MapFilterBar({
  selectedLayers,
  onToggleLayer,
  selectedZone,
  onSelectZone,
  readyStockOnly,
  onToggleReadyStock,
  verifiedOnly,
  onToggleVerifiedOnly,
  radiusKm,
  onRadiusChange,
  searchQuery,
  onSearchChange,
  onRequestGps,
  isLocating,
  onOpenAddModal,
  counts,
}: MapFilterBarProps) {
  const isFeedPotentialActive = selectedLayers.has('local_feed_potential');
  const isEggProducerActive = selectedLayers.has('egg_producer');
  const [mobileExpanded, setMobileExpanded] = useState(false);

  return (
    <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-30 pointer-events-none space-y-2">
      {/* 1. Main Floating Filter Container */}
      <div className="max-w-6xl mx-auto glass-panel-elevated pointer-events-auto rounded-2xl p-2 sm:p-3 border border-emerald-900/80 shadow-2xl space-y-2 sm:space-y-2.5">

        {/* Mobile Compact Bar: Search + Filter Toggle + GPS */}
        <div className="flex md:hidden items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari wilayah / bahan..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-8 pr-2.5 py-2 text-xs bg-[#091511] border border-emerald-900/80 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-bold border shrink-0 transition-all cursor-pointer ${
              mobileExpanded
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-[#091511] text-emerald-300 border-emerald-800/80'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
            <span className="text-[10px] px-1 rounded-full bg-black/25 font-mono">
              {selectedLayers.size}
            </span>
            {mobileExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={onRequestGps}
            disabled={isLocating}
            title="Lokasi GPS Saya"
            className="p-2 rounded-xl bg-[#091511] border border-emerald-900/80 text-emerald-400 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Crosshair className={`w-4 h-4 ${isLocating ? 'animate-spin text-emerald-300' : ''}`} />
          </button>
        </div>

        {/* Top Strip: 4 Layer Toggle Chips + Quick Actions */}
        <div className={`${mobileExpanded ? 'flex' : 'hidden'} md:flex flex-wrap items-center justify-between gap-2`}>
          
          {/* 4 Multi-Layer Toggle Chips */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            
            {/* Layer 1: Toko Pakan Pabrikan (🔵) */}
            <button
              type="button"
              onClick={() => onToggleLayer('feed_store')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                selectedLayers.has('feed_store')
                  ? 'bg-blue-600/90 text-white border-blue-400 shadow-md shadow-blue-500/25 scale-[1.02]'
                  : 'bg-[#0a1612] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-blue-300 shrink-0" />
              <span>Toko Pakan</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-950/80 text-blue-200 border border-blue-800/60 font-mono">
                {counts.feed_store || 0}
              </span>
            </button>

            {/* Layer 2: Potensi Bahan Pakan Lokal (🟢) */}
            <button
              type="button"
              onClick={() => onToggleLayer('local_feed_potential')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                selectedLayers.has('local_feed_potential')
                  ? 'bg-emerald-600/90 text-white border-emerald-400 shadow-md shadow-emerald-500/25 scale-[1.02]'
                  : 'bg-[#0a1612] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Sprout className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Potensi Bahan Lokal</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-950/80 text-emerald-200 border border-emerald-800/60 font-mono">
                {counts.local_feed_potential || 0}
              </span>
            </button>

            {/* Layer 3: Kandang Pemasok Telur (🟠) */}
            <button
              type="button"
              onClick={() => onToggleLayer('egg_producer')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                selectedLayers.has('egg_producer')
                  ? 'bg-amber-600/90 text-white border-amber-400 shadow-md shadow-amber-500/25 scale-[1.02]'
                  : 'bg-[#0a1612] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Egg className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Pemasok Telur (Kandang)</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-950/80 text-amber-200 border border-amber-800/60 font-mono">
                {counts.egg_producer || 0}
              </span>
            </button>

            {/* Layer 4: Agen & Grosir Telur (🟣) */}
            <button
              type="button"
              onClick={() => onToggleLayer('egg_distributor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                selectedLayers.has('egg_distributor')
                  ? 'bg-purple-600/90 text-white border-purple-400 shadow-md shadow-purple-500/25 scale-[1.02]'
                  : 'bg-[#0a1612] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Truck className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              <span>Agen & Grosir Telur</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-950/80 text-purple-200 border border-purple-800/60 font-mono">
                {counts.egg_distributor || 0}
              </span>
            </button>

          </div>

          {/* Right Action: Register New Location Button */}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer shrink-0 ml-auto sm:ml-0"
          >
            <PlusCircle className="w-4 h-4 fill-slate-950 text-emerald-400" />
            <span>Daftarkan Titik Baru</span>
          </button>
        </div>

        {/* Middle Search & Controls Row (Desktop; mobile uses compact top bar) */}
        <div className="hidden md:flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1 border-t border-emerald-950/60">
          
          {/* Search Input for District, City, or Material */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari kecamatan (Dau, Pujon, Karangploso, Blimbing) atau bahan..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#091511] border border-emerald-900/80 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
            />
          </div>

          {/* Radius Slider with km Badge */}
          <div className="flex items-center gap-2.5 shrink-0 px-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90 hidden sm:inline">
                Radius:
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={radiusKm}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              className="w-24 sm:w-28 h-1.5 bg-[#091511] rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
            <span className="text-[11px] font-extrabold text-emerald-300 bg-emerald-950/90 px-2 py-0.5 rounded-full border border-emerald-600/50 min-w-12 text-center">
              {radiusKm} km
            </span>

            {/* GPS Locate Me Button */}
            <button
              type="button"
              onClick={onRequestGps}
              disabled={isLocating}
              title="Arahkan ke Lokasi GPS Saya"
              className="p-1.5 rounded-xl bg-[#091511] border border-emerald-900/80 text-emerald-400 hover:border-emerald-500 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            >
              <Crosshair className={`w-4 h-4 ${isLocating ? 'animate-spin text-emerald-300' : ''}`} />
            </button>
          </div>

        </div>

        {/* Dynamic Sub-Filter Strip (Contextual based on active layers) */}
        {(isFeedPotentialActive || isEggProducerActive) && (
          <div className={`${mobileExpanded ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-950/60 text-xs`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Filter className="w-3 h-3 text-emerald-400" />
              Filter Cepat:
            </span>

            {/* Sub-Filter Zona Bahan Pakan Lokal */}
            {isFeedPotentialActive && (
              <div className="flex items-center gap-1 bg-[#091511] p-0.5 rounded-xl border border-emerald-900/60 overflow-x-auto max-w-full">
                <span className="text-[10px] px-2 text-slate-400 font-medium hidden sm:inline shrink-0">
                  Zona Pakan:
                </span>
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'pesisir', label: '🌊 Pesisir' },
                    { id: 'pertanian', label: '🌾 Pertanian' },
                    { id: 'agroindustri', label: '🏭 Agroindustri' },
                  ] as const
                ).map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => onSelectZone(zone.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selectedZone === zone.id
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {zone.label}
                  </button>
                ))}
              </div>
            )}

            {/* Sub-Filter Stok Ready Telur Hari Ini */}
            {isEggProducerActive && (
              <button
                type="button"
                onClick={onToggleReadyStock}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                  readyStockOnly
                    ? 'bg-amber-500/25 text-amber-300 border-amber-500/60'
                    : 'bg-[#091511] text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Stok Ready Hari Ini</span>
              </button>
            )}

            {/* Sub-Filter Terverifikasi Admin */}
            <button
              type="button"
              onClick={onToggleVerifiedOnly}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                verifiedOnly
                  ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/60'
                  : 'bg-[#091511] text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Hanya Terverifikasi</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
