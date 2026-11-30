'use client';

import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, MapPin, Scale, ChevronRight } from 'lucide-react';
import AviroCountUp from './AviroCountUp';

interface AviroTicketCardProps {
  id?: string;
  title: string;
  category: string;
  sourceType?: string;
  pricePerKg: number;
  crudeProtein?: number; // %
  dryMatter?: number; // %
  distanceKm?: number;
  location: string;
  isVerified?: boolean;
  onSelect?: () => void;
  className?: string;
  actionLabel?: string;
}

export default function AviroTicketCard({
  title,
  category,
  sourceType,
  pricePerKg,
  crudeProtein,
  dryMatter,
  distanceKm,
  location,
  isVerified = false,
  onSelect,
  className = '',
  actionLabel = 'Pilih Bahan',
}: AviroTicketCardProps) {
  return (
    <div
      onClick={onSelect}
      className={`aviro-ticket-card rounded-2xl cursor-pointer p-4 md:p-5 relative overflow-hidden group ${className}`}
    >
      {/* Side Notches simulating perforated ticket */}
      <div className="aviro-ticket-notch-l hidden sm:block" />
      <div className="aviro-ticket-notch-r hidden sm:block" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
        {/* Main Content Area */}
        <div className="flex-1 min-w-0 pr-0 sm:pr-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {category}
            </span>
            {sourceType && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/50">
                {sourceType}
              </span>
            )}
            {isVerified && (
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-teal-300 bg-teal-500/15 border border-teal-500/30 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3 text-teal-400" />
                Terverifikasi
              </span>
            )}
          </div>

          <h4 className="text-base font-black text-white group-hover:text-emerald-300 transition-colors truncate">
            {title}
          </h4>

          <div className="flex flex-wrap items-center gap-y-1 gap-x-4 mt-2 text-xs text-slate-400">
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate max-w-[180px]">{location}</span>
            </div>
            {distanceKm !== undefined && (
              <div className="text-emerald-400 font-mono font-bold">
                {distanceKm} km
              </div>
            )}
          </div>

          {/* Nutritional Chips (Protein Kasar & BK) */}
          {(crudeProtein !== undefined || dryMatter !== undefined) && (
            <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-emerald-950/60 text-[11px]">
              {crudeProtein !== undefined && (
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Protein Kasar:</span>
                  <span className="font-extrabold text-white">{crudeProtein}%</span>
                </div>
              )}
              {dryMatter !== undefined && (
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Bahan Kering:</span>
                  <span className="font-extrabold text-white">{dryMatter}%</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Perforated Vertical Divider for desktop */}
        <div className="hidden sm:block w-[1px] h-20 border-r border-dashed border-emerald-800/50 my-auto" />

        {/* Right Pricing & Action Stub */}
        <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-emerald-950/60 shrink-0">
          <div className="text-left sm:text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Estimasi Harga
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg sm:text-xl font-black text-emerald-400 font-mono">
                Rp <AviroCountUp end={pricePerKg} />
              </span>
              <span className="text-[11px] text-slate-400 font-semibold">/kg</span>
            </div>
          </div>

          <button
            type="button"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 group-hover:bg-emerald-500 text-emerald-300 group-hover:text-slate-950 border border-emerald-500/40 transition-all duration-200"
          >
            <span>{actionLabel}</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
