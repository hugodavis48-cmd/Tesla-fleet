import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { stripControlChars } from './security.ts';

const execFileAsync = promisify(execFile);

export type FirebaseDeployStatus = 'idle' | 'synced' | 'built' | 'deployed' | 'error';

export interface FirebaseLogEntry {
  id: string;
  timestamp: string;
  action: 'connect' | 'config_update' | 'auto_sync' | 'build' | 'deploy' | 'disconnect' | 'verify_sync';
  status: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

export interface FirebaseHostingConfig {
  connected: boolean;
  autoSyncOnChange: boolean;
  projectId: string;
  authDomain: string;
  hostingUrl: string;
  customDomain: string;
  wwwDomain: string;
  publicDir: string;
  cloudRunServiceId: string;
  cloudRunRegion: string;
  cloudRunServiceUrl?: string;
  rewritePaths: string[];
  spaFallback: boolean;
  cleanUrls: boolean;
  trailingSlash: boolean;
  lastConnectedAt: string | null;
  lastSyncedAt: string | null;
  lastDeployedAt: string | null;
  lastDeployStatus: FirebaseDeployStatus;
  lastDeployMessage: string | null;
  updatedAt: string;
  updatedBy?: string;
}

export interface FirebaseHealthProbeItem {
  id: 'local_api' | 'cloud_run_direct' | 'firebase_web_app' | 'custom_domain';
  label: string;
  url: string;
  configured: boolean;
  reachable: boolean;
  healthyJson: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  error: string | null;
}

export interface FirebaseRewritesAudit {
  validJson: boolean;
  inSyncWithConfig: boolean;
  apiRewriteConfigured: boolean;
  apiTargetServiceId: string | null;
  apiTargetRegion: string | null;
  spaFallbackLast: boolean;
  rewriteCount: number;
  missingPaths: string[];
  issues: string[];
  syncedNow: boolean;
}

export interface FirebaseAllowedOriginsAudit {
  configuredRawPresent: boolean;
  configuredOrigins: string[];
  requiredOrigins: string[];
  missingOrigins: string[];
  insecureEntries: string[];
  xFhRequestedHostSupported: boolean;
  allRequiredPresent: boolean;
  recommendedEnvValue: string;
}

export interface FirebaseSyncVerificationReport {
  checkedAt: string;
  rewritesAudit: FirebaseRewritesAudit;
  allowedOriginsAudit: FirebaseAllowedOriginsAudit;
  healthProbes: FirebaseHealthProbeItem[];
  overallReady: boolean;
  summary: string;
}

export interface FirebaseHostingStatusSnapshot {
  config: FirebaseHostingConfig;
  firebaseJson: string;
  firebasercJson: string;
  appletConfigSummary: {
    projectId: string;
    appId: string;
    authDomain: string;
    firestoreDatabaseId: string;
    storageBucket: string;
  } | null;
  distStatus: {
    ready: boolean;
    builtAt: string | null;
  };
  cliStatus: {
    available: boolean;
    version: string | null;
    hasTokenEnv: boolean;
  };
  hostingReachability: {
    defaultUrl: string;
    defaultReachable: boolean;
    defaultStatusCode: number | null;
    customDomainUrl: string;
    customDomainReachable: boolean;
    customDomainStatusCode: number | null;
  };
  lastVerificationReport?: FirebaseSyncVerificationReport | null;
  recentLogs: FirebaseLogEntry[];
}

const DEFAULT_REWRITE_PATHS = [
  '/api/**',
  '/uploads/**',
  '/apps-files/**',
  '/generated-blog/**',
  '/sitemap.xml',
  '/rss.xml',
  '/robots.txt',
  '/BingSiteAuth.xml',
];

const PROJECT_ID_RE = /^[a-z][a-z0-9-]{3,62}$/;
const SERVICE_ID_RE = /^[a-z][a-z0-9-]{1,62}$/;
const REGION_RE = /^[a-z]+-[a-z]+\d+$/;
const PUBLIC_DIR_RE = /^[a-zA-Z0-9_-]{1,40}$/;
const HOSTNAME_RE = /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const REWRITE_PATH_RE = /^\/[a-zA-Z0-9_./*-]{1,120}$/;
const CLOUD_RUN_HTTPS_URL_RE = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9-]+)*\.run\.app$/i;

export function sanitizeCloudRunServiceUrl(raw: unknown): string {
  const cleaned = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!CLOUD_RUN_HTTPS_URL_RE.test(cleaned)) return '';
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

function readAppletConfigDefaults(): {
  projectId: string;
  appId: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
} | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as Record<string, unknown>;
    return {
      projectId: String(raw.projectId || 'optimal-bongo-ncf5x'),
      appId: String(raw.appId || ''),
      authDomain: String(raw.authDomain || 'optimal-bongo-ncf5x.firebaseapp.com'),
      firestoreDatabaseId: String(raw.firestoreDatabaseId || ''),
      storageBucket: String(raw.storageBucket || ''),
    };
  } catch {
    return null;
  }
}

function readExistingFirebaseJsonDefaults(): {
  publicDir?: string;
  cloudRunServiceId?: string;
  cloudRunRegion?: string;
  rewritePaths?: string[];
  spaFallback?: boolean;
  cleanUrls?: boolean;
  trailingSlash?: boolean;
} {
  try {
    const p = path.resolve(process.cwd(), 'firebase.json');
    if (!fs.existsSync(p)) return {};
    const parsed = JSON.parse(fs.readFileSync(p, 'utf-8')) as any;
    const hosting = parsed?.hosting;
    if (!hosting || typeof hosting !== 'object') return {};
    const rewrites = Array.isArray(hosting.rewrites) ? hosting.rewrites : [];
    const runRewrites = rewrites.filter((r: any) => r?.run?.serviceId && typeof r?.source === 'string');
    const firstRun = runRewrites[0]?.run;
    const hasSpa = rewrites.some((r: any) => r?.source === '**' && r?.destination === '/index.html');
    return {
      publicDir: typeof hosting.public === 'string' && PUBLIC_DIR_RE.test(hosting.public) ? hosting.public : 'dist',
      cloudRunServiceId:
        typeof firstRun?.serviceId === 'string' && SERVICE_ID_RE.test(firstRun.serviceId)
          ? firstRun.serviceId
          : 'aptfleet-api',
      cloudRunRegion:
        typeof firstRun?.region === 'string' && REGION_RE.test(firstRun.region)
          ? firstRun.region
          : 'us-central1',
      rewritePaths:
        runRewrites.length > 0
          ? runRewrites.map((r: any) => String(r.source)).filter((s: string) => REWRITE_PATH_RE.test(s))
          : DEFAULT_REWRITE_PATHS,
      spaFallback: rewrites.length > 0 ? hasSpa : true,
      cleanUrls: Boolean(hosting.cleanUrls),
      trailingSlash: Boolean(hosting.trailingSlash),
    };
  } catch {
    return {};
  }
}

const initialApplet = readAppletConfigDefaults();
const initialJsonDefaults = readExistingFirebaseJsonDefaults();
const initialProjectId = initialApplet?.projectId || 'optimal-bongo-ncf5x';

let firebaseConfig: FirebaseHostingConfig = {
  connected: true,
  autoSyncOnChange: true,
  projectId: initialProjectId,
  authDomain: initialApplet?.authDomain || `${initialProjectId}.firebaseapp.com`,
  hostingUrl: `https://${initialProjectId}.web.app`,
  customDomain: 'aptfleet.store',
  wwwDomain: 'www.aptfleet.store',
  publicDir: initialJsonDefaults.publicDir || 'dist',
  cloudRunServiceId: initialJsonDefaults.cloudRunServiceId || 'aptfleet-api',
  cloudRunRegion: initialJsonDefaults.cloudRunRegion || 'us-central1',
  cloudRunServiceUrl: sanitizeCloudRunServiceUrl(process.env.CLOUD_RUN_URL || ''),
  rewritePaths: initialJsonDefaults.rewritePaths || [...DEFAULT_REWRITE_PATHS],
  spaFallback: initialJsonDefaults.spaFallback ?? true,
  cleanUrls: initialJsonDefaults.cleanUrls ?? false,
  trailingSlash: initialJsonDefaults.trailingSlash ?? false,
  lastConnectedAt: null,
  lastSyncedAt: null,
  lastDeployedAt: null,
  lastDeployStatus: 'idle',
  lastDeployMessage: null,
  updatedAt: new Date().toISOString(),
};

let lastVerificationReport: FirebaseSyncVerificationReport | null = null;
const firebaseLogs: FirebaseLogEntry[] = [];
const MAX_FIREBASE_LOGS = 80;

export function appendFirebaseLog(
  entry: Omit<FirebaseLogEntry, 'id' | 'timestamp'>
): FirebaseLogEntry {
  const full: FirebaseLogEntry = {
    id: `fblog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  firebaseLogs.unshift(full);
  if (firebaseLogs.length > MAX_FIREBASE_LOGS) {
    firebaseLogs.length = MAX_FIREBASE_LOGS;
  }
  return full;
}

export function getFirebaseLogs(limit = 40): FirebaseLogEntry[] {
  return firebaseLogs.slice(0, Math.max(1, Math.min(MAX_FIREBASE_LOGS, limit)));
}

export function getFirebaseHostingConfig(): FirebaseHostingConfig {
  return {
    ...firebaseConfig,
    rewritePaths: [...firebaseConfig.rewritePaths],
  };
}

export function hydrateFirebaseHostingConfig(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Partial<FirebaseHostingConfig>;
  if (typeof r.connected === 'boolean') firebaseConfig.connected = r.connected;
  if (typeof r.autoSyncOnChange === 'boolean') firebaseConfig.autoSyncOnChange = r.autoSyncOnChange;
  if (typeof r.projectId === 'string' && PROJECT_ID_RE.test(r.projectId.trim())) {
    firebaseConfig.projectId = r.projectId.trim();
    firebaseConfig.authDomain = `${firebaseConfig.projectId}.firebaseapp.com`;
    firebaseConfig.hostingUrl = `https://${firebaseConfig.projectId}.web.app`;
  }
  if (typeof r.authDomain === 'string' && HOSTNAME_RE.test(r.authDomain.trim())) {
    firebaseConfig.authDomain = r.authDomain.trim().toLowerCase();
  }
  if (typeof r.customDomain === 'string' && HOSTNAME_RE.test(r.customDomain.trim())) {
    firebaseConfig.customDomain = r.customDomain.trim().toLowerCase().replace(/^www\./, '');
  }
  if (typeof r.wwwDomain === 'string' && HOSTNAME_RE.test(r.wwwDomain.trim())) {
    firebaseConfig.wwwDomain = r.wwwDomain.trim().toLowerCase();
  }
  if (typeof r.publicDir === 'string' && PUBLIC_DIR_RE.test(r.publicDir.trim())) {
    firebaseConfig.publicDir = r.publicDir.trim();
  }
  if (typeof r.cloudRunServiceId === 'string' && SERVICE_ID_RE.test(r.cloudRunServiceId.trim())) {
    firebaseConfig.cloudRunServiceId = r.cloudRunServiceId.trim();
  }
  if (typeof r.cloudRunRegion === 'string' && REGION_RE.test(r.cloudRunRegion.trim())) {
    firebaseConfig.cloudRunRegion = r.cloudRunRegion.trim();
  }
  if (typeof r.cloudRunServiceUrl === 'string') {
    const trimmedUrl = r.cloudRunServiceUrl.trim();
    firebaseConfig.cloudRunServiceUrl = trimmedUrl ? sanitizeCloudRunServiceUrl(trimmedUrl) : '';
  }
  if (Array.isArray(r.rewritePaths)) {
    const cleanPaths = r.rewritePaths
      .map((p) => String(p || '').trim())
      .filter((p) => REWRITE_PATH_RE.test(p) && !p.includes('..'));
    if (cleanPaths.length > 0) {
      firebaseConfig.rewritePaths = Array.from(new Set(cleanPaths));
    }
  }
  if (typeof r.spaFallback === 'boolean') firebaseConfig.spaFallback = r.spaFallback;
  if (typeof r.cleanUrls === 'boolean') firebaseConfig.cleanUrls = r.cleanUrls;
  if (typeof r.trailingSlash === 'boolean') firebaseConfig.trailingSlash = r.trailingSlash;
  if (typeof r.lastConnectedAt === 'string' || r.lastConnectedAt === null) {
    firebaseConfig.lastConnectedAt = r.lastConnectedAt ?? null;
  }
  if (typeof r.lastSyncedAt === 'string' || r.lastSyncedAt === null) {
    firebaseConfig.lastSyncedAt = r.lastSyncedAt ?? null;
  }
  if (typeof r.lastDeployedAt === 'string' || r.lastDeployedAt === null) {
    firebaseConfig.lastDeployedAt = r.lastDeployedAt ?? null;
  }
  if (
    r.lastDeployStatus === 'idle' ||
    r.lastDeployStatus === 'synced' ||
    r.lastDeployStatus === 'built' ||
    r.lastDeployStatus === 'deployed' ||
    r.lastDeployStatus === 'error'
  ) {
    firebaseConfig.lastDeployStatus = r.lastDeployStatus;
  }
  if (typeof r.lastDeployMessage === 'string' || r.lastDeployMessage === null) {
    firebaseConfig.lastDeployMessage = r.lastDeployMessage ?? null;
  }
  if (typeof r.updatedAt === 'string') firebaseConfig.updatedAt = r.updatedAt;
  if (typeof r.updatedBy === 'string') firebaseConfig.updatedBy = r.updatedBy;
}

export function updateFirebaseHostingConfig(
  patch: Partial<FirebaseHostingConfig>,
  updatedBy = 'admin'
): FirebaseHostingConfig {
  hydrateFirebaseHostingConfig(patch);
  firebaseConfig.updatedAt = new Date().toISOString();
  firebaseConfig.updatedBy = stripControlChars(updatedBy, 120);
  return getFirebaseHostingConfig();
}

export function buildFirebaseJsonObject(cfg: FirebaseHostingConfig = firebaseConfig): Record<string, unknown> {
  const rewrites: Array<Record<string, unknown>> = cfg.rewritePaths.map((source) => ({
    source,
    run: {
      serviceId: cfg.cloudRunServiceId,
      region: cfg.cloudRunRegion,
    },
  }));
  if (cfg.spaFallback) {
    rewrites.push({
      source: '**',
      destination: '/index.html',
    });
  }
  const hosting: Record<string, unknown> = {
    public: cfg.publicDir || 'dist',
    ignore: ['firebase.json', '**/.*', '**/node_modules/**'],
    ...(cfg.cleanUrls ? { cleanUrls: true } : {}),
    ...(cfg.trailingSlash ? { trailingSlash: true } : {}),
    rewrites,
  };
  return { hosting };
}

export function buildFirebasercObject(cfg: FirebaseHostingConfig = firebaseConfig): Record<string, unknown> {
  return {
    projects: {
      default: cfg.projectId || 'optimal-bongo-ncf5x',
    },
  };
}

export function writeFirebaseConfigFilesToDisk(
  cfg: FirebaseHostingConfig = firebaseConfig
): {
  written: boolean;
  firebaseJson: string;
  firebasercJson: string;
  error?: string;
} {
  const firebaseJson = JSON.stringify(buildFirebaseJsonObject(cfg), null, 2) + '\n';
  const firebasercJson = JSON.stringify(buildFirebasercObject(cfg), null, 2) + '\n';
  try {
    fs.writeFileSync(path.resolve(process.cwd(), 'firebase.json'), firebaseJson, 'utf-8');
    fs.writeFileSync(path.resolve(process.cwd(), '.firebaserc'), firebasercJson, 'utf-8');
    firebaseConfig.lastSyncedAt = new Date().toISOString();
    if (firebaseConfig.lastDeployStatus === 'idle') {
      firebaseConfig.lastDeployStatus = 'synced';
    }
    appendFirebaseLog({
      action: 'auto_sync',
      status: 'success',
      message: `Synchronized firebase.json (public=${cfg.publicDir}, Cloud Run=${cfg.cloudRunServiceId}@${cfg.cloudRunRegion}) and .firebaserc (project=${cfg.projectId}).`,
    });
    return { written: true, firebaseJson, firebasercJson };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to write Firebase config files.';
    appendFirebaseLog({
      action: 'auto_sync',
      status: 'error',
      message: msg,
    });
    return { written: false, firebaseJson, firebasercJson, error: msg };
  }
}

async function probeUrl(url: string): Promise<{ reachable: boolean; statusCode: number | null }> {
  if (!url.startsWith('https://')) return { reachable: false, statusCode: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: controller.signal });
    clearTimeout(timer);
    return {
      reachable: res.status >= 200 && res.status < 500,
      statusCode: res.status,
    };
  } catch {
    clearTimeout(timer);
    return { reachable: false, statusCode: null };
  }
}

async function checkFirebaseCliAvailability(): Promise<{
  available: boolean;
  version: string | null;
  hasTokenEnv: boolean;
}> {
  const hasTokenEnv = Boolean(
    process.env.FIREBASE_TOKEN || process.env.GOOGLE_APPLICATION_CREDENTIALS
  );
  try {
    const { stdout } = await execFileAsync('npx', ['--no-install', 'firebase', '--version'], {
      cwd: process.cwd(),
      timeout: 5000,
    });
    const ver = String(stdout || '').trim();
    return { available: Boolean(ver), version: ver || null, hasTokenEnv };
  } catch {
    try {
      const { stdout } = await execFileAsync('firebase', ['--version'], {
        cwd: process.cwd(),
        timeout: 4000,
      });
      const ver = String(stdout || '').trim();
      return { available: Boolean(ver), version: ver || null, hasTokenEnv };
    } catch {
      return { available: false, version: null, hasTokenEnv };
    }
  }
}

function getDistBuildStatus(): { ready: boolean; builtAt: string | null } {
  try {
    const idx = path.resolve(process.cwd(), firebaseConfig.publicDir || 'dist', 'index.html');
    if (!fs.existsSync(idx)) return { ready: false, builtAt: null };
    const stat = fs.statSync(idx);
    return { ready: true, builtAt: stat.mtime.toISOString() };
  } catch {
    return { ready: false, builtAt: null };
  }
}

export async function getFirebaseHostingStatusSnapshot(): Promise<FirebaseHostingStatusSnapshot> {
  const cfg = getFirebaseHostingConfig();
  let firebaseJson = '';
  let firebasercJson = '';
  try {
    const fjPath = path.resolve(process.cwd(), 'firebase.json');
    firebaseJson = fs.existsSync(fjPath)
      ? fs.readFileSync(fjPath, 'utf-8')
      : JSON.stringify(buildFirebaseJsonObject(cfg), null, 2) + '\n';
  } catch {
    firebaseJson = JSON.stringify(buildFirebaseJsonObject(cfg), null, 2) + '\n';
  }
  try {
    const rcPath = path.resolve(process.cwd(), '.firebaserc');
    firebasercJson = fs.existsSync(rcPath)
      ? fs.readFileSync(rcPath, 'utf-8')
      : JSON.stringify(buildFirebasercObject(cfg), null, 2) + '\n';
  } catch {
    firebasercJson = JSON.stringify(buildFirebasercObject(cfg), null, 2) + '\n';
  }

  const defaultUrl = `https://${cfg.projectId}.web.app`;
  const customDomainUrl = `https://${cfg.customDomain}`;
  const [cliStatus, defaultProbe, customProbe] = await Promise.all([
    checkFirebaseCliAvailability(),
    probeUrl(defaultUrl),
    probeUrl(customDomainUrl),
  ]);

  return {
    config: cfg,
    firebaseJson,
    firebasercJson,
    appletConfigSummary: readAppletConfigDefaults(),
    distStatus: getDistBuildStatus(),
    cliStatus,
    hostingReachability: {
      defaultUrl,
      defaultReachable: defaultProbe.reachable,
      defaultStatusCode: defaultProbe.statusCode,
      customDomainUrl,
      customDomainReachable: customProbe.reachable,
      customDomainStatusCode: customProbe.statusCode,
    },
    lastVerificationReport,
    recentLogs: getFirebaseLogs(40),
  };
}

export async function connectFirebaseHostingProject(
  patch: Partial<FirebaseHostingConfig>,
  updatedBy = 'admin'
): Promise<{
  connected: boolean;
  message: string;
  snapshot: FirebaseHostingStatusSnapshot;
}> {
  const next = updateFirebaseHostingConfig(
    {
      ...patch,
      connected: true,
      lastConnectedAt: new Date().toISOString(),
    },
    updatedBy
  );

  if (!PROJECT_ID_RE.test(next.projectId)) {
    firebaseConfig.connected = false;
    firebaseConfig.lastDeployStatus = 'error';
    firebaseConfig.lastDeployMessage = 'Invalid Firebase Project ID format.';
    appendFirebaseLog({
      action: 'connect',
      status: 'error',
      message: 'Invalid Firebase Project ID format.',
    });
    return {
      connected: false,
      message: 'Invalid Firebase Project ID format.',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  const writeRes = writeFirebaseConfigFilesToDisk(next);
  const hostingProbe = await probeUrl(`https://${next.projectId}.web.app`);
  const message = hostingProbe.reachable
    ? `Connected Firebase project "${next.projectId}" (Hosting HTTP ${hostingProbe.statusCode}) and synchronized firebase.json & .firebaserc.`
    : `Connected Firebase project "${next.projectId}" and synchronized firebase.json & .firebaserc (ready for firebase deploy --only hosting).`;

  firebaseConfig.lastDeployStatus = writeRes.written ? 'synced' : 'error';
  firebaseConfig.lastDeployMessage = writeRes.error || message;
  appendFirebaseLog({
    action: 'connect',
    status: writeRes.written ? 'success' : 'warning',
    message,
  });

  return {
    connected: writeRes.written,
    message,
    snapshot: await getFirebaseHostingStatusSnapshot(),
  };
}

export async function runFirebaseBuildAndDeploy(opts: {
  mode: 'sync_and_build' | 'full_deploy';
  updatedBy?: string;
}): Promise<{
  success: boolean;
  stage: 'synced' | 'built' | 'deployed' | 'error';
  message: string;
  buildOutput: string;
  deployOutput: string;
  snapshot: FirebaseHostingStatusSnapshot;
}> {
  const cfg = getFirebaseHostingConfig();
  const syncRes = writeFirebaseConfigFilesToDisk(cfg);
  if (!syncRes.written) {
    firebaseConfig.lastDeployStatus = 'error';
    firebaseConfig.lastDeployMessage = syncRes.error || 'Failed to sync firebase.json';
    return {
      success: false,
      stage: 'error',
      message: firebaseConfig.lastDeployMessage,
      buildOutput: '',
      deployOutput: '',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  let buildOutput = '';
  try {
    const buildRes = await execFileAsync('npm', ['run', 'build'], {
      cwd: process.cwd(),
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
    });
    buildOutput = `${buildRes.stdout || ''}\n${buildRes.stderr || ''}`.trim().slice(-2500);
    firebaseConfig.lastDeployStatus = 'built';
    firebaseConfig.lastDeployMessage = `Built production bundle into /${cfg.publicDir} and synced firebase.json.`;
    appendFirebaseLog({
      action: 'build',
      status: 'success',
      message: `Compiled Vite production bundle into /${cfg.publicDir}.`,
    });
  } catch (err: any) {
    const out = `${err?.stdout || ''}\n${err?.stderr || ''}\n${err?.message || ''}`.trim().slice(-2500);
    firebaseConfig.lastDeployStatus = 'error';
    firebaseConfig.lastDeployMessage = 'Production build failed before Firebase Hosting deploy.';
    appendFirebaseLog({
      action: 'build',
      status: 'error',
      message: `vite build failed: ${err?.message || 'unknown error'}`,
    });
    return {
      success: false,
      stage: 'error',
      message: firebaseConfig.lastDeployMessage,
      buildOutput: out,
      deployOutput: '',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  if (opts.mode === 'sync_and_build') {
    return {
      success: true,
      stage: 'built',
      message: `Files synced (firebase.json, .firebaserc) and production bundle built in /${cfg.publicDir}.`,
      buildOutput,
      deployOutput: '',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  // Full deploy requested — check Firebase CLI and run safely with validated projectId (no shell)
  const cli = await checkFirebaseCliAvailability();
  if (!cli.available) {
    const msg = `Files synced & /${cfg.publicDir} built cleanly. Firebase CLI is not installed in this container — run \`npx firebase-tools deploy --only hosting --project ${cfg.projectId}\` from your CI or local terminal.`;
    firebaseConfig.lastDeployStatus = 'built';
    firebaseConfig.lastDeployMessage = msg;
    appendFirebaseLog({
      action: 'deploy',
      status: 'warning',
      message: msg,
    });
    return {
      success: true,
      stage: 'built',
      message: msg,
      buildOutput,
      deployOutput: '',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  if (!PROJECT_ID_RE.test(cfg.projectId)) {
    return {
      success: false,
      stage: 'error',
      message: 'Invalid Firebase projectId.',
      buildOutput,
      deployOutput: '',
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }

  try {
    const deployRes = await execFileAsync(
      'npx',
      ['--no-install', 'firebase', 'deploy', '--only', 'hosting', '--project', cfg.projectId, '--non-interactive'],
      {
        cwd: process.cwd(),
        timeout: 120000,
        maxBuffer: 4 * 1024 * 1024,
      }
    );
    const deployOutput = `${deployRes.stdout || ''}\n${deployRes.stderr || ''}`.trim().slice(-2500);
    firebaseConfig.lastDeployedAt = new Date().toISOString();
    firebaseConfig.lastDeployStatus = 'deployed';
    firebaseConfig.lastDeployMessage = `Deployed /${cfg.publicDir} to Firebase Hosting (${cfg.projectId}).`;
    appendFirebaseLog({
      action: 'deploy',
      status: 'success',
      message: firebaseConfig.lastDeployMessage,
    });
    return {
      success: true,
      stage: 'deployed',
      message: firebaseConfig.lastDeployMessage,
      buildOutput,
      deployOutput,
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  } catch (err: any) {
    const deployOutput = `${err?.stdout || ''}\n${err?.stderr || ''}\n${err?.message || ''}`.trim().slice(-2500);
    const needsLogin = /login|authenticate|credentials|FIREBASE_TOKEN|permission/i.test(deployOutput);
    const msg = needsLogin
      ? `Synced firebase.json & built /${cfg.publicDir}. Firebase CLI requires authentication (set FIREBASE_TOKEN or run \`firebase login\` then \`firebase deploy --only hosting --project ${cfg.projectId}\`).`
      : `Synced & built /${cfg.publicDir}; Firebase CLI deploy returned: ${err?.message || 'deploy error'}`;
    firebaseConfig.lastDeployStatus = 'built';
    firebaseConfig.lastDeployMessage = msg;
    appendFirebaseLog({
      action: 'deploy',
      status: 'warning',
      message: msg,
    });
    return {
      success: true,
      stage: 'built',
      message: msg,
      buildOutput,
      deployOutput,
      snapshot: await getFirebaseHostingStatusSnapshot(),
    };
  }
}

function auditFirebaseJsonRewrites(
  cfg: FirebaseHostingConfig,
  syncedNow: boolean
): FirebaseRewritesAudit {
  const issues: string[] = [];
  const fjPath = path.resolve(process.cwd(), 'firebase.json');
  if (!fs.existsSync(fjPath)) {
    return {
      validJson: false,
      inSyncWithConfig: false,
      apiRewriteConfigured: false,
      apiTargetServiceId: null,
      apiTargetRegion: null,
      spaFallbackLast: false,
      rewriteCount: 0,
      missingPaths: [...cfg.rewritePaths],
      issues: ['firebase.json is missing on disk. Click Sync Rewrites to generate it.'],
      syncedNow,
    };
  }

  let parsed: any = null;
  let rawText = '';
  try {
    rawText = fs.readFileSync(fjPath, 'utf-8');
    parsed = JSON.parse(rawText);
  } catch (err: unknown) {
    return {
      validJson: false,
      inSyncWithConfig: false,
      apiRewriteConfigured: false,
      apiTargetServiceId: null,
      apiTargetRegion: null,
      spaFallbackLast: false,
      rewriteCount: 0,
      missingPaths: [...cfg.rewritePaths],
      issues: [
        `firebase.json has invalid JSON syntax: ${err instanceof Error ? err.message : 'parse error'}`,
      ],
      syncedNow,
    };
  }

  const rewrites: any[] = Array.isArray(parsed?.hosting?.rewrites) ? parsed.hosting.rewrites : [];
  const apiRule = rewrites.find((r) => r?.source === '/api/**');
  const apiTargetServiceId = typeof apiRule?.run?.serviceId === 'string' ? apiRule.run.serviceId : null;
  const apiTargetRegion = typeof apiRule?.run?.region === 'string' ? apiRule.run.region : null;
  const apiRewriteConfigured = Boolean(
    apiRule && apiTargetServiceId === cfg.cloudRunServiceId && apiTargetRegion === cfg.cloudRunRegion
  );

  if (!apiRule) {
    issues.push('Missing `/api/**` rewrite rule in firebase.json.');
  } else if (!apiRewriteConfigured) {
    issues.push(
      `\`/api/**\` points to ${apiTargetServiceId || 'none'}@${apiTargetRegion || 'none'} instead of ${cfg.cloudRunServiceId}@${cfg.cloudRunRegion}.`
    );
  }

  const existingSources = new Set(rewrites.map((r) => String(r?.source || '')));
  const missingPaths = cfg.rewritePaths.filter((p) => !existingSources.has(p));
  if (missingPaths.length > 0) {
    issues.push(`Missing rewrite rule(s): ${missingPaths.join(', ')}`);
  }

  const spaIdx = rewrites.findIndex((r) => r?.source === '**' && r?.destination === '/index.html');
  const apiIdx = rewrites.findIndex((r) => r?.source === '/api/**');
  const spaFallbackLast = cfg.spaFallback
    ? spaIdx >= 0 && spaIdx === rewrites.length - 1 && (apiIdx === -1 || apiIdx < spaIdx)
    : true;
  if (cfg.spaFallback && spaIdx === -1) {
    issues.push('SPA fallback (`** -> /index.html`) is missing from firebase.json.');
  } else if (cfg.spaFallback && !spaFallbackLast) {
    issues.push('SPA fallback (`** -> /index.html`) must appear AFTER `/api/**` and backend rewrites.');
  }

  const expectedNormalized = JSON.stringify(buildFirebaseJsonObject(cfg));
  const diskNormalized = JSON.stringify(parsed);
  const inSyncWithConfig = expectedNormalized === diskNormalized && issues.length === 0;
  if (expectedNormalized !== diskNormalized && issues.length === 0) {
    issues.push('On-disk firebase.json differs from current Admin Hosting settings.');
  }

  return {
    validJson: true,
    inSyncWithConfig,
    apiRewriteConfigured,
    apiTargetServiceId,
    apiTargetRegion,
    spaFallbackLast,
    rewriteCount: rewrites.length,
    missingPaths,
    issues,
    syncedNow,
  };
}

function auditAllowedOrigins(cfg: FirebaseHostingConfig): FirebaseAllowedOriginsAudit {
  const raw = String(process.env.ALLOWED_ORIGINS || '').trim();
  const configuredOrigins = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const requiredSet = new Set<string>([
    `https://${cfg.customDomain}`,
    `https://${cfg.wwwDomain}`,
    `https://${cfg.projectId}.web.app`,
    `https://${cfg.projectId}.firebaseapp.com`,
  ]);
  if (cfg.cloudRunServiceUrl) {
    requiredSet.add(cfg.cloudRunServiceUrl);
  }
  const requiredOrigins = Array.from(requiredSet);

  const normalizedConfigured = new Set(
    configuredOrigins.map((o) => {
      try {
        return new URL(o.includes('://') ? o : `https://${o}`).origin.toLowerCase();
      } catch {
        return o.toLowerCase();
      }
    })
  );

  const insecureEntries = configuredOrigins.filter(
    (entry) => entry === '*' || entry.toLowerCase().startsWith('http://')
  );
  const missingOrigins = requiredOrigins.filter(
    (reqOrigin) => !normalizedConfigured.has(reqOrigin.toLowerCase())
  );

  return {
    configuredRawPresent: Boolean(raw),
    configuredOrigins,
    requiredOrigins,
    missingOrigins,
    insecureEntries,
    xFhRequestedHostSupported: true,
    allRequiredPresent: missingOrigins.length === 0 && insecureEntries.length === 0,
    recommendedEnvValue: requiredOrigins.join(','),
  };
}

async function probeHealthEndpoint(params: {
  id: FirebaseHealthProbeItem['id'];
  label: string;
  url: string;
  configured: boolean;
}): Promise<FirebaseHealthProbeItem> {
  const { id, label, url, configured } = params;
  if (!configured || !url) {
    return {
      id,
      label,
      url: url || '',
      configured: false,
      reachable: false,
      healthyJson: false,
      statusCode: null,
      latencyMs: null,
      error: 'URL not configured (optional Cloud Run direct HTTPS URL).',
    };
  }
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - started;
    let healthyJson = false;
    if (res.ok) {
      const ct = String(res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('application/json')) {
        const json = (await res.json().catch(() => null)) as any;
        healthyJson = Boolean(json && (json.ok === true || json.status === 'healthy'));
      }
    }
    return {
      id,
      label,
      url,
      configured: true,
      reachable: res.status >= 200 && res.status < 400,
      healthyJson,
      statusCode: res.status,
      latencyMs,
      error: res.ok
        ? healthyJson
          ? null
          : 'Endpoint returned HTTP 200 without expected JSON health payload (check SPA rewrite order).'
        : `HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    clearTimeout(timer);
    return {
      id,
      label,
      url,
      configured: true,
      reachable: false,
      healthyJson: false,
      statusCode: null,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : 'Health probe failed',
    };
  }
}

export async function verifyFirebaseHostingAndBackendSync(opts?: {
  syncRewritesIfRequested?: boolean;
  cloudRunServiceUrl?: string;
}): Promise<{
  report: FirebaseSyncVerificationReport;
  snapshot: FirebaseHostingStatusSnapshot;
}> {
  if (typeof opts?.cloudRunServiceUrl === 'string') {
    const trimmed = opts.cloudRunServiceUrl.trim();
    updateFirebaseHostingConfig(
      { cloudRunServiceUrl: trimmed ? sanitizeCloudRunServiceUrl(trimmed) : '' },
      'admin'
    );
  }
  const cfg = getFirebaseHostingConfig();
  let syncedNow = false;
  if (opts?.syncRewritesIfRequested) {
    const wr = writeFirebaseConfigFilesToDisk(cfg);
    syncedNow = wr.written;
  }

  const rewritesAudit = auditFirebaseJsonRewrites(cfg, syncedNow);
  const allowedOriginsAudit = auditAllowedOrigins(cfg);

  const localPort = Number(process.env.PORT || 3000) || 3000;
  const safeCloudRunUrl = sanitizeCloudRunServiceUrl(cfg.cloudRunServiceUrl || '');

  const healthProbes = await Promise.all([
    probeHealthEndpoint({
      id: 'local_api',
      label: 'Express Backend (/api/health)',
      url: `http://127.0.0.1:${localPort}/api/health`,
      configured: true,
    }),
    probeHealthEndpoint({
      id: 'cloud_run_direct',
      label: 'Cloud Run Direct Service (/api/health)',
      url: safeCloudRunUrl ? `${safeCloudRunUrl}/api/health` : '',
      configured: Boolean(safeCloudRunUrl),
    }),
    probeHealthEndpoint({
      id: 'firebase_web_app',
      label: `Firebase Rewrite (${cfg.projectId}.web.app/api/health)`,
      url: `https://${cfg.projectId}.web.app/api/health`,
      configured: PROJECT_ID_RE.test(cfg.projectId),
    }),
    probeHealthEndpoint({
      id: 'custom_domain',
      label: `Custom Domain (${cfg.customDomain}/api/health)`,
      url: HOSTNAME_RE.test(cfg.customDomain) ? `https://${cfg.customDomain}/api/health` : '',
      configured: HOSTNAME_RE.test(cfg.customDomain),
    }),
  ]);

  const localHealthy = Boolean(healthProbes.find((p) => p.id === 'local_api')?.healthyJson);
  const hostingRewriteHealthy = Boolean(
    healthProbes.find((p) => p.id === 'firebase_web_app')?.healthyJson ||
      healthProbes.find((p) => p.id === 'custom_domain')?.healthyJson
  );
  const overallReady =
    rewritesAudit.inSyncWithConfig &&
    rewritesAudit.apiRewriteConfigured &&
    rewritesAudit.spaFallbackLast &&
    localHealthy;

  const summary = `Rewrites ${
    rewritesAudit.inSyncWithConfig ? 'synced' : 'need sync'
  } (${cfg.cloudRunServiceId}@${cfg.cloudRunRegion}); Local API ${
    localHealthy ? 'healthy' : 'error'
  }; Hosting /api/health ${
    hostingRewriteHealthy ? 'returning JSON 200' : 'pending deploy/DNS'
  }; ALLOWED_ORIGINS ${
    allowedOriginsAudit.allRequiredPresent
      ? 'covers all required origins'
      : `missing ${allowedOriginsAudit.missingOrigins.length} origin(s) in env`
  }.`;

  const report: FirebaseSyncVerificationReport = {
    checkedAt: new Date().toISOString(),
    rewritesAudit,
    allowedOriginsAudit,
    healthProbes,
    overallReady,
    summary,
  };
  lastVerificationReport = report;

  appendFirebaseLog({
    action: 'verify_sync',
    status: overallReady && allowedOriginsAudit.allRequiredPresent ? 'success' : 'info',
    message: summary,
  });

  return {
    report,
    snapshot: await getFirebaseHostingStatusSnapshot(),
  };
}
