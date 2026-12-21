'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Truck,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Navigation2,
  PackageCheck,
  TrendingDown,
} from 'lucide-react';
import { UserProfile } from '@/lib/types';
import AviroCountUp from '@/components/animations/AviroCountUp';

interface AviroHeroRouteCardProps {
  currentUser?: UserProfile | null;
  originName?: string;
  destinationName?: string;
  distanceKm?: number;
  deliveryTimeMin?: number;
  savingsPercent?: number;
  activeFeedName?: string;
  className?: string;
}

export default function AviroHeroRouteCard({
  currentUser,
  originName = 'Blitar & Pasuruan',
  destinationName,
  distanceKm = 18.4,
  deliveryTimeMin = 38,
  savingsPercent = 32.8,
  activeFeedName = 'Dedak Padi Super & Maggot BSF Kering',
  className = '',
}: AviroHeroRouteCardProps) {
  // Live simulated timer / countdown
  const [timeLeft, setTimeLeft] = useState({ minutes: deliveryTimeMin, seconds: 45 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { minutes: prev.minutes - 1, seconds: 59 };
        }
        return { minutes: 45, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const farmName = destinationName || currentUser?.business_name || 'Kandang Mandiri';
  const farmCity = currentUser?.location_address?.split(',')[1]?.trim() || currentUser?.location_address || 'Kedung Kandang, Malang';

  return (
    <div
      className={`relative rounded-3xl overflow-hidden border border-emerald-900/60 bg-[#08120e] shadow-2xl transition-all duration-300 hover:border-emerald-500/40 ${className}`}
    >
      {/* Background: Dotted Logistics Grid Pattern with radial mask */}
      <div className="absolute inset-0 aviro-dotted-pattern opacity-30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07110d] via-[#091611]/90 to-[#0c1f17]/80 pointer-events-none" />

      {/* Decorative Radial Lighting */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        {/* Top Header Row: Status Badge & Live Arrival Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/80 pb-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Rute Suplai Pakan Terkini • Logistik Terpantau Spasial
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Supplier Terverifikasi
            </span>
          </div>

          {/* Countdown Clock (Aviro style ticker) */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0e1d17] border border-emerald-800/40">
            <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="text-[11px] text-slate-400">Estimasi Tiba:</span>
            <span className="font-mono text-xs font-extrabold text-amber-300">
              {String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Middle Route Map Visualization: Origin -> Animated Arc -> Destination */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          {/* Origin Hub */}
          <div className="lg:col-span-3 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-amber-400 aviro-beacon-glow" />
              Sentra Pasokan
            </div>
            <h4 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Blitar & Pasuruan
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Pusat Jagung Pipil Grade A, Dedak Fermentasi, & Konsentrat Layer.
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] text-emerald-400 font-semibold">
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Stok 4.2 Ton Tersedia</span>
            </div>
          </div>

          {/* Central Curved Arc Graphic (Aviro flight route signature) */}
          <div className="lg:col-span-6 relative flex flex-col items-center justify-center py-4">
            
            {/* SVG Flight/Delivery Arc */}
            <div className="w-full h-24 sm:h-28 relative">
              <svg
                viewBox="0 0 400 120"
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="aviroArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.8" />
                    <stop offset="50%" stopColor="#10b981" stopOpacity="1" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0.9" />
                  </linearGradient>
                </defs>

                {/* Base subtle guide line */}
                <path
                  d="M 20,85 Q 200,-15 380,85"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.15)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Animated flowing dashed arc */}
                <path
                  d="M 20,85 Q 200,-15 380,85"
                  fill="none"
                  stroke="url(#aviroArcGrad)"
                  strokeWidth="3"
                  strokeDasharray="8 6"
                  strokeLinecap="round"
                  className="aviro-arc-animated"
                />

                {/* Left Origin Node */}
                <circle cx="20" cy="85" r="7" fill="#f59e0b" className="aviro-beacon-glow" />
                <circle cx="20" cy="85" r="3" fill="#ffffff" />

                {/* Right Destination Node */}
                <circle cx="380" cy="85" r="7" fill="#10b981" className="aviro-beacon-emerald" />
                <circle cx="380" cy="85" r="3" fill="#ffffff" />
              </svg>

              {/* Floating Center Badge with animated Truck */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5 shadow-xl shadow-emerald-500/30 flex items-center justify-center aviro-sonar-ring-1">
                  <div className="w-full h-full rounded-full bg-[#08120e] flex items-center justify-center text-emerald-300">
                    <Truck className="w-5 h-5 animate-pulse" />
                  </div>
                </div>
                <span className="mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0d1c16] text-emerald-300 border border-emerald-600/50 shadow-md">
                  18.4 km • Armada #TR-88
                </span>
              </div>
            </div>

            {/* Quick Metrics Bar Under Arc */}
            <div className="w-full grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-emerald-950/60 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Jarak Spasial</span>
                <span className="text-xs font-black text-white">18.4 km</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Hemat Distribusi</span>
                <span className="text-xs font-black text-emerald-400">
                  <AviroCountUp end={32.8} decimals={1} suffix="%" />
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Biaya Kirim</span>
                <span className="text-xs font-black text-amber-300">Rp 120/kg</span>
              </div>
            </div>

          </div>

          {/* Destination Farm */}
          <div className="lg:col-span-3 space-y-2 text-left lg:text-right">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 aviro-beacon-emerald" />
              Kandang Tujuan
            </div>
            <h4 className="text-lg sm:text-xl font-black text-white tracking-tight truncate">
              {farmName}
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed truncate">
              {farmCity}
            </p>
            <div className="pt-1 flex items-center justify-start lg:justify-end gap-2 text-[11px] text-teal-300 font-semibold">
              <Navigation2 className="w-3.5 h-3.5 rotate-45" />
              <span>Gudang Pakan Siap Terima</span>
            </div>
          </div>

        </div>

        {/* 4-Step Logistics Progress Stepper (Aviro signature interaction) */}
        <div className="pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            
            {/* Step 1 */}
            <div className="p-3 rounded-2xl bg-[#0b1712] border border-emerald-500/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">01. Nutrisi</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xs font-bold text-white">Formulasi AI</p>
              <p className="text-[10px] text-slate-400">CP 17.5% • Presisi</p>
            </div>

            {/* Step 2 */}
            <div className="p-3 rounded-2xl bg-[#0b1712] border border-emerald-500/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">02. Supplier</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xs font-bold text-white">Pesanan Terverif</p>
              <p className="text-[10px] text-slate-400">Harga Terkunci</p>
            </div>

            {/* Step 3 (Active) */}
            <div className="p-3 rounded-2xl bg-[#142319] border border-emerald-400 shadow-lg shadow-emerald-500/10 space-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-8 h-8 bg-emerald-500/20 rounded-bl-full pointer-events-none" />
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">03. Perjalanan</span>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                </span>
              </div>
              <p className="text-xs font-black text-emerald-300">Armada Berjalan</p>
              <p className="text-[10px] text-emerald-400/90 font-medium">Radius 18 km</p>
            </div>

            {/* Step 4 */}
            <div className="p-3 rounded-2xl bg-[#0a1410] border border-emerald-950/70 space-y-1 opacity-70">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">04. Kandang</span>
                <span className="text-[10px] text-slate-500">Antre</span>
              </div>
              <p className="text-xs font-bold text-slate-300">Tiba di Silo</p>
              <p className="text-[10px] text-slate-500">Siap Campur Ransum</p>
            </div>

          </div>
        </div>

        {/* Bottom CTA Row: Golden Action Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-emerald-950/80">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>
              Sistem be-ternak mengoptimalkan rute logistik pakan terdekat dengan biaya transport terendah.
            </span>
          </div>

          <Link
            href="/peta"
            className="w-full sm:w-auto px-6 py-3 aviro-btn-gold text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 group cursor-pointer"
          >
            <span>Buka Peta Spasial Rute</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

      </div>
    </div>
  );
}
