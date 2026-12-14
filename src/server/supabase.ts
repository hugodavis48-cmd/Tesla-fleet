import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseContext } from '@supabase/server';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { Request as ExpressRequest } from 'express';
import { sanitizePlainObject, stripControlChars } from './security.ts';

export interface SupabaseRuntimeConfig {
  enabled: boolean;
  supabaseUrl: string;
  publishableKey: string;
  jwksUrl: string;
  storageBucket: string;
  backupBucket: string;
  tablePrefix: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  storageBackupEnabled: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface SupabaseSyncLogEntry {
  id: string;
  timestamp: string;
  action:
    | 'connect_check'
    | 'full_sync'
    | 'patch_sync'
    | 'auth_sync'
    | 'storage_backup'
    | 'record_upsert'
    | 'record_delete'
    | 'config_update'
    | 'jwks_verify'
    | 'migration_check'
    | 'bucket_verify'
    | 'rls_validate';
  status: 'success' | 'warning' | 'error' | 'info';
  tableName?: string;
  recordsAffected: number;
  latencyMs: number;
  message: string;
}

export interface SupabaseStatusSnapshot {
  configured: boolean;
  connected: boolean;
  enabled: boolean;
  supabaseUrl: string;
  jwksUrl: string;
  publishableKeyPreview: string;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  secretKeySource: 'SUPABASE_SECRET_KEY' | 'SUPABASE_SERVICE_ROLE_KEY' | 'none';
  storageBucket: string;
  backupBucket: string;
  tablePrefix: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  storageBackupEnabled: boolean;
  mode: 'supabase' | 'local_json_fallback';
  lastConnectedAt: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  latencyMs: number | null;
  jwksReachable: boolean;
  storageBucketsStatus: {
    mediaBucketReady: boolean;
    backupBucketReady: boolean;
    mediaBucket: { name: string; exists: boolean };
    backupBucket: { name: string; exists: boolean };
  };
  readyTables: string[];
  missingTables: string[];
  tableCounts: Record<string, number>;
  allowedTables: string[];
  recentLogs: SupabaseSyncLogEntry[];
}

export const DEFAULT_SUPABASE_URL = 'https://bvzgmajasahgrytqaepi.supabase.co';
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF';
export const DEFAULT_SUPABASE_JWKS_URL =
  'https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json';

export const ALLOWED_SUPABASE_TABLES = [
  'aptfleet_site_state',
  'aptfleet_users',
  'aptfleet_sessions',
  'aptfleet_deposit_requests',
  'aptfleet_deposit_records',
  'aptfleet_transaction_audits',
  'aptfleet_investments',
  'aptfleet_investment_activities',
  'aptfleet_blog_posts',
  'aptfleet_won_prizes',
  'aptfleet_newsletter_subscribers',
  'aptfleet_ai_logs',
] as const;

export type AllowedSupabaseTable = (typeof ALLOWED_SUPABASE_TABLES)[number];
const ALLOWED_TABLES_SET = new Set<string>(ALLOWED_SUPABASE_TABLES);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SENSITIVE_SYNC_KEY_RE =
  /^(password|pass|smtpPassword|passwordHash|passwordSalt|secret|secretKey|apiKey|apiToken|turnstileSecretKey|privateKey|webhookSecret|botToken|accessToken|refreshToken|pin|signature)$/i;

function scrubSecretsForRemoteSync(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => scrubSecretsForRemoteSync(item));
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (UNSAFE_KEYS.has(k)) continue;
      if (SENSITIVE_SYNC_KEY_RE.test(k)) continue;
      out[k] = scrubSecretsForRemoteSync(v);
    }
    return out;
  }
  return input;
}

export function getTablePrimaryKey(tableName: string): string {
  if (tableName === 'aptfleet_site_state') return 'state_key';
  if (tableName === 'aptfleet_users') return 'email';
  if (tableName === 'aptfleet_sessions') return 'token';
  return 'id';
}

let runtimeConfig: SupabaseRuntimeConfig = {
  enabled: true,
  supabaseUrl: String(process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).trim(),
  publishableKey: String(
    process.env.SUPABASE_PUBLISHABLE_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY
  ).trim(),
  jwksUrl: String(process.env.SUPABASE_JWKS_URL || DEFAULT_SUPABASE_JWKS_URL).trim(),
  storageBucket: 'aptfleet-media',
  backupBucket: 'aptfleet-backups',
  tablePrefix: 'aptfleet_',
  autoSyncEnabled: true,
  syncIntervalMinutes: 5,
  storageBackupEnabled: true,
  updatedAt: new Date().toISOString(),
};

let adminClient: SupabaseClient | null = null;
let cachedClientKeySignature = '';
let cachedJwksUrl = '';
let remoteJwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let lastConnectedAt: string | null = null;
let lastSyncAt: string | null = null;
let lastError: string | null = null;
let lastLatencyMs: number | null = null;
let supabaseVerifiedConnected = false;

const syncLogs: SupabaseSyncLogEntry[] = [];
const MAX_SYNC_LOGS = 160;

export function appendSupabaseSyncLog(
  entry: Omit<SupabaseSyncLogEntry, 'id' | 'timestamp'>
): SupabaseSyncLogEntry {
  const full: SupabaseSyncLogEntry = {
    id: `sblog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  syncLogs.unshift(full);
  if (syncLogs.length > MAX_SYNC_LOGS) {
    syncLogs.length = MAX_SYNC_LOGS;
  }
  return full;
}

export function getSupabaseSyncLogs(limit = 60): SupabaseSyncLogEntry[] {
  return syncLogs.slice(0, Math.max(1, Math.min(MAX_SYNC_LOGS, limit)));
}

export function clearSupabaseSyncLogs(): void {
  syncLogs.length = 0;
  appendSupabaseSyncLog({
    action: 'config_update',
    status: 'info',
    recordsAffected: 0,
    latencyMs: 0,
    message: 'Supabase sync log buffer cleared by administrator.',
  });
}

export function isSafeRecordKey(key: string): boolean {
  return (
    typeof key === 'string' &&
    key.length > 0 &&
    key.length <= 128 &&
    !UNSAFE_KEYS.has(key) &&
    /^[a-zA-Z0-9_.-]+$/.test(key)
  );
}

export function isAllowedSupabaseTable(table: string): table is AllowedSupabaseTable {
  return ALLOWED_TABLES_SET.has(String(table || '').trim());
}

function getEffectiveSecretKey(): string {
  // Secret / service_role key is strictly read from server environment variables — never stored on disk or client
  return String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();
}

function getEffectiveSupabaseUrl(): string {
  return String(process.env.SUPABASE_URL || runtimeConfig.supabaseUrl || DEFAULT_SUPABASE_URL).trim();
}

function getEffectivePublishableKey(): string {
  return String(
    process.env.SUPABASE_PUBLISHABLE_KEY ||
      runtimeConfig.publishableKey ||
      DEFAULT_SUPABASE_PUBLISHABLE_KEY
  ).trim();
}

function getEffectiveJwksUrl(): string {
  const base = getEffectiveSupabaseUrl().replace(/\/+$/, '');
  return String(
    process.env.SUPABASE_JWKS_URL ||
      runtimeConfig.jwksUrl ||
      `${base}/auth/v1/.well-known/jwks.json`
  ).trim();
}

function isValidHttpsSupabaseUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function getSupabaseRuntimeConfig(): SupabaseRuntimeConfig {
  return {
    ...runtimeConfig,
    supabaseUrl: getEffectiveSupabaseUrl(),
    publishableKey: getEffectivePublishableKey(),
    jwksUrl: getEffectiveJwksUrl(),
  };
}

export function hydrateSupabaseRuntimeConfig(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Record<string, unknown>;
  const legacyHost = 'dbwnwxmeozbnqghknvae.supabase.co';
  const legacyPubKey = 'sb_publishable_Xrii2Bjl5XkbOUEIoBGN8A_hcAyIvAr';
  const rawUrl = typeof r.supabaseUrl === 'string' ? r.supabaseUrl.trim() : '';
  const rawPub = typeof r.publishableKey === 'string' ? r.publishableKey.trim() : '';
  const rawJwks = typeof r.jwksUrl === 'string' ? r.jwksUrl.trim() : '';

  runtimeConfig = {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : runtimeConfig.enabled,
    supabaseUrl:
      rawUrl && isValidHttpsSupabaseUrl(rawUrl) && !rawUrl.includes(legacyHost)
        ? rawUrl
        : DEFAULT_SUPABASE_URL,
    publishableKey:
      rawPub && rawPub.length <= 300 && rawPub !== legacyPubKey
        ? rawPub
        : DEFAULT_SUPABASE_PUBLISHABLE_KEY,
    jwksUrl:
      rawJwks && rawJwks.startsWith('https://') && !rawJwks.includes(legacyHost)
        ? rawJwks
        : DEFAULT_SUPABASE_JWKS_URL,
    storageBucket:
      typeof r.storageBucket === 'string' && /^[a-z0-9_-]{2,64}$/.test(r.storageBucket.trim())
        ? r.storageBucket.trim()
        : runtimeConfig.storageBucket,
    backupBucket:
      typeof r.backupBucket === 'string' && /^[a-z0-9_-]{2,64}$/.test(r.backupBucket.trim())
        ? r.backupBucket.trim()
        : runtimeConfig.backupBucket,
    tablePrefix:
      typeof r.tablePrefix === 'string' && /^[a-z0-9_]{2,24}$/.test(r.tablePrefix.trim())
        ? r.tablePrefix.trim()
        : runtimeConfig.tablePrefix,
    autoSyncEnabled:
      typeof r.autoSyncEnabled === 'boolean' ? r.autoSyncEnabled : runtimeConfig.autoSyncEnabled,
    syncIntervalMinutes:
      typeof r.syncIntervalMinutes === 'number' && Number.isFinite(r.syncIntervalMinutes)
        ? Math.max(1, Math.min(1440, Math.round(r.syncIntervalMinutes)))
        : runtimeConfig.syncIntervalMinutes,
    storageBackupEnabled:
      typeof r.storageBackupEnabled === 'boolean'
        ? r.storageBackupEnabled
        : runtimeConfig.storageBackupEnabled,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : runtimeConfig.updatedAt,
    updatedBy: typeof r.updatedBy === 'string' ? r.updatedBy : runtimeConfig.updatedBy,
  };
}

export function updateSupabaseRuntimeConfig(
  patch: Partial<SupabaseRuntimeConfig>,
  updatedBy = 'admin'
): SupabaseRuntimeConfig {
  const nextUrl =
    typeof patch.supabaseUrl === 'string' && isValidHttpsSupabaseUrl(patch.supabaseUrl.trim())
      ? patch.supabaseUrl.trim()
      : runtimeConfig.supabaseUrl;
  const nextJwks =
    typeof patch.jwksUrl === 'string' && isValidHttpsSupabaseUrl(patch.jwksUrl.trim())
      ? patch.jwksUrl.trim()
      : `${nextUrl.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`;

  runtimeConfig = {
    ...runtimeConfig,
    ...(typeof patch.enabled === 'boolean' ? { enabled: patch.enabled } : {}),
    supabaseUrl: nextUrl,
    jwksUrl: nextJwks,
    ...(typeof patch.publishableKey === 'string'
      ? { publishableKey: stripControlChars(patch.publishableKey, 300) }
      : {}),
    ...(typeof patch.storageBucket === 'string' &&
    /^[a-z0-9_-]{2,64}$/.test(patch.storageBucket.trim())
      ? { storageBucket: patch.storageBucket.trim() }
      : {}),
    ...(typeof patch.backupBucket === 'string' &&
    /^[a-z0-9_-]{2,64}$/.test(patch.backupBucket.trim())
      ? { backupBucket: patch.backupBucket.trim() }
      : {}),
    ...(typeof patch.autoSyncEnabled === 'boolean'
      ? { autoSyncEnabled: patch.autoSyncEnabled }
      : {}),
    ...(typeof patch.syncIntervalMinutes === 'number' &&
    Number.isFinite(patch.syncIntervalMinutes)
      ? {
          syncIntervalMinutes: Math.max(
            1,
            Math.min(1440, Math.round(patch.syncIntervalMinutes))
          ),
        }
      : {}),
    ...(typeof patch.storageBackupEnabled === 'boolean'
      ? { storageBackupEnabled: patch.storageBackupEnabled }
      : {}),
    updatedAt: new Date().toISOString(),
    updatedBy: stripControlChars(updatedBy, 120),
  };

  adminClient = null;
  cachedClientKeySignature = '';
  supabaseVerifiedConnected = false;

  appendSupabaseSyncLog({
    action: 'config_update',
    status: 'info',
    recordsAffected: 1,
    latencyMs: 0,
    message: `Supabase configuration updated by ${runtimeConfig.updatedBy} (enabled=${runtimeConfig.enabled}, autoSync=${runtimeConfig.autoSyncEnabled}).`,
  });

  return getSupabaseRuntimeConfig();
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!runtimeConfig.enabled) return null;
  const url = getEffectiveSupabaseUrl();
  const secretKey = getEffectiveSecretKey();
  if (!url || !secretKey || !isValidHttpsSupabaseUrl(url)) {
    return null;
  }
  const sig = `${url}::${secretKey.slice(0, 8)}::${secretKey.length}`;
  if (adminClient && cachedClientKeySignature === sig) {
    return adminClient;
  }
  adminClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedClientKeySignature = sig;
  return adminClient;
}

export function isSupabaseConnected(): boolean {
  return Boolean(runtimeConfig.enabled && getEffectiveSecretKey() && supabaseVerifiedConnected);
}

export function getPublicSupabaseClientConfig() {
  const pubKey = getEffectivePublishableKey();
  return {
    enabled: runtimeConfig.enabled,
    supabaseUrl: getEffectiveSupabaseUrl(),
    publishableKey: pubKey,
    jwksUrl: getEffectiveJwksUrl(),
    storageBucket: runtimeConfig.storageBucket,
  };
}

export async function verifySupabaseJwtToken(token: string): Promise<{
  valid: boolean;
  payload?: JWTPayload;
  error?: string;
}> {
  try {
    const jwksUrl = getEffectiveJwksUrl();
    if (!jwksUrl || !isValidHttpsSupabaseUrl(jwksUrl)) {
      return { valid: false, error: 'Invalid SUPABASE_JWKS_URL.' };
    }
    if (!remoteJwks || cachedJwksUrl !== jwksUrl) {
      remoteJwks = createRemoteJWKSet(new URL(jwksUrl));
      cachedJwksUrl = jwksUrl;
    }
    const { payload } = await jwtVerify(token, remoteJwks, {
      issuer: `${getEffectiveSupabaseUrl().replace(/\/+$/, '')}/auth/v1`,
    });
    appendSupabaseSyncLog({
      action: 'jwks_verify',
      status: 'success',
      recordsAffected: 1,
      latencyMs: 0,
      message: `Verified Supabase JWT via JWKS for sub=${String(payload.sub || 'unknown')}.`,
    });
    return { valid: true, payload };
  } catch (err: unknown) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'JWT verification failed',
    };
  }
}

export async function verifySupabaseServerRequest(req: ExpressRequest) {
  const url = getEffectiveSupabaseUrl();
  const pubKey = getEffectivePublishableKey();
  const secretKey = getEffectiveSecretKey();
  if (!url || (!pubKey && !secretKey)) {
    return { ok: false as const, error: 'Supabase URL/keys are not configured.' };
  }
  const protocol = req.protocol || 'https';
  const host = req.get('host') || 'aptfleet.store';
  const fullUrl = `${protocol}://${host}${req.originalUrl}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers.set(k, v);
  }
  const webReq = new Request(fullUrl, { method: req.method, headers });
  const result = await createSupabaseContext(webReq, {
    auth: ['user', 'none'],
    env: {
      url,
      ...(pubKey ? { publishableKeys: { default: pubKey } } : {}),
      ...(secretKey ? { secretKeys: { default: secretKey } } : {}),
    },
  });
  if (result.error) {
    return { ok: false as const, error: result.error.message };
  }
  return { ok: true as const, context: result.data };
}

let lastJwksReachable = false;
let lastBucketsStatus = { mediaBucketReady: false, backupBucketReady: false };

async function checkJwksEndpointReachable(): Promise<boolean> {
  const jwksUrl = getEffectiveJwksUrl();
  if (!jwksUrl || !isValidHttpsSupabaseUrl(jwksUrl)) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(jwksUrl, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return false;
    const json = (await res.json().catch(() => null)) as any;
    return Boolean(json && Array.isArray(json.keys));
  } catch {
    return false;
  }
}

export async function checkSupabaseConnection(): Promise<{
  connected: boolean;
  latencyMs: number;
  jwksReachable: boolean;
  storageBucketsStatus: { mediaBucketReady: boolean; backupBucketReady: boolean };
  tableCounts: Record<string, number>;
  error: string | null;
}> {
  const started = Date.now();
  const jwksReachable = await checkJwksEndpointReachable();
  lastJwksReachable = jwksReachable;

  const client = getSupabaseAdminClient();
  if (!client) {
    supabaseVerifiedConnected = false;
    lastLatencyMs = Date.now() - started;
    lastBucketsStatus = { mediaBucketReady: false, backupBucketReady: false };
    lastError = !runtimeConfig.enabled
      ? 'Supabase sync toggled OFF by administrator.'
      : 'SUPABASE_SECRET_KEY is not set in server environment Secrets — running in local JSON fallback mode.';
    return {
      connected: false,
      latencyMs: lastLatencyMs,
      jwksReachable,
      storageBucketsStatus: lastBucketsStatus,
      tableCounts: {},
      error: lastError,
    };
  }

  try {
    const tableCounts: Record<string, number> = {};
    const { count, error } = await client
      .from('aptfleet_site_state')
      .select('state_key', { count: 'exact', head: true });

    const latencyMs = Date.now() - started;
    lastLatencyMs = latencyMs;

    // Inspect Storage buckets (aptfleet-media & aptfleet-backups)
    try {
      const { data: buckets } = await client.storage.listBuckets();
      if (Array.isArray(buckets)) {
        const names = new Set(buckets.map((b) => String(b.name || b.id || '').trim()));
        lastBucketsStatus = {
          mediaBucketReady: names.has(runtimeConfig.storageBucket || 'aptfleet-media'),
          backupBucketReady: names.has(runtimeConfig.backupBucket || 'aptfleet-backups'),
        };
      }
    } catch {
      // non-fatal bucket check
    }

    if (error) {
      // Connection reached Supabase REST API even if schema tables are not provisioned yet
      const isMissingTable =
        error.code === '42P01' ||
        /relation .* does not exist/i.test(error.message) ||
        /Could not find the table/i.test(error.message);
      if (isMissingTable) {
        supabaseVerifiedConnected = true;
        lastConnectedAt = new Date().toISOString();
        lastError =
          'Connected to Supabase project, but aptfleet_* tables are not created yet. Run the generated SQL schema in Supabase SQL Editor.';
        appendSupabaseSyncLog({
          action: 'connect_check',
          status: 'warning',
          recordsAffected: 0,
          latencyMs,
          message: lastError,
        });
        return {
          connected: true,
          latencyMs,
          jwksReachable,
          storageBucketsStatus: lastBucketsStatus,
          tableCounts,
          error: lastError,
        };
      }

      supabaseVerifiedConnected = false;
      lastError = error.message;
      appendSupabaseSyncLog({
        action: 'connect_check',
        status: 'error',
        recordsAffected: 0,
        latencyMs,
        message: `Supabase health check error: ${error.message}`,
      });
      return {
        connected: false,
        latencyMs,
        jwksReachable,
        storageBucketsStatus: lastBucketsStatus,
        tableCounts,
        error: error.message,
      };
    }

    tableCounts.aptfleet_site_state = Number(count || 0);
    await Promise.all(
      ALLOWED_SUPABASE_TABLES.filter((t) => t !== 'aptfleet_site_state').map(async (tableName) => {
        try {
          const res = await client.from(tableName).select('*', { count: 'exact', head: true });
          if (!res.error) {
            tableCounts[tableName] = Number(res.count || 0);
          }
        } catch {
          // skip individual uncreated table
        }
      })
    );

    supabaseVerifiedConnected = true;
    lastConnectedAt = new Date().toISOString();
    lastError = null;
    appendSupabaseSyncLog({
      action: 'connect_check',
      status: 'success',
      recordsAffected: Object.values(tableCounts).reduce((a, b) => a + b, 0),
      latencyMs,
      message: `Verified Supabase connection (${latencyMs}ms) across ${Object.keys(tableCounts).length} table(s).`,
    });
    return {
      connected: true,
      latencyMs,
      jwksReachable,
      storageBucketsStatus: lastBucketsStatus,
      tableCounts,
      error: null,
    };
  } catch (err: unknown) {
    const latencyMs = Date.now() - started;
    lastLatencyMs = latencyMs;
    supabaseVerifiedConnected = false;
    lastError = err instanceof Error ? err.message : 'Unable to reach Supabase endpoint';
    appendSupabaseSyncLog({
      action: 'connect_check',
      status: 'error',
      recordsAffected: 0,
      latencyMs,
      message: lastError,
    });
    return {
      connected: false,
      latencyMs,
      jwksReachable,
      storageBucketsStatus: lastBucketsStatus,
      tableCounts: {},
      error: lastError,
    };
  }
}

export async function getSupabaseStatus(
  localCountsFallback: Record<string, number> = {}
): Promise<SupabaseStatusSnapshot> {
  const pubKey = getEffectivePublishableKey();
  const hasSecretKey = Boolean(getEffectiveSecretKey());
  const secretKeySource: 'SUPABASE_SECRET_KEY' | 'SUPABASE_SERVICE_ROLE_KEY' | 'none' = process.env
    .SUPABASE_SECRET_KEY
    ? 'SUPABASE_SECRET_KEY'
    : process.env.SUPABASE_SERVICE_ROLE_KEY
      ? 'SUPABASE_SERVICE_ROLE_KEY'
      : 'none';
  const check = await checkSupabaseConnection();
  const mergedCounts =
    Object.keys(check.tableCounts).length > 0 ? check.tableCounts : localCountsFallback;
  const readyTables = check.connected
    ? ALLOWED_SUPABASE_TABLES.filter((t) => typeof check.tableCounts[t] === 'number')
    : [];
  const missingTables = ALLOWED_SUPABASE_TABLES.filter((t) => !readyTables.includes(t));
  const mediaName = runtimeConfig.storageBucket || 'aptfleet-media';
  const backupName = runtimeConfig.backupBucket || 'aptfleet-backups';
  const mediaReady = Boolean(check.storageBucketsStatus?.mediaBucketReady);
  const backupReady = Boolean(check.storageBucketsStatus?.backupBucketReady);

  return {
    configured: Boolean(getEffectiveSupabaseUrl() && hasSecretKey),
    connected: check.connected,
    enabled: runtimeConfig.enabled,
    supabaseUrl: getEffectiveSupabaseUrl(),
    jwksUrl: getEffectiveJwksUrl(),
    publishableKeyPreview: pubKey
      ? `${pubKey.slice(0, 18)}...${pubKey.slice(-6)}`
      : 'Not set (optional client key)',
    hasPublishableKey: Boolean(pubKey),
    hasSecretKey,
    secretKeySource,
    storageBucket: mediaName,
    backupBucket: backupName,
    tablePrefix: runtimeConfig.tablePrefix,
    autoSyncEnabled: runtimeConfig.autoSyncEnabled,
    syncIntervalMinutes: runtimeConfig.syncIntervalMinutes,
    storageBackupEnabled: runtimeConfig.storageBackupEnabled,
    mode: check.connected ? 'supabase' : 'local_json_fallback',
    lastConnectedAt,
    lastSyncAt,
    lastError: check.error,
    latencyMs: check.latencyMs,
    jwksReachable: check.jwksReachable ?? lastJwksReachable,
    storageBucketsStatus: {
      mediaBucketReady: mediaReady,
      backupBucketReady: backupReady,
      mediaBucket: { name: mediaName, exists: mediaReady },
      backupBucket: { name: backupName, exists: backupReady },
    },
    readyTables,
    missingTables,
    tableCounts: mergedCounts,
    allowedTables: [...ALLOWED_SUPABASE_TABLES],
    recentLogs: getSupabaseSyncLogs(60),
  };
}

export async function loadFullStateFromSupabase(): Promise<Record<string, any> | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;
  const started = Date.now();
  try {
    const { data, error } = await client
      .from('aptfleet_site_state')
      .select('state_key, payload_json')
      .limit(250);

    if (error || !Array.isArray(data) || data.length === 0) {
      return null;
    }

    const assembled: Record<string, any> = {};
    for (const row of data) {
      const k = String(row.state_key || '');
      if (isSafeRecordKey(k) && row.payload_json !== undefined) {
        assembled[k] = row.payload_json;
      }
    }

    supabaseVerifiedConnected = true;
    lastConnectedAt = new Date().toISOString();
    appendSupabaseSyncLog({
      action: 'full_sync',
      status: 'success',
      tableName: 'aptfleet_site_state',
      recordsAffected: data.length,
      latencyMs: Date.now() - started,
      message: `Hydrated ${data.length} state key(s) from Supabase.`,
    });
    return assembled;
  } catch (err: unknown) {
    lastError = err instanceof Error ? err.message : 'Supabase load failed';
    return null;
  }
}

export async function syncFullSnapshotToSupabaseNow(
  snapshot: Record<string, any>
): Promise<{ synced: boolean; backupPath?: string; error?: string }> {
  const client = getSupabaseAdminClient();
  const started = Date.now();
  if (!client) {
    appendSupabaseSyncLog({
      action: 'full_sync',
      status: 'warning',
      recordsAffected: 0,
      latencyMs: 0,
      message: 'Skipped remote Supabase sync (SUPABASE_SECRET_KEY missing or disabled); local JSON state saved.',
    });
    return {
      synced: false,
      error: !runtimeConfig.enabled
        ? 'Supabase integration is toggled OFF.'
        : 'SUPABASE_SECRET_KEY is not configured in server environment Secrets.',
    };
  }

  try {
    const rows: Array<{ state_key: string; payload_json: unknown; updated_at: string }> = [];
    const nowIso = new Date().toISOString();
    for (const [k, v] of Object.entries(snapshot || {})) {
      if (!isSafeRecordKey(k) || v === undefined) continue;
      rows.push({
        state_key: k,
        payload_json: scrubSecretsForRemoteSync(sanitizePlainObject(v)),
        updated_at: nowIso,
      });
    }

    const { error } = await client
      .from('aptfleet_site_state')
      .upsert(rows, { onConflict: 'state_key' });

    if (error) {
      lastError = error.message;
      appendSupabaseSyncLog({
        action: 'full_sync',
        status: 'error',
        tableName: 'aptfleet_site_state',
        recordsAffected: 0,
        latencyMs: Date.now() - started,
        message: `Supabase upsert failed: ${error.message}`,
      });
      return { synced: false, error: error.message };
    }

    let backupPath: string | undefined;
    if (runtimeConfig.storageBackupEnabled) {
      const backupRes = await backupSnapshotToSupabaseStorage(snapshot);
      if (backupRes.uploaded) {
        backupPath = backupRes.path;
      }
    }

    lastSyncAt = nowIso;
    lastConnectedAt = nowIso;
    lastError = null;
    supabaseVerifiedConnected = true;

    appendSupabaseSyncLog({
      action: 'full_sync',
      status: 'success',
      tableName: 'aptfleet_site_state',
      recordsAffected: rows.length,
      latencyMs: Date.now() - started,
      message: `Synchronized ${rows.length} platform section(s) to Supabase${backupPath ? ` + backup (${backupPath})` : ''}.`,
    });

    return { synced: true, backupPath };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Supabase sync error';
    lastError = msg;
    appendSupabaseSyncLog({
      action: 'full_sync',
      status: 'error',
      recordsAffected: 0,
      latencyMs: Date.now() - started,
      message: msg,
    });
    return { synced: false, error: msg };
  }
}

export function syncStatePatchToSupabase(patch: Record<string, unknown>): void {
  if (!runtimeConfig.enabled || !runtimeConfig.autoSyncEnabled) return;
  const client = getSupabaseAdminClient();
  if (!client) return;

  const nowIso = new Date().toISOString();
  const rows: Array<{ state_key: string; payload_json: unknown; updated_at: string }> = [];
  for (const [k, v] of Object.entries(patch || {})) {
    if (!isSafeRecordKey(k) || v === undefined) continue;
    rows.push({
      state_key: k,
      payload_json: scrubSecretsForRemoteSync(sanitizePlainObject(v)),
      updated_at: nowIso,
    });
  }
  if (rows.length === 0) return;

  const started = Date.now();
  void (async () => {
    try {
      const { error } = await client
        .from('aptfleet_site_state')
        .upsert(rows, { onConflict: 'state_key' });
      if (error) {
        appendSupabaseSyncLog({
          action: 'patch_sync',
          status: 'warning',
          tableName: 'aptfleet_site_state',
          recordsAffected: 0,
          latencyMs: Date.now() - started,
          message: `Background patch sync skipped (${error.message}).`,
        });
      } else {
        lastSyncAt = new Date().toISOString();
        supabaseVerifiedConnected = true;
        appendSupabaseSyncLog({
          action: 'patch_sync',
          status: 'success',
          tableName: 'aptfleet_site_state',
          recordsAffected: rows.length,
          latencyMs: Date.now() - started,
          message: `Auto-synced ${rows.length} updated key(s): ${rows.map((r) => r.state_key).join(', ')}.`,
        });
      }
    } catch {
      // non-fatal background sync
    }
  })();
}

export async function exportAllSupabaseTables(): Promise<Record<string, any[]> | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;
  const result: Record<string, any[]> = {};
  let anySuccess = false;
  await Promise.all(
    ALLOWED_SUPABASE_TABLES.map(async (tableName) => {
      try {
        const { data, error } = await client.from(tableName).select('*').limit(1000);
        if (!error && Array.isArray(data)) {
          result[tableName] = data;
          anySuccess = true;
        }
      } catch {
        // ignore missing table
      }
    })
  );
  return anySuccess ? result : null;
}

export async function listSupabaseTableRecords(
  tableName: string,
  limitCount = 100
): Promise<{ source: 'supabase' | 'local'; rows: any[]; error?: string }> {
  if (!isAllowedSupabaseTable(tableName)) {
    return { source: 'local', rows: [], error: 'Invalid or disallowed table name.' };
  }
  const client = getSupabaseAdminClient();
  if (!client) {
    return { source: 'local', rows: [] };
  }
  const safeLimit = Math.max(1, Math.min(500, Number(limitCount) || 100));
  const started = Date.now();
  const { data, error } = await client.from(tableName).select('*').limit(safeLimit);
  if (error) {
    appendSupabaseSyncLog({
      action: 'connect_check',
      status: 'warning',
      tableName,
      recordsAffected: 0,
      latencyMs: Date.now() - started,
      message: `Table read fallback for ${tableName}: ${error.message}`,
    });
    return { source: 'local', rows: [], error: error.message };
  }
  return { source: 'supabase', rows: Array.isArray(data) ? data : [] };
}

export async function upsertSupabaseTableRecord(
  tableName: string,
  record: Record<string, unknown>
): Promise<{ synced: boolean; data?: any; error?: string }> {
  if (!isAllowedSupabaseTable(tableName)) {
    return { synced: false, error: 'Table name is not in the allowlist.' };
  }
  const client = getSupabaseAdminClient();
  if (!client) {
    return { synced: false, error: 'Supabase client unavailable (check SUPABASE_SECRET_KEY).' };
  }
  const started = Date.now();
  const cleanRecord = scrubSecretsForRemoteSync(sanitizePlainObject(record)) as Record<string, unknown>;
  const conflictCol = getTablePrimaryKey(tableName);
  const { data, error } = await client
    .from(tableName)
    .upsert(cleanRecord, { onConflict: conflictCol })
    .select()
    .maybeSingle();
  if (error) {
    appendSupabaseSyncLog({
      action: 'record_upsert',
      status: 'error',
      tableName,
      recordsAffected: 0,
      latencyMs: Date.now() - started,
      message: `Upsert failed in ${tableName}: ${error.message}`,
    });
    return { synced: false, error: error.message };
  }
  appendSupabaseSyncLog({
    action: 'record_upsert',
    status: 'success',
    tableName,
    recordsAffected: 1,
    latencyMs: Date.now() - started,
    message: `Upserted record in ${tableName}.`,
  });
  return { synced: true, data };
}

export async function deleteSupabaseTableRecord(
  tableName: string,
  idColumn: string,
  idValue: string
): Promise<{ synced: boolean; error?: string }> {
  if (!isAllowedSupabaseTable(tableName)) {
    return { synced: false, error: 'Table name is not in the allowlist.' };
  }
  if (!/^[a-z0-9_]{1,48}$/.test(idColumn)) {
    return { synced: false, error: 'Invalid primary key column identifier.' };
  }
  const client = getSupabaseAdminClient();
  if (!client) {
    return { synced: false, error: 'Supabase client unavailable (check SUPABASE_SECRET_KEY).' };
  }
  const started = Date.now();
  const { error } = await client.from(tableName).delete().eq(idColumn, idValue);
  if (error) {
    appendSupabaseSyncLog({
      action: 'record_delete',
      status: 'error',
      tableName,
      recordsAffected: 0,
      latencyMs: Date.now() - started,
      message: `Delete failed in ${tableName}: ${error.message}`,
    });
    return { synced: false, error: error.message };
  }
  appendSupabaseSyncLog({
    action: 'record_delete',
    status: 'success',
    tableName,
    recordsAffected: 1,
    latencyMs: Date.now() - started,
    message: `Deleted record (${idColumn}=${idValue}) from ${tableName}.`,
  });
  return { synced: true };
}

export async function backupSnapshotToSupabaseStorage(
  snapshot: Record<string, unknown>
): Promise<{ uploaded: boolean; path?: string; error?: string }> {
  const client = getSupabaseAdminClient();
  if (!client) {
    return { uploaded: false, error: 'Supabase secret key not configured.' };
  }
  const started = Date.now();
  const bucket = runtimeConfig.backupBucket || 'aptfleet-backups';
  const filePath = `snapshots/aptfleet-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  try {
    // Ensure bucket exists (idempotent)
    await client.storage.createBucket(bucket, { public: false }).catch(() => {});
    const cleanSnapshot = scrubSecretsForRemoteSync(sanitizePlainObject(snapshot));
    const body = Buffer.from(JSON.stringify(cleanSnapshot, null, 2), 'utf-8');
    const { error } = await client.storage.from(bucket).upload(filePath, body, {
      contentType: 'application/json',
      upsert: true,
    });
    if (error) {
      appendSupabaseSyncLog({
        action: 'storage_backup',
        status: 'warning',
        recordsAffected: 0,
        latencyMs: Date.now() - started,
        message: `Supabase Storage backup warning: ${error.message}`,
      });
      return { uploaded: false, error: error.message };
    }
    appendSupabaseSyncLog({
      action: 'storage_backup',
      status: 'success',
      recordsAffected: 1,
      latencyMs: Date.now() - started,
      message: `Saved snapshot backup to Supabase Storage (${bucket}/${filePath}).`,
    });
    return { uploaded: true, path: `${bucket}/${filePath}` };
  } catch (err: unknown) {
    return {
      uploaded: false,
      error: err instanceof Error ? err.message : 'Storage backup failed',
    };
  }
}

export async function listSupabaseStorageBackups(): Promise<
  Array<{ name: string; createdAt?: string; sizeBytes?: number }>
> {
  const client = getSupabaseAdminClient();
  if (!client) return [];
  const bucket = runtimeConfig.backupBucket || 'aptfleet-backups';
  try {
    const { data, error } = await client.storage.from(bucket).list('snapshots', {
      limit: 25,
      sortBy: { column: 'created_at', order: 'desc' },
    });
    if (error || !Array.isArray(data)) return [];
    return data.map((f) => ({
      name: f.name,
      createdAt: (f.created_at || f.updated_at || undefined) as string | undefined,
      sizeBytes: Number((f.metadata as any)?.size || 0),
    }));
  } catch {
    return [];
  }
}

export async function uploadMediaToSupabaseStorage(params: {
  filename: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ uploaded: boolean; publicUrl?: string; storagePath?: string; error?: string }> {
  const client = getSupabaseAdminClient();
  if (!client) {
    return { uploaded: false, error: 'Supabase secret key not configured.' };
  }
  const bucket = runtimeConfig.storageBucket || 'aptfleet-media';
  const cleanName = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `media/${Date.now()}_${cleanName}`;
  try {
    await client.storage.createBucket(bucket, { public: true }).catch(() => {});
    const { error } = await client.storage.from(bucket).upload(storagePath, params.buffer, {
      contentType: params.contentType,
      upsert: false,
    });
    if (error) {
      return { uploaded: false, error: error.message };
    }
    const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
    return {
      uploaded: true,
      publicUrl: data.publicUrl,
      storagePath: `${bucket}/${storagePath}`,
    };
  } catch (err: unknown) {
    return {
      uploaded: false,
      error: err instanceof Error ? err.message : 'Supabase Storage upload failed',
    };
  }
}

export async function syncOrHydrateAuthWithSupabase(opts: {
  usersMap: Map<string, any>;
  sessionsMap: Map<string, any>;
}): Promise<{ source: 'supabase' | 'local'; userCount: number; sessionCount: number }> {
  const client = getSupabaseAdminClient();
  if (!client) {
    return {
      source: 'local',
      userCount: opts.usersMap.size,
      sessionCount: opts.sessionsMap.size,
    };
  }
  const started = Date.now();
  try {
    const { data: remoteUsers, error: userErr } = await client
      .from('aptfleet_users')
      .select('email, payload_json')
      .limit(1000);

    if (!userErr && Array.isArray(remoteUsers) && remoteUsers.length > 0) {
      for (const row of remoteUsers) {
        const emailKey = String(row.email || '').trim().toLowerCase();
        if (emailKey && row.payload_json && typeof row.payload_json === 'object') {
          opts.usersMap.set(emailKey, row.payload_json);
        }
      }
      const { data: remoteSessions } = await client
        .from('aptfleet_sessions')
        .select('token, payload_json')
        .limit(2000);
      if (Array.isArray(remoteSessions)) {
        for (const sRow of remoteSessions) {
          const tok = String(sRow.token || '').trim();
          if (tok && sRow.payload_json && typeof sRow.payload_json === 'object') {
            opts.sessionsMap.set(tok, sRow.payload_json);
          }
        }
      }
      appendSupabaseSyncLog({
        action: 'auth_sync',
        status: 'success',
        tableName: 'aptfleet_users',
        recordsAffected: remoteUsers.length,
        latencyMs: Date.now() - started,
        message: `Hydrated ${remoteUsers.length} user(s) from Supabase.`,
      });
      return {
        source: 'supabase',
        userCount: opts.usersMap.size,
        sessionCount: opts.sessionsMap.size,
      };
    }

    // Seed local users into Supabase if table exists and is empty
    if (!userErr && opts.usersMap.size > 0) {
      const userRows = Array.from(opts.usersMap.entries()).map(([email, u]) => ({
        id: String(u.id || email),
        email,
        role: String(u.role || 'customer'),
        payload_json: sanitizePlainObject(u),
        updated_at: new Date().toISOString(),
      }));
      await client.from('aptfleet_users').upsert(userRows, { onConflict: 'email' });
      appendSupabaseSyncLog({
        action: 'auth_sync',
        status: 'success',
        tableName: 'aptfleet_users',
        recordsAffected: userRows.length,
        latencyMs: Date.now() - started,
        message: `Seeded ${userRows.length} local user account(s) into Supabase.`,
      });
    }
  } catch {
    // Graceful local fallback
  }
  return {
    source: 'local',
    userCount: opts.usersMap.size,
    sessionCount: opts.sessionsMap.size,
  };
}

export async function upsertUserInSupabase(user: any): Promise<void> {
  if (!runtimeConfig.enabled || !runtimeConfig.autoSyncEnabled) return;
  const client = getSupabaseAdminClient();
  if (!client || !user?.email) return;
  try {
    await client.from('aptfleet_users').upsert(
      {
        id: String(user.id || user.email),
        email: String(user.email).trim().toLowerCase(),
        role: String(user.role || 'customer'),
        payload_json: sanitizePlainObject(user),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' }
    );
  } catch {
    // non-fatal
  }
}

export async function fetchUserRowFromSupabase(email: string): Promise<{
  id?: string;
  email?: string;
  role?: string;
  payload_json?: Record<string, any>;
  updated_at?: string;
} | null> {
  if (!runtimeConfig.enabled) return null;
  const client = getSupabaseAdminClient();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!client || !cleanEmail) return null;
  try {
    const { data, error } = await client
      .from('aptfleet_users')
      .select('id, email, role, payload_json, updated_at')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (error || !data) return null;
    return data as {
      id?: string;
      email?: string;
      role?: string;
      payload_json?: Record<string, any>;
      updated_at?: string;
    };
  } catch {
    return null;
  }
}

export async function deleteUserInSupabase(email: string): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client || !email) return;
  try {
    await client
      .from('aptfleet_users')
      .delete()
      .eq('email', String(email).trim().toLowerCase());
  } catch {
    // non-fatal
  }
}

export async function upsertSessionInSupabase(session: any): Promise<void> {
  if (!runtimeConfig.enabled || !runtimeConfig.autoSyncEnabled) return;
  const client = getSupabaseAdminClient();
  if (!client || !session?.token) return;
  try {
    await client.from('aptfleet_sessions').upsert(
      {
        id: String(session.id),
        token: String(session.token),
        user_id: String(session.userId || ''),
        status: String(session.status || 'active'),
        payload_json: sanitizePlainObject(session),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'token' }
    );
  } catch {
    // non-fatal
  }
}

export async function revokeUserSessionsInSupabase(
  userId: string,
  exceptSessionId?: string
): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client || !userId) return;
  try {
    let q = client
      .from('aptfleet_sessions')
      .update({ status: 'revoked', updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (exceptSessionId) {
      q = q.neq('id', exceptSessionId);
    }
    await q;
  } catch {
    // non-fatal
  }
}

export interface SupabaseTableMigrationCheck {
  tableName: AllowedSupabaseTable;
  primaryKey: string;
  exists: boolean;
  rowCount: number;
  status: 'migrated' | 'missing' | 'unconfigured';
  detail: string;
}

export interface SupabaseMigrationStatusReport {
  checkedAt: string;
  connected: boolean;
  hasSecretKey: boolean;
  totalTables: number;
  migratedCount: number;
  missingCount: number;
  allMigrated: boolean;
  tables: SupabaseTableMigrationCheck[];
  summary: string;
}

export interface SupabaseBucketVerificationReport {
  checkedAt: string;
  connected: boolean;
  hasSecretKey: boolean;
  mediaBucket: {
    name: string;
    exists: boolean;
    public: boolean | null;
    reachable: boolean;
    sampleObjectCount: number;
    createdNow: boolean;
    error: string | null;
  };
  backupBucket: {
    name: string;
    exists: boolean;
    public: boolean | null;
    reachable: boolean;
    createdNow: boolean;
    error: string | null;
  };
  allReady: boolean;
  summary: string;
}

export interface SupabaseTableRlsCheck {
  tableName: AllowedSupabaseTable;
  tableExists: boolean;
  adminRowCount: number | null;
  anonRowCount: number | null;
  anonErrorCode: string | null;
  status: 'rls_protected' | 'rls_empty_verified_anon_zero' | 'exposed_public_read' | 'table_missing' | 'unconfigured';
  detail: string;
}

export interface SupabaseRlsValidationReport {
  checkedAt: string;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  totalTables: number;
  protectedCount: number;
  emptyZeroAnonCount: number;
  exposedCount: number;
  missingCount: number;
  overallPass: boolean;
  tables: SupabaseTableRlsCheck[];
  summary: string;
}

export async function getSupabaseMigrationStatus(): Promise<SupabaseMigrationStatusReport> {
  const started = Date.now();
  const checkedAt = new Date().toISOString();
  const hasSecretKey = Boolean(getEffectiveSecretKey());
  const client = getSupabaseAdminClient();

  if (!client) {
    const tables: SupabaseTableMigrationCheck[] = ALLOWED_SUPABASE_TABLES.map((tableName) => ({
      tableName,
      primaryKey: getTablePrimaryKey(tableName),
      exists: false,
      rowCount: 0,
      status: 'unconfigured',
      detail: runtimeConfig.enabled
        ? 'SUPABASE_SECRET_KEY not configured in .env; cannot inspect live PostgreSQL tables.'
        : 'Supabase integration is toggled OFF.',
    }));
    return {
      checkedAt,
      connected: false,
      hasSecretKey,
      totalTables: tables.length,
      migratedCount: 0,
      missingCount: tables.length,
      allMigrated: false,
      tables,
      summary: 'Connect SUPABASE_SECRET_KEY to verify live PostgreSQL table migrations.',
    };
  }

  const tables = await Promise.all(
    ALLOWED_SUPABASE_TABLES.map(async (tableName): Promise<SupabaseTableMigrationCheck> => {
      try {
        const { count, error } = await client
          .from(tableName)
          .select('*', { count: 'exact', head: true });
        if (!error) {
          return {
            tableName,
            primaryKey: getTablePrimaryKey(tableName),
            exists: true,
            rowCount: Number(count || 0),
            status: 'migrated',
            detail: `Table ready (${Number(count || 0)} rows).`,
          };
        }
        return {
          tableName,
          primaryKey: getTablePrimaryKey(tableName),
          exists: false,
          rowCount: 0,
          status: 'missing',
          detail: error.message || 'Table does not exist yet — run SQL schema.',
        };
      } catch (err: unknown) {
        return {
          tableName,
          primaryKey: getTablePrimaryKey(tableName),
          exists: false,
          rowCount: 0,
          status: 'missing',
          detail: err instanceof Error ? err.message : 'Migration probe failed',
        };
      }
    })
  );

  const migratedCount = tables.filter((t) => t.status === 'migrated').length;
  const missingCount = tables.filter((t) => t.status !== 'migrated').length;
  const allMigrated = migratedCount === tables.length;
  const summary = allMigrated
    ? `All ${tables.length}/${tables.length} Aptfleet PostgreSQL tables are migrated and ready.`
    : `${migratedCount}/${tables.length} tables migrated (${missingCount} missing — copy and run the SQL schema in Supabase SQL Editor).`;

  appendSupabaseSyncLog({
    action: 'migration_check',
    status: allMigrated ? 'success' : 'warning',
    recordsAffected: migratedCount,
    latencyMs: Date.now() - started,
    message: summary,
  });

  return {
    checkedAt,
    connected: true,
    hasSecretKey,
    totalTables: tables.length,
    migratedCount,
    missingCount,
    allMigrated,
    tables,
    summary,
  };
}

export async function verifyStorageBucketsNow(opts?: {
  ensureMediaBucket?: boolean;
}): Promise<SupabaseBucketVerificationReport> {
  const started = Date.now();
  const checkedAt = new Date().toISOString();
  const hasSecretKey = Boolean(getEffectiveSecretKey());
  const mediaName = runtimeConfig.storageBucket || 'aptfleet-media';
  const backupName = runtimeConfig.backupBucket || 'aptfleet-backups';
  const client = getSupabaseAdminClient();

  if (!client) {
    return {
      checkedAt,
      connected: false,
      hasSecretKey,
      mediaBucket: {
        name: mediaName,
        exists: false,
        public: null,
        reachable: false,
        sampleObjectCount: 0,
        createdNow: false,
        error: 'SUPABASE_SECRET_KEY not configured in server Secrets.',
      },
      backupBucket: {
        name: backupName,
        exists: false,
        public: null,
        reachable: false,
        createdNow: false,
        error: 'SUPABASE_SECRET_KEY not configured in server Secrets.',
      },
      allReady: false,
      summary: 'Cannot verify Supabase Storage buckets until SUPABASE_SECRET_KEY is configured.',
    };
  }

  let buckets: Array<{ id?: string; name?: string; public?: boolean }> = [];
  let listErr: string | null = null;
  try {
    const res = await client.storage.listBuckets();
    if (res.error) listErr = res.error.message;
    else if (Array.isArray(res.data)) buckets = res.data;
  } catch (err: unknown) {
    listErr = err instanceof Error ? err.message : 'Unable to list buckets';
  }

  let mediaRow = buckets.find((b) => b.name === mediaName || b.id === mediaName);
  let backupRow = buckets.find((b) => b.name === backupName || b.id === backupName);
  let mediaCreatedNow = false;
  let backupCreatedNow = false;

  if (opts?.ensureMediaBucket) {
    if (!mediaRow) {
      const created = await client.storage
        .createBucket(mediaName, { public: true })
        .catch(() => ({ error: { message: 'Failed to create bucket' } }));
      if (!created.error) {
        mediaCreatedNow = true;
        mediaRow = { name: mediaName, id: mediaName, public: true };
      }
    }
    if (!backupRow) {
      const created = await client.storage
        .createBucket(backupName, { public: false })
        .catch(() => ({ error: { message: 'Failed to create backup bucket' } }));
      if (!created.error) {
        backupCreatedNow = true;
        backupRow = { name: backupName, id: backupName, public: false };
      }
    }
  }

  let mediaReachable = false;
  let mediaSampleCount = 0;
  let mediaError: string | null = listErr;
  if (mediaRow) {
    const sample = await client.storage.from(mediaName).list('', { limit: 10 });
    if (!sample.error) {
      mediaReachable = true;
      mediaSampleCount = Array.isArray(sample.data) ? sample.data.length : 0;
    } else {
      mediaError = sample.error.message;
    }
  } else if (!mediaError) {
    mediaError = `Bucket "${mediaName}" not found.`;
  }

  let backupReachable = false;
  let backupError: string | null = listErr;
  if (backupRow) {
    const sample = await client.storage.from(backupName).list('', { limit: 5 });
    if (!sample.error) {
      backupReachable = true;
    } else {
      backupError = sample.error.message;
    }
  } else if (!backupError) {
    backupError = `Bucket "${backupName}" not found.`;
  }

  lastBucketsStatus = {
    mediaBucketReady: Boolean(mediaRow && mediaReachable),
    backupBucketReady: Boolean(backupRow && backupReachable),
  };

  const allReady = lastBucketsStatus.mediaBucketReady && lastBucketsStatus.backupBucketReady;
  const summary = allReady
    ? `Verified storage buckets: "${mediaName}" (public=${Boolean(mediaRow?.public)}, ${mediaSampleCount} sample items) & "${backupName}" (private) are ready.`
    : `Storage bucket check: "${mediaName}" is ${lastBucketsStatus.mediaBucketReady ? 'ready' : 'missing/pending'}, "${backupName}" is ${lastBucketsStatus.backupBucketReady ? 'ready' : 'missing/pending'}.`;

  appendSupabaseSyncLog({
    action: 'bucket_verify',
    status: allReady ? 'success' : 'warning',
    recordsAffected: (mediaRow ? 1 : 0) + (backupRow ? 1 : 0),
    latencyMs: Date.now() - started,
    message: summary,
  });

  return {
    checkedAt,
    connected: true,
    hasSecretKey,
    mediaBucket: {
      name: mediaName,
      exists: Boolean(mediaRow),
      public: typeof mediaRow?.public === 'boolean' ? mediaRow.public : null,
      reachable: mediaReachable,
      sampleObjectCount: mediaSampleCount,
      createdNow: mediaCreatedNow,
      error: mediaError,
    },
    backupBucket: {
      name: backupName,
      exists: Boolean(backupRow),
      public: typeof backupRow?.public === 'boolean' ? backupRow.public : null,
      reachable: backupReachable,
      createdNow: backupCreatedNow,
      error: backupError,
    },
    allReady,
    summary,
  };
}

export async function validateSupabaseRls(): Promise<SupabaseRlsValidationReport> {
  const started = Date.now();
  const checkedAt = new Date().toISOString();
  const url = getEffectiveSupabaseUrl();
  const pubKey = getEffectivePublishableKey();
  const hasPublishableKey = Boolean(pubKey);
  const hasSecretKey = Boolean(getEffectiveSecretKey());
  const admin = getSupabaseAdminClient();

  if (!url || !isValidHttpsSupabaseUrl(url) || !pubKey) {
    const tables: SupabaseTableRlsCheck[] = ALLOWED_SUPABASE_TABLES.map((tableName) => ({
      tableName,
      tableExists: false,
      adminRowCount: null,
      anonRowCount: null,
      anonErrorCode: null,
      status: 'unconfigured',
      detail: 'Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to validate RLS.',
    }));
    return {
      checkedAt,
      hasPublishableKey,
      hasSecretKey,
      totalTables: tables.length,
      protectedCount: 0,
      emptyZeroAnonCount: 0,
      exposedCount: 0,
      missingCount: 0,
      overallPass: false,
      tables,
      summary: 'RLS validation requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const anonClient = createClient(url, pubKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const tables = await Promise.all(
    ALLOWED_SUPABASE_TABLES.map(async (tableName): Promise<SupabaseTableRlsCheck> => {
      let adminRowCount: number | null = null;

      if (admin) {
        const adminRes = await admin.from(tableName).select('*', { count: 'exact', head: true });
        if (adminRes.error) {
          return {
            tableName,
            tableExists: false,
            adminRowCount: null,
            anonRowCount: null,
            anonErrorCode: adminRes.error.code || null,
            status: 'table_missing',
            detail: adminRes.error.message || 'Table not created in PostgreSQL yet.',
          };
        }
        adminRowCount = Number(adminRes.count || 0);
      }

      const anonRes = await anonClient.from(tableName).select('*', { count: 'exact', head: true });
      if (anonRes.error) {
        const code = anonRes.error.code || '';
        const msg = anonRes.error.message || '';
        const isMissing =
          code === '42P01' || /does not exist|could not find the table/i.test(msg);
        if (isMissing) {
          return {
            tableName,
            tableExists: false,
            adminRowCount,
            anonRowCount: null,
            anonErrorCode: code || '42P01',
            status: 'table_missing',
            detail: msg || 'Table missing in Supabase public schema.',
          };
        }
        return {
          tableName,
          tableExists: true,
          adminRowCount,
          anonRowCount: 0,
          anonErrorCode: code || '42501',
          status: 'rls_protected',
          detail: `Anonymous access rejected (${code || 'RLS'}: ${msg}).`,
        };
      }

      const anonCount = Number(anonRes.count || 0);
      if (anonCount > 0) {
        return {
          tableName,
          tableExists: true,
          adminRowCount,
          anonRowCount: anonCount,
          anonErrorCode: null,
          status: 'exposed_public_read',
          detail: `Anonymous publishable client read ${anonCount} row(s) — verify RLS policy intentionally permits public read or restrict it.`,
        };
      }

      if (adminRowCount !== null && adminRowCount > 0 && anonCount === 0) {
        return {
          tableName,
          tableExists: true,
          adminRowCount,
          anonRowCount: 0,
          anonErrorCode: null,
          status: 'rls_protected',
          detail: `RLS verified: ${adminRowCount} row(s) visible to server secret key, 0 rows exposed to anonymous key.`,
        };
      }

      return {
        tableName,
        tableExists: true,
        adminRowCount,
        anonRowCount: 0,
        anonErrorCode: null,
        status: 'rls_empty_verified_anon_zero',
        detail:
          adminRowCount === 0
            ? 'Anonymous read returned 0 rows (table currently empty — ensure `ENABLE ROW LEVEL SECURITY` was executed from SQL schema).'
            : 'Anonymous read returned 0 rows (connect SUPABASE_SECRET_KEY to compare server row counts).',
      };
    })
  );

  const protectedCount = tables.filter((t) => t.status === 'rls_protected').length;
  const emptyZeroAnonCount = tables.filter((t) => t.status === 'rls_empty_verified_anon_zero').length;
  const exposedCount = tables.filter((t) => t.status === 'exposed_public_read').length;
  const missingCount = tables.filter((t) => t.status === 'table_missing').length;
  const overallPass = exposedCount === 0 && missingCount === 0;

  const summary = overallPass
    ? `RLS validation passed across all ${tables.length} tables (${protectedCount} proven blocked against populated rows, ${emptyZeroAnonCount} zero-anon empty tables, 0 public leaks).`
    : `RLS validation flagged ${exposedCount} publicly readable table(s) and ${missingCount} missing table(s).`;

  appendSupabaseSyncLog({
    action: 'rls_validate',
    status: overallPass ? 'success' : 'warning',
    recordsAffected: tables.length,
    latencyMs: Date.now() - started,
    message: summary,
  });

  return {
    checkedAt,
    hasPublishableKey,
    hasSecretKey,
    totalTables: tables.length,
    protectedCount,
    emptyZeroAnonCount,
    exposedCount,
    missingCount,
    overallPass,
    tables,
    summary,
  };
}

export function generateSupabaseSchemaSql(): string {
  return `-- Aptfleet (aptfleet.store) — Supabase PostgreSQL Schema & Storage Blueprint
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- All tables enforce Row Level Security (RLS); server routes access tables via SUPABASE_SECRET_KEY.

create extension if not exists "pgcrypto";

create table if not exists public.aptfleet_site_state (
  state_key text primary key,
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_users (
  id text not null,
  email text primary key,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_sessions (
  id text not null,
  token text primary key,
  user_id text not null,
  status text not null default 'active' check (status in ('active', 'revoked', 'expired')),
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_deposit_requests (
  id text primary key,
  user_id text not null,
  currency text not null,
  usd_equivalent numeric(14,2) not null default 0,
  status text not null default 'pending',
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.aptfleet_deposit_records (
  id text primary key,
  user_id text not null,
  amount_usd numeric(14,2) not null default 0,
  remaining_usd numeric(14,2) not null default 0,
  signature text not null,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.aptfleet_transaction_audits (
  id text primary key,
  user_id text not null,
  action text not null,
  amount_usd numeric(14,2) not null default 0,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.aptfleet_investments (
  id text primary key,
  user_id text not null,
  pool_id text not null,
  amount_usd numeric(14,2) not null default 0,
  status text not null default 'active',
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_investment_activities (
  id text primary key,
  title text not null,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.aptfleet_blog_posts (
  id text primary key,
  slug text unique not null,
  title text not null,
  status text not null default 'published',
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_won_prizes (
  id text primary key,
  user_id text not null,
  shipping_status text not null default 'pending_fees',
  payload_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.aptfleet_newsletter_subscribers (
  id text primary key,
  email text unique not null,
  status text not null default 'active',
  payload_json jsonb not null default '{}'::jsonb,
  subscribed_at timestamptz not null default now()
);

create table if not exists public.aptfleet_ai_logs (
  id text primary key,
  provider text not null,
  feature text not null,
  status text not null,
  latency_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- Enable RLS across every table (no anonymous write access)
alter table public.aptfleet_site_state enable row level security;
alter table public.aptfleet_users enable row level security;
alter table public.aptfleet_sessions enable row level security;
alter table public.aptfleet_deposit_requests enable row level security;
alter table public.aptfleet_deposit_records enable row level security;
alter table public.aptfleet_transaction_audits enable row level security;
alter table public.aptfleet_investments enable row level security;
alter table public.aptfleet_investment_activities enable row level security;
alter table public.aptfleet_blog_posts enable row level security;
alter table public.aptfleet_won_prizes enable row level security;
alter table public.aptfleet_newsletter_subscribers enable row level security;
alter table public.aptfleet_ai_logs enable row level security;

-- Create Storage buckets for Aptfleet media & encrypted/private database backups
insert into storage.buckets (id, name, public)
values ('aptfleet-media', 'aptfleet-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('aptfleet-backups', 'aptfleet-backups', false)
on conflict (id) do nothing;
`;
}
