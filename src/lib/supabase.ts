import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let browserSupabaseClient: SupabaseClient | null = null;
let cachedPublicConfig: {
  enabled: boolean;
  supabaseUrl: string;
  publishableKey: string;
  jwksUrl: string;
  storageBucket: string;
} | null = null;

export async function getPublicSupabaseConfig() {
  if (cachedPublicConfig) return cachedPublicConfig;
  try {
    const res = await fetch('/api/public/supabase-config', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      cachedPublicConfig = {
        enabled: Boolean(data.enabled),
        supabaseUrl: String(data.supabaseUrl || ''),
        publishableKey: String(data.publishableKey || ''),
        jwksUrl: String(data.jwksUrl || ''),
        storageBucket: String(data.storageBucket || 'aptfleet-media'),
      };
      return cachedPublicConfig;
    }
  } catch {
    // Non-fatal fallback
  }
  return null;
}

export async function getBrowserSupabaseClient(): Promise<SupabaseClient | null> {
  if (browserSupabaseClient) return browserSupabaseClient;
  const cfg = await getPublicSupabaseConfig();
  if (!cfg || !cfg.enabled || !cfg.supabaseUrl || !cfg.publishableKey) {
    return null;
  }
  browserSupabaseClient = createClient(cfg.supabaseUrl, cfg.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return browserSupabaseClient;
}

export function resetBrowserSupabaseClient(): void {
  browserSupabaseClient = null;
  cachedPublicConfig = null;
}
