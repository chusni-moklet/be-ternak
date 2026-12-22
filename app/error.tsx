'use client';

import React, { useEffect } from 'react';
import { RefreshCw, ArrowLeft, AlertTriangle } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const RELOAD_KEY = 'be_ternak_chunk_reload_at';

export default function GlobalRouteError({ error, reset }: ErrorProps) {
  useEffect(() => {
    const msg = (error?.message || '').toLowerCase();
    const isStaleChunkError =
      msg.includes('chunkloaderror') ||
      msg.includes('loading chunk') ||
      msg.includes('failed to fetch dynamically imported module') ||
      msg.includes('cannot find module') ||
      msg.includes('failed to load');

    if (isStaleChunkError && typeof window !== 'undefined') {
      const lastReload = Number(sessionStorage.getItem(RELOAD_KEY) || '0');
      const now = Date.now();
      // Cegah loop reload: maksimal 1x reload otomatis setiap 10 detik
      if (now - lastReload > 10000) {
        sessionStorage.setItem(RELOAD_KEY, String(now));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-screen bg-[#070d0b] text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#0d1613] border border-emerald-900/70 p-6 text-center space-y-4 shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold text-white">Halaman gagal dimuat</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Terjadi pembaruan versi aplikasi atau koneksi terputus sementara. Silakan muat ulang halaman untuk mendapatkan versi terbaru.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.reload();
              else reset();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.history.back();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs cursor-pointer transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
        </div>
      </div>
    </div>
  );
}
