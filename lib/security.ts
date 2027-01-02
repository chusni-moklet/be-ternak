import { NextRequest } from 'next/server';

const ALLOWED_ORIGINS = new Set([
  'https://be-ternak.smktelkom-mlg.sch.id',
  'https://be-ternak.vercel.app',
]);

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

/**
 * Validasi CSRF berbasis header Origin pada endpoint mutasi data.
 */
export function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // server-to-server atau curl tanpa Origin
  if (ALLOWED_ORIGINS.has(origin)) return true;

  const host = req.headers.get('host');
  if (host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
  }

  if (process.env.NODE_ENV === 'development' && /^http:\/\/localhost(:\d+)?$/.test(origin)) {
    return true;
  }

  return false;
}

/**
 * Escape karakter HTML untuk mencegah XSS saat membangun string HTML dinamis.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Rate limiter ringan per-instance untuk mitigasi burst request di serverless.
 * Untuk konsistensi lintas-region Vercel, dapat ditingkatkan ke Upstash Redis.
 */
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateBuckets.get(key);

  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count, retryAfterSec: 0 };
}

/**
 * Pencatatan event keamanan terstruktur (aman untuk Vercel Logs — tanpa secret/password).
 */
export function logSecurityEvent(
  event: string,
  meta: Record<string, string | number | boolean | null | undefined>
): void {
  console.warn(
    JSON.stringify({
      type: 'security_event',
      event,
      timestamp: new Date().toISOString(),
      ...meta,
    })
  );
}

/**
 * Validasi tipe MIME & batas ukuran payload gambar Base64/DataURL.
 */
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateImageBase64(
  raw: string,
  mimeType: string | undefined,
  maxBytes: number
): { ok: true } | { ok: false; error: string; status: number } {
  const isDataUrl = raw.startsWith('data:');
  let resolvedMime = (mimeType || '').toLowerCase().trim();
  let base64Body = raw;

  if (isDataUrl) {
    const match = raw.match(/^data:([^;]+);base64,([\s\S]*)$/);
    if (!match) {
      return { ok: false, error: 'Format data URL gambar tidak valid.', status: 400 };
    }
    resolvedMime = match[1].toLowerCase().trim();
    base64Body = match[2];
  }

  if (!ALLOWED_IMAGE_MIMES.has(resolvedMime)) {
    return {
      ok: false,
      error: 'Format gambar harus JPEG, PNG, atau WebP.',
      status: 400,
    };
  }

  const approxBytes = Math.ceil((base64Body.length * 3) / 4);
  if (approxBytes > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    return {
      ok: false,
      error: `Ukuran gambar melebihi batas maksimal ${maxMb} MB.`,
      status: 413,
    };
  }

  return { ok: true };
}
