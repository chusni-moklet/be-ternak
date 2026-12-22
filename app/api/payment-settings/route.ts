import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { PaymentGatewaySettings } from '@/lib/types';
import { DEFAULT_PAYMENT_SETTINGS } from '@/lib/payment-settings';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';

const isServerless = Boolean(
  process.env.VERCEL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.NETLIFY ||
  (process.env.NODE_ENV === 'production' && !process.env.LOCAL_DEV)
);

const DATA_DIR = isServerless
  ? path.join(os.tmpdir(), 'beternak-data')
  : path.join(process.cwd(), 'data');

const SETTINGS_FILE = path.join(DATA_DIR, 'payment-settings.json');

let inMemorySettings: PaymentGatewaySettings = { ...DEFAULT_PAYMENT_SETTINGS };

function ensureDataDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function loadFromServerFile(): PaymentGatewaySettings | null {
  try {
    if (ensureDataDir() && fs.existsSync(SETTINGS_FILE)) {
      const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PaymentGatewaySettings;
      if (parsed && Array.isArray(parsed.bankAccounts) && parsed.qris) {
        inMemorySettings = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore fallback
  }
  return null;
}

function saveToServerFile(settings: PaymentGatewaySettings): void {
  inMemorySettings = settings;
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
    }
  } catch {
    // ignore read-only error
  }
}

export async function GET() {
  try {
    let settings: PaymentGatewaySettings | null = null;
    let usedSupabase = false;

    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const { data, error } = await supabaseAdmin
          .from('platform_settings')
          .select('value, updated_at')
          .eq('key', 'payment_gateway')
          .maybeSingle();

        if (!error && data?.value) {
          settings = data.value as PaymentGatewaySettings;
          usedSupabase = true;
        }
      } catch {
        // table may not exist yet; fall back cleanly
      }
    }

    if (!settings) {
      settings = loadFromServerFile() || inMemorySettings || DEFAULT_PAYMENT_SETTINGS;
    }

    return NextResponse.json({
      success: true,
      data: settings,
      isSupabaseActive: usedSupabase,
    });
  } catch (error) {
    console.error('[API payment-settings] GET error:', error);
    return NextResponse.json({
      success: true,
      data: DEFAULT_PAYMENT_SETTINGS,
      isSupabaseActive: false,
    });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<PaymentGatewaySettings>;

    if (!Array.isArray(body.bankAccounts) || !body.qris) {
      return NextResponse.json(
        { success: false, error: 'Format pengaturan rekening dan QRIS tidak valid.' },
        { status: 400 }
      );
    }

    const updated: PaymentGatewaySettings = {
      bankAccounts: body.bankAccounts.map((acc, idx) => ({
        id: acc.id || `bank-${Date.now()}-${idx}`,
        label: (acc.label || '').trim() || `Rekening ${idx + 1}`,
        bankName: (acc.bankName || '').trim() || 'Bank Transfer',
        accountNumber: (acc.accountNumber || '').trim(),
        accountHolder: (acc.accountHolder || '').trim() || 'PT be-ternak Agritech Indonesia',
        isActive: acc.isActive !== false,
      })),
      qris: {
        label: (body.qris.label || '').trim() || 'QRIS Dinamis Multi-Payment',
        title: (body.qris.title || '').trim() || 'QRIS Nasional (NMID)',
        merchantName: (body.qris.merchantName || '').trim() || 'PT be-ternak Agritech Indonesia',
        nmid: (body.qris.nmid || '').trim(),
        supportedApps: (body.qris.supportedApps || '').trim() || 'GoPay, OVO, ShopeePay, DANA, Mobile Banking',
        qrisImageUrl: body.qris.qrisImageUrl || '',
        isActive: body.qris.isActive !== false,
      },
      updatedAt: new Date().toISOString(),
    };

    saveToServerFile(updated);

    let usedSupabase = false;
    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const { error } = await supabaseAdmin.from('platform_settings').upsert({
          key: 'payment_gateway',
          value: updated,
          updated_at: updated.updatedAt,
        });
        if (!error) usedSupabase = true;
      } catch {
        // ignore if table isn't created yet
      }
    }

    return NextResponse.json({
      success: true,
      data: updated,
      isSupabaseActive: usedSupabase,
      message: 'Pengaturan rekening & QRIS berhasil disimpan.',
    });
  } catch (error) {
    console.error('[API payment-settings] PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal menyimpan pengaturan rekening & QRIS.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
