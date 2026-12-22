'use client';

import React, { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { PaymentGatewaySettings, PaymentMethod } from '@/lib/types';
import {
  DEFAULT_PAYMENT_SETTINGS,
  loadPaymentSettingsFromStorage,
  savePaymentSettingsToStorage,
} from '@/lib/payment-settings';

interface PaymentDestinationBoxProps {
  selectedMethod?: PaymentMethod;
}

export default function PaymentDestinationBox({
  selectedMethod,
}: PaymentDestinationBoxProps) {
  const [settings, setSettings] = useState<PaymentGatewaySettings>(DEFAULT_PAYMENT_SETTINGS);

  useEffect(() => {
    const syncLocal = () => {
      setSettings(loadPaymentSettingsFromStorage());
    };

    syncLocal();

    fetch('/api/payment-settings')
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && json.data) {
          setSettings(json.data);
          savePaymentSettingsToStorage(json.data);
        }
      })
      .catch(() => {});

    window.addEventListener('storage', syncLocal);
    window.addEventListener('focus', syncLocal);
    return () => {
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('focus', syncLocal);
    };
  }, []);

  const activeBanks = settings.bankAccounts.filter((b) => b.isActive !== false);
  const showQrisPreview =
    settings.qris.isActive &&
    (selectedMethod === 'qris' || Boolean(settings.qris.qrisImageUrl));

  return (
    <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5 text-xs">
      <span className="font-bold text-slate-200 block">
        Rekening &amp; QRIS Resmi be-ternak:
      </span>

      <div className="space-y-1 text-slate-300">
        {activeBanks.map((acc) => (
          <p key={acc.id}>
            &bull; <strong>{acc.bankName}:</strong>{' '}
            <span className="font-mono text-emerald-300">{acc.accountNumber}</span>{' '}
            <span className="text-slate-400">a.n {acc.accountHolder}</span>
          </p>
        ))}

        {settings.qris.isActive && (
          <p>
            &bull; <strong>{settings.qris.title}:</strong>{' '}
            <span className="font-mono text-amber-300">NMID {settings.qris.nmid}</span>{' '}
            <span className="text-slate-400">({settings.qris.merchantName})</span>
          </p>
        )}
      </div>

      {showQrisPreview && (
        <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
          {settings.qris.qrisImageUrl ? (
            <div className="w-24 h-24 rounded-xl bg-white p-1.5 border border-amber-400/60 shrink-0 overflow-hidden shadow">
              <img
                src={settings.qris.qrisImageUrl}
                alt="QRIS Pembayaran be-ternak"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-xl bg-slate-950 border border-amber-500/30 flex items-center justify-center shrink-0">
              <QrCode className="w-8 h-8 text-amber-400" />
            </div>
          )}
          <div className="space-y-0.5 text-[11px]">
            <p className="font-bold text-amber-300">{settings.qris.title}</p>
            <p className="text-slate-300">Merchant: {settings.qris.merchantName}</p>
            <p className="text-slate-400 font-mono">NMID: {settings.qris.nmid}</p>
            <p className="text-[10px] text-slate-400">{settings.qris.supportedApps}</p>
          </div>
        </div>
      )}
    </div>
  );
}
