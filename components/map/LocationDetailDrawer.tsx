'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapLocation,
  FeedIngredient,
} from '@/lib/types';
import {
  getEcosystemTypeColor,
  createEcosystemWhatsAppLink,
} from '@/lib/ecosystem-mock-data';
import { formatRupiah } from '@/lib/utils';
import {
  X,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Phone,
  Calculator,
  Truck,
  Sparkles,
  Layers,
  Clock,
  Egg,
  Store,
  Sprout,
  Check,
  Navigation,
  Info,
  Scale,
  Calendar,
  ExternalLink,
} from 'lucide-react';

interface LocationDetailDrawerProps {
  location: MapLocation | null;
  onClose: () => void;
  onAddToPickupRoute?: (location: MapLocation) => void;
}

export default function LocationDetailDrawer({
  location,
  onClose,
  onAddToPickupRoute,
}: LocationDetailDrawerProps) {
  const router = useRouter();
  const [addedToRoute, setAddedToRoute] = useState(false);
  const [copiedIngredient, setCopiedIngredient] = useState<string | null>(null);

  if (!location) return null;

  const color = getEcosystemTypeColor(location.location_type);
  const isBiosecurity = location.precision_mode === 'radius_area';

  // Handler: "Gunakan di Kalkulator Ransum"
  const handleUseInCalculator = (ingredient: FeedIngredient) => {
    const params = new URLSearchParams({
      source: 'ecosystem_map',
      locationName: location.name,
      district: location.district || location.city || '',
      ingredientName: ingredient.name,
      price: String(ingredient.price_per_kg),
      form: ingredient.form,
      nutrient: ingredient.main_nutrient,
      maxInclusion: String(ingredient.max_inclusion_pct),
      zone: location.metadata?.zone_type || 'pertanian',
    });

    router.push(`/dashboard/peternak/simulasi?${params.toString()}`);
  };

  // Handler: "Tambah ke Rute Pengambilan"
  const handleAddToRoute = () => {
    setAddedToRoute(true);
    if (onAddToPickupRoute) {
      onAddToPickupRoute(location);
    }
    setTimeout(() => {
      setAddedToRoute(false);
    }, 2500);
  };

  const waLink = createEcosystemWhatsAppLink(location.whatsapp_number, location);

  return (
    <div className="fixed inset-x-0 bottom-0 md:inset-auto md:top-20 md:right-4 md:w-96 md:max-h-[calc(100vh-6rem)] z-40 animate-in slide-in-from-bottom md:slide-in-from-right duration-300">
      <div className="glass-panel-elevated rounded-t-3xl md:rounded-3xl border border-emerald-900/80 shadow-2xl overflow-hidden flex flex-col bg-[#07130e]/95 backdrop-blur-xl max-h-[85vh] md:max-h-[calc(100vh-6.5rem)]">
        
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-emerald-950/80 relative space-y-2">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges strip: Type + Verified + Distance */}
          <div className="flex flex-wrap items-center gap-1.5 pr-8">
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${color.badgeClass}`}
            >
              {color.name}
            </span>

            {location.is_verified ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>Terverifikasi</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                <AlertCircle className="w-3 h-3 text-amber-400" />
                <span>Menunggu Verifikasi</span>
              </span>
            )}

            {location.distance_km !== undefined && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 flex items-center gap-1">
                <Navigation className="w-2.5 h-2.5 text-emerald-400" />
                <span>{location.distance_km} km</span>
              </span>
            )}
          </div>

          {/* Title & Address */}
          <div>
            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              {location.name}
            </h3>
            <p className="text-xs text-slate-400 mt-1 flex items-start gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                {location.address_summary}
                {location.district ? `, Kec. ${location.district}` : ''}
                {location.city ? `, ${location.city}` : ''}
              </span>
            </p>
          </div>

          {/* Biosecurity notice if radius_area */}
          {isBiosecurity && (
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-200/90">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300 font-bold block">
                  Biosecurity Kandang Aktif (Radius 1.5 km)
                </strong>
                <span>
                  Koordinat fisik disamarkan untuk pencegahan kontaminasi patogen flu burung. Pengambilan dilakukan via titik logistik terkoordinasi.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Scrollable Body Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs no-scrollbar">

          {/* ============================================================== */}
          {/* CASE 1: POTENSI BAHAN PAKAN LOKAL (local_feed_potential)       */}
          {/* ============================================================== */}
          {location.location_type === 'local_feed_potential' && (
            <div className="space-y-3.5">
              
              {/* Zone Tag Header */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#091712] border border-emerald-900/60">
                <div className="flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-emerald-400" />
                  <span className="text-[11px] font-bold text-slate-300">
                    Zona Agroklimat:
                  </span>
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase">
                  {location.metadata.zone_type === 'pesisir' && '🌊 Zona Pesisir & Laut'}
                  {location.metadata.zone_type === 'pertanian' && '🌾 Zona Pertanian'}
                  {location.metadata.zone_type === 'agroindustri' && '🏭 Zona Agroindustri'}
                </span>
              </div>

              {/* Ingredients List */}
              <div className="space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Bahan Baku Pakan Lokal Tersedia ({location.metadata.ingredients?.length || 0})
                </span>

                {(location.metadata.ingredients || []).map((ing, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-[#0d1d16] border border-emerald-900/70 hover:border-emerald-600/60 transition-all space-y-2 shadow-sm"
                  >
                    {/* Ingredient Title & Price */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-white text-xs sm:text-sm">
                            {ing.name}
                          </h4>
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded ${
                              ing.form === 'tepung'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                            }`}
                          >
                            {ing.form.toUpperCase()}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Musim: <strong className="text-slate-300">{ing.seasonality === 'sepanjang_tahun' ? 'Sepanjang Tahun' : 'Musiman'}</strong>
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">Est. Harga</span>
                        <span className="text-xs sm:text-sm font-black text-emerald-400">
                          {formatRupiah(ing.price_per_kg)}
                          <span className="text-[10px] text-slate-400 font-normal">/kg</span>
                        </span>
                      </div>
                    </div>

                    {/* Nutrient & Max Inclusion Strip */}
                    <div className="grid grid-cols-2 gap-1.5 p-2 rounded-xl bg-[#08120e] border border-emerald-950/80 text-[10px]">
                      <div>
                        <span className="text-slate-500 block uppercase font-bold">Nutrisi Kunci</span>
                        <span className="text-emerald-300 font-semibold truncate block">
                          {ing.main_nutrient}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block uppercase font-bold">Batas Maks. Ransum</span>
                        <span className="text-amber-300 font-extrabold block">
                          Maks. {ing.max_inclusion_pct}%
                        </span>
                      </div>
                    </div>

                    {/* Technical Note */}
                    {ing.technical_note && (
                      <div className="p-2 rounded-xl bg-slate-900/50 border border-slate-800 text-[10px] text-slate-300 flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{ing.technical_note}</span>
                      </div>
                    )}

                    {/* Action Button: Gunakan di Kalkulator Ransum */}
                    <button
                      type="button"
                      onClick={() => handleUseInCalculator(ing)}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-[11px] shadow-md shadow-emerald-950/50 transition-all cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Gunakan di Kalkulator Ransum</span>
                    </button>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* ============================================================== */}
          {/* CASE 2: KANDANG PEMASOK TELUR (egg_producer)                   */}
          {/* ============================================================== */}
          {location.location_type === 'egg_producer' && (
            <div className="space-y-3.5">
              
              {/* Daily Capacity & Ready Stock Bento */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                  <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">
                    Stok Ready Hari Ini
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl sm:text-2xl font-black text-amber-400">
                      {(location.metadata.available_stock_kg || 0).toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs font-semibold text-amber-200">KG</span>
                  </div>
                  {location.metadata.sync_from_recording && (
                    <span className="text-[9px] text-emerald-400 font-semibold flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      Auto-sync Pencatatan
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-2xl bg-[#091712] border border-emerald-900/60 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Kapasitas Kandang
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl sm:text-2xl font-black text-white">
                      {(location.metadata.daily_capacity_kg || 0).toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">KG/hari</span>
                  </div>
                  <span className="text-[9px] text-slate-400">Layer Produktif</span>
                </div>
              </div>

              {/* Egg Grades Available */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Grade Telur Tersedia:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(location.metadata.egg_grades || ['Besar', 'Sedang']).map((grade, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-xl bg-slate-900/80 border border-amber-500/40 text-amber-200 font-bold text-[10px] flex items-center gap-1"
                    >
                      <Egg className="w-3 h-3 text-amber-400" />
                      <span>Grade {grade}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Feed Highlights (Kuning Pekat Lamtoro, Cangkang Tebal) */}
              {(location.metadata.feed_highlights || []).length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Keunggulan Nutrisi & Ransum Telur:
                  </span>
                  <div className="space-y-1">
                    {location.metadata.feed_highlights?.map((hl, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-xl bg-[#0a1813] border border-emerald-900/60 text-[10px] text-emerald-300 font-medium flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pickup Rules */}
              {location.metadata.pickup_rules && (
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" />
                    Aturan Pengambilan Telur:
                  </span>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {location.metadata.pickup_rules}
                  </p>
                </div>
              )}

              {/* Action Button: Tambah ke Rute Pengambilan */}
              <button
                type="button"
                onClick={handleAddToRoute}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer border ${
                  addedToRoute
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60'
                    : 'bg-[#10241c] hover:bg-[#163026] text-amber-300 border-amber-500/40'
                }`}
              >
                {addedToRoute ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Ditambahkan ke Rute Pengambilan!</span>
                  </>
                ) : (
                  <>
                    <Truck className="w-4 h-4 text-amber-400" />
                    <span>Tambah ke Rute Pengambilan Agen</span>
                  </>
                )}
              </button>

            </div>
          )}

          {/* ============================================================== */}
          {/* CASE 3: TOKO PAKAN PABRIKAN & OBAT (feed_store)                */}
          {/* ============================================================== */}
          {location.location_type === 'feed_store' && (
            <div className="space-y-3.5">
              
              {/* Brands Available */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Brand Pakan Resmi:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(location.metadata.store_brands || ['Pokphand', 'Japfa', 'Malindo']).map((brand, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-xl bg-blue-950/60 border border-blue-500/40 text-blue-200 font-bold text-[10px]"
                    >
                      {brand}
                    </span>
                  ))}
                </div>
              </div>

              {/* Available Supplies */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Pasokan Siap Angkut:
                </span>
                <div className="space-y-1">
                  {(location.metadata.available_supplies || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-[#0a161f] border border-blue-950 text-[11px] text-slate-200 flex items-center gap-1.5"
                    >
                      <Store className="w-3 h-3 text-blue-400 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {location.metadata.price_range_summary && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Ringkasan Harga:</span>
                  <span className="font-semibold text-white">{location.metadata.price_range_summary}</span>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* CASE 4: AGEN & GROSIR TELUR (egg_distributor)                  */}
          {/* ============================================================== */}
          {location.location_type === 'egg_distributor' && (
            <div className="space-y-3.5">
              
              {/* Wholesale Price & Min Order */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-1">
                  <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block">
                    Harga Grosir Hari Ini
                  </span>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-sm font-black text-purple-400">
                      {location.metadata.wholesale_price_per_kg
                        ? formatRupiah(location.metadata.wholesale_price_per_kg)
                        : 'Rp 25.500'}
                    </span>
                    <span className="text-[10px] text-purple-200">/kg</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#130d1d] border border-purple-950 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Minimal Order
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-black text-white">
                      {location.metadata.min_order_kg || 50}
                    </span>
                    <span className="text-xs text-slate-400">KG</span>
                  </div>
                </div>
              </div>

              {/* Delivery Routes */}
              {(location.metadata.delivery_routes || []).length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Cakupan Rute Pengiriman Armada:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {location.metadata.delivery_routes?.map((route, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-lg bg-purple-950/80 border border-purple-800 text-purple-300 text-[10px] font-medium"
                      >
                        🚚 {route}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Drawer Footer Actions (WhatsApp & Contact) */}
        <div className="p-4 border-t border-emerald-950/80 bg-[#06100c] flex items-center gap-2">
          {location.whatsapp_number ? (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                fetch('/api/feed-metrics', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    feed_id: location.id,
                    event: 'wa_lead',
                  }),
                  keepalive: true,
                }).catch(() => {});
              }}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
            >
              <Phone className="w-4 h-4 fill-slate-950" />
              <span>Hubungi via WhatsApp</span>
            </a>
          ) : (
            <button
              disabled
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-800 text-slate-500 cursor-not-allowed"
            >
              <Phone className="w-4 h-4" />
              <span>Kontak Belum Tersedia</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2.5 rounded-xl border border-emerald-900 text-slate-400 hover:text-white hover:bg-emerald-950/50 transition-colors cursor-pointer text-xs font-semibold"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
