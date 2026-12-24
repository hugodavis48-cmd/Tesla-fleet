import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Globe,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { GoogleAuthSetupConfig } from '../types';

interface GoogleAuthMeta {
  hasEnvApiKey: boolean;
  hasBundledFirebaseConfig: boolean;
  hasCustomApiKey: boolean;
  hasClientSecretConfigured: boolean;
  secretSource: 'env' | 'server_store' | 'none';
}

interface CookieSecuritySummary {
  httpOnly: true;
  secure: boolean;
  sameSite: 'Lax' | 'None';
  partitioned: boolean;
  isHttps: boolean;
}

export const AdminGoogleAuthPanel: React.FC = () => {
  const {
    authSecurityConfig,
    adminUpdateAuthSecurityConfig,
    adminFetchSecurityOverview,
    showToast,
  } = useApp();

  const isEnabled = authSecurityConfig.googleAuthEnabled === true;

  const [isExpanded, setIsExpanded] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSecretInput, setShowSecretInput] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [meta, setMeta] = useState<GoogleAuthMeta | null>(null);
  const [cookieSecurity, setCookieSecurity] = useState<CookieSecuritySummary | null>(null);

  const [draft, setDraft] = useState<GoogleAuthSetupConfig>({
    providerMode: authSecurityConfig.googleAuthConfig?.providerMode || 'firebase_popup',
    clientId: authSecurityConfig.googleAuthConfig?.clientId || '',
    apiKey: authSecurityConfig.googleAuthConfig?.apiKey || '',
    authDomain: authSecurityConfig.googleAuthConfig?.authDomain || '',
    projectId: authSecurityConfig.googleAuthConfig?.projectId || '',
    appId: authSecurityConfig.googleAuthConfig?.appId || '',
    storageBucket: authSecurityConfig.googleAuthConfig?.storageBucket || '',
    messagingSenderId: authSecurityConfig.googleAuthConfig?.messagingSenderId || '',
    authorizedRedirectUrl: authSecurityConfig.googleAuthConfig?.authorizedRedirectUrl || '',
  });
  const [googleClientSecretDraft, setGoogleClientSecretDraft] = useState('');

  useEffect(() => {
    const cfg = authSecurityConfig.googleAuthConfig;
    if (!cfg) return;
    setDraft((prev) => ({
      providerMode: cfg.providerMode || prev.providerMode || 'firebase_popup',
      clientId: cfg.clientId ?? prev.clientId ?? '',
      apiKey: cfg.apiKey ?? prev.apiKey ?? '',
      authDomain: cfg.authDomain ?? prev.authDomain ?? '',
      projectId: cfg.projectId ?? prev.projectId ?? '',
      appId: cfg.appId ?? prev.appId ?? '',
      storageBucket: cfg.storageBucket ?? prev.storageBucket ?? '',
      messagingSenderId: cfg.messagingSenderId ?? prev.messagingSenderId ?? '',
      authorizedRedirectUrl: cfg.authorizedRedirectUrl ?? prev.authorizedRedirectUrl ?? '',
    }));
  }, [authSecurityConfig.googleAuthConfig]);

  useEffect(() => {
    let active = true;
    void adminFetchSecurityOverview().then((ov) => {
      if (!active || !ov) return;
      if (ov.googleAuthMeta) setMeta(ov.googleAuthMeta);
      if (ov.cookieSecurity) setCookieSecurity(ov.cookieSecurity);
    });
    return () => {
      active = false;
    };
  }, [adminFetchSecurityOverview, isEnabled]);

  const handleToggleEnabled = async () => {
    setIsToggling(true);
    try {
      const res = await adminUpdateAuthSecurityConfig({
        googleAuthEnabled: !isEnabled,
      });
      if (res.googleAuthMeta) setMeta(res.googleAuthMeta);
      if (res.cookieSecurity) setCookieSecurity(res.cookieSecurity);
    } finally {
      setIsToggling(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await adminUpdateAuthSecurityConfig({
        googleAuthConfig: {
          ...draft,
          providerMode: draft.providerMode || 'firebase_popup',
        },
        ...(googleClientSecretDraft.trim()
          ? { googleClientSecret: googleClientSecretDraft.trim() }
          : {}),
      });
      if (res.success) {
        setGoogleClientSecretDraft('');
        if (res.googleAuthMeta) setMeta(res.googleAuthMeta);
        if (res.cookieSecurity) setCookieSecurity(res.cookieSecurity);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearSecret = async () => {
    setIsSaving(true);
    try {
      const res = await adminUpdateAuthSecurityConfig({ clearGoogleClientSecret: true });
      if (res.success && res.googleAuthMeta) {
        setMeta(res.googleAuthMeta);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const copyText = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    showToast(`${label} copied to clipboard`, 'success');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  const envSnippet = [
    `FIREBASE_API_KEY=${draft.apiKey || '<your-firebase-web-api-key>'}`,
    `GOOGLE_OAUTH_CLIENT_ID=${draft.clientId || '<your-google-oauth-client-id>.apps.googleusercontent.com'}`,
    `GOOGLE_OAUTH_CLIENT_SECRET=<add-in-vercel-env-secrets-never-commit>`,
  ].join('\n');

  const isConfigured = Boolean(
    meta?.hasCustomApiKey || meta?.hasEnvApiKey || meta?.hasBundledFirebaseConfig || draft.apiKey
  );

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 overflow-hidden text-xs">
      {/* Top Toggle & Status Row */}
      <div className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/95 border border-zinc-200 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white text-sm">Google Sign-In (OAuth)</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase border ${
                  isEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                }`}
              >
                {isEnabled ? 'Enabled · Live on Sign In' : 'Off (Default)'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase border ${
                  isConfigured
                    ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                    : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                }`}
              >
                {isConfigured ? 'Keys Ready' : 'Needs Setup'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Off by default so customers use email &amp; password until you configure your Google / Firebase keys and switch this on. Enforced on both the sign-in modal and server API.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isToggling}
            aria-pressed={isEnabled}
            onClick={handleToggleEnabled}
            className={`px-3.5 py-2 rounded-xl border font-bold text-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-60 ${
              isEnabled
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300 hover:bg-emerald-950/60'
                : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-zinc-500'
            }`}
          >
            {isToggling ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEnabled ? (
              <ToggleRight className="w-5 h-5 text-emerald-400" />
            ) : (
              <ToggleLeft className="w-5 h-5 text-zinc-500" />
            )}
            <span>{isEnabled ? 'Turn Off' : 'Turn On'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            <span>Setup &amp; Keys</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Live Cookie Security Strip (Vercel HTTPS clarity) */}
      <div className="px-3.5 py-2 bg-zinc-950/80 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <div className="flex flex-wrap items-center gap-2 text-zinc-300">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold text-white">Session Cookie Mode:</span>
          <span className="font-mono text-emerald-300">
            HttpOnly · {cookieSecurity?.secure ? 'Secure (HTTPS)' : 'Local HTTP'} · SameSite=
            {cookieSecurity?.sameSite || 'Lax'}
            {cookieSecurity?.partitioned ? ' · Partitioned' : ''}
          </span>
        </div>
        <span className="text-zinc-500">
          Standalone HTTPS domains (Vercel) automatically use <code className="text-zinc-300">HttpOnly; Secure; SameSite=Lax</code>
        </span>
      </div>

      {/* Expandable Setup Form */}
      {isExpanded && (
        <form onSubmit={handleSaveConfig} className="p-4 border-t border-zinc-800 bg-zinc-950/70 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Sign-In Provider Mode
              </label>
              <select
                value={draft.providerMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    providerMode: e.target.value as GoogleAuthSetupConfig['providerMode'],
                  }))
                }
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              >
                <option value="firebase_popup">Firebase Google Auth Popup (Recommended)</option>
                <option value="google_oauth">Google Cloud OAuth 2.0 Web Client</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Google OAuth Client ID (Web)
              </label>
              <input
                type="text"
                value={draft.clientId || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, clientId: e.target.value }))}
                placeholder="123456789-abc.apps.googleusercontent.com"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Firebase Web API Key (Public Browser Key)
              </label>
              <input
                type="text"
                value={draft.apiKey || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, apiKey: e.target.value }))}
                placeholder={
                  meta?.hasBundledFirebaseConfig
                    ? 'Leave blank to use bundled project config'
                    : 'AIzaSy...'
                }
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Firebase Auth Domain
              </label>
              <input
                type="text"
                value={draft.authDomain || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, authDomain: e.target.value }))}
                placeholder="your-project.firebaseapp.com"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Firebase Project ID
              </label>
              <input
                type="text"
                value={draft.projectId || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, projectId: e.target.value }))}
                placeholder="my-aptfleet-project"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Firebase App ID
              </label>
              <input
                type="text"
                value={draft.appId || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, appId: e.target.value }))}
                placeholder="1:123456789:web:abcdef"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Storage Bucket (Optional)
              </label>
              <input
                type="text"
                value={draft.storageBucket || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, storageBucket: e.target.value }))}
                placeholder="your-project.firebasestorage.app"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">
                Messaging Sender ID (Optional)
              </label>
              <input
                type="text"
                value={draft.messagingSenderId || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, messagingSenderId: e.target.value }))}
                placeholder="1234567890"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Authorized Domain / Redirect URL */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1.5">
                <Globe className="w-3 h-3 text-sky-400" />
                Authorized Domain / Redirect Reference (Add this to Firebase &amp; Google Console)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, authorizedRedirectUrl: currentOrigin }))
                  }
                  className="text-[10px] text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                >
                  Use current origin
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'origin',
                      draft.authorizedRedirectUrl || currentOrigin,
                      'Authorized domain URL'
                    )
                  }
                  className="inline-flex items-center gap-1 text-[10px] text-zinc-300 hover:text-white cursor-pointer"
                >
                  {copiedKey === 'origin' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Copy
                </button>
              </div>
            </div>
            <input
              type="url"
              value={draft.authorizedRedirectUrl || ''}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, authorizedRedirectUrl: e.target.value }))
              }
              placeholder={currentOrigin}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Write-only Server Client Secret */}
          <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[10px] font-mono text-zinc-300 uppercase flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-amber-400" />
                Google OAuth Client Secret (Optional · Write-Only Server Storage)
              </label>
              <span
                className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                  meta?.hasClientSecretConfigured
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                }`}
              >
                {meta?.secretSource === 'env'
                  ? 'Set via Vercel/Env Secret'
                  : meta?.secretSource === 'server_store'
                  ? 'Saved Securely on Server'
                  : 'Not Set'}
              </span>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showSecretInput ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={googleClientSecretDraft}
                  onChange={(e) => setGoogleClientSecretDraft(e.target.value)}
                  placeholder={
                    meta?.hasClientSecretConfigured
                      ? 'Leave blank to keep existing server secret, or enter new secret'
                      : 'GOCSPX-... (never exposed to browser)'
                  }
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-3 pr-9 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSecretInput((v) => !v)}
                  className="absolute right-2.5 top-2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showSecretInput ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {meta?.secretSource === 'server_store' && (
                <button
                  type="button"
                  onClick={handleClearSecret}
                  disabled={isSaving}
                  title="Remove stored server secret"
                  className="px-3 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/50 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            <p className="text-[10px] text-zinc-500">
              For Vercel production hosting, we recommend setting{' '}
              <code className="text-amber-300">GOOGLE_OAUTH_CLIENT_SECRET</code> in your Vercel
              Environment Variables. Secrets saved here are stored server-side only and never sent
              back to browsers.
            </p>
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => copyText('env', envSnippet, 'Vercel .env snippet')}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'env' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span>Copy Vercel .env Snippet</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-blue-950/40 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Google Auth Setup</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
