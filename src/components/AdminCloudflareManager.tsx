import React, { useEffect, useState } from 'react';
import {
  Cloud,
  CheckCircle2,
  XCircle,
  Rocket,
  Copy,
  Database,
  Lock,
  Unplug,
  AlertTriangle,
  FileCode,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CloudflareIntegrationConfig } from '../types';

export const AdminCloudflareManager: React.FC<{ onOpenReadme?: () => void }> = ({ onOpenReadme }) => {
  const {
    cloudflareStatus,
    fetchCloudflareStatus,
    connectCloudflare,
    disconnectCloudflare,
    deployCloudflare,
    showToast,
  } = useApp();

  const [accountId, setAccountId] = useState('');
  const [projectName, setProjectName] = useState('apex-tesla-hub');
  const [deployTarget, setDeployTarget] = useState<'pages' | 'workers'>('pages');
  const [customDomain, setCustomDomain] = useState('');
  const [d1Enabled, setD1Enabled] = useState(true);
  const [d1DatabaseId, setD1DatabaseId] = useState('');
  const [kvEnabled, setKvEnabled] = useState(true);
  const [kvNamespaceId, setKvNamespaceId] = useState('');
  const [r2Enabled, setR2Enabled] = useState(false);
  const [r2BucketName, setR2BucketName] = useState('apex-tesla-media');
  const [apiToken, setApiToken] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetchCloudflareStatus();
  }, []);

  useEffect(() => {
    const cfg = cloudflareStatus?.config;
    if (!cfg) return;
    setAccountId(cfg.accountId || '');
    setProjectName(cfg.projectName || 'apex-tesla-hub');
    setDeployTarget(cfg.deployTarget === 'workers' ? 'workers' : 'pages');
    setCustomDomain(cfg.customDomain || '');
    setD1Enabled(Boolean(cfg.d1Enabled));
    setD1DatabaseId(cfg.d1DatabaseId || '');
    setKvEnabled(Boolean(cfg.kvEnabled));
    setKvNamespaceId(cfg.kvNamespaceId || '');
    setR2Enabled(Boolean(cfg.r2Enabled));
    setR2BucketName(cfg.r2BucketName || 'apex-tesla-media');
  }, [cloudflareStatus]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const payload: Partial<CloudflareIntegrationConfig> & { apiToken?: string } = {
      accountId: accountId.trim(),
      projectName: projectName.trim(),
      deployTarget,
      customDomain: customDomain.trim(),
      d1Enabled,
      d1DatabaseId: d1DatabaseId.trim(),
      kvEnabled,
      kvNamespaceId: kvNamespaceId.trim(),
      r2Enabled,
      r2BucketName: r2BucketName.trim(),
      ...(apiToken.trim() ? { apiToken: apiToken.trim() } : {}),
    };
    const res = await connectCloudflare(payload);
    setBusy(false);
    if (res.success) {
      setApiToken('');
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    await disconnectCloudflare();
    setApiToken('');
    setBusy(false);
  };

  const handleDeploy = async () => {
    setBusy(true);
    await deployCloudflare();
    setBusy(false);
  };

  const copyWrangler = () => {
    if (!cloudflareStatus?.wranglerToml) return;
    navigator.clipboard.writeText(cloudflareStatus.wranglerToml);
    showToast('wrangler.toml copied to clipboard!', 'success');
  };

  const cfg = cloudflareStatus?.config;

  return (
    <div className="space-y-6">
      {/* Status Header */}
      <div className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-center shrink-0">
            <Cloud className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-heading font-bold text-white">
                Cloudflare Pages, Workers &amp; Edge Databases (D1 / KV / R2)
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  cfg?.connected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}
              >
                {cfg?.connected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Connect your Cloudflare Account &amp; API Token, generate production <code className="text-orange-300">wrangler.toml</code> bindings, verify live Cloudflare Pages / Workers status, or deploy cleanly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenReadme && (
            <button
              type="button"
              onClick={onOpenReadme}
              className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Multi-DB &amp; Cloudflare Setup Guide</span>
            </button>
          )}
          {cfg?.connected && (
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={busy}
              className="px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-500/40 text-xs font-bold text-red-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Unplug className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          )}
        </div>
      </div>

      {/* Connect Form + wrangler.toml */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <form onSubmit={handleConnect} className="xl:col-span-3 p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4">
          <h4 className="text-sm font-heading font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-orange-400" />
            <span>Cloudflare Credentials &amp; Edge Bindings</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Cloudflare Account ID</label>
              <input
                type="text"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                placeholder="32-char Cloudflare Account ID"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Project / Worker Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="apex-tesla-hub"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Deploy Target</label>
              <select
                value={deployTarget}
                onChange={(e) => setDeployTarget(e.target.value as 'pages' | 'workers')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="pages">Cloudflare Pages (Static SPA + Pages Functions)</option>
                <option value="workers">Cloudflare Workers + Static Assets</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Custom Domain (Optional)</label>
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="app.yourdomain.com"
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
              <span>Cloudflare API Token (Pages/Workers Edit + D1/KV/R2)</span>
              {cloudflareStatus?.hasToken && (
                <span className="text-[10px] font-mono text-emerald-400">
                  Saved securely in server-only secret store
                </span>
              )}
            </label>
            <input
              type="password"
              value={apiToken}
              onChange={(e) => setApiToken(e.target.value)}
              placeholder={cloudflareStatus?.hasToken ? '•••••••••••••••••••• (leave blank to keep stored token)' : 'Paste scoped Cloudflare API token'}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white font-mono"
            />
          </div>

          {/* D1 / KV / R2 Bindings */}
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <p className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-sky-400" /> Cloudflare Database &amp; Storage Bindings
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                  <input type="checkbox" checked={d1Enabled} onChange={(e) => setD1Enabled(e.target.checked)} />
                  <span>D1 SQLite DB</span>
                </label>
                <input
                  type="text"
                  value={d1DatabaseId}
                  onChange={(e) => setD1DatabaseId(e.target.value)}
                  disabled={!d1Enabled}
                  placeholder="D1 Database UUID"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-white font-mono disabled:opacity-40"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                  <input type="checkbox" checked={kvEnabled} onChange={(e) => setKvEnabled(e.target.checked)} />
                  <span>Workers KV</span>
                </label>
                <input
                  type="text"
                  value={kvNamespaceId}
                  onChange={(e) => setKvNamespaceId(e.target.value)}
                  disabled={!kvEnabled}
                  placeholder="KV Namespace ID"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-white font-mono disabled:opacity-40"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                  <input type="checkbox" checked={r2Enabled} onChange={(e) => setR2Enabled(e.target.checked)} />
                  <span>R2 Object Bucket</span>
                </label>
                <input
                  type="text"
                  value={r2BucketName}
                  onChange={(e) => setR2BucketName(e.target.value)}
                  disabled={!r2Enabled}
                  placeholder="apex-tesla-media"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-white font-mono disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save &amp; Verify Cloudflare Connection</span>
            </button>

            <button
              type="button"
              onClick={handleDeploy}
              disabled={busy || !cfg?.connected}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Rocket className="w-4 h-4" />
              <span>Prepare &amp; Trigger Cloudflare Deploy</span>
            </button>
          </div>

          {cfg?.lastDeployMessage && (
            <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-xs flex items-start gap-2">
              {cfg.lastDeployStatus === 'error' ? (
                <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="text-zinc-200">{cfg.lastDeployMessage}</p>
                {cfg.deploymentUrl && (
                  <p className="font-mono text-emerald-400">
                    Endpoint: {cfg.deploymentUrl}
                  </p>
                )}
              </div>
            </div>
          )}
        </form>

        {/* wrangler.toml & Limitations Card */}
        <div className="xl:col-span-2 space-y-4">
          <div className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-heading font-bold text-white flex items-center gap-2">
                <FileCode className="w-4 h-4 text-sky-400" /> Generated <code className="text-sky-300">wrangler.toml</code>
              </h4>
              <button
                type="button"
                onClick={copyWrangler}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            <pre className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-60 leading-relaxed">
              {cloudflareStatus?.wranglerToml ||
                'Connect Cloudflare to generate live wrangler.toml with D1 / KV / R2 bindings.'}
            </pre>
          </div>

          <div className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-2.5 text-xs">
            <h4 className="font-heading font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Important Architecture Notes (Capabilities &amp; Limits)</span>
            </h4>
            <ul className="space-y-1.5 text-zinc-400 leading-relaxed">
              <li>
                <strong className="text-emerald-400">Best Edge Hosting:</strong> Run <code className="text-zinc-200">npm run build &amp;&amp; npx wrangler pages deploy dist</code> for instant global CDN SPA hosting, plus Cloudflare D1/KV/R2 via Pages Functions.
              </li>
              <li>
                <strong className="text-amber-300">Limitation:</strong> Standard Cloudflare Workers/Pages isolates do not support local <code className="text-zinc-200">fs</code> writes (`.apex_*.json`) or raw TCP sockets (SMTP / MySQL / non-TLS MongoDB). Use Node runtime (Render/Fly/Cloud Run) behind Cloudflare Proxy, OR Hyperdrive (MySQL) + MailChannels/Resend + D1/KV/R2.
              </li>
              <li>
                <strong className="text-sky-300">Databases Supported:</strong> Cloudflare D1/KV/R2, Firebase/Firestore, MongoDB Atlas Data API / Driver, and MySQL / PlanetScale / Cloud SQL. See the full guide in Admin ReadMe &rarr; Databases &amp; Cloudflare.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
