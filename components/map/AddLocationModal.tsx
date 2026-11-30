'use client';

import React, { useState } from 'react';
import {
  MapLocationType,
  LocationPrecisionMode,
  LocalFeedZoneType,
  EggGrade,
  FeedIngredient,
  MapLocation,
} from '@/lib/types';
import {
  X,
  MapPin,
  Store,
  Sprout,
  Egg,
  Truck,
  Plus,
  Trash2,
  ShieldCheck,
  Sparkles,
  Phone,
  Calculator,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface AddLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLocationAdded: (newLoc: MapLocation) => void;
  initialCoords?: [number, number] | null;
}

export default function AddLocationModal({
  isOpen,
  onClose,
  onLocationAdded,
  initialCoords,
}: AddLocationModalProps) {
  // Category Selection
  const [locationType, setLocationType] = useState<MapLocationType>('egg_producer');

  // Common Fields
  const [name, setName] = useState('');
  const [addressSummary, setAddressSummary] = useState('');
  const [district, setDistrict] = useState('Dau');
  const [city, setCity] = useState('Malang');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [lat, setLat] = useState<number>(initialCoords ? initialCoords[0] : -7.95);
  const [lng, setLng] = useState<number>(initialCoords ? initialCoords[1] : 112.6);
  const [precisionMode, setPrecisionMode] = useState<LocationPrecisionMode>('radius_area');
  const [radiusMeters, setRadiusMeters] = useState<number>(1500);

  // Egg Producer Fields
  const [dailyCapacityKg, setDailyCapacityKg] = useState<number>(300);
  const [availableStockKg, setAvailableStockKg] = useState<number>(200);
  const [syncFromRecording, setSyncFromRecording] = useState<boolean>(true);
  const [eggGrades, setEggGrades] = useState<EggGrade[]>(['Besar', 'Sedang']);
  const [feedHighlightInput, setFeedHighlightInput] = useState('Kuning Telur Pekat (Pakan Lamtoro)');
  const [pickupRules, setPickupRules] = useState('Konfirmasi via WhatsApp H-1 sebelum pengambilan.');

  // Local Feed Potential Fields
  const [zoneType, setZoneType] = useState<LocalFeedZoneType>('pertanian');
  const [ingredients, setIngredients] = useState<FeedIngredient[]>([
    {
      name: 'Dedak Padi Fermentasi',
      form: 'tepung',
      price_per_kg: 2400,
      main_nutrient: 'Protein Kasar 12.5%, Serat Halus',
      max_inclusion_pct: 20,
      seasonality: 'sepanjang_tahun',
      technical_note: 'Fermentasi 48 jam untuk menurunkan asam fitat.',
    },
  ]);

  // Feed Store Fields
  const [storeBrands, setStoreBrands] = useState('Pokphand, Japfa Comfeed, Medion');
  const [availableSupplies, setAvailableSupplies] = useState('Konsentrat Layer 36%, Jagung Ayak, Vitamin Vita Stress');
  const [priceRangeSummary, setPriceRangeSummary] = useState('Konsentrat Rp 8.800/kg, Jagung Rp 5.500/kg');

  // Egg Distributor Fields
  const [wholesalePrice, setWholesalePrice] = useState<number>(25500);
  const [minOrderKg, setMinOrderKg] = useState<number>(50);
  const [deliveryRoutes, setDeliveryRoutes] = useState('Malang Kota, Kepanjen, Batu');

  // Form Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isOpen) return null;

  // Grade Toggle Helper
  const toggleGrade = (grade: EggGrade) => {
    setEggGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade]
    );
  };

  // Add / Remove Ingredient row
  const handleAddIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      {
        name: '',
        form: 'tepung',
        price_per_kg: 2000,
        main_nutrient: 'Protein / Kalsium',
        max_inclusion_pct: 10,
        seasonality: 'sepanjang_tahun',
      },
    ]);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateIngredient = (index: number, field: keyof FeedIngredient, value: any) => {
    setIngredients((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !addressSummary.trim()) {
      setFeedback({ type: 'error', message: 'Nama tempat dan alamat wajib diisi.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    let metadata: any = {};

    if (locationType === 'egg_producer') {
      metadata = {
        daily_capacity_kg: Number(dailyCapacityKg),
        available_stock_kg: Number(availableStockKg),
        sync_from_recording: syncFromRecording,
        egg_grades: eggGrades,
        feed_highlights: feedHighlightInput.split(',').map((s) => s.trim()).filter(Boolean),
        pickup_rules: pickupRules,
      };
    } else if (locationType === 'local_feed_potential') {
      metadata = {
        zone_type: zoneType,
        ingredients: ingredients.filter((ing) => ing.name.trim() !== ''),
      };
    } else if (locationType === 'feed_store') {
      metadata = {
        store_brands: storeBrands.split(',').map((s) => s.trim()).filter(Boolean),
        available_supplies: availableSupplies.split(',').map((s) => s.trim()).filter(Boolean),
        price_range_summary: priceRangeSummary,
      };
    } else if (locationType === 'egg_distributor') {
      metadata = {
        wholesale_price_per_kg: Number(wholesalePrice),
        min_order_kg: Number(minOrderKg),
        delivery_routes: deliveryRoutes.split(',').map((s) => s.trim()).filter(Boolean),
      };
    }

    const payload = {
      name,
      location_type: locationType,
      precision_mode: locationType === 'egg_producer' ? precisionMode : 'exact',
      latitude: Number(lat),
      longitude: Number(lng),
      radius_meters: Number(radiusMeters),
      address_summary: addressSummary,
      district,
      city,
      whatsapp_number: whatsappNumber,
      metadata,
    };

    try {
      const res = await fetch('/api/map-locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || json.error) {
        throw new Error(json.error || 'Gagal menyimpan titik lokasi.');
      }

      setFeedback({
        type: 'success',
        message: 'Titik berhasil didaftarkan! Menunggu persetujuan Administrator be-ternak.',
      });

      onLocationAdded(json.data);

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Terjadi kesalahan saat mendaftarkan titik.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="glass-panel-elevated w-full max-w-2xl rounded-3xl border border-emerald-900/80 shadow-2xl bg-[#07130e] text-slate-200 overflow-hidden my-6">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-emerald-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                Daftarkan Titik Rantai Pasok Terpadu
              </h3>
              <p className="text-xs text-slate-400">
                Peta Ekosistem Hulu ke Hilir Ayam Petelur be-ternak
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-900 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar text-xs">
          
          {feedback && (
            <div
              className={`p-3 rounded-2xl flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="text-xs font-semibold">{feedback.message}</span>
            </div>
          )}

          {/* 1. Kategori Layer Lokasi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 block uppercase tracking-wider">
              1. Pilih Kategori Peran / Titik Lokasi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                {
                  type: 'egg_producer' as MapLocationType,
                  label: 'Kandang Telur',
                  sub: 'Peternak Layer',
                  icon: Egg,
                  activeColor: 'border-amber-500 bg-amber-500/20 text-amber-300',
                },
                {
                  type: 'local_feed_potential' as MapLocationType,
                  label: 'Potensi Lokal',
                  sub: 'Sumber Pakan',
                  icon: Sprout,
                  activeColor: 'border-emerald-500 bg-emerald-500/20 text-emerald-300',
                },
                {
                  type: 'feed_store' as MapLocationType,
                  label: 'Toko Pakan',
                  sub: 'Pabrik & Obat',
                  icon: Store,
                  activeColor: 'border-blue-500 bg-blue-500/20 text-blue-300',
                },
                {
                  type: 'egg_distributor' as MapLocationType,
                  label: 'Agen & Grosir',
                  sub: 'Distribusi Telur',
                  icon: Truck,
                  activeColor: 'border-purple-500 bg-purple-500/20 text-purple-300',
                },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = locationType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setLocationType(item.type)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? item.activeColor + ' ring-1 ring-white/20'
                        : 'border-slate-800 bg-[#091511] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <div className="font-extrabold text-xs">{item.label}</div>
                    <div className="text-[10px] text-slate-400">{item.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Informasi Dasar Tempat */}
          <div className="p-3.5 rounded-2xl bg-[#091612] border border-emerald-950/80 space-y-3">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
              2. Informasi Umum Tempat / Usaha
            </span>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                Nama Titik / Kandang / Toko
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Kandang Layer Mandiri Dau / Toko Pakan Nusantara"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Kecamatan (District)
                </label>
                <input
                  type="text"
                  placeholder="Dau, Pujon, Karangploso, Blimbing..."
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                Alamat Ringkas / Patokan
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Jl. Raya Dau KM 3, dekat pos ronda / pasar hewan"
                value={addressSummary}
                onChange={(e) => setAddressSummary(e.target.value)}
                className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  No. WhatsApp / Kontak
                </label>
                <input
                  type="text"
                  placeholder="081234567890"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#06100c] border border-emerald-900/80 rounded-xl text-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* 3. DYNAMIC SECTION: KHUSUS KANDANG PEMASOK TELUR (egg_producer) */}
          {locationType === 'egg_producer' && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3">
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider block">
                3. Parameter Kandang Peternak & Biosecurity
              </span>

              {/* Mode Privasi / Biosecurity Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 block">
                  Mode Biosecurity & Privasi Lokasi:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPrecisionMode('radius_area')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      precisionMode === 'radius_area'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-[#091511] text-slate-400'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                      <span>Radius 1.5 km (Biosecurity)</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Titik fisik kandang dirahasiakan, dirender sebagai lingkaran zona aman.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrecisionMode('exact')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      precisionMode === 'exact'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-[#091511] text-slate-400'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      <span>Titik Presisi (Gudang Depan)</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Pin akurat langsung di depan gerbang / pos logistik.
                    </div>
                  </button>
                </div>
              </div>

              {/* Kapasitas & Stok */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Kapasitas Produksi Harian (kg/hari)
                  </label>
                  <input
                    type="number"
                    value={dailyCapacityKg}
                    onChange={(e) => setDailyCapacityKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#06100c] border border-amber-950 rounded-xl text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Estimasi Stok Ready Hari Ini (kg)
                  </label>
                  <input
                    type="number"
                    value={availableStockKg}
                    onChange={(e) => setAvailableStockKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#06100c] border border-amber-950 rounded-xl text-white"
                  />
                </div>
              </div>

              {/* Sync from Daily Recording Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#081510] border border-emerald-950">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <div>
                    <span className="font-bold text-xs text-white block">
                      Sinkronisasi Otomatis dari Pencatatan Harian
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Stok telur di peta otomatis terupdate dari modul Recording peternak.
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={syncFromRecording}
                  onChange={(e) => setSyncFromRecording(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Egg Grades Checkboxes */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Pilihan Grade Telur yang Disediakan:
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['Besar', 'Sedang', 'Kecil', 'Retak'] as EggGrade[]).map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => toggleGrade(grade)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        eggGrades.includes(grade)
                          ? 'bg-amber-500/25 border-amber-500 text-amber-200'
                          : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}
                    >
                      Grade {grade}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feed Highlights & Pickup Rules */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Keunggulan Pakan / Ciri Khas Telur (pisahkan koma)
                </label>
                <input
                  type="text"
                  placeholder="Kuning Telur Pekat Lamtoro, Cangkang Tebal Bebas Residu"
                  value={feedHighlightInput}
                  onChange={(e) => setFeedHighlightInput(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-amber-950 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Aturan Pengambilan Telur
                </label>
                <input
                  type="text"
                  placeholder="Ambil di pos logistik depan, konfirmasi H-1"
                  value={pickupRules}
                  onChange={(e) => setPickupRules(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-amber-950 rounded-xl text-white"
                />
              </div>

            </div>
          )}

          {/* 4. DYNAMIC SECTION: POTENSI BAHAN PAKAN LOKAL (local_feed_potential) */}
          {locationType === 'local_feed_potential' && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                3. Parameter Potensi Bahan Baku Lokal
              </span>

              {/* Zona Agroklimat */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Zona Agroklimat:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'pesisir', label: '🌊 Pesisir / Laut' },
                    { id: 'pertanian', label: '🌾 Pertanian' },
                    { id: 'agroindustri', label: '🏭 Agroindustri' },
                  ].map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setZoneType(z.id as LocalFeedZoneType)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        zoneType === z.id
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* List of Ingredients */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-300">
                    Daftar Bahan Baku Lokal:
                  </span>
                  <button
                    type="button"
                    onClick={handleAddIngredient}
                    className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Tambah Bahan
                  </button>
                </div>

                {ingredients.map((ing, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#071510] border border-emerald-950 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Nama Bahan (contoh: Tepung Kulit Kerang / Daun Lamtoro)"
                        value={ing.name}
                        onChange={(e) => handleUpdateIngredient(idx, 'name', e.target.value)}
                        className="flex-1 px-2.5 py-1.5 bg-[#091b14] border border-emerald-900 rounded-lg text-white font-bold text-xs"
                      />
                      {ingredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(idx)}
                          className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
                      <div>
                        <span className="text-slate-400 block mb-0.5">Bentuk</span>
                        <select
                          value={ing.form}
                          onChange={(e) => handleUpdateIngredient(idx, 'form', e.target.value)}
                          className="w-full p-1.5 bg-[#091b14] border border-emerald-900 rounded-lg text-white"
                        >
                          <option value="tepung">Tepung</option>
                          <option value="basah">Basah / Segar</option>
                        </select>
                      </div>

                      <div>
                        <span className="text-slate-400 block mb-0.5">Harga/kg (Rp)</span>
                        <input
                          type="number"
                          value={ing.price_per_kg}
                          onChange={(e) =>
                            handleUpdateIngredient(idx, 'price_per_kg', Number(e.target.value))
                          }
                          className="w-full p-1.5 bg-[#091b14] border border-emerald-900 rounded-lg text-white"
                        />
                      </div>

                      <div>
                        <span className="text-slate-400 block mb-0.5">Batas Maks (%)</span>
                        <input
                          type="number"
                          value={ing.max_inclusion_pct}
                          onChange={(e) =>
                            handleUpdateIngredient(idx, 'max_inclusion_pct', Number(e.target.value))
                          }
                          className="w-full p-1.5 bg-[#091b14] border border-emerald-900 rounded-lg text-white"
                        />
                      </div>

                      <div>
                        <span className="text-slate-400 block mb-0.5">Ketersediaan</span>
                        <select
                          value={ing.seasonality}
                          onChange={(e) =>
                            handleUpdateIngredient(idx, 'seasonality', e.target.value)
                          }
                          className="w-full p-1.5 bg-[#091b14] border border-emerald-900 rounded-lg text-white"
                        >
                          <option value="sepanjang_tahun">Sepanjang Tahun</option>
                          <option value="musiman">Musiman</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="Nutrisi Kunci (contoh: Kalsium 38%, Protein 24%)"
                        value={ing.main_nutrient}
                        onChange={(e) =>
                          handleUpdateIngredient(idx, 'main_nutrient', e.target.value)
                        }
                        className="w-full px-2.5 py-1 bg-[#091b14] border border-emerald-900 rounded-lg text-white text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* 5. DYNAMIC SECTION: TOKO PAKAN PABRIKAN & OBAT (feed_store) */}
          {locationType === 'feed_store' && (
            <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/30 space-y-3">
              <span className="text-[11px] font-bold text-blue-300 uppercase tracking-wider block">
                3. Parameter Toko Pakan Pabrikan
              </span>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Brand Pakan Resmi yang Dijual (pisahkan koma)
                </label>
                <input
                  type="text"
                  placeholder="Pokphand, Japfa Comfeed, Malindo, Medion"
                  value={storeBrands}
                  onChange={(e) => setStoreBrands(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-blue-950 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Pasokan Utama Siap Beli (pisahkan koma)
                </label>
                <input
                  type="text"
                  placeholder="Konsentrat Layer KLK 36%, Jagung Ayak, Premix Vita Stress"
                  value={availableSupplies}
                  onChange={(e) => setAvailableSupplies(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-blue-950 rounded-xl text-white"
                />
              </div>
            </div>
          )}

          {/* 6. DYNAMIC SECTION: AGEN & GROSIR TELUR (egg_distributor) */}
          {locationType === 'egg_distributor' && (
            <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-3">
              <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider block">
                3. Parameter Grosir & Distribusi Telur
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Harga Grosir Telur Hari Ini (Rp/kg)
                  </label>
                  <input
                    type="number"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#06100c] border border-purple-950 rounded-xl text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Minimal Order (KG)
                  </label>
                  <input
                    type="number"
                    value={minOrderKg}
                    onChange={(e) => setMinOrderKg(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#06100c] border border-purple-950 rounded-xl text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Jangkauan Rute Pengiriman Armada (pisahkan koma)
                </label>
                <input
                  type="text"
                  placeholder="Malang Kota, Kepanjen, Batu, Singosari - Lawang"
                  value={deliveryRoutes}
                  onChange={(e) => setDeliveryRoutes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06100c] border border-purple-950 rounded-xl text-white"
                />
              </div>
            </div>
          )}

          {/* Disclaimer / Notice */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <span className="font-bold text-slate-300 block">ℹ️ Validitas & Moderasi Komunitas:</span>
            <span>
              Semua titik baru akan berstatus <strong>Menunggu Verifikasi Admin</strong> hingga tim be-ternak mengonfirmasi nomor WhatsApp atau titik koordinat kandang demi menjaga keandalan ekosistem.
            </span>
          </div>

          {/* Modal Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-950">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mendaftarkan...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Daftarkan ke Peta Ekosistem</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
