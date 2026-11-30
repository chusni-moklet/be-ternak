'use client';

import React from 'react';

interface AviroSonarRingsProps {
  color?: string; // e.g., 'border-emerald-500/40 bg-emerald-500/10'
  size?: number; // pixel diameter
  className?: string;
  active?: boolean;
}

export default function AviroSonarRings({
  color = 'border-emerald-400/40 bg-emerald-400/10',
  size = 56,
  className = '',
  active = true,
}: AviroSonarRingsProps) {
  if (!active) return null;

  return (
    <div
      className={`relative flex items-center justify-center pointer-events-none select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className={`absolute inset-0 rounded-full border ${color} aviro-sonar-ring-1`}
      />
      <div
        className={`absolute inset-0 rounded-full border ${color} aviro-sonar-ring-2`}
      />
      <div
        className={`absolute inset-0 rounded-full border ${color} aviro-sonar-ring-3`}
      />
      {/* Central radar point */}
      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] z-10" />
    </div>
  );
}
