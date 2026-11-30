'use client';

import React, { useEffect, useState, useRef } from 'react';

interface AviroCountUpProps {
  end: number;
  duration?: number; // milliseconds
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatter?: (val: number) => string;
  className?: string;
}

export default function AviroCountUp({
  end,
  duration = 1200,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatter,
  className = '',
}: AviroCountUpProps) {
  const [current, setCurrent] = useState<number>(0);
  const startTimeRef = useRef<number | null>(null);
  const startValRef = useRef<number>(0);
  const endValRef = useRef<number>(end);

  useEffect(() => {
    startValRef.current = current;
    endValRef.current = end;
    startTimeRef.current = null;

    let animFrame: number;

    const easeOutExpo = (t: number): number => {
      return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    };

    const step = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
      const easedProgress = easeOutExpo(progress);

      const val = startValRef.current + (endValRef.current - startValRef.current) * easedProgress;
      setCurrent(val);

      if (progress < 1) {
        animFrame = requestAnimationFrame(step);
      } else {
        setCurrent(endValRef.current);
      }
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [end, duration]);

  const displayValue = formatter
    ? formatter(current)
    : decimals > 0
    ? current.toFixed(decimals)
    : Math.round(current).toLocaleString('id-ID');

  return (
    <span className={`inline-block font-sans tabular-nums transition-transform ${className}`}>
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
}
