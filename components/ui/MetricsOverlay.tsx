'use client';

import React from 'react';
import { Thermometer, TrendingUp, Layers, Coins } from 'lucide-react';
import AviroCountUp from '@/components/animations/AviroCountUp';
import AviroWaveSparkline from '@/components/animations/AviroWaveSparkline';

interface MetricsOverlayProps {
  avgTemp: number;
  marketScore: number;
  feedCount: number;
  avgPrice?: number;
  regionName?: string;
}

export default function MetricsOverlay({
  avgTemp,
  marketScore,
  feedCount,
  avgPrice,
}: MetricsOverlayProps) {
  return (
    <div className="relative md:absolute md:bottom-4 md:left-4 md:right-4 z-20 p-2.5 md:p-0 bg-[#060c09]/95 md:bg-transparent border-t border-emerald-950/80 md:border-t-0 md:pointer-events-none">
      <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        
        {/* Metric 1: Rata-rata Suhu Wilayah */}
        <div className="glass-panel-elevated pointer-events-auto rounded-2xl p-3 border border-emerald-900/60 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-950/30 group">
          <div className="flex items-center gap-2.5 relative z-10">
            <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Thermometer className="w-4 h-4 text-orange-400" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider truncate">
                Rerata Suhu
              </span>
              <div className="flex items-baseline gap-1">
                <AviroCountUp
                  end={avgTemp}
                  decimals={1}
                  className="text-base sm:text-lg font-black text-white"
                />
                <span className="text-[11px] text-orange-300 font-semibold">°C</span>
              </div>
            </div>
          </div>
          {/* Subtle Aviro Wave at bottom */}
          <div className="mt-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <AviroWaveSparkline color="#f97316" secondaryColor="rgba(249, 115, 22, 0.2)" height={20} variant={1} />
          </div>
        </div>

        {/* Metric 2: Skor Potensi Pasar */}
        <div className="glass-panel-elevated pointer-events-auto rounded-2xl p-3 border border-emerald-900/60 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-950/30 group">
          <div className="flex items-center gap-2.5 relative z-10">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider truncate">
                Potensi Pasar
              </span>
              <div className="flex items-baseline gap-1">
                <AviroCountUp
                  end={marketScore}
                  decimals={0}
                  className="text-base sm:text-lg font-black text-emerald-400"
                />
                <span className="text-[11px] text-slate-400 font-medium">/ 100</span>
              </div>
            </div>
          </div>
          {/* Subtle Aviro Wave at bottom */}
          <div className="mt-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <AviroWaveSparkline color="#10b981" secondaryColor="rgba(16, 185, 129, 0.2)" height={20} variant={2} />
          </div>
        </div>

        {/* Metric 3: Jumlah Titik Pakan Ditemukan */}
        <div className="glass-panel-elevated pointer-events-auto rounded-2xl p-3 border border-emerald-900/60 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-950/30 group">
          <div className="flex items-center gap-2.5 relative z-10">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4 text-teal-400" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider truncate">
                Titik Pakan
              </span>
              <div className="flex items-baseline gap-1">
                <AviroCountUp
                  end={feedCount}
                  decimals={0}
                  className="text-base sm:text-lg font-black text-teal-300"
                />
                <span className="text-[11px] text-slate-400 font-medium">lokasi</span>
              </div>
            </div>
          </div>
          {/* Subtle Aviro Wave at bottom */}
          <div className="mt-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <AviroWaveSparkline color="#14b8a6" secondaryColor="rgba(20, 184, 166, 0.2)" height={20} variant={3} />
          </div>
        </div>

        {/* Metric 4: Rerata Estimasi Harga Pakan */}
        <div className="glass-panel-elevated pointer-events-auto rounded-2xl p-3 border border-emerald-900/60 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-950/30 group">
          <div className="flex items-center gap-2.5 relative z-10">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Coins className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider truncate">
                Rerata Pakan
              </span>
              <div className="flex items-baseline gap-0.5">
                {avgPrice && avgPrice > 0 ? (
                  <>
                    <span className="text-xs font-bold text-amber-300">Rp</span>
                    <AviroCountUp
                      end={avgPrice}
                      decimals={0}
                      className="text-xs sm:text-sm font-black text-amber-300 truncate"
                    />
                    <span className="text-[10px] text-slate-400 font-medium">/kg</span>
                  </>
                ) : (
                  <span className="text-sm font-black text-slate-400">-</span>
                )}
              </div>
            </div>
          </div>
          {/* Subtle Aviro Wave at bottom */}
          <div className="mt-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <AviroWaveSparkline color="#f59e0b" secondaryColor="rgba(245, 158, 11, 0.2)" height={20} variant={4} />
          </div>
        </div>

      </div>
    </div>
  );
}
