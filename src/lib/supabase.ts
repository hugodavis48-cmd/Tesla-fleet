import {
  createClient,
  type AuthChangeEvent,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type { User } from '../types';

export const ACTIVE_SUPABASE_URL = 'https://bvzgmajasahgrytqaepi.supabase.co';
export const ACTIVE_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF';
export const ACTIVE_SUPABASE_JWKS_URL =
  'https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json';

const SUPABASE_AUTH_STORAGE_KEY = 'aptfleet_supabase_auth_v1';
const AUTH_SYNC_CHANNEL_NAME = 'aptfleet_auth_sync_v1';
const AUTH_SYNC_PING_STORAGE_KEY = 'aptfleet_auth_sync_ping_v1';

export interface PublicSupabaseConfig {
  enabled: boolean;
  supabaseUrl: string;
  publishableKey: string;
  jwksUrl: string;
  storageBucket: string;
}

export type AuthSyncBroadcastReason =
  | 'login'
  | 'logout'
  | 'profile_updated'
  | 'role_updated';

export interface AuthSyncBroadcastMessage {
  reason: AuthSyncBroadcastReason;
  ts: number;
  senderId: string;
}

const DEFAULT_PUBLIC_CONFIG: PublicSupabaseConfig = {
  enabled: true,
  supabaseUrl: ACTIVE_SUPABASE_URL,
  publishableKey: ACTIVE_SUPABASE_PUBLISHABLE_KEY,
  jwksUrl: ACTIVE_SUPABASE_JWKS_URL,
  storageBucket: 'aptfleet-media',
};

const TAB_SENDER_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

let browserSupabaseClient: SupabaseClient | null = null;
let browserClientSignature = '';
let cachedPublicConfig: PublicSupabaseConfig | null = null;

function isValidSupabaseHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

function buildSupabaseClient(supabaseUrl: string, publishableKey: string): SupabaseClient {
  return createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: SUPABASE_AUTH_STORAGE_KEY,
    },
    global: {
      headers: {
        'x-client-info': 'aptfleet-web/2.4.0',
      },
    },
  });
}

function getFallbackConfig(): PublicSupabaseConfig {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_URL;
  const envKey =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_PUBLISHABLE_KEY;

  const url =
    envUrl && isValidSupabaseHttpsUrl(String(envUrl).trim())
      ? String(envUrl).trim()
      : DEFAULT_PUBLIC_CONFIG.supabaseUrl;
  const key =
    envKey && String(envKey).trim().length > 10
      ? String(envKey).trim()
      : DEFAULT_PUBLIC_CONFIG.publishableKey;

  return {
    enabled: true,
    supabaseUrl: url,
    publishableKey: key,
    jwksUrl: `${url.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`,
    storageBucket: DEFAULT_PUBLIC_CONFIG.storageBucket,
  };
}

export async function getPublicSupabaseConfig(forceRefresh = false): Promise<PublicSupabaseConfig> {
  if (cachedPublicConfig && !forceRefresh) {
    return cachedPublicConfig;
  }
  const fallback = getFallbackConfig();
  try {
    const res = await fetch('/api/public/supabase-config', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      const url = String(data.supabaseUrl || '').trim();
      const key = String(data.publishableKey || '').trim();
      const validUrl = isValidSupabaseHttpsUrl(url) ? url : fallback.supabaseUrl;
      cachedPublicConfig = {
        enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
        supabaseUrl: validUrl,
        publishableKey: key || fallback.publishableKey,
        jwksUrl:
          String(data.jwksUrl || '').trim() ||
          `${validUrl.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`,
        storageBucket: String(data.storageBucket || 'aptfleet-media'),
      };
      return cachedPublicConfig;
    }
  } catch {
    // Non-fatal fallback to active configured constants
  }
  cachedPublicConfig = fallback;
  return cachedPublicConfig;
}

export function getSupabaseClientSync(): SupabaseClient | null {
  const cfg = cachedPublicConfig || getFallbackConfig();
  if (!cfg.enabled || !cfg.supabaseUrl || !cfg.publishableKey) {
    return null;
  }
  const sig = `${cfg.supabaseUrl}::${cfg.publishableKey}`;
  if (browserSupabaseClient && browserClientSignature === sig) {
    return browserSupabaseClient;
  }
  browserSupabaseClient = buildSupabaseClient(cfg.supabaseUrl, cfg.publishableKey);
  browserClientSignature = sig;
  return browserSupabaseClient;
}

export async function getBrowserSupabaseClient(forceRefresh = false): Promise<SupabaseClient | null> {
  const cfg = await getPublicSupabaseConfig(forceRefresh);
  if (!cfg || !cfg.enabled || !cfg.supabaseUrl || !cfg.publishableKey) {
    return null;
  }
  const sig = `${cfg.supabaseUrl}::${cfg.publishableKey}`;
  if (browserSupabaseClient && browserClientSignature === sig) {
    return browserSupabaseClient;
  }
  browserSupabaseClient = buildSupabaseClient(cfg.supabaseUrl, cfg.publishableKey);
  browserClientSignature = sig;
  return browserSupabaseClient;
}

export function resetBrowserSupabaseClient(): void {
  browserSupabaseClient = null;
  browserClientSignature = '';
  cachedPublicConfig = null;
}

export async function signInWithSupabasePassword(
  email: string,
  password: string
): Promise<{ session: Session | null; error?: string }> {
  const client = await getBrowserSupabaseClient();
  if (!client) {
    return { session: null, error: 'Supabase client is currently disabled or unavailable.' };
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    return { session: null, error: error.message };
  }
  return { session: data.session };
}

export async function signUpWithSupabasePassword(
  email: string,
  password: string,
  metadata?: Record<string, string>
): Promise<{ session: Session | null; needsEmailConfirmation: boolean; error?: string }> {
  const client = await getBrowserSupabaseClient();
  if (!client) {
    return {
      session: null,
      needsEmailConfirmation: false,
      error: 'Supabase client is currently disabled or unavailable.',
    };
  }
  const { data, error } = await client.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: metadata ? { data: metadata } : undefined,
  });
  if (error) {
    return { session: null, needsEmailConfirmation: false, error: error.message };
  }
  return {
    session: data.session,
    needsEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function signOutSupabaseClient(): Promise<void> {
  const client = browserSupabaseClient || getSupabaseClientSync();
  if (!client) return;
  try {
    await client.auth.signOut();
  } catch {
    // Non-fatal
  }
}

export async function exchangeSupabaseTokenForAppSession(
  accessToken: string,
  opts?: { syncProfileOnly?: boolean; referralCode?: string }
): Promise<{
  success: boolean;
  token?: string;
  user?: User;
  isNewUser?: boolean;
  error?: string;
}> {
  if (!accessToken || typeof accessToken !== 'string') {
    return { success: false, error: 'Missing Supabase access token.' };
  }
  try {
    const res = await fetch('/api/auth/supabase/session', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken,
        syncProfileOnly: Boolean(opts?.syncProfileOnly),
        ...(opts?.referralCode ? { referralCode: opts.referralCode } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: String(data?.error || 'Supabase session verification failed.'),
      };
    }
    return {
      success: true,
      token: typeof data.token === 'string' ? data.token : undefined,
      user: data.user as User | undefined,
      isNewUser: Boolean(data.isNewUser),
    };
  } catch {
    return { success: false, error: 'Network error synchronizing Supabase session.' };
  }
}

export async function syncAppUserProfile(bearerToken?: string | null): Promise<{
  status: number;
  user?: User;
  token?: string;
}> {
  try {
    const headers: Record<string, string> = {};
    if (bearerToken) {
      headers.Authorization = `Bearer ${bearerToken}`;
    }
    const res = await fetch('/api/auth/me', {
      credentials: 'include',
      cache: 'no-store',
      headers,
    });
    if (!res.ok) {
      return { status: res.status };
    }
    const data = await res.json().catch(() => null);
    return {
      status: res.status,
      user: data?.user as User | undefined,
      token: typeof data?.token === 'string' ? data.token : undefined,
    };
  } catch {
    return { status: 0 };
  }
}

export function subscribeSupabaseAuthSession(handlers: {
  onSessionActive: (session: Session, event: AuthChangeEvent) => void | Promise<void>;
  onSignedOut?: (event: AuthChangeEvent) => void | Promise<void>;
  onError?: (err: unknown) => void;
}): () => void {
  let disposed = false;
  let unsubscribeAuth: (() => void) | null = null;
  let lastHandledToken = '';

  const attach = async () => {
    try {
      const client = await getBrowserSupabaseClient();
      if (disposed || !client) return;

      const { data: initialData } = await client.auth.getSession();
      if (!disposed && initialData?.session?.access_token) {
        lastHandledToken = initialData.session.access_token;
        await handlers.onSessionActive(initialData.session, 'INITIAL_SESSION');
      }

      if (disposed) return;

      const { data: listener } = client.auth.onAuthStateChange((event, session) => {
        if (disposed) return;
        if (event === 'SIGNED_OUT') {
          lastHandledToken = '';
          void Promise.resolve(handlers.onSignedOut?.(event)).catch((err) => {
            handlers.onError?.(err);
          });
          return;
        }
        if (
          session?.access_token &&
          (event === 'SIGNED_IN' ||
            event === 'TOKEN_REFRESHED' ||
            event === 'USER_UPDATED' ||
            event === 'INITIAL_SESSION')
        ) {
          if (event === 'INITIAL_SESSION' && session.access_token === lastHandledToken) {
            return;
          }
          lastHandledToken = session.access_token;
          void Promise.resolve(handlers.onSessionActive(session, event)).catch((err) => {
            handlers.onError?.(err);
          });
        }
      });

      unsubscribeAuth = () => {
        try {
          listener.subscription.unsubscribe();
        } catch {
          // non-fatal
        }
      };
    } catch (err) {
      handlers.onError?.(err);
    }
  };

  void attach();

  return () => {
    disposed = true;
    unsubscribeAuth?.();
    unsubscribeAuth = null;
  };
}

export function broadcastAuthProfileSync(reason: AuthSyncBroadcastReason): void {
  if (typeof window === 'undefined') return;
  const payload: AuthSyncBroadcastMessage = {
    reason,
    ts: Date.now(),
    senderId: TAB_SENDER_ID,
  };
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // non-fatal
  }
  try {
    // Non-secret ping only (no tokens or user data) for browsers/tabs without BroadcastChannel
    window.localStorage.setItem(AUTH_SYNC_PING_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // non-fatal
  }
}

export function subscribeAuthProfileSync(
  onSyncEvent: (msg: AuthSyncBroadcastMessage) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  let channel: BroadcastChannel | null = null;
  let lastSeenTs = 0;

  const dispatchMessage = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') return;
    const msg = raw as Partial<AuthSyncBroadcastMessage>;
    if (!msg.reason || msg.senderId === TAB_SENDER_ID) return;
    const ts = Number(msg.ts || 0);
    if (ts && ts <= lastSeenTs) return;
    lastSeenTs = ts || Date.now();
    onSyncEvent({
      reason: msg.reason,
      ts: lastSeenTs,
      senderId: String(msg.senderId || ''),
    });
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => {
        dispatchMessage(event.data);
      };
    }
  } catch {
    // fallback handled by storage listener
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== AUTH_SYNC_PING_STORAGE_KEY || !event.newValue) return;
    try {
      dispatchMessage(JSON.parse(event.newValue));
    } catch {
      // ignore malformed storage event
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('storage', handleStorage);
    try {
      channel?.close();
    } catch {
      // non-fatal
    }
  };
}
