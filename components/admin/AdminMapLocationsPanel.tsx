'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { MapLocation, MapLocationType, LocationPrecisionMode } from '@/lib/types';
import {
  MapPin,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Trash2,
  Plus,
  Search,
  Store,
  Sprout,
  Egg,
  Truck,
  Phone,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

const LOCATION_TYPE_META: Record<
  MapLocationType,
  { label: string; shortLabel: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  egg_producer: {
    label: 'Peternak (Kandang Telur)',
    shortLabel: 'Peternak',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    icon: Egg,
  },
  feed_store: {
    label: 'Penjual Pakan / Toko Pakan',
    shortLabel: 'Penjual Pakan',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
    icon: Store,
  },
  local_feed_potential: {
    label: 'Potensi Bahan Pakan Lokal',
    shortLabel: 'Potensi Lokal',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    icon: Sprout,
  },
  egg_distributor: {
    label: 'Agen & Distributor Telur',
    shortLabel: 'Agen Telur',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    icon: Truck,
  },
};

export default function AdminMapLocationsPanel() {
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupabaseSynced, setIsSupabaseSynced] = useState<boolean | null>(null);
  const [supabaseErrorMsg, setSupabaseErrorMsg] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | MapLocationType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Form state: Copy-paste Google Maps
  const [gmapsInput, setGmapsInput] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [locationType, setLocationType] = useState<MapLocationType>('feed_store');
  const [precisionMode, setPrecisionMode] = useState<LocationPrecisionMode>('exact');
  const [name, setName] = useState('');
  const [addressSummary, setAddressSummary] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadLocations = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/map-locations', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && Array.isArray(json.data)) {
          setLocations(json.data);
          setIsSupabaseSynced(Boolean(json.isSupabaseActive));
          setSupabaseErrorMsg(json.supabaseError || null);
        }
      }
    } catch {
      // biarkan daftar sebelumnya
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const handleResolveGmaps = async (overrideInput?: string) => {
    const raw = (overrideInput ?? gmapsInput).trim();
    if (!raw) return;
    setIsResolving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/resolve-gmaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: raw }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setFeedback({
          type: 'error',
          message: json?.error || 'Gagal membaca link/alamat Google Maps.',
        });
        return;
      }

      const d = json.data;
      setLatitude(String(d.lat));
      setLongitude(String(d.lng));
      if (d.name) setName(d.name);
      setAddressSummary(d.address_summary || '');
      setDistrict(d.district || '');
      setCity(d.city || '');
      setWhatsapp(d.phone || '');
      setNotes('');

      setFeedback({
        type: 'success',
        message: `Berhasil membaca koordinat (${d.lat}, ${d.lng})${d.name ? ` — ${d.name}` : ''}. Nomor WhatsApp/Telepon dikosongkan agar tidak tertukar dengan lokasi sebelumnya — silakan isi manual dari Google Maps.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Terjadi kesalahan jaringan saat membaca link Google Maps.',
      });
    } finally {
      setIsResolving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    if (!name.trim() || !addressSummary.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setFeedback({
        type: 'error',
        message: 'Nama lokasi, alamat lengkap, dan koordinat (Latitude & Longitude) wajib diisi.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const metadata: Record<string, unknown> = {};
      if (locationType === 'egg_producer') {
        metadata.egg_grades = ['Besar', 'Sedang', 'Kecil'];
        metadata.pickup_rules = notes.trim() || 'Konfirmasi via WhatsApp sebelum pengambilan.';
      } else if (locationType === 'egg_distributor') {
        metadata.delivery_routes = notes.trim() ? notes.split(',').map((s) => s.trim()).filter(Boolean) : [];
      } else if (locationType === 'feed_store') {
        metadata.store_notes = notes.trim() || 'Menyediakan pakan pabrikan & kebutuhan ternak.';
      } else if (locationType === 'local_feed_potential') {
        metadata.zone_type = 'pertanian';
        if (notes.trim()) {
          metadata.ingredients = [
            {
              name: notes.trim(),
              form: 'tepung',
              price_per_kg: 0,
              main_nutrient: 'Bahan Lokal',
              max_inclusion_pct: 15,
              seasonality: 'sepanjang_tahun',
              technical_note: addressSummary.trim(),
            },
          ];
        }
      }

      const res = await fetch('/api/map-locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          location_type: locationType,
          precision_mode: locationType === 'egg_producer' ? precisionMode : 'exact',
          latitude: latNum,
          longitude: lngNum,
          radius_meters: 1500,
          address_summary: addressSummary.trim(),
          district: district.trim(),
          city: city.trim() || 'Indonesia',
          whatsapp_number: whatsapp.trim(),
          is_verified: isVerified,
          metadata,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.success) {
        setFeedback({
          type: 'error',
          message: json?.error || 'Gagal menyimpan lokasi ke Peta Interaktif.',
        });
        return;
      }

      setFeedback({
        type: json.isSupabaseActive ? 'success' : 'error',
        message: json.isSupabaseActive
          ? `"${name.trim()}" berhasil disimpan ke Supabase dan langsung muncul di Local & Vercel!`
          : `"${name.trim()}" hanya tersimpan di memori sementara (belum masuk Supabase). Alasan: ${json.supabaseError || 'Tabel map_locations belum tersedia atau env Supabase belum sesuai.'}`,
      });
      setGmapsInput('');
      setName('');
      setAddressSummary('');
      setDistrict('');
      setCity('');
      setWhatsapp('');
      setLatitude('');
      setLongitude('');
      setNotes('');
      await loadLocations();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Gagal menyimpan lokasi karena kendala jaringan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVerify = async (loc: MapLocation) => {
    const nextVal = !loc.is_verified;
    setLocations((prev) =>
      prev.map((item) => (item.id === loc.id ? { ...item, is_verified: nextVal } : item))
    );
    await fetch('/api/map-locations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: loc.id, is_verified: nextVal }),
    }).catch(() => {});
  };

  const handleDelete = async (loc: MapLocation) => {
    if (!confirm(`Hapus lokasi "${loc.name}" dari peta interaktif?`)) return;
    setLocations((prev) => prev.filter((item) => item.id !== loc.id));
    await fetch(`/api/map-locations?id=${encodeURIComponent(loc.id)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const filtered = locations.filter((loc) => {
    if (filterType !== 'all' && loc.location_type !== filterType) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.address_summary.toLowerCase().includes(q) ||
        (loc.district || '').toLowerCase().includes(q) ||
        (loc.city || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Form Tambah via Copy-Paste Google Maps */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-2xl bg-[#0d1613] border border-emerald-900/70 shadow-xl space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-950/70 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-400" />
              <span>Tambah Lokasi via Copy-Paste Google Maps</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Tempel link dari tombol <strong>Bagikan → Copy Link</strong> di Google Maps, URL browser Google Maps, koordinat, atau teks alamat untuk <strong>Peternak</strong>, <strong>Penjual Pakan</strong>, dan <strong>Agen</strong>.
            </p>
          </div>
          <Link
            href="/peta"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 hover:text-white text-xs font-semibold shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Lihat Peta Interaktif</span>
          </Link>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Paste Box */}
        <div className="p-3.5 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 space-y-2.5">
          <label className="text-xs font-bold text-emerald-300 block">
            Tempel Link / Koordinat / Alamat Google Maps:
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 absolute left-3 top-2.5 text-emerald-400" />
              <input
                type="text"
                placeholder="Tempel https://maps.app.goo.gl/... atau https://www.google.com/maps/place/... atau -7.9750, 112.6739"
                value={gmapsInput}
                onChange={(e) => setGmapsInput(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (pasted && pasted.trim().length > 5) {
                    setTimeout(() => handleResolveGmaps(pasted.trim()), 50);
                  }
                }}
                className="w-full bg-slate-900/90 border border-emerald-700/60 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>
            <button
              type="button"
              onClick={() => handleResolveGmaps()}
              disabled={isResolving || !gmapsInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isResolving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              <span>{isResolving ? 'Membaca...' : 'Ambil Lokasi'}</span>
            </button>
          </div>
          {latitude && longitude && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-400 pt-0.5">
              <span>
                ✓ Koordinat siap: <strong>{latitude}, {longitude}</strong>
              </span>
              <a
                href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-300 underline hover:text-white"
              >
                <span>Cek titik di Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>

        {/* Category Pills */}
        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-2">
            Kategori Titik Lokasi:
          </label>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {(Object.keys(LOCATION_TYPE_META) as MapLocationType[]).map((type) => {
              const meta = LOCATION_TYPE_META[type];
              const Icon = meta.icon;
              const active = locationType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setLocationType(type)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? `${meta.badgeClass} shadow-md`
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Nama Lokasi / Usaha:
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: ISTANA PAKAN / Kandang Layer Makmur"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Nomor WhatsApp / Telepon (Opsional):
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="tel"
                placeholder="0877-8906-3534"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1.5">
            Alamat Lengkap (Tampil di Popup Peta Interaktif):
          </label>
          <input
            type="text"
            required
            placeholder="Jl. Raya Madyopuro No.7, RT.04/RW.02, Madyopuro, Kedungkandang, Malang"
            value={addressSummary}
            onChange={(e) => setAddressSummary(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Kecamatan:</label>
            <input
              type="text"
              placeholder="Kedungkandang"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Kota / Kab:</label>
            <input
              type="text"
              placeholder="Malang"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Latitude:</label>
            <input
              type="text"
              required
              placeholder="-7.975075"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">Longitude:</label>
            <input
              type="text"
              required
              placeholder="112.673900"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Catatan / Produk / Rute (Opsional):
            </label>
            <input
              type="text"
              placeholder={
                locationType === 'egg_distributor'
                  ? 'Contoh: Malang Raya, Batu, Kepanjen'
                  : 'Contoh: Buka 07.00 - 21.00, pakan ayam lengkap'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 md:pt-5">
            {locationType === 'egg_producer' && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={precisionMode === 'radius_area'}
                  onChange={(e) => setPrecisionMode(e.target.checked ? 'radius_area' : 'exact')}
                  className="accent-amber-500"
                />
                <span>Mode Biosecurity (Radius Area)</span>
              </label>
            )}
            <label className="inline-flex items-center gap-2 text-xs text-emerald-300 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Langsung Terverifikasi &amp; Aktif di Peta</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan & Tampilkan di Peta'}</span>
          </button>
        </div>
      </form>

      {/* Daftar Lokasi Terdaftar */}
      <div className="p-5 rounded-2xl bg-[#0d1613] border border-emerald-950/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Daftar Lokasi Ekosistem di Peta ({filtered.length})
              </h3>
              {isSupabaseSynced !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    isSupabaseSynced
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  }`}
                >
                  {isSupabaseSynced ? '✓ Tersinkron Supabase' : '⚠ Memori Lokal (Belum Supabase)'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Kelola titik Peternak, Penjual Pakan, Potensi Bahan Lokal, dan Agen Telur.
            </p>
            {isSupabaseSynced === false && (
              <p className="text-[11px] text-amber-300/90 mt-1">
                Data belum tersinkron ke Supabase{supabaseErrorMsg ? ` (${supabaseErrorMsg})` : ''}. Jalankan migrasi <code>supabase/migrations/20261130_create_map_locations_ecosystem.sql</code> di SQL Editor Supabase agar data Local &amp; Vercel selalu sama.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari lokasi / kota..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-48"
              />
            </div>
            <button
              type="button"
              onClick={loadLocations}
              className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-emerald-300 hover:border-emerald-500 cursor-pointer"
              title="Muat ulang daftar"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'egg_producer', label: 'Peternak' },
            { id: 'feed_store', label: 'Penjual Pakan' },
            { id: 'local_feed_potential', label: 'Potensi Lokal' },
            { id: 'egg_distributor', label: 'Agen Telur' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id as 'all' | MapLocationType)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                filterType === tab.id
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Memuat daftar lokasi...</div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Belum ada lokasi yang cocok dengan filter ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filtered.map((loc) => {
              const meta = LOCATION_TYPE_META[loc.location_type];
              const Icon = meta.icon;
              return (
                <div
                  key={loc.id}
                  className="p-4 rounded-xl bg-[#09120f] border border-emerald-950/90 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.badgeClass}`}
                      >
                        <Icon className="w-3 h-3" />
                        {meta.shortLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          loc.is_verified
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {loc.is_verified ? 'Terverifikasi' : 'Pending'}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white">{loc.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{loc.address_summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>
                        📍 {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                      </span>
                      {loc.whatsapp_number && <span className="font-sans">📞 {loc.whatsapp_number}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/70">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleVerify(loc)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          loc.is_verified
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/50 hover:text-amber-300'
                            : 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                        }`}
                      >
                        {loc.is_verified ? 'Cabut Verif' : 'Verifikasi'}
                      </button>
                      <a
                        href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300 hover:text-white"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>GMaps</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(loc)}
                      className="p-1.5 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-400 hover:bg-rose-900/60 cursor-pointer"
                      title="Hapus lokasi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
