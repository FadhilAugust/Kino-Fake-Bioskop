import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const LEGACY_SUPABASE_URL_KEY = 'kino_supabase_url';
const LEGACY_SUPABASE_ANON_KEY = 'kino_supabase_anon_key';

let cachedClient: SupabaseClient | null = null;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function clearLegacySupabaseStorage(): void {
  try {
    window.localStorage.removeItem(LEGACY_SUPABASE_URL_KEY);
    window.localStorage.removeItem(LEGACY_SUPABASE_ANON_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getSupabaseEnvConfig(): { url: string; anonKey: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey || !isValidHttpUrl(url)) {
    return { url: '', anonKey: '' };
  }
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseEnvConfig();
  return Boolean(url && anonKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseEnvConfig();
  if (!url || !anonKey) {
    cachedClient = null;
    return null;
  }

  if (cachedClient) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}

/**
 * Configurable admin email allowlist loaded from VITE_ADMIN_EMAILS
 * (comma-separated, case-insensitive). Paired with optional Supabase
 * `profiles.role === 'admin'` lookup inside auth service.
 */
export const ADMIN_EMAILS: string[] = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);
