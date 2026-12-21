'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Leaf,
  Map,
  Sparkles,
  Calculator,
  ScanEye,
  ClipboardList,
  Store,
  Sprout,
  Egg,
  Truck,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  LogIn,
  UserPlus,
  Navigation,
  TrendingDown,
  Zap,
  Globe2,
  Layers,
  LayoutDashboard,
} from 'lucide-react';
import AviroCountUp from '@/components/animations/AviroCountUp';
import AviroWaveSparkline from '@/components/animations/AviroWaveSparkline';
import { getActiveUser } from '@/lib/subscription-store';
import { UserProfile } from '@/lib/types';

export default function LandingPage() {
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setActiveUser(getActiveUser());
  }, []);

  // Tentukan tujuan dashboard hanya jika user non-admin sedang login; admin tetap diarahkan via /login atau dashboard sesuai role
  const dashboardHref =
    activeUser?.role === 'pemilik_pakan'
      ? '/dashboard/pemasok'
      : activeUser?.role === 'peternak'
      ? '/dashboard/peternak'
      : '/login';

  return (
    <div className="min-h-screen bg-[#060d0a] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 overflow-x-hidden">
      {/* ================================================================= */}
      {/* LANDING HEADER / NAVBAR                                           */}
      {/* ================================================================= */}
      <header className="h-16 border-b border-emerald-950/70 bg-[#070d0b]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20 border border-emerald-400/40 group-hover:scale-105 transition-transform">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base sm:text-lg font-bold tracking-tight text-white">
                be-<span className="text-emerald-400 font-extrabold">ternak</span>
              </span>
              <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Unggas ID
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Ekosistem Rantai Pasok &amp; Formulasi Pakan Unggas AI
            </p>
          </div>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
          <a href="#ekosistem" className="hover:text-emerald-400 transition-colors">
            Rantai Pasok
          </a>
          <a href="#fitur" className="hover:text-emerald-400 transition-colors">
            Fitur Unggulan
          </a>
          <a href="#peran" className="hover:text-emerald-400 transition-colors">
            Solusi Kemitraan
          </a>
          <Link
            href="/peta"
            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-bold"
          >
            <Map className="w-3.5 h-3.5" />
            <span>Peta Interaktif</span>
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {mounted && activeUser && activeUser.role !== 'admin' ? (
            <Link
              href={dashboardHref}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Buka Portal</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0d1714] hover:bg-emerald-950/60 border border-emerald-800/70 text-slate-200 hover:text-white text-xs font-semibold transition-all"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/login?mode=register"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-emerald-500/25 transition-all"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Daftar Akun</span>
                <span className="sm:hidden">Daftar</span>
              </Link>
            </>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* HERO SECTION                                                      */}
      {/* ================================================================= */}
      <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-8 overflow-hidden">
        {/* Background Matrix Dots & Radial Glows */}
        <div className="absolute inset-0 aviro-dotted-pattern opacity-30 pointer-events-none" />
        <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          {/* Hero Left: Copy & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Platform Rantai Pasok Ayam Petelur Terpadu (Hulu ke Hilir)</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15]">
              Pangkas Biaya Pakan &amp; Hubungkan{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300">
                Ekosistem Unggas
              </span>{' '}
              Secara Spasial
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              <strong>be-ternak</strong> memetakan sumber bahan pakan lokal murah di sekitar kandang,
              meracik formula ransum presisi dengan AI sesuai iklim, menjaga biosecurity kandang pemasok telur,
              serta menghitung proyeksi HPP &amp; BEP usaha layer secara real-time.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/peta"
                className="aviro-btn-gold px-6 py-3.5 text-xs sm:text-sm font-black flex items-center gap-2 shadow-xl"
              >
                <Map className="w-4 h-4" />
                <span>Jelajahi Peta Ekosistem</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/login?mode=register"
                className="px-6 py-3.5 rounded-full bg-[#0d1c16] hover:bg-[#132920] border border-emerald-500/40 hover:border-emerald-400 text-emerald-300 hover:text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-all"
              >
                <span>Daftar Mitra / Peternak</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Trust / Quick Highlight Stats */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-emerald-950/80 max-w-xl">
              <div>
                <div className="text-xl sm:text-2xl font-black text-emerald-400">
                  <AviroCountUp end={32} suffix="%" />
                </div>
                <span className="text-[11px] text-slate-400 block">Potensi Hemat Pakan</span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-white">
                  <AviroCountUp end={4} suffix=" Layer" />
                </div>
                <span className="text-[11px] text-slate-400 block">Peta Hulu ke Hilir</span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-amber-400">
                  <AviroCountUp end={1.5} decimals={1} suffix=" km" />
                </div>
                <span className="text-[11px] text-slate-400 block">Zona Biosecurity Kandang</span>
              </div>
            </div>
          </div>

          {/* Hero Right: Aviro-styled Interactive Logistics Arc Visual Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-[#0a1612]/95 border border-emerald-800/60 p-6 shadow-2xl overflow-hidden space-y-5">
              <div className="absolute inset-0 aviro-dotted-pattern opacity-35 pointer-events-none" />

              {/* Top card status */}
              <div className="relative z-10 flex items-center justify-between border-b border-emerald-950 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 aviro-beacon-emerald" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Simulasi Alur Ekosistem Live
                  </span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                  Malang &amp; Jawa Timur
                </span>
              </div>

              {/* Animated Vector Arc */}
              <div className="relative z-10 py-3">
                <svg viewBox="0 0 360 95" className="w-full h-24 overflow-visible">
                  <defs>
                    <linearGradient id="landingArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="50%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 20,75 Q 180,-10 340,75"
                    fill="none"
                    stroke="rgba(16, 185, 129, 0.15)"
                    strokeWidth="3"
                  />
                  <path
                    d="M 20,75 Q 180,-10 340,75"
                    fill="none"
                    stroke="url(#landingArcGrad)"
                    strokeWidth="3"
                    strokeDasharray="8 6"
                    className="aviro-arc-animated"
                  />
                  <circle cx="20" cy="75" r="6" fill="#10b981" />
                  <circle cx="180" cy="32" r="6" fill="#f59e0b" />
                  <circle cx="340" cy="75" r="6" fill="#a855f7" />
                </svg>

                <div className="grid grid-cols-3 gap-2 text-center text-[10px] -mt-1">
                  <div className="p-2 rounded-xl bg-[#07110d] border border-emerald-900/60">
                    <span className="font-bold text-emerald-400 block">HULU (PAKAN)</span>
                    <span className="text-slate-300">Sendangbiru &amp; Pujon</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[#07110d] border border-amber-900/60">
                    <span className="font-bold text-amber-400 block">KANDANG LAYER</span>
                    <span className="text-slate-300">Dau &amp; Wonokoyo</span>
                  </div>
                  <div className="p-2 rounded-xl bg-[#07110d] border border-purple-900/60">
                    <span className="font-bold text-purple-400 block">HILIR (AGEN)</span>
                    <span className="text-slate-300">Pasar Gadang</span>
                  </div>
                </div>
              </div>

              {/* Mini Bento Wave Preview */}
              <div className="relative z-10 p-4 rounded-2xl bg-[#07110d] border border-emerald-950 overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">
                    Efisiensi HPP Telur (Ransum Lokal AI)
                  </span>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                    -Rp 4.100/kg
                  </span>
                </div>
                <div className="text-2xl font-black text-white">
                  Rp 18.743 <span className="text-xs font-normal text-slate-400">/ kg telur</span>
                </div>
                <div className="mt-2 opacity-80">
                  <AviroWaveSparkline color="#10b981" height={36} variant={2} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4 LAYER PETA EKOSISTEM HULU KE HILIR                              */}
      {/* ================================================================= */}
      <section id="ekosistem" className="py-16 px-4 sm:px-8 border-t border-emerald-950/70 bg-[#07100c]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Peta Ekosistem Rantai Pasok Terpadu
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              4 Layer Data Spasial dalam Satu Tampilan Peta
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Seluruh pelaku ekosistem perunggasan terhubung langsung dari ketersediaan pakan hingga distribusi hasil panen telur.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Layer 1 */}
            <div className="p-5 rounded-2xl bg-[#0b1813] border border-blue-900/50 hover:border-blue-500/60 transition-all space-y-3 group">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                <Store className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-white">Toko Pakan &amp; Obat</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Lokasi poultry shop resmi penyedia konsentrat pabrikan, jagung giling, premix, hingga vaksin unggas.
              </p>
              <span className="inline-block text-[10px] font-bold text-blue-300 bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/30">
                Layer Biru &bull; Titik Presisi
              </span>
            </div>

            {/* Layer 2 */}
            <div className="p-5 rounded-2xl bg-[#0b1813] border border-emerald-900/50 hover:border-emerald-500/60 transition-all space-y-3 group">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                <Sprout className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-white">Potensi Bahan Lokal</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sumber bahan alternatif (kulit kerang pesisir, daun lamtoro, dedak, maggot BSF) lengkap dengan nutrisi &amp; batas maksimal ransum.
              </p>
              <span className="inline-block text-[10px] font-bold text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                Layer Hijau &bull; Kirim ke Kalkulator
              </span>
            </div>

            {/* Layer 3 */}
            <div className="p-5 rounded-2xl bg-[#0b1813] border border-amber-900/50 hover:border-amber-500/60 transition-all space-y-3 group">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                <Egg className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-white">Kandang Pemasok Telur</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ketersediaan stok telur harian per grade langsung dari peternak dengan mode privasi radius biosecurity 1,5 km.
              </p>
              <span className="inline-block text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                Layer Oranye &bull; Biosecurity Safe
              </span>
            </div>

            {/* Layer 4 */}
            <div className="p-5 rounded-2xl bg-[#0b1813] border border-purple-900/50 hover:border-purple-500/60 transition-all space-y-3 group">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-white">Agen &amp; Grosir Telur</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Titik distribusi pasar induk dan agen grosir dengan pembaruan harga harian serta cakupan rute armada pengiriman.
              </p>
              <span className="inline-block text-[10px] font-bold text-purple-300 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/30">
                Layer Ungu &bull; Distribusi Hilir
              </span>
            </div>
          </div>

          <div className="text-center pt-2">
            <Link
              href="/peta"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-xs sm:text-sm transition-all"
            >
              <Navigation className="w-4 h-4" />
              <span>Buka Peta Ekosistem Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FITUR UNGGULAN PLATFORM                                           */}
      {/* ================================================================= */}
      <section id="fitur" className="py-16 px-4 sm:px-8 border-t border-emerald-950/70">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-extrabold uppercase tracking-wider text-teal-400">
                Teknologi Peternakan Modern
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Semua Alat Bantu Peternak dalam Satu Portal
              </h2>
            </div>
            <Link
              href="/login"
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>Masuk ke Portal Pengguna</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-3xl bg-[#0b1712] border border-emerald-900/60 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-white">Formulasi Ransum AI Presisi</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Menghitung komposisi pakan alternatif lokal otomatis agar tetap memenuhi standar Protein Kasar, Energi Metabolis, dan Kalsium sesuai suhu kandang.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b1712] border border-emerald-900/60 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-white">Simulasi Usaha &amp; HPP Layer</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Proyeksi arus kas 1 siklus produksi, FCR, estimasi laba bersih bulanan, titik impas (BEP), dan perbandingan langsung pakan pabrikan vs ransum lokal.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b1712] border border-emerald-900/60 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
                <ScanEye className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-white">Recording Harian &amp; AI Health Scan</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Catat HDP harian dan sinkronkan otomatis stok telur siap jual ke peta, ditambah deteksi awal gejala kesehatan unggas berbasis AI Vision.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* PILIHAN PERAN / CTA PENDAFTARAN                                   */}
      {/* ================================================================= */}
      <section id="peran" className="py-16 px-4 sm:px-8 border-t border-emerald-950/70 bg-[#07100c]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card Peternak */}
          <div className="p-7 rounded-3xl bg-gradient-to-br from-[#0e221b] to-[#08130f] border border-teal-500/40 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Untuk Peternak Unggas
              </span>
              <h3 className="text-xl font-black text-white">
                Optimalkan Biaya Pakan &amp; Jual Telur Lebih Luas
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Akses bahan baku pakan lokal murah radius 5–50 km</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Daftarkan stok telur kandang dengan mode Biosecurity Radius</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Simulasi HPP, recording harian &amp; AI Health Scan</span>
                </li>
              </ul>
            </div>

            <Link
              href="/login?mode=register&role=peternak"
              className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <span>Daftar Sebagai Peternak</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Card Pemilik Pakan */}
          <div className="p-7 rounded-3xl bg-gradient-to-br from-[#0d2419] to-[#08130f] border border-emerald-500/40 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Untuk Pemilik Pakan &amp; Mitra Pengepul
              </span>
              <h3 className="text-xl font-black text-white">
                Pasarkan Limbah Agroindustri &amp; Pakan Ternak Anda
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Tampilkan lokasi gudang/toko pada peta ekosistem spasial</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Terhubung langsung via WhatsApp dengan peternak sekitar</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Kelola stok bahan pakan lokal &amp; agen distribusi telur</span>
                </li>
              </ul>
            </div>

            <Link
              href="/login?mode=register&role=pemilik_pakan"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <span>Daftar Sebagai Pemilik Pakan / Mitra</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FOOTER                                                            */}
      {/* ================================================================= */}
      <footer className="border-t border-emerald-950/70 py-8 px-4 sm:px-8 bg-[#050a08]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-500" />
            <span className="font-bold text-slate-300">be-ternak</span>
            <span>&mdash; Platform Rantai Pasok &amp; Pakan Unggas Presisi Indonesia</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/peta" className="hover:text-emerald-400 transition-colors">
              Peta Ekosistem
            </Link>
            <Link href="/login" className="hover:text-emerald-400 transition-colors">
              Masuk Akun
            </Link>
            <Link href="/login?mode=register" className="hover:text-emerald-400 transition-colors">
              Daftar Baru
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
