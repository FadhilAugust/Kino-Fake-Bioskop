import type { User } from '@supabase/supabase-js';
import { AuthUser, UserRole } from '../types';
import { ADMIN_EMAILS, getSupabaseClient } from '../lib/supabase';

export interface AuthActionResult {
  user: AuthUser | null;
  requiresEmailConfirmation?: boolean;
  message?: string;
}

function deriveDisplayName(email: string): string {
  const local = email.split('@')[0] || 'User';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Authentication service is currently unavailable. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return client;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters.';
  }
  return message || 'Authentication failed. Please try again.';
}

export async function resolveUserRole(user: User): Promise<UserRole> {
  const email = (user.email || '').trim().toLowerCase();
  if (email && ADMIN_EMAILS.includes(email)) {
    return 'admin';
  }
  if (user.app_metadata?.role === 'admin') {
    return 'admin';
  }

  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      if (!error && data && String(data.role).toLowerCase() === 'admin') {
        return 'admin';
      }
    } catch {
      // Optional profiles table lookup; ignore if absent
    }
  }

  return 'user';
}

export async function mapSupabaseUser(user: User): Promise<AuthUser> {
  const role = await resolveUserRole(user);
  const email = user.email || '';
  const metaName =
    typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : '';
  return {
    id: user.id,
    name: metaName || deriveDisplayName(email),
    email,
    role,
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = requireClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  if (!data.user) {
    throw new Error('Unable to sign in. Please try again.');
  }

  const mapped = await mapSupabaseUser(data.user);
  return { user: mapped };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = requireClient();
  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await client.auth.signUp({
    email: normalizedEmail,
    password,
  });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }

  if (!data.user) {
    throw new Error('Unable to create account. Please try again.');
  }

  // If Supabase email confirmation is enabled, session is null until verified
  if (!data.session) {
    return {
      user: null,
      requiresEmailConfirmation: true,
      message:
        'Account created. Check your email inbox to confirm your address before signing in.',
    };
  }

  const mapped = await mapSupabaseUser(data.user);
  return { user: mapped };
}

export async function signOutAccount(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Unable to sign out. Please try again.');
  }
}

export async function getCurrentSessionUser(): Promise<AuthUser | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) return null;
  return mapSupabaseUser(data.session.user);
}

export function subscribeToAuthChanges(
  onUserChange: (user: AuthUser | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    onUserChange(null);
    return () => {};
  }

  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      onUserChange(null);
      return;
    }
    void mapSupabaseUser(session.user)
      .then((mapped) => onUserChange(mapped))
      .catch(() => onUserChange(null));
  });

  return () => {
    subscription.unsubscribe();
  };
}
