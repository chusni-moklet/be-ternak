import { NextRequest, NextResponse } from 'next/server';
import {
  setSessionCookie,
  verifyAdminCredentials,
  verifyPassword,
  sanitizeUser,
} from '@/lib/server-auth';
import { loadUsersFromServer } from '@/lib/server-user-store';
import { INITIAL_USERS } from '@/lib/subscription-store';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import {
  checkRateLimit,
  getClientIp,
  isSameOriginRequest,
  logSecurityEvent,
} from '@/lib/security';
import { UserProfile } from '@/lib/types';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  if (!isSameOriginRequest(req)) {
    logSecurityEvent('csrf.blocked', { path: '/api/auth/login', ip });
    return NextResponse.json({ success: false, error: 'Origin tidak diizinkan.' }, { status: 403 });
  }

  const rl = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    logSecurityEvent('ratelimit.hit', { path: '/api/auth/login', ip });
    return NextResponse.json(
      { success: false, error: 'Terlalu banyak percobaan login. Silakan coba lagi 1 menit.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const cleanEmail = (body.email || '').toLowerCase().trim();
    const password = String(body.password || '');

    if (!cleanEmail || !password) {
      return NextResponse.json(
        { success: false, error: 'Email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    // 1. Cek login Admin (kredensial wajib dari env server ADMIN_EMAIL & ADMIN_PASSWORD / ADMIN_PASSWORD_HASH)
    if (verifyAdminCredentials(cleanEmail, password)) {
      const adminBase = INITIAL_USERS[0];
      const adminUser: UserProfile = {
        ...adminBase,
        email: cleanEmail,
      };
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(adminUser),
      });
      setSessionCookie(res, {
        id: adminUser.id,
        role: 'admin',
        email: adminUser.email,
        name: adminUser.name,
      });
      return res;
    }

    // 2. Cek user non-admin di server store / Supabase
    const serverUsers = loadUsersFromServer();
    let matched: UserProfile | undefined = serverUsers.find(
      (u) => u.role !== 'admin' && u.email.toLowerCase().trim() === cleanEmail
    );

    if (!matched && isSupabaseConfigured && supabaseAdmin) {
      try {
        const { data } = await supabaseAdmin
          .from('users_profile')
          .select('*')
          .eq('email', cleanEmail)
          .limit(1);
        if (data && data.length > 0) {
          matched = data[0] as UserProfile;
        }
      } catch {
        // ignore lookup error
      }
    }

    if (!matched || !matched.password || !verifyPassword(password, matched.password)) {
      logSecurityEvent('auth.login_failed', { path: '/api/auth/login', ip, email: cleanEmail });
      return NextResponse.json(
        { success: false, error: 'Email atau password tidak sesuai.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      success: true,
      user: sanitizeUser(matched),
    });
    setSessionCookie(res, {
      id: matched.id,
      role: matched.role,
      email: matched.email,
      name: matched.name,
    });
    return res;
  } catch (err) {
    logSecurityEvent('error.500', { path: '/api/auth/login', ip });
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Gagal memproses login.' },
      { status: 500 }
    );
  }
}
