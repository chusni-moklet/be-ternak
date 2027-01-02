'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/ui/Navbar';
import {
  loginUser,
  registerUser,
  loadUsersFromStorage,
  saveUsersToStorage,
} from '@/lib/subscription-store';
import {
  UserRole,
  LivestockType,
  UserProfile,
  GeocodeResult,
} from '@/lib/types';
import { INITIAL_REGIONS } from '@/lib/mock-data';
import { requestUserLocation } from '@/lib/geolocation';
import {
  Users,
  Store,
  Lock,
  Mail,
  Eye,
  EyeOff,
  User,
  Phone,
  MapPin,
  Building2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  Crosshair,
  Loader2,
  Search,
} from 'lucide-react';

function LoginRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRoleParam = searchParams.get('role');
  const defaultRole: 'peternak' | 'pemilik_pakan' =
    initialRoleParam === 'pemilik_pakan' ? 'pemilik_pakan' : 'peternak';

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form State: Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Form State: Register
  const [registerRole, setRegisterRole] = useState<'peternak' | 'pemilik_pakan'>(defaultRole);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regLat, setRegLat] = useState<number | null>(null);
  const [regLng, setRegLng] = useState<number | null>(null);
  const [addressSuggestions, setAddressSuggestions] = useState<GeocodeResult[]>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const addressBoxRef = useRef<HTMLDivElement>(null);
  // Peternak specifics
  const [regCapacity, setRegCapacity] = useState('3000');
  const [regLivestockType, setRegLivestockType] = useState<LivestockType>('Ayam Petelur (Layer)');
  // Pemasok specifics
  const [regSupplyCapacity, setRegSupplyCapacity] = useState('25');
  const [regSupplyUnit, setRegSupplyUnit] = useState<'kg' | 'kwintal' | 'ton'>('ton');
  const [regFeedMaterials, setRegFeedMaterials] = useState('Dedak Padi Halus & Ampas Tahu');

  // Sinkronisasi data pengguna dari Cloud Database (Supabase) saat membuka halaman login
  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          const localUsers = loadUsersFromStorage();
          const emailMap = new Map<string, UserProfile>();
          localUsers.forEach((u) => emailMap.set(u.email.toLowerCase(), u));
          data.data.forEach((u: UserProfile) => {
            const cleanEmail = (u.email || '').toLowerCase().trim();
            if (cleanEmail) {
              const existing = emailMap.get(cleanEmail);
              emailMap.set(cleanEmail, { ...existing, ...u });
            }
          });
          saveUsersToStorage(Array.from(emailMap.values()));
        }
      })
      .catch((e) => console.warn('Sync /api/users notice:', e));
  }, []);

  // Close address dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addressBoxRef.current && !addressBoxRef.current.contains(e.target as Node)) {
        setAddressDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live Indonesian address autocomplete (/api/geocode)
  useEffect(() => {
    if (mode !== 'register') return;
    const query = regAddress.trim();
    if (query.length < 2) {
      setAddressSuggestions([]);
      setIsSearchingAddress(false);
      return;
    }

    // Jika koordinat sudah dipilih persis untuk teks alamat ini, tidak perlu re-fetch
    if (regLat !== null && regLng !== null && !addressDropdownOpen) {
      return;
    }

    const controller = new AbortController();
    setIsSearchingAddress(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const matchedRegions: GeocodeResult[] = INITIAL_REGIONS.filter((r) =>
          r.name.toLowerCase().includes(query.toLowerCase())
        ).map((r) => ({
          id: r.id,
          name: r.name,
          sublabel: `Sentra Unggas • ${r.island || 'Indonesia'}`,
          lat: r.lat,
          lng: r.lng,
        }));

        if (res.ok) {
          const json = (await res.json()) as { results?: GeocodeResult[] };
          const apiResults = json.results || [];
          const combined = [...apiResults];
          matchedRegions.forEach((mr) => {
            if (!combined.some((c) => c.name.toLowerCase() === mr.name.toLowerCase())) {
              combined.push(mr);
            }
          });
          setAddressSuggestions(combined);
        } else {
          setAddressSuggestions(matchedRegions);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setAddressSuggestions([]);
        }
      } finally {
        setIsSearchingAddress(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [regAddress, mode, regLat, regLng, addressDropdownOpen]);

  // Deteksi lokasi GPS otomatis dan konversi ke alamat resmi Indonesia
  const handleDetectRegisterGps = async () => {
    setIsDetectingGps(true);
    setErrorMessage(null);
    try {
      const gps = await requestUserLocation();
      setRegLat(gps.lat);
      setRegLng(gps.lng);

      const res = await fetch(`/api/geocode?lat=${gps.lat}&lng=${gps.lng}`);
      if (res.ok) {
        const json = (await res.json()) as { placeName?: string | null };
        if (json.placeName) {
          setRegAddress(json.placeName);
        } else {
          setRegAddress(`Lokasi GPS (${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)})`);
        }
      } else {
        setRegAddress(`Lokasi GPS (${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)})`);
      }
      setAddressDropdownOpen(false);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil lokasi GPS otomatis. Silakan ketik nama kecamatan/kota untuk memilih alamat.'
      );
    } finally {
      setIsDetectingGps(false);
    }
  };

  // Submit Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      let user: UserProfile | null = null;

      // 1. Utamakan autentikasi server-side (menerbitkan cookie HttpOnly Secure SameSite=Lax)
      const authRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      if (authRes.ok) {
        const authJson = await authRes.json();
        if (authJson?.success && authJson.user) {
          user = authJson.user as UserProfile;
          const localUsers = loadUsersFromStorage();
          const idx = localUsers.findIndex(
            (u) => u.id === user!.id || u.email.toLowerCase() === user!.email.toLowerCase()
          );
          if (idx >= 0) localUsers[idx] = { ...localUsers[idx], ...user };
          else localUsers.unshift(user);
          saveUsersToStorage(localUsers);
          localStorage.setItem('be_ternak_active_user_id_v2', user.id);
        }
      } else if (authRes.status === 401 || authRes.status === 429) {
        const errJson = await authRes.json().catch(() => ({}));
        // Untuk akun non-admin yang hanya tersimpan lokal di browser ini, cek fallback lokal
        const cleanEmail = loginEmail.toLowerCase().trim();
        if (
          authRes.status === 401 &&
          cleanEmail !== 'chusniarin12@gmail.com' &&
          cleanEmail !== 'admin@petapakan.id'
        ) {
          try {
            user = loginUser(loginEmail, loginPassword);
          } catch {
            throw new Error(errJson?.error || 'Email atau password tidak sesuai.');
          }
        } else {
          throw new Error(errJson?.error || 'Email atau password tidak sesuai.');
        }
      }

      if (!user) {
        user = loginUser(loginEmail, loginPassword);
      }

      setSuccessMessage(`Selamat datang kembali, ${user.name}! Mengalihkan ke dashboard...`);

      setTimeout(() => {
        if (user.role === 'admin') {
          router.push('/admin');
        } else if (user.role === 'pemilik_pakan') {
          router.push('/dashboard/pemasok');
        } else {
          router.push('/dashboard/peternak');
        }
      }, 1000);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setIsLoading(false);
    }
  };

  // Submit Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Kata sandi dan konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Kata sandi minimal harus 6 karakter.');
      return;
    }

    setIsLoading(true);

    try {
      let finalAddress = regAddress.trim();
      let finalLat = regLat;
      let finalLng = regLng;

      // Jika user mengetik manual tanpa sempat klik dropdown, ambil titik geocode terbaik otomatis
      if ((finalLat === null || finalLng === null) && finalAddress.length >= 2) {
        try {
          const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(finalAddress)}`);
          if (geoRes.ok) {
            const geoJson = (await geoRes.json()) as { results?: GeocodeResult[] };
            if (geoJson.results && geoJson.results.length > 0) {
              finalLat = geoJson.results[0].lat;
              finalLng = geoJson.results[0].lng;
              finalAddress = geoJson.results[0].name;
            }
          }
        } catch {
          // Gunakan alamat yang diketik jika offline
        }
      }

      const rawSupply = Number(regSupplyCapacity) || 0;
      const supplyInTon =
        regSupplyUnit === 'kg'
          ? rawSupply / 1000
          : regSupplyUnit === 'kwintal'
          ? rawSupply / 10
          : rawSupply;

      const newUser = registerUser({
        name: regName,
        email: regEmail,
        password: regPassword,
        phone: regPhone,
        role: registerRole,
        business_name: regBusinessName,
        location_address: finalAddress,
        lat: finalLat ?? undefined,
        lng: finalLng ?? undefined,
        poultry_capacity: registerRole === 'peternak' ? Number(regCapacity) || 1000 : undefined,
        livestock_types: registerRole === 'peternak' ? [regLivestockType] : undefined,
        supply_capacity_ton_month: registerRole === 'pemilik_pakan' ? Number(supplyInTon.toFixed(3)) || 0.1 : undefined,
        feed_materials: registerRole === 'pemilik_pakan' ? regFeedMaterials.split(',').map((s) => s.trim()) : undefined,
      });

      // Tunggu sinkronisasi akun baru ke Cloud Database (Supabase) agar tidak terputus saat pindah halaman
      try {
        await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        });
      } catch (e) {
        console.warn('Gagal sync registrasi ke cloud Supabase:', e);
      }

      setSuccessMessage(
        `Registrasi berhasil! Akun "${newUser.business_name}" telah didaftarkan dan masuk ke antrean verifikasi Admin.`
      );

      setTimeout(() => {
        if (newUser.role === 'pemilik_pakan') {
          router.push('/dashboard/pemasok');
        } else {
          router.push('/dashboard/peternak');
        }
      }, 1500);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060d0a] text-slate-100 flex flex-col font-sans">
      <Navbar currentRegionName="Autentikasi Akun" hideNavLinks={true} />

      <main className="flex-1 flex items-center justify-center px-3 py-4 sm:p-5 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div
          className={`w-full ${
            mode === 'register' ? 'max-w-3xl' : 'max-w-md'
          } bg-[#0a1410]/90 backdrop-blur-xl border border-emerald-950/80 rounded-3xl p-4 sm:p-6 shadow-2xl relative z-10 space-y-4 transition-all duration-300`}
        >
          {/* Header Brand */}
          <div className="text-center space-y-1">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white p-0.5 shadow-lg shadow-emerald-500/20 border border-emerald-400/40 overflow-hidden">
              <img
                src="/logo-mark.png"
                alt="Logo be-ternak"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              be-<span className="text-emerald-400">ternak</span> Authentication
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Satu portal terintegrasi untuk Peternak Unggas dan Pemilik Pakan Alternatif
            </p>
          </div>

          {/* Tab Switcher: Masuk vs Daftar */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-900/90 border border-emerald-950/80">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                mode === 'login'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Masuk ke Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all ${
                mode === 'register'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Daftar Akun Baru
            </button>
          </div>

          {/* Feedback Notices */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5 shadow-md">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2.5 shadow-md">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* =============================================================== */}
          {/* FORM: LOGIN                                                     */}
          {/* =============================================================== */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Alamat Email:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="nama@petapakan.id"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Kata Sandi:
                  </label>
                  <span className="text-[11px] text-emerald-400 hover:underline cursor-pointer">
                    Lupa sandi?
                  </span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Masukkan kata sandi akun"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <span>{isLoading ? 'Memproses Masuk...' : 'Masuk ke Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-3 border-t border-slate-800/80 text-center text-xs text-slate-400">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-bold hover:underline cursor-pointer"
                >
                  Daftar akun baru di sini &rarr;
                </button>
              </div>
            </form>
          )}

          {/* =============================================================== */}
          {/* FORM: REGISTER                                                  */}
          {/* =============================================================== */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {/* Role Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  onClick={() => setRegisterRole('peternak')}
                  className={`p-2.5 rounded-2xl border cursor-pointer transition-all flex items-center gap-2.5 ${
                    registerRole === 'peternak'
                      ? 'bg-teal-950/40 border-teal-400 text-white shadow-md shadow-teal-500/10'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Peternak Unggas</p>
                    <p className="text-[10px] text-slate-400 truncate">Layer, Broiler, Joper</p>
                  </div>
                </div>

                <div
                  onClick={() => setRegisterRole('pemilik_pakan')}
                  className={`p-2.5 rounded-2xl border cursor-pointer transition-all flex items-center gap-2.5 ${
                    registerRole === 'pemilik_pakan'
                      ? 'bg-emerald-950/40 border-emerald-400 text-white shadow-md shadow-emerald-500/10'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Pemilik Pakan</p>
                    <p className="text-[10px] text-slate-400 truncate">Pabrik Dedak, BSF, Ampas</p>
                  </div>
                </div>
              </div>

              {/* Baris 1: Nama, WhatsApp, Email (3 kolom di desktop agar ringkas) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Nama Lengkap Pemilik:
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      required
                      placeholder="H. Ahmad Subari"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Nomor WhatsApp / HP:
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="tel"
                      required
                      placeholder="081234567890"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 md:col-span-1">
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Alamat Email:
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="email"
                      required
                      placeholder="nama@email.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Baris 2: Kata Sandi, Konfirmasi Sandi, Nama Usaha (3 kolom di desktop) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Kata Sandi:
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Min. 6 karakter"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Konfirmasi Sandi:
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Ulangi kata sandi"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 md:col-span-1">
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    {registerRole === 'peternak' ? 'Nama Kandang / Farm:' : 'Nama Gudang / Usaha:'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      required
                      placeholder={
                        registerRole === 'peternak'
                          ? 'Berkah Layer Farm'
                          : 'UD Barokah Dedak'
                      }
                      value={regBusinessName}
                      onChange={(e) => setRegBusinessName(e.target.value)}
                      className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Baris 3: Alamat Lengkap Usaha Otomatis (Full Width dengan tombol GPS sejajar) */}
              <div ref={addressBoxRef} className="relative">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    Alamat Lengkap Usaha (Otomatis):
                  </label>
                  <button
                    type="button"
                    onClick={handleDetectRegisterGps}
                    disabled={isDetectingGps}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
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
                  <MapPin className="w-3.5 h-3.5 absolute left-3 top-2.5 text-emerald-400" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Ketik desa, kecamatan, atau kota (misal: Kandangan, Krembung, Sidoarjo)..."
                    value={regAddress}
                    onFocus={() => setAddressDropdownOpen(true)}
                    onChange={(e) => {
                      setRegAddress(e.target.value);
                      setRegLat(null);
                      setRegLng(null);
                      setAddressDropdownOpen(true);
                    }}
                    className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  {isSearchingAddress && (
                    <Loader2 className="w-3.5 h-3.5 text-emerald-400 animate-spin absolute right-3 top-2.5" />
                  )}
                </div>

                {regLat !== null && regLng !== null && (
                  <p className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>
                      Alamat terverifikasi spasial ({regLat.toFixed(4)}, {regLng.toFixed(4)})
                    </span>
                  </p>
                )}

                {/* Autocomplete Dropdown Data Alamat Indonesia */}
                {addressDropdownOpen && (regAddress.trim().length >= 2 || INITIAL_REGIONS.length > 0) && (
                  <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-2xl bg-[#0a1612] border border-emerald-700/80 shadow-2xl shadow-black/90 max-h-52 overflow-y-auto p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={handleDetectRegisterGps}
                      disabled={isDetectingGps}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/30 text-left text-xs text-emerald-300 font-semibold cursor-pointer transition-colors"
                    >
                      <Crosshair className={`w-3.5 h-3.5 shrink-0 ${isDetectingGps ? 'animate-spin' : ''}`} />
                      <span>Gunakan Lokasi GPS Perangkat Saya (Otomatis)</span>
                    </button>

                    {regAddress.trim().length < 2 ? (
                      <div className="space-y-0.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2 block">
                          Wilayah Populer / Ketik Nama Kecamatan
                        </span>
                        {INITIAL_REGIONS.slice(0, 6).map((reg) => (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => {
                              setRegAddress(reg.name);
                              setRegLat(reg.lat);
                              setRegLng(reg.lng);
                              setAddressDropdownOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs text-slate-200 hover:bg-emerald-950/70 cursor-pointer"
                          >
                            <span className="truncate">{reg.name}</span>
                            <span className="text-[10px] text-slate-500 shrink-0">{reg.island}</span>
                          </button>
                        ))}
                      </div>
                    ) : isSearchingAddress ? (
                      <div className="py-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                        <span>Mencari data alamat Indonesia...</span>
                      </div>
                    ) : addressSuggestions.length > 0 ? (
                      <div className="space-y-0.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400/80 px-2 block">
                          Pilih Data Alamat Resmi
                        </span>
                        {addressSuggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setRegAddress(item.name);
                              setRegLat(item.lat);
                              setRegLng(item.lng);
                              setAddressDropdownOpen(false);
                            }}
                            className="w-full flex items-start gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-emerald-950/70 transition-colors cursor-pointer"
                          >
                            <Search className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                              <p className="text-[10px] text-slate-400 truncate">{item.sublabel}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="py-3 px-2 text-center text-[11px] text-slate-400">
                        Alamat tidak ditemukan di pencarian otomatis. Anda tetap bisa melanjutkannya atau coba kata kunci kecamatan/kabupaten terdekat.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Field Khusus Peternak vs Pemilik Pakan */}
              {registerRole === 'peternak' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-2.5 rounded-2xl bg-teal-950/20 border border-teal-500/30">
                  <div>
                    <label className="text-[11px] font-semibold text-teal-300 block mb-1">
                      Kapasitas Populasi Unggas (Ekor):
                    </label>
                    <input
                      type="number"
                      required
                      value={regCapacity}
                      onChange={(e) => setRegCapacity(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-teal-300 block mb-1">
                      Jenis Unggas Utama:
                    </label>
                    <select
                      value={regLivestockType}
                      onChange={(e) => setRegLivestockType(e.target.value as LivestockType)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-2.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
                  <div>
                    <label className="text-[11px] font-semibold text-emerald-300 block mb-1">
                      Kapasitas Suplai Pakan (/ Bulan):
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={regSupplyCapacity}
                        onChange={(e) => setRegSupplyCapacity(e.target.value)}
                        className="w-full min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <select
                        value={regSupplyUnit}
                        onChange={(e) => setRegSupplyUnit(e.target.value as 'kg' | 'kwintal' | 'ton')}
                        aria-label="Satuan kapasitas suplai pakan per bulan"
                        className="shrink-0 bg-slate-900 border border-emerald-700/70 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-emerald-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        <option value="kg">Kg / Bln</option>
                        <option value="kwintal">Kwintal / Bln</option>
                        <option value="ton">Ton / Bln</option>
                      </select>
                    </div>
                    {regSupplyUnit !== 'ton' && Number(regSupplyCapacity) > 0 && (
                      <p className="text-[10px] text-slate-400 mt-1">
                        Setara{' '}
                        <span className="text-emerald-300 font-semibold">
                          {(
                            regSupplyUnit === 'kg'
                              ? Number(regSupplyCapacity) / 1000
                              : Number(regSupplyCapacity) / 10
                          ).toLocaleString('id-ID', { maximumFractionDigits: 3 })}{' '}
                          Ton / Bulan
                        </span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-emerald-300 block mb-1">
                      Bahan Pakan Utama yang Disediakan:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Dedak, Maggot BSF, Ampas Tahu"
                      value={regFeedMaterials}
                      onChange={(e) => setRegFeedMaterials(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* Informasi Verifikasi Admin (Ringkas) */}
              <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-[11px] flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <p className="leading-snug">
                  <strong>Verifikasi Admin:</strong> Akun akan ditinjau validitas usaha &amp; titik lokasinya sebelum lencana centang hijau aktif.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <span>{isLoading ? 'Mendaftarkan Akun...' : 'Daftar & Ajukan Verifikasi Akun'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Footer Navigation */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
            <Link href="/" className="text-emerald-400 hover:underline">
              ← Kembali ke Halaman Utama
            </Link>
            <span className="text-slate-700">&bull;</span>
            <Link href="/peta" className="text-teal-400 hover:underline">
              Buka Peta Ekosistem
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060d0a] text-white flex items-center justify-center text-xs">
          Memuat Autentikasi be-ternak...
        </div>
      }
    >
      <LoginRegisterContent />
    </Suspense>
  );
}
