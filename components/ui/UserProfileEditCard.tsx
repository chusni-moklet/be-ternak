'use client';

import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, GeocodeResult, LivestockType } from '@/lib/types';
import {
  loadUsersFromStorage,
  saveUsersToStorage,
  loadFeedSourcesFromStorage,
  saveFeedSourcesToStorage,
} from '@/lib/subscription-store';
import { INITIAL_REGIONS } from '@/lib/mock-data';
import { requestUserLocation } from '@/lib/geolocation';
import {
  User,
  Phone,
  Building2,
  MapPin,
  Crosshair,
  Loader2,
  Search,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';

interface UserProfileEditCardProps {
  user: UserProfile;
  onUpdated: (updated: UserProfile) => void;
}

function splitAddress(full: string): { detail: string; region: string } {
  const trimmed = (full || '').trim();
  if (!trimmed) return { detail: '', region: '' };
  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 3) {
    return {
      detail: parts.slice(0, parts.length - 3).join(', '),
      region: parts.slice(parts.length - 3).join(', '),
    };
  }
  return { detail: '', region: trimmed };
}

function combineAddress(detail: string, region: string): string {
  const d = detail.trim();
  const r = region.trim();
  if (d && r) {
    if (r.toLowerCase().includes(d.toLowerCase())) return r;
    return `${d}, ${r}`;
  }
  return d || r;
}

export default function UserProfileEditCard({
  user,
  onUpdated,
}: UserProfileEditCardProps) {
  const initialAddr = splitAddress(user.location_address || '');
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [businessName, setBusinessName] = useState(user.business_name || '');
  const [addressDetail, setAddressDetail] = useState(initialAddr.detail);
  const [address, setAddress] = useState(initialAddr.region);
  const [lat, setLat] = useState<number | null>(typeof user.lat === 'number' ? user.lat : null);
  const [lng, setLng] = useState<number | null>(typeof user.lng === 'number' ? user.lng : null);

  // Role-specific
  const [poultryCapacity, setPoultryCapacity] = useState(String(user.poultry_capacity ?? 1000));
  const [livestockType, setLivestockType] = useState<LivestockType>(
    (user.livestock_types?.[0] as LivestockType) || 'Ayam Petelur (Layer)'
  );
  const [supplyCapacity, setSupplyCapacity] = useState(String(user.supply_capacity_ton_month ?? 1));
  const [supplyUnit, setSupplyUnit] = useState<'kg' | 'kwintal' | 'ton'>('ton');
  const [feedMaterials, setFeedMaterials] = useState(
    Array.isArray(user.feed_materials) ? user.feed_materials.join(', ') : ''
  );

  // Address autocomplete & GPS
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const addressRef = useRef<HTMLDivElement>(null);
  const lastLoadedUserIdRef = useRef<string>(user.id);

  // Save state
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    // Hanya reset field form saat berganti akun (user.id berubah),
    // agar ketikan user tidak hilang ketika parent re-render atau sinkronisasi fokus tab berjalan.
    if (lastLoadedUserIdRef.current === user.id) return;
    lastLoadedUserIdRef.current = user.id;

    const parsed = splitAddress(user.location_address || '');
    setName(user.name || '');
    setPhone(user.phone || '');
    setBusinessName(user.business_name || '');
    setAddressDetail(parsed.detail);
    setAddress(parsed.region);
    setLat(typeof user.lat === 'number' ? user.lat : null);
    setLng(typeof user.lng === 'number' ? user.lng : null);
    if (user.role === 'peternak') {
      setPoultryCapacity(String(user.poultry_capacity ?? 1000));
      setLivestockType((user.livestock_types?.[0] as LivestockType) || 'Ayam Petelur (Layer)');
    } else if (user.role === 'pemilik_pakan') {
      setSupplyCapacity(String(user.supply_capacity_ton_month ?? 1));
      setSupplyUnit('ton');
      setFeedMaterials(Array.isArray(user.feed_materials) ? user.feed_materials.join(', ') : '');
    }
  }, [user]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (addressRef.current && !addressRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const query = address.trim();
    if (query.length < 2 || !dropdownOpen) {
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const json = (await res.json()) as { results?: GeocodeResult[] };
          setSuggestions(json.results || []);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [address, dropdownOpen]);

  const handleDetectGps = async () => {
    setIsDetectingGps(true);
    setFeedback(null);
    try {
      const gps = await requestUserLocation();
      setLat(gps.lat);
      setLng(gps.lng);
      const res = await fetch(`/api/geocode?lat=${gps.lat}&lng=${gps.lng}`);
      if (res.ok) {
        const json = (await res.json()) as { placeName?: string | null };
        if (json.placeName) setAddress(json.placeName);
      }
      setDropdownOpen(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal mengambil lokasi GPS.',
      });
    } finally {
      setIsDetectingGps(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      let finalRegion = address.trim();
      let finalLat = lat ?? user.lat;
      let finalLng = lng ?? user.lng;

      // Auto-geocode jika koordinat belum terkunci setelah user mengubah teks wilayah
      if ((lat === null || lng === null) && finalRegion.length >= 2) {
        try {
          const res = await fetch(`/api/geocode?q=${encodeURIComponent(finalRegion)}`);
          if (res.ok) {
            const json = (await res.json()) as { results?: GeocodeResult[] };
            if (json.results && json.results.length > 0) {
              finalLat = json.results[0].lat;
              finalLng = json.results[0].lng;
              finalRegion = json.results[0].name;
            }
          }
        } catch {
          // tetap gunakan alamat manual
        }
      }

      const finalAddress = combineAddress(addressDetail, finalRegion);

      const rawSupply = Number(supplyCapacity) || 0;
      const supplyInTon =
        supplyUnit === 'kg'
          ? rawSupply / 1000
          : supplyUnit === 'kwintal'
          ? rawSupply / 10
          : rawSupply;

      const updatedUser: UserProfile = {
        ...user,
        name: name.trim(),
        phone: phone.trim(),
        business_name: businessName.trim(),
        location_address: finalAddress,
        lat: finalLat,
        lng: finalLng,
        ...(user.role === 'peternak'
          ? {
              poultry_capacity: Number(poultryCapacity) || 0,
              livestock_types: [livestockType],
            }
          : {
              supply_capacity_ton_month: Number(supplyInTon.toFixed(3)) || 0,
              feed_materials: feedMaterials
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }),
        updated_at: new Date().toISOString(),
      };

      // 1. Update localStorage users
      const allUsers = loadUsersFromStorage();
      const idx = allUsers.findIndex(
        (u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
      );
      if (idx >= 0) allUsers[idx] = updatedUser;
      else allUsers.unshift(updatedUser);
      saveUsersToStorage(allUsers);

      // 2. Sinkronkan ke server / Supabase
      const apiRes = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser),
      });
      const apiJson = await apiRes.json().catch(() => ({}));

      // 3. Perbarui koordinat & kontak pada feed lokal milik pemasok ini agar selaras
      if (user.role === 'pemilik_pakan') {
        const localFeeds = loadFeedSourcesFromStorage();
        const updatedFeeds = localFeeds.map((f) => {
          if (f.supplier_id === user.id) {
            return {
              ...f,
              supplier_name: updatedUser.business_name,
              lat: updatedUser.lat,
              lng: updatedUser.lng,
              contact_info: `${updatedUser.name} (${updatedUser.phone}) - ${updatedUser.business_name}`,
            };
          }
          return f;
        });
        saveFeedSourcesToStorage(updatedFeeds);
      }

      onUpdated(updatedUser);
      setAddress(finalRegion);
      setLat(finalLat);
      setLng(finalLng);

      setFeedback({
        type: 'success',
        message: apiJson?.supabaseSynced
          ? 'Profil & alamat lengkap berhasil disimpan ke Supabase dan akan langsung tampil di Peta Interaktif!'
          : 'Profil & alamat lengkap berhasil diperbarui dan akan tampil di Peta Interaktif.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="p-5 sm:p-6 rounded-2xl bg-[#0d1613] border border-emerald-950/80 shadow-xl space-y-5 max-w-3xl"
    >
      <div className="border-b border-emerald-950/70 pb-3">
        <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
          <User className="w-5 h-5 text-emerald-400" />
          <span>Edit Profil &amp; Alamat Lengkap Usaha</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Alamat lengkap dan koordinat di bawah ini akan ditampilkan sebagai informasi resmi ketika pengguna lain mengklik titik Anda di <strong>Peta Interaktif</strong>.
        </p>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1.5">
            Nama Lengkap Pemilik:
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300 block mb-1.5">
            Nomor WhatsApp / HP:
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-1.5">
          {user.role === 'peternak' ? 'Nama Kandang / Farm:' : 'Nama Gudang / Usaha Pakan:'}
        </label>
        <div className="relative">
          <Building2 className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Detail Alamat Pelengkap (RT/RW, Jalan, Dusun, Patokan) */}
      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-1.5">
          Alamat Detail / Pelengkap (Jalan / Dusun / RT-RW / Patokan):
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-emerald-400" />
          <input
            type="text"
            placeholder="Contoh: Kandangan Dalam RT06 RW08, depan masjid..."
            value={addressDetail}
            onChange={(e) => setAddressDetail(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <p className="text-[11px] text-slate-400 mt-1">
          Hanya sebagai informasi alamat pelengkap (tidak mengubah titik koordinat maupun pratinjau wilayah peta).
        </p>
      </div>

      {/* Wilayah / Kecamatan (Otomatis + GPS) */}
      <div ref={addressRef} className="relative">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="text-xs font-semibold text-slate-300">
            Wilayah / Kecamatan &amp; Titik Koordinat Peta:
          </label>
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={isDetectingGps}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isDetectingGps ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Crosshair className="w-3 h-3" />
            )}
            <span>{isDetectingGps ? 'Mendeteksi...' : 'Deteksi GPS'}</span>
          </button>
        </div>

        <div className="relative">
          <MapPin className="w-4 h-4 absolute left-3 top-2.5 text-emerald-400" />
          <input
            type="text"
            required
            autoComplete="off"
            placeholder="Ketik desa, kecamatan, kabupaten/kota, provinsi..."
            value={address}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setAddress(e.target.value);
              setLat(null);
              setLng(null);
              setDropdownOpen(true);
            }}
            className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-9 pr-9 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {isSearching && (
            <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin absolute right-3 top-3" />
          )}
        </div>

        {lat !== null && lng !== null && (
          <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              Koordinat terkunci: {lat.toFixed(5)}, {lng.toFixed(5)}
            </span>
          </p>
        )}

        {address.trim() && (
          <div className="mt-2 p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/25 text-[11px] text-slate-300 space-y-1">
            <div>
              <span className="text-emerald-400 font-semibold">Pratinjau di Peta: </span>
              <span>{address.trim()}</span>
            </div>
            {addressDetail.trim() && (
              <div className="text-slate-400">
                <span className="text-slate-300 font-semibold">Alamat Pelengkap: </span>
                <span>{addressDetail.trim()}</span>
              </div>
            )}
          </div>
        )}

        {dropdownOpen && (address.trim().length >= 2 || INITIAL_REGIONS.length > 0) && (
          <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-2xl bg-[#0a1612] border border-emerald-700/80 shadow-2xl shadow-black/90 max-h-56 overflow-y-auto p-1.5 space-y-1">
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={isDetectingGps}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/30 text-left text-xs text-emerald-300 font-semibold cursor-pointer"
            >
              <Crosshair className={`w-3.5 h-3.5 shrink-0 ${isDetectingGps ? 'animate-spin' : ''}`} />
              <span>Gunakan Lokasi GPS Perangkat Saya</span>
            </button>

            {address.trim().length < 2 ? (
              INITIAL_REGIONS.slice(0, 5).map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => {
                    setAddress(reg.name);
                    setLat(reg.lat);
                    setLng(reg.lng);
                    setDropdownOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs text-slate-200 hover:bg-emerald-950/70 cursor-pointer"
                >
                  <span className="truncate">{reg.name}</span>
                  <span className="text-[10px] text-slate-500">{reg.island}</span>
                </button>
              ))
            ) : isSearching ? (
              <div className="py-3 text-center text-xs text-slate-400">Mencari alamat Indonesia...</div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAddress(item.name);
                    setLat(item.lat);
                    setLng(item.lng);
                    setDropdownOpen(false);
                  }}
                  className="w-full flex items-start gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-emerald-950/70 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{item.sublabel}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Role-specific fields */}
      {user.role === 'peternak' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-teal-950/20 border border-teal-500/30">
          <div>
            <label className="text-xs font-semibold text-teal-300 block mb-1">
              Kapasitas Populasi (Ekor):
            </label>
            <input
              type="number"
              required
              value={poultryCapacity}
              onChange={(e) => setPoultryCapacity(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-teal-300 block mb-1">
              Jenis Unggas Utama:
            </label>
            <select
              value={livestockType}
              onChange={(e) => setLivestockType(e.target.value as LivestockType)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
            >
              <option value="Ayam Petelur (Layer)">Ayam Petelur (Layer)</option>
              <option value="Ayam Broiler (Pedaging)">Ayam Broiler (Pedaging)</option>
              <option value="Ayam Kampung / Joper">Ayam Kampung / Joper</option>
              <option value="Bebek / Itik (Petelur & Pedaging)">Bebek / Itik</option>
              <option value="Burung Puyuh (Layer/Pedaging)">Burung Puyuh</option>
            </select>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
          <div>
            <label className="text-xs font-semibold text-emerald-300 block mb-1">
              Kapasitas Suplai Pakan (/ Bulan):
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                step="any"
                required
                value={supplyCapacity}
                onChange={(e) => setSupplyCapacity(e.target.value)}
                className="w-full min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <select
                value={supplyUnit}
                onChange={(e) => setSupplyUnit(e.target.value as 'kg' | 'kwintal' | 'ton')}
                className="shrink-0 bg-slate-900 border border-emerald-700/70 rounded-xl px-2.5 py-2 text-xs font-semibold text-emerald-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="kg">Kg / Bln</option>
                <option value="kwintal">Kwintal / Bln</option>
                <option value="ton">Ton / Bln</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-emerald-300 block mb-1">
              Bahan Pakan Utama:
            </label>
            <input
              type="text"
              required
              value={feedMaterials}
              onChange={(e) => setFeedMaterials(e.target.value)}
              placeholder="Dedak, Ampas Tahu, Maggot BSF"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      )}

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{isSaving ? 'Menyimpan...' : 'Simpan Profil & Alamat'}</span>
        </button>
      </div>
    </form>
  );
}
