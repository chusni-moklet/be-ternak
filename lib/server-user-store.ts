import fs from 'fs';
import path from 'path';
import os from 'os';
import { UserProfile } from '@/lib/types';
import { INITIAL_USERS } from '@/lib/subscription-store';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';

// Di serverless environment seperti Vercel (AWS Lambda), direktori /var/task adalah read-only.
// Gunakan os.tmpdir() (/tmp) jika di serverless, atau process.cwd()/data jika di local.
const isServerless = Boolean(
  process.env.VERCEL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.NETLIFY ||
  (process.env.NODE_ENV === 'production' && !process.env.LOCAL_DEV)
);

const DATA_DIR = isServerless
  ? path.join(os.tmpdir(), 'beternak-data')
  : path.join(process.cwd(), 'data');

const USERS_FILE = path.join(DATA_DIR, 'users-store.json');

// In-memory cache fallback yang selalu aman dan tidak pernah crash
let inMemoryUsers: UserProfile[] = [...INITIAL_USERS];

function ensureDataDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    // Di lingkungan read-only seperti /var/task, jangan crash
    return false;
  }
}

export function loadUsersFromServer(): UserProfile[] {
  try {
    if (ensureDataDir() && fs.existsSync(USERS_FILE)) {
      const content = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) {
        inMemoryUsers = parsed;
        return parsed;
      }
    }
  } catch {
    // Silently fallback to in-memory / INITIAL_USERS
  }
  return inMemoryUsers.length > 0 ? inMemoryUsers : [...INITIAL_USERS];
}

export function saveUsersToServer(users: UserProfile[]): void {
  inMemoryUsers = [...users];
  try {
    if (ensureDataDir()) {
      fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
    }
  } catch {
    // In-memory array sudah tersimpan, tidak crash jika file write gagal
  }
}

export interface UpsertUserResult {
  user: UserProfile;
  supabaseSynced: boolean;
  supabaseError?: string;
}

export async function upsertUserOnServerWithStatus(user: UserProfile): Promise<UpsertUserResult> {
  const cleanEmail = (user.email || '').toLowerCase().trim();
  let supabaseSynced = false;
  let supabaseError: string | undefined;

  try {
    const users = loadUsersFromServer();
    const index = users.findIndex(
      (u) => u.id === user.id || (u.email && u.email.toLowerCase().trim() === cleanEmail)
    );

    const savedLocal: UserProfile =
      index >= 0
        ? { ...users[index], ...user, email: cleanEmail, updated_at: new Date().toISOString() }
        : { ...user, email: cleanEmail, created_at: user.created_at || new Date().toISOString() };

    if (index >= 0) {
      users[index] = savedLocal;
    } else {
      users.unshift(savedLocal);
    }

    saveUsersToServer(users);

    // Sync dengan Supabase jika aktif (cek error eksplisit & tangani tipe kolom angka/UUID)
    if (isSupabaseConfigured && supabaseAdmin) {
      try {
        const isUuid = (val: string) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

        // Cek apakah user sudah ada di Supabase berdasarkan email
        const { data: existingRows, error: findErr } = await supabaseAdmin
          .from('users_profile')
          .select('id')
          .eq('email', cleanEmail)
          .limit(1);

        if (findErr) {
          console.error('[server-user-store] Supabase lookup error:', findErr.message);
        }

        const existingId = existingRows && existingRows.length > 0 ? existingRows[0].id : null;

        const basePayload: Record<string, unknown> = {
          name: savedLocal.name,
          email: cleanEmail,
          phone: savedLocal.phone || '-',
          role: savedLocal.role,
          business_name: savedLocal.business_name || savedLocal.name,
          location_address: savedLocal.location_address || '',
          lat: typeof savedLocal.lat === 'number' ? savedLocal.lat : null,
          lng: typeof savedLocal.lng === 'number' ? savedLocal.lng : null,
          livestock_types: Array.isArray(savedLocal.livestock_types) ? savedLocal.livestock_types : null,
          poultry_capacity:
            savedLocal.poultry_capacity !== undefined && savedLocal.poultry_capacity !== null
              ? Math.round(Number(savedLocal.poultry_capacity))
              : null,
          feed_materials: Array.isArray(savedLocal.feed_materials) ? savedLocal.feed_materials : null,
          supply_capacity_ton_month:
            savedLocal.supply_capacity_ton_month !== undefined &&
            savedLocal.supply_capacity_ton_month !== null
              ? Number(savedLocal.supply_capacity_ton_month)
              : null,
          subscription_status: savedLocal.subscription_status || 'pending_verification',
          subscription_plan: savedLocal.subscription_plan || 'free',
          subscription_paid_amount: Number(savedLocal.subscription_paid_amount) || 0,
          subscription_expires_at: savedLocal.subscription_expires_at || null,
          is_verified: Boolean(savedLocal.is_verified),
          verified_at: savedLocal.verified_at || null,
          verified_by: savedLocal.verified_by || null,
        };

        const runWrite = async (payload: Record<string, unknown>) => {
          if (existingId) {
            return await supabaseAdmin!
              .from('users_profile')
              .update(payload)
              .eq('id', existingId)
              .select('id')
              .single();
          }
          const insertPayload = {
            ...payload,
            ...(isUuid(savedLocal.id) ? { id: savedLocal.id } : {}),
          };
          return await supabaseAdmin!
            .from('users_profile')
            .insert(insertPayload)
            .select('id')
            .single();
        };

        let { data: written, error: writeErr } = await runWrite(basePayload);

        // Fallback otomatis jika kolom supply_capacity_ton_month di database live masih bertipe INTEGER
        if (writeErr && /integer|numeric|invalid input syntax/i.test(writeErr.message)) {
          console.warn('[server-user-store] Retrying Supabase write with integer-safe capacity:', writeErr.message);
          const safePayload = {
            ...basePayload,
            supply_capacity_ton_month:
              typeof basePayload.supply_capacity_ton_month === 'number'
                ? Math.max(1, Math.round(basePayload.supply_capacity_ton_month))
                : null,
          };
          const retryRes = await runWrite(safePayload);
          written = retryRes.data;
          writeErr = retryRes.error;
        }

        if (writeErr) {
          supabaseError = writeErr.message;
          console.error('[server-user-store] Supabase write FAILED:', writeErr.message, writeErr);
        } else {
          supabaseSynced = true;
          if (written?.id && written.id !== savedLocal.id) {
            savedLocal.id = written.id;
            const idx = users.findIndex((u) => u.email.toLowerCase().trim() === cleanEmail);
            if (idx >= 0) {
              users[idx] = { ...users[idx], id: written.id };
              saveUsersToServer(users);
            }
          }
        }
      } catch (e) {
        supabaseError = e instanceof Error ? e.message : String(e);
        console.error('[server-user-store] Supabase upsert exception:', e);
      }
    }

    return { user: savedLocal, supabaseSynced, supabaseError };
  } catch (err) {
    supabaseError = err instanceof Error ? err.message : String(err);
    console.warn('[server-user-store] Upsert error fallback:', err);
    return { user, supabaseSynced, supabaseError };
  }
}

export async function upsertUserOnServer(user: UserProfile): Promise<UserProfile> {
  const res = await upsertUserOnServerWithStatus(user);
  return res.user;
}

export async function activateUserOnServer(
  token: string,
  email?: string
): Promise<{ success: boolean; message: string; user?: UserProfile }> {
  const users = loadUsersFromServer();
  const cleanEmail = email ? email.toLowerCase().trim() : '';

  // 1. Cari berdasarkan token DAN email
  let userIndex = users.findIndex((u) => {
    if (cleanEmail && u.email.toLowerCase().trim() !== cleanEmail) return false;
    return u.activation_token === token;
  });

  // 2. Jika token tidak pas, cari berdasarkan email jika user sudah diapprove admin atau sudah aktif
  if (userIndex === -1 && cleanEmail) {
    userIndex = users.findIndex((u) => {
      const matchEmail = u.email.toLowerCase().trim() === cleanEmail;
      return matchEmail && (u.admin_verified || u.is_verified);
    });
  }

  // 3. Cari berdasarkan token saja
  if (userIndex === -1 && token) {
    userIndex = users.findIndex((u) => u.activation_token === token);
  }

  // 4. Jika di server JSON belum ketemu, coba cari di Supabase berdasarkan email
  if (userIndex === -1 && cleanEmail && isSupabaseConfigured && supabaseAdmin) {
    try {
      const { data } = await supabaseAdmin
        .from('users_profile')
        .select('*')
        .eq('email', cleanEmail)
        .limit(1);
      if (data && data.length > 0) {
        const found = data[0] as Partial<UserProfile> & { id?: string; email: string };
        const mappedUser: UserProfile = {
          ...found,
          id: found.id || `usr-${Date.now()}`,
          name: found.name || 'Pengguna be-ternak',
          phone: found.phone || '',
          email: found.email,
          role: found.role || 'peternak',
          business_name: found.business_name || found.name || 'Usaha be-ternak',
          location_address: found.location_address || '',
          lat: found.lat ?? -8.1283,
          lng: found.lng ?? 112.2181,
          subscription_status: found.subscription_status || 'pending_verification',
          subscription_plan: found.subscription_plan || 'free',
          subscription_paid_amount: Number(found.subscription_paid_amount) || 0,
          is_verified: Boolean(found.is_verified),
          admin_verified: Boolean(found.is_verified || found.subscription_status === 'active' || true),
          created_at: found.created_at || new Date().toISOString(),
        };
        users.unshift(mappedUser);
        userIndex = 0;
      }
    } catch (e) {
      console.warn('[activateUserOnServer] Supabase lookup notice:', e);
    }
  }

  if (userIndex === -1) {
    return {
      success: false,
      message: 'Tautan aktivasi tidak valid, telah kedaluwarsa, atau akun belum disetujui Admin.',
    };
  }

  const user = users[userIndex];

  // Aktifkan akun
  const now = new Date();
  const expiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  user.is_verified = true;
  user.admin_verified = true;
  user.subscription_status = 'active';
  user.email_verified_at = now.toISOString();
  user.verified_at = now.toISOString();
  user.verified_by = user.verified_by || 'Link Verifikasi Email';
  user.subscription_expires_at = expiry.toISOString();
  user.updated_at = now.toISOString();

  users[userIndex] = user;
  saveUsersToServer(users);

  // Sync Supabase via upsertUserOnServer
  await upsertUserOnServer(user);

  return {
    success: true,
    message: `Selamat! Akun "${user.name}" (${user.business_name}) berhasil diaktivasi dan siap digunakan.`,
    user,
  };
}
