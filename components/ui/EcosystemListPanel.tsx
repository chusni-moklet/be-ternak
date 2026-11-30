'use client';

import React, { useState } from 'react';
import {
  MapLocation,
  MapLocationType,
  LocalFeedZoneType,
} from '@/lib/types';
import {
  getEcosystemTypeColor,
  createEcosystemWhatsAppLink,
} from '@/lib/ecosystem-mock-data';
import { formatRupiah } from '@/lib/utils';
import {
  Search,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Phone,
  Calculator,
  Egg,
  Store,
  Sprout,
  Truck,
  PlusCircle,
  Sparkles,
  ChevronRight,
  Navigation,
} from 'lucide-react';

interface EcosystemListPanelProps {
  locations: MapLocation[];
  onSelectLocation: (loc: MapLocation) => void;
  selectedLocationId?: string | null;
  onOpenAddModal: () => void;
}

export default function EcosystemListPanel({
  locations,
  onSelectLocation,
  selectedLocationId,
  onOpenAddModal,
}: EcosystemListPanelProps) {
  const [filterType, setFilterType] = useState<MapLocationType | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = locations.filter((loc) => {
    const matchesType = filterType === 'all' || loc.location_type === filterType;
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      loc.name.toLowerCase().includes(term) ||
      (loc.district || '').toLowerCase().includes(term) ||
      loc.address_summary.toLowerCase().includes(term) ||
      (loc.metadata.ingredients || []).some((i) => i.name.toLowerCase().includes(term));

    return matchesType && matchesSearch;
  });

  return (
    <div className="p-3 sm:p-4 space-y-3 text-slate-200">
      
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder="Cari kandang, toko, agen, atau bahan..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2 text-xs bg-[#091511] border border-emerald-900/80 rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Horizontal Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-[11px]">
        {[
          { id: 'all', label: 'Semua Layer' },
          { id: 'feed_store', label: '🔵 Toko Pakan' },
          { id: 'local_feed_potential', label: '🟢 Potensi Lokal' },
          { id: 'egg_producer', label: '🟠 Kandang Telur' },
          { id: 'egg_distributor', label: '🟣 Agen Telur' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterType(tab.id as any)}
            className={`px-3 py-1 rounded-full whitespace-nowrap font-bold transition-all cursor-pointer border ${
              filterType === tab.id
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                : 'bg-[#091511] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List of Ecosystem Locations */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="text-center py-10 px-4 rounded-2xl glass-panel border border-dashed border-slate-800 space-y-2.5">
            <MapPin className="w-8 h-8 text-slate-500 mx-auto" />
            <div>
              <p className="text-xs font-semibold text-slate-300">
                Tidak ada titik ekosistem ditemukan
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Coba perluas radius pencarian atau daftarkan titik baru ke komunitas.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Daftarkan Titik di Area Ini</span>
            </button>
          </div>
        ) : (
          filtered.map((loc, idx) => {
            const typeColor = getEcosystemTypeColor(loc.location_type);
            const isSelected = selectedLocationId === loc.id;
            const isBiosecurity = loc.precision_mode === 'radius_area';

            return (
              <div
                key={loc.id}
                onClick={() => onSelectLocation(loc)}
                style={{ animationDelay: `${Math.min(idx * 0.04, 0.3)}s` }}
                className={`aviro-stagger-item rounded-2xl p-3.5 border transition-all shadow-md cursor-pointer group ${
                  isSelected
                    ? 'border-emerald-400/90 bg-emerald-950/40 ring-1 ring-emerald-500/60'
                    : 'border-emerald-950/70 bg-[#0a1612] hover:border-emerald-700/60 hover:-translate-y-0.5'
                }`}
              >
                {/* Header: Layer Badge & Distance */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${typeColor.badgeClass}`}
                  >
                    {typeColor.name}
                  </span>
                  {loc.distance_km !== undefined && (
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Navigation className="w-2.5 h-2.5 text-emerald-400" />
                      <span>{loc.distance_km} km</span>
                    </span>
                  )}
                </div>

                {/* Name & Address */}
                <h4 className="text-xs font-extrabold text-white mb-0.5 group-hover:text-emerald-300 transition-colors">
                  {loc.name}
                </h4>
                <p className="text-[10px] text-slate-400 mb-2 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>
                    {loc.address_summary}
                    {loc.district ? `, Kec. ${loc.district}` : ''}
                  </span>
                </p>

                {/* Contextual Metric Pill */}
                {loc.location_type === 'egg_producer' && (
                  <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-[10px] mb-2">
                    <span className="text-amber-300 font-bold">
                      Stok Ready: {(loc.metadata.available_stock_kg || 0)} kg
                    </span>
                    <span className="text-slate-400">
                      Kapasitas: {(loc.metadata.daily_capacity_kg || 0)} kg/hari
                    </span>
                  </div>
                )}

                {loc.location_type === 'local_feed_potential' && (
                  <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[10px] space-y-1 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-300 font-bold">
                        {loc.metadata.ingredients?.length || 0} Bahan Baku Lokal
                      </span>
                      <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                        {loc.metadata.zone_type}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">
                      {loc.metadata.ingredients?.map((i) => `${i.name} (${formatRupiah(i.price_per_kg)})`).join(' • ')}
                    </div>
                  </div>
                )}

                {loc.location_type === 'egg_distributor' && (
                  <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-between text-[10px] mb-2">
                    <span className="text-purple-300 font-bold">
                      Harga Grosir: {loc.metadata.wholesale_price_per_kg ? formatRupiah(loc.metadata.wholesale_price_per_kg) : 'Rp 25.500'}/kg
                    </span>
                    <span className="text-slate-400">
                      Min: {loc.metadata.min_order_kg || 50} kg
                    </span>
                  </div>
                )}

                {/* Footer Strip: Verified Status & Biosecurity Notice */}
                <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-emerald-950/60">
                  <div className="flex items-center gap-1">
                    {loc.is_verified ? (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        <span>Terverifikasi</span>
                      </span>
                    ) : (
                      <span className="text-amber-400 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 text-amber-400" />
                        <span>Menunggu Verif</span>
                      </span>
                    )}

                    {isBiosecurity && (
                      <span className="text-amber-300 text-[9px] font-bold ml-1 px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-800/60">
                        Biosecurity
                      </span>
                    )}
                  </div>

                  <span className="text-emerald-400 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    Detail <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
