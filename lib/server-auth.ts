import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@/lib/types';

export const SESSION_COOKIE_NAME = 'beternak_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 hari

export interface SessionPayload {
  sub: string;
  role: UserRole;
  email: string;
  name: string;
  exp: number;
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (configured) return configured;
  // Dev-only fallback agar `next build` & local dev tidak crash
  return 'dev-only-insecure-secret-change-in-vercel';
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!password || !stored) return false;
  if (stored.startsWith('scrypt:')) {
    const parts = stored.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  }
  // Kompatibilitas sementara untuk akun lama (plaintext) dengan constant-time compare
  const a = Buffer.from(password, 'utf-8');
  const b = Buffer.from(stored, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const cleanEmail = email.toLowerCase().trim();
  const configuredEmail = (process.env.ADMIN_EMAIL || 'chusniarin12@gmail.com').toLowerCase().trim();
  if (cleanEmail !== configuredEmail) return false;

  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (passwordHash) {
    return verifyPassword(password, passwordHash);
  }

  const plainEnv = process.env.ADMIN_PASSWORD;
  if (plainEnv) {
    return verifyPassword(password, plainEnv);
  }

  return false;
}

export function signSessionToken(user: {
  id: string;
  role: UserRole;
  email: string;
  name: string;
}): string {
  const payload: SessionPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const body = toBase64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest();
  return `${body}.${toBase64Url(sig)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sigB64] = parts;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(body)
      .digest();
    const actualSig = fromBase64Url(sigB64);
    if (actualSig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

    const payload = JSON.parse(fromBase64Url(body).toString('utf-8')) as SessionPayload;
    if (!payload?.sub || !payload?.role || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(
  res: NextResponse,
  user: { id: string; role: UserRole; email: string; name: string }
): void {
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function requireSession(
  req: NextRequest,
  allowedRoles?: UserRole[]
): { session: SessionPayload } | { error: NextResponse } {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Unauthorized: silakan login terlebih dahulu.' },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Forbidden: akses hanya untuk administrator.' },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export function sanitizeUser<T extends { password?: string }>(user: T): Omit<T, 'password'> {
  const copy = { ...user };
  delete copy.password;
  return copy;
}
