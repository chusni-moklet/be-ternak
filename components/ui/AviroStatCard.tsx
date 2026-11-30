'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';

interface AviroStatCardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  subtext?: string;
  badge?: string;
  badgeTrend?: 'up' | 'down' | 'neutral';
  icon?: LucideIcon;
  theme?: 'emerald' | 'amber' | 'teal' | 'dark';
  showSonar?: boolean;
  showWave?: boolean;
  className?: string;
  onClick?: () => void;
}

export default function AviroStatCard({
  title,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  subtext,
  badge,
  badgeTrend = 'neutral',
  icon: Icon,
  theme = 'dark',
  showSonar = false,
  showWave = true,
  className = '',
  onClick,
}: AviroStatCardProps) {
  // Smooth animated number counting
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1200; // ms
    const startValue = 0;
    const targetValue = value;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Ease out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (targetValue - startValue) * easeOut;
      setDisplayValue(current);

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setDisplayValue(targetValue);
      }
    };

    const animFrame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animFrame);
  }, [value]);

  const formattedNumber =
    decimals > 0
      ? displayValue.toLocaleString('id-ID', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(displayValue).toLocaleString('id-ID');

  // Themes
  const themeStyles = {
    dark: {
      bg: 'bg-[#0d1714] border-emerald-950/80 hover:border-emerald-500/40',
      text: 'text-white',
      title: 'text-slate-400',
      waveStroke: '#10b981',
      waveFill: 'rgba(16, 185, 129, 0.12)',
      sonar: 'border-emerald-500/30 bg-emerald-500/10',
      iconBox: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    },
    emerald: {
      bg: 'bg-gradient-to-br from-[#0c2419] to-[#0a1813] border-emerald-500/40 hover:border-emerald-400',
      text: 'text-white',
      title: 'text-emerald-300/80',
      waveStroke: '#34d399',
      waveFill: 'rgba(52, 211, 153, 0.18)',
      sonar: 'border-emerald-400/40 bg-emerald-400/10',
      iconBox: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/40',
    },
    amber: {
      bg: 'bg-gradient-to-br from-[#241a08] to-[#141008] border-amber-500/40 hover:border-amber-400',
      text: 'text-amber-100',
      title: 'text-amber-300/80',
      waveStroke: '#f59e0b',
      waveFill: 'rgba(245, 158, 11, 0.15)',
      sonar: 'border-amber-400/40 bg-amber-400/10',
      iconBox: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
    },
    teal: {
      bg: 'bg-gradient-to-br from-[#0a2321] to-[#091514] border-teal-500/40 hover:border-teal-400',
      text: 'text-white',
      title: 'text-teal-300/80',
      waveStroke: '#2dd4bf',
      waveFill: 'rgba(45, 212, 191, 0.15)',
      sonar: 'border-teal-400/40 bg-teal-400/10',
      iconBox: 'bg-teal-400/20 text-teal-300 border-teal-400/40',
    },
  }[theme];

  return (
    <div
      onClick={onClick}
      className={`relative p-5 rounded-2xl border ${themeStyles.bg} shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-950/40 overflow-hidden flex flex-col justify-between group ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Aviro-style Sonar Pulse Rings in top right corner */}
      {showSonar && (
        <div className="absolute -top-10 -right-10 w-32 h-32 pointer-events-none opacity-60">
          <div
            className={`absolute inset-0 rounded-full border ${themeStyles.sonar} aviro-sonar-ring-1`}
          />
          <div
            className={`absolute inset-0 rounded-full border ${themeStyles.sonar} aviro-sonar-ring-2`}
          />
          <div
            className={`absolute inset-0 rounded-full border ${themeStyles.sonar} aviro-sonar-ring-3`}
          />
        </div>
      )}

      {/* Card Header: Title & Optional Icon */}
      <div className="relative z-10 flex items-center justify-between gap-3 mb-2">
        <span
          className={`text-[11px] font-bold uppercase tracking-wider ${themeStyles.title}`}
        >
          {title}
        </span>
        {Icon && (
          <div
            className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-transform group-hover:scale-110 ${themeStyles.iconBox}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Card Middle: Primary Stat Number */}
      <div className="relative z-10 my-1">
        <div className="flex items-baseline gap-1">
          {prefix && (
            <span className="text-xs font-bold opacity-80">{prefix}</span>
          )}
          <span
            className={`text-2xl sm:text-3xl font-black tracking-tight ${themeStyles.text}`}
          >
            {formattedNumber}
          </span>
          {suffix && (
            <span className="text-xs font-semibold opacity-75">{suffix}</span>
          )}
        </div>
      </div>

      {/* Card Footer: Subtext & Badge */}
      <div className="relative z-10 mt-3 pt-2.5 border-t border-emerald-950/60 flex items-center justify-between text-xs">
        {subtext ? (
          <span className="text-[11px] text-slate-400 truncate max-w-[170px]">
            {subtext}
          </span>
        ) : (
          <span />
        )}

        {badge && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
              badgeTrend === 'up'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : badgeTrend === 'down'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-slate-800 text-slate-300 border border-slate-700/50'
            }`}
          >
            {badgeTrend === 'up' && <TrendingUp className="w-3 h-3" />}
            {badgeTrend === 'down' && <TrendingDown className="w-3 h-3" />}
            <span>{badge}</span>
          </span>
        )}
      </div>

      {/* Aviro-style SVG Wave / Sparkline at bottom of card */}
      {showWave && (
        <div className="absolute inset-x-0 bottom-0 h-14 pointer-events-none opacity-80 overflow-hidden">
          <svg
            viewBox="0 0 200 50"
            preserveAspectRatio="none"
            className="w-full h-full aviro-wave-breathe"
          >
            <defs>
              <linearGradient
                id={`waveGrad-${title.replace(/\s+/g, '')}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={themeStyles.waveStroke} stopOpacity="0.3" />
                <stop offset="100%" stopColor={themeStyles.waveStroke} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {/* Wave Fill Area */}
            <path
              d="M0,35 Q30,12 60,28 T120,18 T160,30 T200,20 L200,50 L0,50 Z"
              fill={`url(#waveGrad-${title.replace(/\s+/g, '')})`}
            />
            {/* Wave Stroke Line */}
            <path
              d="M0,35 Q30,12 60,28 T120,18 T160,30 T200,20"
              fill="none"
              stroke={themeStyles.waveStroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
