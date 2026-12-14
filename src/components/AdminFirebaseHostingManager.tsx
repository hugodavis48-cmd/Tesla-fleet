import React, { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  RefreshCw,
  Rocket,
  Save,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Globe,
  FileCode2,
  Hammer,
  Unplug,
  Activity,
  BookOpen,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getMemorySessionToken } from '../lib/sessionMemory';

interface FirebaseLogEntry {
  id: string;
  timestamp: string;
  action: string;
  status: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

interface FirebaseHostingConfig {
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
  lastDeployStatus: 'idle' | 'synced' | 'built' | 'deployed' | 'error';
  lastDeployMessage: string | null;
  updatedAt: string;
}

interface FirebaseHealthProbeItem {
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

interface FirebaseSyncVerificationReport {
  checkedAt: string;
  rewritesAudit: {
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
  };
  allowedOriginsAudit: {
    configuredRawPresent: boolean;
    configuredOrigins: string[];
    requiredOrigins: string[];
    missingOrigins: string[];
    insecureEntries: string[];
    xFhRequestedHostSupported: boolean;
    allRequiredPresent: boolean;
    recommendedEnvValue: string;
  };
  healthProbes: FirebaseHealthProbeItem[];
  overallReady: boolean;
  summary: string;
}

interface FirebaseStatusResponse {
  success?: boolean;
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

export const AdminFirebaseHostingManager: React.FC<{ onOpenReadme?: () => void }> = ({
  onOpenReadme,
}) => {
  const { showToast } = useApp();
  const { isLight } = useTheme();

  const [snapshot, setSnapshot] = useState<FirebaseStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);

  // Editable form state
  const [projectId, setProjectId] = useState('optimal-bongo-ncf5x');
  const [publicDir, setPublicDir] = useState('dist');
  const [cloudRunServiceId, setCloudRunServiceId] = useState('aptfleet-api');
  const [cloudRunRegion, setCloudRunRegion] = useState('us-central1');
  const [cloudRunServiceUrl, setCloudRunServiceUrl] = useState('');
  const [customDomain, setCustomDomain] = useState('aptfleet.store');
  const [wwwDomain, setWwwDomain] = useState('www.aptfleet.store');
  const [rewritePathsText, setRewritePathsText] = useState(
    '/api/**\n/uploads/**\n/apps-files/**\n/generated-blog/**\n/sitemap.xml\n/rss.xml\n/robots.txt\n/BingSiteAuth.xml'
  );
  const [autoSyncOnChange, setAutoSyncOnChange] = useState(true);
  const [spaFallback, setSpaFallback] = useState(true);
  const [cleanUrls, setCleanUrls] = useState(false);
  const [trailingSlash, setTrailingSlash] = useState(false);

  const [cliOutput, setCliOutput] = useState<string | null>(null);
  const [isVerifyingSync, setIsVerifyingSync] = useState(false);
  const [verificationReport, setVerificationReport] = useState<FirebaseSyncVerificationReport | null>(null);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const hydrateForm = (cfg: FirebaseHostingConfig) => {
    setProjectId(cfg.projectId || 'optimal-bongo-ncf5x');
    setPublicDir(cfg.publicDir || 'dist');
    setCloudRunServiceId(cfg.cloudRunServiceId || 'aptfleet-api');
    setCloudRunRegion(cfg.cloudRunRegion || 'us-central1');
    setCloudRunServiceUrl(cfg.cloudRunServiceUrl || '');
    setCustomDomain(cfg.customDomain || 'aptfleet.store');
    setWwwDomain(cfg.wwwDomain || 'www.aptfleet.store');
    setRewritePathsText((cfg.rewritePaths || []).join('\n'));
    setAutoSyncOnChange(cfg.autoSyncOnChange !== false);
    setSpaFallback(cfg.spaFallback !== false);
    setCleanUrls(Boolean(cfg.cleanUrls));
    setTrailingSlash(Boolean(cfg.trailingSlash));
  };

  const fetchStatus = useCallback(
    async (applyForm = false) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/firebase/status', {
          credentials: 'include',
          headers: authHeaders(),
        });
        if (!res.ok) return;
        const data = (await res.json()) as FirebaseStatusResponse;
        setSnapshot(data);
        if (data.lastVerificationReport) {
          setVerificationReport(data.lastVerificationReport);
        }
        if (applyForm && data.config) {
          hydrateForm(data.config);
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    },
    [authHeaders]
  );

  useEffect(() => {
    void fetchStatus(true);
    const onLiveSync = (ev: Event) => {
      const detail = (ev as CustomEvent<{ scopes?: string[] }>)?.detail;
      const scopes = Array.isArray(detail?.scopes) ? detail.scopes : [];
      if (
        scopes.includes('all') ||
        scopes.includes('firebase_hosting') ||
        scopes.includes('firebase_hosting_config') ||
        scopes.includes('domain_sync') ||
        scopes.includes('domain_sync_config')
      ) {
        void fetchStatus(true);
      }
    };
    window.addEventListener('apex:live-sync', onLiveSync);
    return () => window.removeEventListener('apex:live-sync', onLiveSync);
  }, [fetchStatus]);

  const buildPayload = () => {
    const rewritePaths = rewritePathsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      projectId: projectId.trim(),
      publicDir: publicDir.trim() || 'dist',
      cloudRunServiceId: cloudRunServiceId.trim() || 'aptfleet-api',
      cloudRunRegion: cloudRunRegion.trim() || 'us-central1',
      cloudRunServiceUrl: cloudRunServiceUrl.trim(),
      customDomain: customDomain.trim().toLowerCase(),
      wwwDomain: wwwDomain.trim().toLowerCase(),
      rewritePaths,
      autoSyncOnChange,
      spaFallback,
      cleanUrls,
      trailingSlash,
    };
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const res = await fetch('/api/admin/firebase/connect', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(buildPayload()),
      });
      const data = await res.json();
      if (data.config) {
        setSnapshot(data);
        hydrateForm(data.config);
      }
      if (res.ok && data.success) {
        showToast(data.message || 'Connected & synchronized Firebase project.', 'success');
      } else {
        showToast(data.message || data.error || 'Could not connect Firebase project.', 'error');
      }
    } catch {
      showToast('Failed to reach Firebase connect endpoint.', 'error');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/firebase/config', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ ...buildPayload(), writeFilesNow: true }),
      });
      const data = await res.json();
      if (data.config) {
        setSnapshot(data);
        hydrateForm(data.config);
      }
      if (res.ok && data.success) {
        showToast(data.message || 'Firebase Hosting configuration updated across files.', 'success');
      } else {
        showToast(data.error || 'Failed to update Firebase config.', 'error');
      }
    } catch {
      showToast('Error updating Firebase configuration.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAutoSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/admin/firebase/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });
      const data = await res.json();
      if (data.config) {
        setSnapshot(data);
      }
      if (res.ok && data.success) {
        showToast(
          data.message || 'Auto-synchronized firebase.json, .firebaserc, index.html, and database.',
          'success'
        );
      } else {
        showToast(data.message || data.error || 'Firebase sync warning.', 'info');
      }
    } catch {
      showToast('Sync endpoint unreachable.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeploy = async (mode: 'sync_and_build' | 'full_deploy') => {
    setIsDeploying(true);
    setCliOutput(null);
    try {
      const res = await fetch('/api/admin/firebase/deploy', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (data.snapshot) {
        setSnapshot(data.snapshot);
      }
      const combined = [data.buildOutput, data.deployOutput].filter(Boolean).join('\n\n');
      if (combined) setCliOutput(combined);
      if (res.ok && data.success) {
        showToast(data.message || 'Build & deploy workflow completed.', 'success');
      } else {
        showToast(data.message || data.error || 'Build/deploy returned an error.', 'error');
      }
    } catch {
      showToast('Failed to run Firebase build/deploy.', 'error');
    } finally {
      setIsDeploying(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      const res = await fetch('/api/admin/firebase/disconnect', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.config) setSnapshot(data);
      showToast(data.message || 'Firebase auto-sync paused.', 'info');
    } catch {
      showToast('Failed to pause Firebase connection.', 'error');
    }
  };

  const handleVerifyHealthAndSync = async (syncRewrites = false) => {
    setIsVerifyingSync(true);
    try {
      const res = await fetch('/api/admin/firebase/verify-sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          syncRewrites,
          cloudRunServiceUrl: cloudRunServiceUrl.trim(),
        }),
      });
      const data = await res.json();
      if (data.config) setSnapshot(data);
      if (data.report) {
        setVerificationReport(data.report);
        showToast(
          data.report.summary || 'Verified /api/health, ALLOWED_ORIGINS & firebase.json rewrites.',
          data.report.overallReady ? 'success' : 'info'
        );
      } else {
        showToast(data?.error || 'Verification check failed.', 'error');
      }
    } catch {
      showToast('Could not contact Firebase verification endpoint.', 'error');
    } finally {
      setIsVerifyingSync(false);
    }
  };

  const cfg = snapshot?.config;

  return (
    <div className="space-y-6">
      {/* Header Status & Primary Actions */}
      <div
        className={`p-5 rounded-3xl border flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-heading font-bold flex flex-wrap items-center gap-2">
                <span>Firebase Hosting Connect, Auto-Sync &amp; Deploy</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    cfg?.connected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {cfg?.connected ? `CONNECTED (${cfg.projectId})` : 'PAUSED'}
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                Persistently manage <code>firebase.json</code>, <code>.firebaserc</code>, Cloud Run rewrites, <code>index.html</code> canonical tags, production <code>/dist</code> builds, and Firebase Hosting deployments.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span
              className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${
                snapshot?.distStatus?.ready
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/35'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/35'
              }`}
            >
              <Hammer className="w-3 h-3" />
              <span>
                /{cfg?.publicDir || 'dist'}: {snapshot?.distStatus?.ready ? 'Built Ready' : 'Not Built Yet'}
              </span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${
                snapshot?.hostingReachability?.defaultReachable
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/35'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>
                {cfg?.projectId || 'optimal-bongo-ncf5x'}.web.app:{' '}
                {snapshot?.hostingReachability?.defaultReachable
                  ? `HTTP ${snapshot.hostingReachability.defaultStatusCode}`
                  : 'Pending Deploy'}
              </span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 ${
                snapshot?.cliStatus?.available
                  ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/35'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800'
              }`}
            >
              <span>
                Firebase CLI:{' '}
                {snapshot?.cliStatus?.available
                  ? `v${snapshot.cliStatus.version || 'ready'}`
                  : 'Local/CI CLI'}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchStatus(false)}
            disabled={isLoading}
            className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={isConnecting}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{isConnecting ? 'Connecting...' : 'Connect & Sync'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAutoSyncNow()}
            disabled={isSyncing}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing Files...' : 'Auto-Sync Files'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDeploy('sync_and_build')}
            disabled={isDeploying}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>{isDeploying ? 'Building...' : 'Build /dist'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDeploy('full_deploy')}
            disabled={isDeploying}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{isDeploying ? 'Deploying...' : 'Update & Deploy'}</span>
          </button>

          {cfg?.connected && (
            <button
              type="button"
              onClick={() => void handleDisconnect()}
              className="px-3 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-xs font-bold text-rose-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Unplug className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}

          {onOpenReadme && (
            <button
              type="button"
              onClick={onOpenReadme}
              className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>Deploy Guide</span>
            </button>
          )}
        </div>
      </div>

      {cfg?.lastDeployMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            cfg.lastDeployStatus === 'error'
              ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
              : cfg.lastDeployStatus === 'deployed'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : 'bg-sky-500/10 border-sky-500/35 text-sky-200'
          }`}
        >
          {cfg.lastDeployStatus === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold">Latest Firebase Hosting Status ({cfg.lastDeployStatus})</p>
            <p className="font-mono text-[11px] opacity-90">{cfg.lastDeployMessage}</p>
          </div>
        </div>
      )}

      {/* Automated Cloud Run /api/health, ALLOWED_ORIGINS & Rewrite Sync Verifier */}
      <div
        className={`p-5 rounded-3xl border space-y-4 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Cloud Run /api/health, ALLOWED_ORIGINS &amp; Rewrite Sync Verifier</span>
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              Probe live <code>/api/health</code> endpoints across Express, Cloud Run, <code>.web.app</code>, and <code>{customDomain || 'aptfleet.store'}</code>, inspect <code>ALLOWED_ORIGINS</code> + <code>x-fh-requested-host</code> coverage, and validate <code>firebase.json</code> rewrite ordering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleVerifyHealthAndSync(false)}
              disabled={isVerifyingSync}
              className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Activity className={`w-3.5 h-3.5 ${isVerifyingSync ? 'animate-spin' : ''}`} />
              <span>{isVerifyingSync ? 'Testing...' : 'Test /api/health & Origins'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleVerifyHealthAndSync(true)}
              disabled={isVerifyingSync}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingSync ? 'animate-spin' : ''}`} />
              <span>Sync Rewrites &amp; Verify All</span>
            </button>
          </div>
        </div>

        {verificationReport ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 text-xs">
            {/* 1. /api/health Probes */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-heading font-bold text-white">Cloud Run &amp; Hosting /api/health</span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {verificationReport.checkedAt.slice(11, 19)} UTC
                </span>
              </div>
              <div className="space-y-2 font-mono text-[11px]">
                {verificationReport.healthProbes.map((probe) => (
                  <div
                    key={probe.id}
                    className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-200 font-bold truncate">{probe.label}</span>
                      <span
                        className={
                          probe.healthyJson
                            ? 'text-emerald-400 shrink-0'
                            : probe.configured
                            ? 'text-amber-400 shrink-0'
                            : 'text-zinc-500 shrink-0'
                        }
                      >
                        {probe.healthyJson
                          ? `200 OK (${probe.latencyMs ?? 0}ms)`
                          : probe.configured
                          ? probe.statusCode
                            ? `HTTP ${probe.statusCode}`
                            : 'Unreachable'
                          : 'Not Set'}
                      </span>
                    </div>
                    {probe.error && <p className="text-[10px] text-amber-300 truncate">{probe.error}</p>}
                  </div>
                ))}
              </div>
            </div>

            {/* 2. ALLOWED_ORIGINS Audit */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading font-bold text-white">ALLOWED_ORIGINS &amp; Rewrite Headers</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    verificationReport.allowedOriginsAudit.allRequiredPresent
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {verificationReport.allowedOriginsAudit.allRequiredPresent ? 'Verified' : 'Update Env'}
                </span>
              </div>

              <div className="space-y-1.5 text-[11px] font-mono">
                <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <span className="text-zinc-400">x-fh-requested-host Guard</span>
                  <span className="text-emerald-400">Active in security.ts</span>
                </div>
                <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1">
                  <span className="text-zinc-400 block">Required HTTPS Origins:</span>
                  {verificationReport.allowedOriginsAudit.requiredOrigins.map((orig) => {
                    const missing = verificationReport.allowedOriginsAudit.missingOrigins.includes(orig);
                    return (
                      <div key={orig} className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-zinc-200 truncate">{orig}</span>
                        <span className={missing ? 'text-amber-400' : 'text-emerald-400'}>
                          {missing ? 'Missing in Env' : 'Covered'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(
                    `ALLOWED_ORIGINS=${verificationReport.allowedOriginsAudit.recommendedEnvValue}`
                  );
                  showToast('Copied recommended ALLOWED_ORIGINS string!', 'success');
                }}
                className="w-full px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Cloud Run ALLOWED_ORIGINS Env</span>
              </button>
            </div>

            {/* 3. firebase.json Rewrites Audit */}
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading font-bold text-white">firebase.json Rewrites Sync</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    verificationReport.rewritesAudit.inSyncWithConfig
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {verificationReport.rewritesAudit.inSyncWithConfig ? 'In Sync' : 'Sync Needed'}
                </span>
              </div>

              <div className="space-y-1.5 text-[11px] font-mono">
                <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <span className="text-zinc-400">/api/** &rarr; Cloud Run</span>
                  <span
                    className={
                      verificationReport.rewritesAudit.apiRewriteConfigured
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }
                  >
                    {verificationReport.rewritesAudit.apiRewriteConfigured
                      ? `${verificationReport.rewritesAudit.apiTargetServiceId}@${verificationReport.rewritesAudit.apiTargetRegion}`
                      : 'Mismatch'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <span className="text-zinc-400">SPA Fallback Last (** &rarr; /index.html)</span>
                  <span
                    className={
                      verificationReport.rewritesAudit.spaFallbackLast ? 'text-emerald-400' : 'text-rose-400'
                    }
                  >
                    {verificationReport.rewritesAudit.spaFallbackLast ? 'Valid Order' : 'Invalid Order'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <span className="text-zinc-400">Active Rewrite Rules</span>
                  <span className="text-zinc-100">{verificationReport.rewritesAudit.rewriteCount}</span>
                </div>
              </div>

              {verificationReport.rewritesAudit.issues.length > 0 && (
                <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-500/35 text-[10px] text-amber-200 space-y-0.5">
                  {verificationReport.rewritesAudit.issues.map((issue, idx) => (
                    <p key={idx}>• {issue}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            Click &ldquo;Test /api/health &amp; Origins&rdquo; or &ldquo;Sync Rewrites &amp; Verify All&rdquo; to inspect Cloud Run backend health, <code>ALLOWED_ORIGINS</code>, and <code>firebase.json</code> rewrite order.
          </p>
        )}
      </div>

      {/* Main Grid: Configuration Form + Live Config File Previews */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveConfig}
          className={`xl:col-span-6 p-5 rounded-3xl border space-y-4 ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/75 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Firebase Hosting &amp; Cloud Run Rewrite Settings</span>
            </h4>
            <button
              type="button"
              onClick={() => setAutoSyncOnChange(!autoSyncOnChange)}
              className={`px-3 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                autoSyncOnChange
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-400'
              }`}
            >
              {autoSyncOnChange ? (
                <ToggleRight className="w-4 h-4" />
              ) : (
                <ToggleLeft className="w-4 h-4" />
              )}
              <span>{autoSyncOnChange ? 'Auto-Sync ON' : 'Manual Sync'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-zinc-400 block mb-1">Firebase Project ID</label>
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="optimal-bongo-ncf5x"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Static Build Output Folder</label>
              <input
                type="text"
                value={publicDir}
                onChange={(e) => setPublicDir(e.target.value)}
                placeholder="dist"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Cloud Run Service ID</label>
              <input
                type="text"
                value={cloudRunServiceId}
                onChange={(e) => setCloudRunServiceId(e.target.value)}
                placeholder="aptfleet-api"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Cloud Run Region</label>
              <input
                type="text"
                value={cloudRunRegion}
                onChange={(e) => setCloudRunRegion(e.target.value)}
                placeholder="us-central1"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Primary Custom Domain</label>
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="aptfleet.store"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">WWW Domain Alias</label>
              <input
                type="text"
                value={wwwDomain}
                onChange={(e) => setWwwDomain(e.target.value)}
                placeholder="www.aptfleet.store"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-zinc-400 block mb-1">
                Cloud Run Direct Service URL (Optional · <code>https://*.run.app</code>)
              </label>
              <input
                type="url"
                value={cloudRunServiceUrl}
                onChange={(e) => setCloudRunServiceUrl(e.target.value)}
                placeholder="https://aptfleet-api-xxxxxx-uc.a.run.app"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-zinc-400 block mb-1">
                Backend Rewrite Paths (Routed to Cloud Run before SPA fallback)
              </label>
              <textarea
                rows={4}
                value={rewritePathsText}
                onChange={(e) => setRewritePathsText(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-emerald-300 font-mono text-[11px]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={spaFallback}
                  onChange={(e) => setSpaFallback(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>SPA Fallback (** &rarr; /index.html)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={cleanUrls}
                  onChange={(e) => setCleanUrls(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>cleanUrls</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={trailingSlash}
                  onChange={(e) => setTrailingSlash(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>trailingSlash</span>
              </label>
            </div>
          </div>

          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Updates automatically persist to <code>firebase.json</code>, <code>.firebaserc</code>,{' '}
            <code>index.html</code>, domain verification settings, and Supabase state so all pages stay in sync.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving & Syncing...' : 'Update & Sync Config Files'}</span>
            </button>

            <a
              href={`https://console.firebase.google.com/project/${encodeURIComponent(projectId || 'optimal-bongo-ncf5x')}/hosting/sites`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5"
            >
              <span>Firebase Hosting Console</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
            </a>
          </div>
        </form>

        {/* Synced File Previews + Activity Logs */}
        <div
          className={`xl:col-span-6 p-5 rounded-3xl border space-y-4 ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/75 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-sky-400" />
              <span>Synced Disk Files (firebase.json &amp; .firebaserc)</span>
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (!snapshot?.firebaseJson) return;
                  void navigator.clipboard.writeText(snapshot.firebaseJson);
                  showToast('Copied firebase.json to clipboard.', 'success');
                }}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy firebase.json</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const cmd = `npm run build && firebase deploy --only hosting --project ${projectId || 'optimal-bongo-ncf5x'}`;
                  void navigator.clipboard.writeText(cmd);
                  showToast('Copied deploy CLI command.', 'success');
                }}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-[11px] font-semibold text-amber-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Deploy CLI</span>
              </button>
            </div>
          </div>

          <pre className="max-h-56 overflow-auto rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 font-mono text-[11px] text-emerald-300 leading-relaxed">
            {snapshot?.firebaseJson || 'Loading firebase.json...'}
          </pre>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono">
            <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1">
              <span className="text-zinc-500 uppercase text-[10px] block">.firebaserc</span>
              <pre className="text-cyan-300 whitespace-pre-wrap">
                {snapshot?.firebasercJson || '{\n  "projects": {\n    "default": "optimal-bongo-ncf5x"\n  }\n}'}
              </pre>
            </div>
            <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1">
              <span className="text-zinc-500 uppercase text-[10px] block">Sync Timestamps</span>
              <div className="text-zinc-300 space-y-0.5">
                <div>Last Sync: {cfg?.lastSyncedAt ? cfg.lastSyncedAt.slice(0, 19).replace('T', ' ') : 'Ready'}</div>
                <div>Last Deploy: {cfg?.lastDeployedAt ? cfg.lastDeployedAt.slice(0, 19).replace('T', ' ') : 'Pending CLI'}</div>
                <div>Dist Built: {snapshot?.distStatus?.builtAt ? snapshot.distStatus.builtAt.slice(0, 19).replace('T', ' ') : 'Not yet'}</div>
              </div>
            </div>
          </div>

          {cliOutput && (
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-amber-300 block">
                Build &amp; Deploy Output
              </span>
              <pre className="max-h-40 overflow-auto rounded-2xl bg-black border border-zinc-800 p-3 font-mono text-[10px] text-zinc-200 whitespace-pre-wrap">
                {cliOutput}
              </pre>
            </div>
          )}

          {/* Sync & Deploy Log */}
          <div className="pt-2 border-t border-zinc-800 space-y-2">
            <h5 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Firebase Connect &amp; Deploy Activity</span>
            </h5>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {(snapshot?.recentLogs || []).length === 0 ? (
                <p className="text-[11px] text-zinc-500">
                  No Firebase sync or deploy events yet. Click &ldquo;Connect &amp; Sync&rdquo; or &ldquo;Auto-Sync Files&rdquo;.
                </p>
              ) : (
                snapshot!.recentLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span
                        className={`font-bold uppercase ${
                          entry.status === 'success'
                            ? 'text-emerald-400'
                            : entry.status === 'error'
                            ? 'text-rose-400'
                            : entry.status === 'warning'
                            ? 'text-amber-400'
                            : 'text-cyan-400'
                        }`}
                      >
                        [{entry.action}]
                      </span>
                      <span className="text-zinc-500">
                        {entry.timestamp.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>
                    <p className="text-zinc-300">{entry.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
