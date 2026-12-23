import React, { useMemo, useState } from 'react';
import {
  X,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Database,
  Cloud,
  RefreshCw,
  ShieldCheck,
  Terminal,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

export interface DeploymentEnvReadiness {
  hasSupabaseUrl?: boolean;
  hasSupabaseSecretKey?: boolean;
  hasSupabasePublishableKey?: boolean;
  hasCronSecret?: boolean;
  hasGeminiKey?: boolean;
  hasLedgerSecret?: boolean;
  hasAdminPasscode?: boolean;
}

export interface DeploymentStatusSnapshot {
  connected?: boolean;
  mode?: 'supabase' | 'local_json_fallback';
  supabaseUrl?: string;
  latencyMs?: number | null;
  lastSyncAt?: string | null;
  jwksReachable?: boolean;
  lastError?: string | null;
  envReadiness?: DeploymentEnvReadiness;
}

interface DeploymentChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: DeploymentStatusSnapshot | null;
  onRefreshStatus?: () => void;
  isRefreshing?: boolean;
  onCopySqlSchema?: () => void;
}

interface EnvVarSpec {
  key: string;
  placeholder: string;
  required: boolean;
  description: string;
  scope: 'Vercel & Local' | 'Client (Public)' | 'Server Secret';
  isReady?: boolean;
}

const CHECKLIST_STORAGE_KEY = 'aptfleet_deploy_checklist_v1';

const MANUAL_STEPS = [
  {
    id: 'supabase_schema',
    title: 'Run Supabase SQL Schema',
    detail: 'Execute the Aptfleet SQL schema inside Supabase SQL Editor to create all aptfleet_* tables and indexes.',
  },
  {
    id: 'supabase_buckets',
    title: 'Verify Supabase Storage Buckets',
    detail: 'Confirm aptfleet-media (public read) and aptfleet-backups (private) exist inside Supabase Storage.',
  },
  {
    id: 'vercel_import',
    title: 'Import Repository to Vercel',
    detail: 'Connect the GitHub repository to Vercel. Keep framework as Vite and verify vercel.json rewrites /api/* to api/index.ts.',
  },
  {
    id: 'vercel_env',
    title: 'Paste Environment Variables into Vercel',
    detail: 'Add every required variable below inside Vercel Project Settings → Environment Variables (Production & Preview).',
  },
  {
    id: 'cron_verify',
    title: 'Enable & Test Vercel Cron Dispatch',
    detail: 'Verify vercel.json schedules /api/cron/vercel-dispatch and sends Authorization: Bearer $CRON_SECRET.',
  },
  {
    id: 'domain_https',
    title: 'Bind Production Domain & HTTPS',
    detail: 'Point aptfleet.store DNS to Vercel, verify SSL certificate issuance, and update APP_URL to https://aptfleet.store.',
  },
];

export const DeploymentChecklistModal: React.FC<DeploymentChecklistModalProps> = ({
  isOpen,
  onClose,
  status,
  onRefreshStatus,
  isRefreshing = false,
  onCopySqlSchema,
}) => {
  const { showToast } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const envVars: EnvVarSpec[] = useMemo(() => {
    const r = status?.envReadiness || {};
    const urlValue = status?.supabaseUrl || 'https://your-project-ref.supabase.co';
    return [
      {
        key: 'SUPABASE_URL',
        placeholder: urlValue,
        required: true,
        scope: 'Vercel & Local',
        description: 'Project API URL from Supabase Settings → API.',
        isReady: r.hasSupabaseUrl,
      },
      {
        key: 'VITE_SUPABASE_URL',
        placeholder: urlValue,
        required: true,
        scope: 'Client (Public)',
        description: 'Public browser Supabase URL used by the Vite bundle.',
        isReady: r.hasSupabaseUrl,
      },
      {
        key: 'SUPABASE_PUBLISHABLE_KEY',
        placeholder: '<your-supabase-anon-or-publishable-key>',
        required: true,
        scope: 'Vercel & Local',
        description: 'Public anon/publishable key from Supabase API settings.',
        isReady: r.hasSupabasePublishableKey,
      },
      {
        key: 'VITE_SUPABASE_PUBLISHABLE_KEY',
        placeholder: '<your-supabase-anon-or-publishable-key>',
        required: true,
        scope: 'Client (Public)',
        description: 'Browser-safe publishable key for Vite client auth/realtime.',
        isReady: r.hasSupabasePublishableKey,
      },
      {
        key: 'SUPABASE_SECRET_KEY',
        placeholder: '<your-supabase-service-role-secret-key>',
        required: true,
        scope: 'Server Secret',
        description: 'Server-only key enabling live DB sync and storage backups.',
        isReady: r.hasSupabaseSecretKey,
      },
      {
        key: 'CRON_SECRET',
        placeholder: '<generate-32-byte-random-hex>',
        required: true,
        scope: 'Server Secret',
        description: 'Bearer secret protecting /api/cron/vercel-dispatch on Vercel.',
        isReady: r.hasCronSecret,
      },
      {
        key: 'APEX_LEDGER_SECRET',
        placeholder: '<generate-32-byte-random-hex>',
        required: true,
        scope: 'Server Secret',
        description: 'HMAC signing secret for wallet, deposit, and game session integrity.',
        isReady: r.hasLedgerSecret,
      },
      {
        key: 'LEDGER_HMAC_SECRET',
        placeholder: '<generate-32-byte-random-hex>',
        required: true,
        scope: 'Server Secret',
        description: 'Secondary HMAC verification secret for financial ledger proofs.',
        isReady: r.hasLedgerSecret,
      },
      {
        key: 'ADMIN_ACCESS_PASSCODE',
        placeholder: '<strong-admin-passcode-min-12-chars>',
        required: true,
        scope: 'Server Secret',
        description: 'Required passcode for elevated admin dashboard access.',
        isReady: r.hasAdminPasscode,
      },
      {
        key: 'GEMINI_API_KEY',
        placeholder: '<your-gemini-api-key>',
        required: false,
        scope: 'Server Secret',
        description: 'Powers AI blog writer, chatbot, and Admin Gemini Game Generator.',
        isReady: r.hasGeminiKey,
      },
      {
        key: 'APP_URL',
        placeholder: 'https://aptfleet.store',
        required: true,
        scope: 'Vercel & Local',
        description: 'Canonical public URL for OAuth redirects, sitemaps, and emails.',
        isReady: undefined,
      },
    ];
  }, [status]);

  if (!isOpen) return null;

  const toggleStep = (id: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`Copied ${label} to clipboard.`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      showToast('Clipboard permission blocked by browser.', 'error');
    }
  };

  const fullEnvTemplate = envVars.map((v) => `${v.key}=${v.placeholder}`).join('\n');
  const cronCurlSnippet = `curl -X POST https://aptfleet.store/api/cron/vercel-dispatch \\\n  -H "Authorization: Bearer $CRON_SECRET"`;

  const completedStepsCount = MANUAL_STEPS.filter((s) => checkedMap[s.id]).length;
  const requiredEnvVars = envVars.filter((v) => v.required && typeof v.isReady === 'boolean');
  const readyEnvCount = requiredEnvVars.filter((v) => v.isReady).length;
  const progressPct = Math.round(
    ((completedStepsCount + readyEnvCount) / Math.max(1, MANUAL_STEPS.length + requiredEnvVars.length)) * 100
  );

  const isConnected = Boolean(status?.connected);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5">
      <div
        className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-zinc-950 border-zinc-800 text-zinc-100'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Cloud className="w-5 h-5 text-blue-500" />
              <h2 className="font-heading font-black text-lg sm:text-xl tracking-tight">
                Vercel & Supabase Deployment Checklist
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isConnected
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {isConnected ? 'Supabase Live' : 'Local Fallback Active'}
              </span>
            </div>
            <p className={`text-xs sm:text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              Automated launch checklist with live environment checks and copyable configuration templates (secrets are never exposed).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onRefreshStatus && (
              <button
                type="button"
                onClick={onRefreshStatus}
                disabled={isRefreshing}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  isLight
                    ? 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                    : 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                Re-check
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                isLight
                  ? 'border-slate-300 hover:bg-slate-100 text-slate-600'
                  : 'border-zinc-700 hover:bg-zinc-800 text-zinc-400'
              }`}
              aria-label="Close deployment checklist"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Overall Readiness Bar */}
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/50 border-zinc-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-bold">Deployment Readiness</span>
              </div>
              <span className="text-xs font-mono font-bold text-blue-500">
                {progressPct}% ({readyEnvCount}/{requiredEnvVars.length} checks · {completedStepsCount}/{MANUAL_STEPS.length} steps)
              </span>
            </div>
            <div className={`w-full h-2.5 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-zinc-800'}`}>
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className={`rounded-xl px-3 py-2 border ${isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'}`}>
                <span className="text-zinc-500 block">DB Mode</span>
                <span className="font-bold">{isConnected ? 'Supabase Live' : 'JSON Fallback'}</span>
              </div>
              <div className={`rounded-xl px-3 py-2 border ${isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'}`}>
                <span className="text-zinc-500 block">Latency</span>
                <span className="font-mono font-bold">{status?.latencyMs != null ? `${status.latencyMs} ms` : '—'}</span>
              </div>
              <div className={`rounded-xl px-3 py-2 border ${isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'}`}>
                <span className="text-zinc-500 block">JWKS Auth</span>
                <span className={`font-bold ${status?.jwksReachable ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {status?.jwksReachable ? 'Reachable' : 'Pending'}
                </span>
              </div>
              <div className={`rounded-xl px-3 py-2 border ${isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'}`}>
                <span className="text-zinc-500 block">Last Sync</span>
                <span className="font-mono font-bold truncate block">
                  {status?.lastSyncAt ? new Date(status.lastSyncAt).toLocaleTimeString() : 'Not yet'}
                </span>
              </div>
            </div>
          </div>

          {/* Environment Variables Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-500" />
                <h3 className="font-bold text-sm sm:text-base">Environment Variables (.env / Vercel Settings)</h3>
              </div>
              <button
                type="button"
                onClick={() => copyText('ALL_ENV', fullEnvTemplate, '.env template')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
              >
                {copiedKey === 'ALL_ENV' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy All .env Template
              </button>
            </div>
            <div className={`rounded-2xl border divide-y overflow-hidden ${isLight ? 'border-slate-200 divide-slate-200' : 'border-zinc-800 divide-zinc-800'}`}>
              {envVars.map((env) => (
                <div
                  key={env.key}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 ${
                    isLight ? 'bg-white hover:bg-slate-50' : 'bg-zinc-950 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-xs font-mono font-bold text-blue-500">{env.key}</code>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                          env.required
                            ? 'bg-red-500/10 text-red-500 border-red-500/20'
                            : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                        }`}
                      >
                        {env.required ? 'Required' : 'Optional'}
                      </span>
                      <span className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
                        {env.scope}
                      </span>
                      {typeof env.isReady === 'boolean' && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                            env.isReady ? 'text-emerald-500' : 'text-amber-500'
                          }`}
                        >
                          {env.isReady ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                          {env.isReady ? 'Detected' : 'Missing'}
                        </span>
                      )}
                    </div>
                    <p className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>{env.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(env.key, `${env.key}=${env.placeholder}`, env.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shrink-0 transition cursor-pointer ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 hover:bg-slate-100 text-slate-700'
                        : 'bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200'
                    }`}
                  >
                    {copiedKey === env.key ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === env.key ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Deployment Steps */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm sm:text-base">Launch Steps</h3>
              {onCopySqlSchema && (
                <button
                  type="button"
                  onClick={onCopySqlSchema}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  Copy Supabase SQL Schema
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {MANUAL_STEPS.map((step) => {
                const done = Boolean(checkedMap[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleStep(step.id)}
                    className={`text-left rounded-2xl border p-3.5 transition flex items-start gap-3 cursor-pointer ${
                      done
                        ? isLight
                          ? 'bg-emerald-50/70 border-emerald-300'
                          : 'bg-emerald-500/10 border-emerald-500/30'
                        : isLight
                        ? 'bg-white border-slate-200 hover:border-blue-300'
                        : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className={`w-5 h-5 shrink-0 mt-0.5 ${isLight ? 'text-slate-400' : 'text-zinc-600'}`} />
                    )}
                    <div className="space-y-0.5">
                      <div className={`text-xs sm:text-sm font-bold ${done ? 'line-through opacity-75' : ''}`}>
                        {step.title}
                      </div>
                      <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                        {step.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cron Dispatch Verification Snippet */}
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              isLight ? 'bg-slate-900 text-slate-100 border-slate-800' : 'bg-black border-zinc-800 text-zinc-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                <Terminal className="w-3.5 h-3.5" />
                Verify Vercel Cron Dispatch Endpoint
              </span>
              <button
                type="button"
                onClick={() => copyText('CRON_CURL', cronCurlSnippet, 'cron curl command')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white cursor-pointer"
              >
                {copiedKey === 'CRON_CURL' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                Copy
              </button>
            </div>
            <pre className="text-[11px] font-mono overflow-x-auto whitespace-pre-wrap text-emerald-300">
              {cronCurlSnippet}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3 text-xs">
            <a
              href="https://vercel.com/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-500 hover:underline font-semibold"
            >
              Vercel Console <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-500 hover:underline font-semibold"
            >
              Supabase Console <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
