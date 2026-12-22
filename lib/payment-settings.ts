import { PaymentGatewaySettings } from './types';

export const DEFAULT_PAYMENT_SETTINGS: PaymentGatewaySettings = {
  bankAccounts: [
    {
      id: 'bank-bca',
      label: 'Rekening Utama (BCA)',
      bankName: 'Bank Central Asia (BCA)',
      accountNumber: '8820-123-999',
      accountHolder: 'PT be-ternak Agritech Indonesia',
      isActive: true,
    },
    {
      id: 'bank-mandiri',
      label: 'Rekening Cadangan (Mandiri)',
      bankName: 'Bank Mandiri',
      accountNumber: '144-00-9988-121',
      accountHolder: 'PT be-ternak Agritech Indonesia',
      isActive: true,
    },
    {
      id: 'bank-bri',
      label: 'Rekening Wilayah (BRI)',
      bankName: 'Bank Rakyat Indonesia (BRI)',
      accountNumber: '0122-01-002341-50-2',
      accountHolder: 'PT be-ternak Agritech Indonesia',
      isActive: true,
    },
  ],
  qris: {
    label: 'QRIS Dinamis Multi-Payment',
    title: 'QRIS Nasional (NMID)',
    merchantName: 'PT be-ternak Agritech Indonesia',
    nmid: 'ID1020268899120',
    supportedApps: 'Mendukung GoPay, OVO, ShopeePay, DANA, BCA Mobile',
    qrisImageUrl: '',
    isActive: true,
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const STORAGE_KEY_PAYMENT_SETTINGS = 'be_ternak_payment_settings_v1';

export function loadPaymentSettingsFromStorage(): PaymentGatewaySettings {
  if (typeof window === 'undefined') return DEFAULT_PAYMENT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PAYMENT_SETTINGS);
    if (!raw) {
      localStorage.setItem(
        STORAGE_KEY_PAYMENT_SETTINGS,
        JSON.stringify(DEFAULT_PAYMENT_SETTINGS)
      );
      return DEFAULT_PAYMENT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<PaymentGatewaySettings>;
    return {
      bankAccounts:
        Array.isArray(parsed.bankAccounts) && parsed.bankAccounts.length > 0
          ? parsed.bankAccounts
          : DEFAULT_PAYMENT_SETTINGS.bankAccounts,
      qris: {
        ...DEFAULT_PAYMENT_SETTINGS.qris,
        ...(parsed.qris || {}),
      },
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export function savePaymentSettingsToStorage(settings: PaymentGatewaySettings): PaymentGatewaySettings {
  const normalized: PaymentGatewaySettings = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY_PAYMENT_SETTINGS, JSON.stringify(normalized));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error('Failed saving payment settings to localStorage:', e);
    }
  }
  return normalized;
}
