'use client';

import React, { useState } from 'react';
import {
  Navigation,
  Truck,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import AviroCountUp from './AviroCountUp';
import AviroSonarRings from './AviroSonarRings';

interface AviroRouteCardProps {
  originCode?: string;
  originName?: string;
  originSub?: string;
  destinationCode?: string;
  destinationName?: string;
  destinationSub?: string;
  distanceKm?: number;
  estMinutes?: number;
  savingsRp?: number;
  daysToHarvest?: number;
  currentStep?: 1 | 2 | 3 | 4;
  className?: string;
  onExploreRoute?: () => void;
}

export default function AviroRouteCard({
  originCode = 'KND',
  originName = 'Kandang Peternak',
  originSub = 'Kec. Kedungkandang, Malang',
  destinationCode = 'PKN',
  destinationName = 'Sentra Pakan Jagung & Dedak',
  destinationSub = 'Mitra Pakan Terverifikasi (Radius 15 km)',
  distanceKm = 14.8,
  estMinutes = 26,
  savingsRp = 6105000,
  daysToHarvest = 18,
  currentStep = 2,
  className = '',
  onExploreRoute,
}: AviroRouteCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const steps = [
    { id: 1, label: 'Formulasi AI', sub: 'Ransum Presisi' },
    { id: 2, label: 'Verifikasi Mitra', sub: 'Stok Terjamin' },
    { id: 3, label: 'Logistik Jalan', sub: 'Armada Pengantar' },
    { id: 4, label: 'Tiba di Kandang', sub: 'Siap Beri Pakan' },
  ];

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative rounded-3xl bg-gradient-to-br from-[#0c1f19] via-[#091713] to-[#060e0c] border border-emerald-500/30 shadow-2xl p-6 md:p-8 overflow-hidden transition-all duration-300 hover:border-emerald-400/50 ${className}`}
    >
      {/* Background Dotted Map Pattern */}
      <div className="absolute inset-0 aviro-dotted-grid opacity-40 pointer-events-none" />

      {/* Decorative ambient gradient glow */}
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

      {/* Top Header Row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-emerald-950/80">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
            <Navigation className="w-5 h-5 -rotate-45" />
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-ping opacity-75" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black tracking-widest text-emerald-400 uppercase">
                SIKLUS LOGISTIK & DISTRIBUSI PAKAN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                LIVE SPASIAL
              </span>
            </div>
            <h3 className="text-lg md:text-xl font-black text-white tracking-tight mt-0.5">
              Koridor Pasokan Bahan Pakan Terdekat
            </h3>
          </div>
        </div>

        {/* Action Button */}
        {onExploreRoute && (
          <button
            onClick={onExploreRoute}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 transition-all duration-200 hover:scale-[1.02] shadow-sm"
          >
            <span>Buka Navigasi Peta</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Main Aviro Flight Route Visualizer */}
      <div className="relative z-10 py-6 md:py-8">
        <div className="grid grid-cols-1 md:grid-cols-7 items-center gap-6">
          {/* Origin Waypoint */}
          <div className="md:col-span-2 flex flex-col items-start">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-3xl md:text-4xl font-black tracking-tighter text-white font-mono">
                {originCode}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/40">
                ASAL
              </span>
            </div>
            <span className="text-sm font-bold text-slate-200">{originName}</span>
            <span className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
              {originSub}
            </span>
          </div>

          {/* Central Route Arc & Floating Carrier */}
          <div className="md:col-span-3 flex flex-col items-center justify-center relative px-2">
            {/* SVG Flight Arc */}
            <div className="w-full h-20 relative flex items-center justify-center">
              <svg
                viewBox="0 0 280 80"
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="50%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#14b8a6" />
                  </linearGradient>
                </defs>

                {/* Background faint arc */}
                <path
                  d="M 10 65 Q 140 0 270 65"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.2)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Animated dashed flight arc */}
                <path
                  d="M 10 65 Q 140 0 270 65"
                  fill="none"
                  stroke="url(#routeGradient)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="aviro-dashed-route"
                />

                {/* Origin Beacon Point */}
                <circle cx="10" cy="65" r="5" fill="#10b981" />
                <circle cx="10" cy="65" r="9" fill="none" stroke="#10b981" strokeOpacity="0.4" />

                {/* Destination Beacon Point */}
                <circle cx="270" cy="65" r="5" fill="#14b8a6" />
                <circle cx="270" cy="65" r="9" fill="none" stroke="#14b8a6" strokeOpacity="0.4" />
              </svg>

              {/* Floating Carrier Truck / Icon at Peak of Arc */}
              <div className="absolute top-1 left-1/2 -translate-x-1/2 aviro-float flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_0_15px_#34d399] border-2 border-emerald-200">
                  <Truck className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Distance & Time Badge under the Arc */}
            <div className="flex items-center gap-3 mt-1 text-xs">
              <span className="font-mono font-bold text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                <AviroCountUp end={distanceKm} decimals={1} suffix=" km" />
              </span>
              <span className="text-slate-400 flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3 text-slate-400" />
                ~<AviroCountUp end={estMinutes} suffix=" Menit" />
              </span>
            </div>
          </div>

          {/* Destination Waypoint */}
          <div className="md:col-span-2 flex flex-col items-start md:items-end md:text-right">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-teal-950/80 text-teal-400 border border-teal-800/40">
                TUJUAN
              </span>
              <span className="text-3xl md:text-4xl font-black tracking-tighter text-white font-mono">
                {destinationCode}
              </span>
            </div>
            <span className="text-sm font-bold text-slate-200">{destinationName}</span>
            <span className="text-xs text-slate-400 mt-0.5 flex items-center gap-1 md:justify-end">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              {destinationSub}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Step Interactive Timeline Stepper (Aviro Signature) */}
      <div className="relative z-10 pt-4 pb-2 border-t border-emerald-950/60">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {steps.map((step) => {
            const isCompleted = step.id < currentStep;
            const isCurrent = step.id === currentStep;

            return (
              <div
                key={step.id}
                className={`relative p-3 rounded-2xl border transition-all duration-300 ${
                  isCurrent
                    ? 'bg-emerald-500/15 border-emerald-400/50 shadow-lg shadow-emerald-950/50'
                    : isCompleted
                    ? 'bg-emerald-950/30 border-emerald-800/30'
                    : 'bg-black/20 border-slate-800/40 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      isCompleted
                        ? 'bg-emerald-400 text-slate-950'
                        : isCurrent
                        ? 'bg-emerald-400 text-slate-950 aviro-beacon-glow'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.id}
                  </div>
                  <span
                    className={`text-xs font-extrabold ${
                      isCurrent
                        ? 'text-emerald-300'
                        : isCompleted
                        ? 'text-slate-200'
                        : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 pl-7">{step.sub}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom KPI Ticker Strip */}
      <div className="relative z-10 mt-4 pt-4 border-t border-emerald-950/80 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 aviro-beacon-glow" />
          <span className="text-slate-400">Efisiensi Ransum Mandiri:</span>
          <span className="font-black text-emerald-300">
            <AviroCountUp end={savingsRp} prefix="Hemat Rp " suffix=" / bulan" />
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-slate-400">Estimasi Siklus Panen / Layer:</span>
          <span className="font-extrabold text-amber-300 font-mono">
            <AviroCountUp end={daysToHarvest} suffix=" Hari Lagi" />
          </span>
        </div>
      </div>
    </div>
  );
}
