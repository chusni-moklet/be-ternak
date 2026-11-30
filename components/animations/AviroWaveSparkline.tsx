'use client';

import React, { useId } from 'react';

interface AviroWaveSparklineProps {
  color?: string; // e.g. '#10b981' or '#f59e0b' or '#14b8a6'
  secondaryColor?: string;
  height?: number;
  className?: string;
  variant?: 1 | 2 | 3 | 4;
}

export default function AviroWaveSparkline({
  color = '#10b981',
  secondaryColor = 'rgba(16, 185, 129, 0.15)',
  height = 42,
  className = '',
  variant = 1,
}: AviroWaveSparklineProps) {
  const gradientId = useId();

  // Distinct wave paths mimicking the smooth spline curves in Aviro bento cards
  const paths: Record<number, { stroke: string; fill: string }> = {
    1: {
      stroke: 'M0,32 Q25,8 50,26 T100,14 T150,28 T200,8 T250,22 T300,16',
      fill: 'M0,32 Q25,8 50,26 T100,14 T150,28 T200,8 T250,22 T300,16 L300,50 L0,50 Z',
    },
    2: {
      stroke: 'M0,28 Q30,38 60,18 T120,32 T180,10 T240,24 T300,8',
      fill: 'M0,28 Q30,38 60,18 T120,32 T180,10 T240,24 T300,8 L300,50 L0,50 Z',
    },
    3: {
      stroke: 'M0,36 Q40,12 80,24 T160,8 T220,30 T300,12',
      fill: 'M0,36 Q40,12 80,24 T160,8 T220,30 T300,12 L300,50 L0,50 Z',
    },
    4: {
      stroke: 'M0,22 Q35,5 70,28 T140,16 T210,32 T280,10 T300,18',
      fill: 'M0,22 Q35,5 70,28 T140,16 T210,32 T280,10 T300,18 L300,50 L0,50 Z',
    },
  };

  const selected = paths[variant] || paths[1];

  return (
    <div className={`w-full overflow-hidden pointer-events-none select-none relative ${className}`} style={{ height }}>
      <svg
        viewBox="0 0 300 50"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.45" />
            <stop offset="60%" stopColor={secondaryColor} stopOpacity="0.15" />
            <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gradient fill area */}
        <path
          d={selected.fill}
          fill={`url(#${gradientId})`}
          className="transition-all duration-700 ease-out"
        />

        {/* Smooth spline curve line with drawing animation */}
        <path
          d={selected.stroke}
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="aviro-sparkline-path"
        />
      </svg>
    </div>
  );
}
