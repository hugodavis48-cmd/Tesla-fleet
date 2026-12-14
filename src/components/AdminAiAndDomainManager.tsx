import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  Globe,
  ShieldCheck,
  RefreshCw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Copy,
  Activity,
  Mail,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getMemorySessionToken } from '../lib/sessionMemory';

type AiProviderId = 'gemini' | 'claude' | 'openai';
type AiFeatureKey =
  | 'conciergeChatbot'
  | 'diagnosticsScanner'
  | 'promoBannerGenerator'
  | 'marketingCopywriter'
  | 'autoBlogRewriter'
  | 'engagementGenerator'
  | 'digitalProductGenerator';

interface AiProviderProfile {
  id: AiProviderId;
  label: string;
  enabled: boolean;
  defaultModel: string;
  availableModels: string[];
  maxTokens: number;
  dailyLimit: number;
  requestsToday: number;
  lastUsedAt: string | null;
  lastError: string | null;
}

interface AiConfig {
  activeProvider: AiProviderId;
  fallbackProvider: AiProviderId | 'deterministic';
  globalSystemTone: string;
  autoEngagementSync: boolean;
  features: Record<AiFeatureKey, boolean>;
  providers: Record<AiProviderId, AiProviderProfile>;
}

interface AiLogEntry {
  id: string;
  timestamp: string;
  provider: string;
  model: string;
  feature: string;
  status: string;
  latencyMs: number;
  detail: string;
}

interface DomainConfig {
  primaryDomain: string;
  wwwSubdomain: string;
  registrar: 'Namecheap';
  targetOriginHost: string;
  targetOriginIp: string;
  firebaseTxtToken?: string;
  sslMode: 'Full (Strict)' | 'Full' | 'Flexible';
  autoSyncDns: boolean;
  supportEmail: string;
  adminEmail: string;
}

interface HttpsHostProbe {
  url?: string;
  httpsUrl?: string;
  reachable: boolean;
  httpsReachable?: boolean;
  statusCode: number | null;
  httpsStatusCode?: number | null;
  finalUrl?: string | null;
  error: string | null;
}

interface DnsPropagationResolverCheck {
  resolverName: string;
  resolverIp: string;
  aRecords: string[];
  wwwCnameRecords: string[];
  wwwARecords: string[];
  aMatched: boolean;
  wwwMatched: boolean;
  conflictDetected: boolean;
  error: string | null;
}

interface FirebaseSslStatus {
  projectId: string;
  defaultHostingHost: string;
  defaultHostingHttpsOk: boolean;
  defaultHostingStatusCode: number | null;
  defaultSslValid: boolean;
  defaultSslIssuer: string | null;
  defaultSslDaysRemaining: number | null;
  customDomainStatus: 'active' | 'mismatched_cert' | 'pending_dns' | 'error';
  customDomainIssuer: string | null;
  customDomainSanMatched: boolean;
  customDomainValidTo: string | null;
  customDomainDaysRemaining: number | null;
  customDomainProtocol: string | null;
  wwwSanMatched: boolean;
  statusNote: string;
}

interface DnsReport {
  domain: string;
  wwwDomain?: string;
  checkedAt: string;
  dnsResolved: boolean;
  wwwDnsResolved?: boolean;
  aRecords: string[];
  aaaaRecords: string[];
  cnameRecords: string[];
  wwwCnameRecords?: string[];
  wwwARecords?: string[];
  mxRecords: Array<{ exchange: string; priority: number }>;
  txtRecords: string[];
  nsRecords: string[];
  spfConfigured: boolean;
  dmarcConfigured: boolean;
  firebaseTxtVerified?: boolean;
  targetIpMatched?: boolean;
  wwwRecordMatched?: boolean;
  propagationProgressPct?: number;
  propagationChecks?: DnsPropagationResolverCheck[];
  conflictingRecords?: string[];
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
  wwwSslValid?: boolean;
  wwwSslIssuer?: string | null;
  wwwSslSubject?: string | null;
  wwwSslValidTo?: string | null;
  wwwSslDaysRemaining?: number | null;
  wwwSslProtocol?: string | null;
  wwwSslError?: string | null;
  rootHttps?: HttpsHostProbe;
  wwwHttps?: HttpsHostProbe;
  firebaseSsl?: FirebaseSslStatus;
  httpsSynchronized?: boolean;
  verificationMode?: 'dns_tls_https';
  verificationSummary?: string;
  verificationNote?: string;
}

const FEATURE_LABELS: Record<AiFeatureKey, string> = {
  conciergeChatbot: 'Aptfleet AI Concierge Chatbot',
  diagnosticsScanner: 'EV Diagnostics & Telemetry Scanner',
  promoBannerGenerator: 'Promo Banner Copywriter',
  marketingCopywriter: 'Marketing & Campaign AI',
  autoBlogRewriter: 'InsideEVs Auto-Blog SEO Engine',
  engagementGenerator: 'Community & Engagement AI',
  digitalProductGenerator: 'Digital Products & Vault AI',
};

export const AdminAiAndDomainManager: React.FC = () => {
  const { showToast } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // AI Orchestrator state
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);
  const [aiEnv, setAiEnv] = useState<Record<AiProviderId, boolean>>({
    gemini: false,
    claude: false,
    openai: false,
  });
  const [aiLogs, setAiLogs] = useState<AiLogEntry[]>([]);
  const [isSavingAi, setIsSavingAi] = useState(false);
  const [testingProvider, setTestingProvider] = useState<AiProviderId | null>(null);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  // Domain & Namecheap state
  const [domainConfig, setDomainConfig] = useState<DomainConfig>({
    primaryDomain: 'aptfleet.store',
    wwwSubdomain: 'www.aptfleet.store',
    registrar: 'Namecheap',
    targetOriginHost: 'aptfleet.store',
    targetOriginIp: '199.36.158.100',
    firebaseTxtToken: '',
    sslMode: 'Full (Strict)',
    autoSyncDns: true,
    supportEmail: 'support@aptfleet.store',
    adminEmail: 'admin@aptfleet.store',
  });
  const [recommendedRecords, setRecommendedRecords] = useState<
    Array<{ type: string; host: string; value: string; ttl: string; purpose: string }>
  >([]);
  const [namecheapSteps, setNamecheapSteps] = useState<string[]>([]);
  const [dnsReport, setDnsReport] = useState<DnsReport | null>(null);
  const [isSavingDomain, setIsSavingDomain] = useState(false);
  const [isVerifyingDns, setIsVerifyingDns] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [aiRes, domRes] = await Promise.all([
        fetch('/api/admin/ai-providers', { credentials: 'include', headers: authHeaders() }),
        fetch('/api/admin/domain/status', { credentials: 'include', headers: authHeaders() }),
      ]);
      if (aiRes.ok) {
        const d = await aiRes.json();
        if (d.config) setAiConfig(d.config);
        if (d.envConfigured) setAiEnv(d.envConfigured);
        if (Array.isArray(d.logs)) setAiLogs(d.logs);
      }
      if (domRes.ok) {
        const d = await domRes.json();
        if (d.config) setDomainConfig(d.config);
        if (Array.isArray(d.recommendedRecords)) setRecommendedRecords(d.recommendedRecords);
        if (Array.isArray(d.namecheapDashboardGuide?.steps)) {
          setNamecheapSteps(d.namecheapDashboardGuide.steps);
        }
        if (d.lastReport) setDnsReport(d.lastReport);
      }
    } catch {
      // ignore initial error
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadAll();
    const onLiveSync = (ev: Event) => {
      const detail = (ev as CustomEvent<{ scopes?: string[] }>)?.detail;
      const scopes = Array.isArray(detail?.scopes) ? detail.scopes : [];
      if (
        scopes.includes('all') ||
        scopes.includes('domain_sync') ||
        scopes.includes('domain_sync_config') ||
        scopes.includes('firebase_hosting') ||
        scopes.includes('firebase_hosting_config') ||
        scopes.includes('ai_providers') ||
        scopes.includes('ai_providers_config')
      ) {
        void loadAll();
      }
    };
    window.addEventListener('apex:live-sync', onLiveSync);
    return () => window.removeEventListener('apex:live-sync', onLiveSync);
  }, [loadAll]);

  const handleSaveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiConfig) return;
    setIsSavingAi(true);
    try {
      const res = await fetch('/api/admin/ai-providers', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(aiConfig),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.config) setAiConfig(data.config);
        if (Array.isArray(data.logs)) setAiLogs(data.logs);
        showToast(data.message || 'AI providers updated immediately across the app.', 'success');
      } else {
        showToast(data.error || 'Failed to save AI provider settings.', 'error');
      }
    } catch {
      showToast('Failed to save AI orchestrator settings.', 'error');
    } finally {
      setIsSavingAi(false);
    }
  };

  const handleTestProvider = async (provider: AiProviderId) => {
    setTestingProvider(provider);
    setTestOutput(null);
    try {
      const res = await fetch('/api/admin/ai-providers/test', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (data.snapshot?.logs) setAiLogs(data.snapshot.logs);
      if (data.ok && data.text) {
        setTestOutput(`[${data.providerUsed} / ${data.modelUsed} · ${data.latencyMs}ms] ${data.text}`);
        showToast(`${provider.toUpperCase()} connection verified!`, 'success');
      } else {
        setTestOutput(
          `[${provider}] ${data.error || 'Fallback active — configure provider API key in Settings > Secrets.'}`
        );
        showToast(data.error || 'AI provider test used deterministic fallback.', 'info');
      }
    } catch {
      showToast('AI connection test failed.', 'error');
    } finally {
      setTestingProvider(null);
    }
  };

  const handleSaveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDomain(true);
    try {
      const res = await fetch('/api/admin/domain/config', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(domainConfig),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.config) setDomainConfig(data.config);
        if (Array.isArray(data.recommendedRecords)) setRecommendedRecords(data.recommendedRecords);
        showToast(data.message || 'Domain settings saved.', 'success');
      } else {
        showToast(data.error || 'Failed to save domain settings.', 'error');
      }
    } catch {
      showToast('Domain config save failed.', 'error');
    } finally {
      setIsSavingDomain(false);
    }
  };

  const handleVerifyDns = async () => {
    setIsVerifyingDns(true);
    try {
      const res = await fetch('/api/admin/domain/verify', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ domain: domainConfig.primaryDomain }),
      });
      const data = await res.json();
      if (res.ok && data.report) {
        setDnsReport(data.report);
        showToast(`Live DNS & SSL verification completed for ${data.report.domain}.`, 'success');
      } else {
        showToast(data.error || 'DNS verification failed.', 'error');
      }
    } catch {
      showToast('Could not run live DNS verification.', 'error');
    } finally {
      setIsVerifyingDns(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* SECTION 1: NAMECHEAP DOMAIN (aptfleet.store & www.aptfleet.store) & HTTPS/SSL SYNCHRONIZATION */}
      <div
        className={`p-5 rounded-3xl border space-y-5 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center shrink-0">
              <Globe className="w-6 h-6 text-sky-400" />
            </div>
            <div>
              <h3 className="text-lg font-heading font-bold flex flex-wrap items-center gap-2">
                <span>
                  Namecheap DNS &amp; Dual-Host SSL Sync ({domainConfig.primaryDomain} / {domainConfig.wwwSubdomain})
                </span>
                {dnsReport && (
                  <span
                    className={`fleet-status-badge px-2.5 py-0.5 rounded-lg border text-[10px] font-mono font-bold inline-flex items-center gap-1.5 ${
                      dnsReport.httpsSynchronized
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    <span
                      className={`fleet-status-dot w-2 h-2 rounded-full ${
                        dnsReport.httpsSynchronized ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <span>
                      {dnsReport.httpsSynchronized ? 'HTTPS & SSL Synced' : 'DNS/SSL Pending'}
                    </span>
                  </span>
                )}
              </h3>
              <p className="text-xs text-zinc-400">
                Verify live Namecheap DNS records (<code>A</code>, <code>CNAME</code>, <code>MX</code>, <code>SPF</code>, <code>DMARC</code>), port 443 TLS certificates, and HTTPS URL reachability for <code>https://{domainConfig.primaryDomain}/</code> and <code>https://{domainConfig.wwwSubdomain}/</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1.5 rounded-xl border text-[11px] font-mono inline-flex items-center gap-1.5 bg-zinc-950 border-zinc-800 text-sky-300">
              <Lock className="w-3 h-3" />
              <span>Namecheap Domain List &rarr; Advanced DNS</span>
            </span>

            <button
              type="button"
              onClick={() => void handleVerifyDns()}
              disabled={isVerifyingDns}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingDns ? 'animate-spin' : ''}`} />
              <span>{isVerifyingDns ? 'Checking DNS, HTTPS & SSL...' : 'Verify Live DNS, HTTPS & SSL'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form onSubmit={handleSaveDomain} className="xl:col-span-6 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-400 block mb-1">Primary Domain</label>
                <input
                  type="text"
                  value={domainConfig.primaryDomain}
                  onChange={(e) => setDomainConfig({ ...domainConfig, primaryDomain: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">WWW Subdomain</label>
                <input
                  type="text"
                  value={domainConfig.wwwSubdomain}
                  onChange={(e) => setDomainConfig({ ...domainConfig, wwwSubdomain: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1 flex items-center justify-between gap-2">
                  <span>Origin IPv4 (Firebase Hosting A Record)</span>
                  <button
                    type="button"
                    onClick={() => setDomainConfig({ ...domainConfig, targetOriginIp: '199.36.158.100' })}
                    className="text-[10px] font-mono text-sky-400 hover:underline cursor-pointer"
                  >
                    Use 199.36.158.100
                  </button>
                </label>
                <input
                  type="text"
                  value={domainConfig.targetOriginIp}
                  onChange={(e) => setDomainConfig({ ...domainConfig, targetOriginIp: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">TLS / SSL Mode</label>
                <select
                  value={domainConfig.sslMode}
                  onChange={(e) =>
                    setDomainConfig({
                      ...domainConfig,
                      sslMode: e.target.value as DomainConfig['sslMode'],
                    })
                  }
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                >
                  <option value="Full (Strict)">Full (Strict)</option>
                  <option value="Full">Full</option>
                  <option value="Flexible">Flexible</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-zinc-400 block mb-1">
                  Firebase Hosting Verification TXT Value (Optional)
                </label>
                <input
                  type="text"
                  value={domainConfig.firebaseTxtToken || ''}
                  onChange={(e) => setDomainConfig({ ...domainConfig, firebaseTxtToken: e.target.value })}
                  placeholder="e.g. firebase=optimal-bongo-ncf5x or google-site-verification=..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-sky-400" /> Support Email
                </label>
                <input
                  type="email"
                  value={domainConfig.supportEmail}
                  onChange={(e) => setDomainConfig({ ...domainConfig, supportEmail: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-amber-400" /> Admin Email
                </label>
                <input
                  type="email"
                  value={domainConfig.adminEmail}
                  onChange={(e) => setDomainConfig({ ...domainConfig, adminEmail: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <p className="text-[11px] text-zinc-400">
              Saving automatically updates <code>index.html</code> canonical links, <code>firebase.json</code> domain bindings, <code>site_settings</code> emails, and persists to disk + Supabase.
            </p>

            <button
              type="submit"
              disabled={isSavingDomain}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingDomain ? 'Syncing Files...' : 'Save & Auto-Sync Domain Across Files'}</span>
            </button>
          </form>

          {/* Live Dual-Host DNS, HTTPS & SSL Results */}
          <div className="xl:col-span-6 p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Live Dual-Host DNS, HTTPS &amp; SSL Telemetry</span>
              </span>
              {dnsReport && (
                <span className="font-mono text-[10px] text-zinc-500">
                  Checked {dnsReport.checkedAt.slice(0, 19).replace('T', ' ')} UTC
                </span>
              )}
            </div>

            {dnsReport ? (
              <div className="space-y-2 font-mono text-[11px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 block">https://{dnsReport.domain}</span>
                    <span className={dnsReport.rootHttps?.reachable ? 'text-emerald-400' : 'text-amber-400'}>
                      {dnsReport.rootHttps?.reachable
                        ? `HTTP ${dnsReport.rootHttps.statusCode ?? 200} · SSL ${dnsReport.sslDaysRemaining ?? '?'}d left`
                        : dnsReport.rootHttps?.error || dnsReport.sslError || 'Pending HTTPS/TLS'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 block">https://{dnsReport.wwwDomain || domainConfig.wwwSubdomain}</span>
                    <span className={dnsReport.wwwHttps?.reachable ? 'text-emerald-400' : 'text-amber-400'}>
                      {dnsReport.wwwHttps?.reachable
                        ? `HTTP ${dnsReport.wwwHttps.statusCode ?? 200} · SSL ${dnsReport.wwwSslDaysRemaining ?? '?'}d left`
                        : dnsReport.wwwHttps?.error || dnsReport.wwwSslError || 'Pending HTTPS/TLS'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 block">Root A / WWW CNAME</span>
                    <span className="text-zinc-100 truncate block">
                      {dnsReport.aRecords.length > 0 ? dnsReport.aRecords.join(', ') : 'No A'} ·{' '}
                      {dnsReport.wwwCnameRecords && dnsReport.wwwCnameRecords.length > 0
                        ? dnsReport.wwwCnameRecords[0]
                        : dnsReport.wwwARecords && dnsReport.wwwARecords.length > 0
                        ? dnsReport.wwwARecords[0]
                        : 'No www'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                    <span className="text-zinc-500 block">Email &amp; Firebase Ownership TXT</span>
                    <span className="text-zinc-100">
                      SPF: {dnsReport.spfConfigured ? 'OK' : 'Missing'} · DMARC:{' '}
                      {dnsReport.dmarcConfigured ? 'OK' : 'Missing'} · Hosting TXT:{' '}
                      {dnsReport.firebaseTxtVerified ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Namecheap A / CNAME Multi-Resolver Propagation Matrix */}
                {Array.isArray(dnsReport.propagationChecks) && dnsReport.propagationChecks.length > 0 && (
                  <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-sky-400">
                        Namecheap A &amp; CNAME Propagation ({dnsReport.propagationProgressPct ?? 0}%)
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        Target A: {domainConfig.targetOriginIp} · www CNAME: {dnsReport.domain}.
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          (dnsReport.propagationProgressPct ?? 0) >= 100
                            ? 'bg-emerald-500'
                            : (dnsReport.propagationProgressPct ?? 0) > 0
                            ? 'bg-amber-400'
                            : 'bg-zinc-600'
                        }`}
                        style={{ width: `${Math.max(4, dnsReport.propagationProgressPct ?? 0)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {dnsReport.propagationChecks.map((chk) => (
                        <div
                          key={chk.resolverName}
                          className="p-2 rounded-lg bg-zinc-950 border border-zinc-800/90 space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-zinc-200 font-bold">{chk.resolverName}</span>
                            <span
                              className={
                                chk.conflictDetected
                                  ? 'text-rose-400'
                                  : chk.aMatched && chk.wwwMatched
                                  ? 'text-emerald-400'
                                  : 'text-amber-400'
                              }
                            >
                              {chk.conflictDetected
                                ? 'Conflict'
                                : chk.aMatched && chk.wwwMatched
                                ? 'Propagated'
                                : 'Pending'}
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            @ A: {chk.aRecords.length > 0 ? chk.aRecords.join(', ') : 'None'}
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            www:{' '}
                            {chk.wwwCnameRecords.length > 0
                              ? chk.wwwCnameRecords[0]
                              : chk.wwwARecords.length > 0
                              ? chk.wwwARecords[0]
                              : 'None'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Firebase SSL Certificate Status Card */}
                {dnsReport.firebaseSsl && (
                  <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-amber-300">
                        Firebase Hosting SSL Certificate Status ({dnsReport.firebaseSsl.projectId})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          dnsReport.firebaseSsl.customDomainStatus === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : dnsReport.firebaseSsl.customDomainStatus === 'mismatched_cert'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {dnsReport.firebaseSsl.customDomainStatus === 'active'
                          ? 'Custom Domain SSL Active'
                          : dnsReport.firebaseSsl.customDomainStatus === 'mismatched_cert'
                          ? 'SAN Mismatch / Old Origin Cert'
                          : 'SSL Provisioning Pending DNS'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                      <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                        <span className="text-zinc-500 block">
                          Default Hosting ({dnsReport.firebaseSsl.defaultHostingHost})
                        </span>
                        <span
                          className={
                            dnsReport.firebaseSsl.defaultSslValid ? 'text-emerald-300' : 'text-amber-300'
                          }
                        >
                          {dnsReport.firebaseSsl.defaultSslValid
                            ? `TLS Active (${dnsReport.firebaseSsl.defaultSslIssuer || 'GTS'} · ${dnsReport.firebaseSsl.defaultSslDaysRemaining ?? '?'}d)`
                            : 'Pending Check'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                        <span className="text-zinc-500 block">
                          Custom SAN Coverage ({dnsReport.domain} &amp; www)
                        </span>
                        <span
                          className={
                            dnsReport.firebaseSsl.customDomainSanMatched
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }
                        >
                          Root SAN: {dnsReport.firebaseSsl.customDomainSanMatched ? 'Matched' : 'Pending'} · www SAN:{' '}
                          {dnsReport.firebaseSsl.wwwSanMatched ? 'Matched' : 'Pending'}
                          {dnsReport.firebaseSsl.customDomainProtocol
                            ? ` · ${dnsReport.firebaseSsl.customDomainProtocol}`
                            : ''}
                        </span>
                      </div>
                    </div>
                    <p className="text-[10px] text-zinc-400 leading-snug">
                      {dnsReport.firebaseSsl.statusNote}
                    </p>
                  </div>
                )}

                {Array.isArray(dnsReport.conflictingRecords) && dnsReport.conflictingRecords.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 space-y-1">
                    <span className="font-bold block">DNS Conflicts Detected:</span>
                    {dnsReport.conflictingRecords.map((msg, idx) => (
                      <p key={idx} className="leading-snug">• {msg}</p>
                    ))}
                  </div>
                )}
                {(dnsReport.verificationSummary || dnsReport.verificationNote) && (
                  <p className="text-zinc-400 leading-relaxed">
                    {dnsReport.verificationSummary || dnsReport.verificationNote}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-zinc-500 py-4">
                Click &ldquo;Verify Live DNS, HTTPS &amp; SSL&rdquo; to inspect Namecheap DNS resolution, HTTPS reachability, and port 443 TLS status for{' '}
                <code>{domainConfig.primaryDomain}</code> and <code>{domainConfig.wwwSubdomain}</code>.
              </p>
            )}

            {namecheapSteps.length > 0 && (
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                <p className="text-[10px] font-mono uppercase text-sky-400 font-bold">
                  Namecheap DNS Setup Path (No API Required)
                </p>
                <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-zinc-300">
                  {namecheapSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Recommended Namecheap Advanced DNS Records Table */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px]">
              <tr>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Host</th>
                <th className="py-2 px-3">Value</th>
                <th className="py-2 px-3">Purpose</th>
                <th className="py-2 px-3 text-right">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {recommendedRecords.map((rec, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-3 font-mono text-sky-300 whitespace-nowrap">{rec.type}</td>
                  <td className="py-2 px-3 font-mono text-white">{rec.host}</td>
                  <td className="py-2 px-3 font-mono text-emerald-300">{rec.value}</td>
                  <td className="py-2 px-3 text-zinc-400">{rec.purpose}</td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(rec.value);
                        showToast(`Copied ${rec.type} value`, 'success');
                      }}
                      className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: MULTI-AI PROVIDER MANAGEMENT (GEMINI, CLAUDE, OPENAI) */}
      {aiConfig && (
        <form
          onSubmit={handleSaveAi}
          className={`p-5 rounded-3xl border space-y-5 ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-center shrink-0">
                <Bot className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-heading font-bold">
                  AI API Orchestration (Gemini, Claude &amp; OpenAI)
                </h3>
                <p className="text-xs text-zinc-400">
                  Manage primary/fallback AI models, daily quotas, engagement automation, and feature flags across Aptfleet immediately. Secret API keys remain strictly inside server environment variables.
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingAi}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingAi ? 'Saving...' : 'Save & Update App AI'}</span>
            </button>
          </div>

          {/* Primary / Fallback / System Tone */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-zinc-400 block mb-1">Active Primary AI Provider</label>
              <select
                value={aiConfig.activeProvider}
                onChange={(e) =>
                  setAiConfig({ ...aiConfig, activeProvider: e.target.value as AiProviderId })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              >
                <option value="gemini">Google Gemini (@google/genai)</option>
                <option value="claude">Anthropic Claude (Messages API)</option>
                <option value="openai">OpenAI GPT (Chat Completions)</option>
              </select>
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">Automatic Failover Provider</label>
              <select
                value={aiConfig.fallbackProvider}
                onChange={(e) =>
                  setAiConfig({
                    ...aiConfig,
                    fallbackProvider: e.target.value as AiProviderId | 'deterministic',
                  })
                }
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              >
                <option value="claude">Anthropic Claude</option>
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI GPT</option>
                <option value="deterministic">Deterministic Safe Mode</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                <span className="text-zinc-200 font-semibold">Auto Engagement &amp; Generation Sync</span>
                <input
                  type="checkbox"
                  checked={aiConfig.autoEngagementSync}
                  onChange={(e) =>
                    setAiConfig({ ...aiConfig, autoEngagementSync: e.target.checked })
                  }
                  className="accent-purple-500"
                />
              </label>
            </div>
          </div>

          <div className="text-xs">
            <label className="text-zinc-400 block mb-1">Global System Prompt Tone</label>
            <input
              type="text"
              value={aiConfig.globalSystemTone}
              onChange={(e) => setAiConfig({ ...aiConfig, globalSystemTone: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          {/* Individual Provider Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(['gemini', 'claude', 'openai'] as AiProviderId[]).map((pid) => {
              const p = aiConfig.providers[pid];
              const envReady = aiEnv[pid];
              const envVarName =
                pid === 'gemini'
                  ? 'GEMINI_API_KEY'
                  : pid === 'claude'
                  ? 'ANTHROPIC_API_KEY'
                  : 'OPENAI_API_KEY';

              return (
                <div
                  key={pid}
                  className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-white">{p.label}</span>
                    <input
                      type="checkbox"
                      checked={p.enabled}
                      onChange={(e) =>
                        setAiConfig({
                          ...aiConfig,
                          providers: {
                            ...aiConfig.providers,
                            [pid]: { ...p, enabled: e.target.checked },
                          },
                        })
                      }
                      className="accent-purple-500 cursor-pointer"
                    />
                  </div>

                  <div
                    className={`px-2.5 py-1.5 rounded-lg border font-mono text-[10px] inline-flex items-center gap-1.5 ${
                      envReady
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                    }`}
                  >
                    {envReady ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    <span>
                      {envVarName}: {envReady ? 'Configured in Server Secrets' : 'Unset in .env'}
                    </span>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Default Model</label>
                    <select
                      value={p.defaultModel}
                      onChange={(e) =>
                        setAiConfig({
                          ...aiConfig,
                          providers: {
                            ...aiConfig.providers,
                            [pid]: { ...p, defaultModel: e.target.value },
                          },
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-white font-mono"
                    >
                      {p.availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-400 block mb-1">Max Tokens</label>
                      <input
                        type="number"
                        min={256}
                        max={8192}
                        value={p.maxTokens}
                        onChange={(e) =>
                          setAiConfig({
                            ...aiConfig,
                            providers: {
                              ...aiConfig.providers,
                              [pid]: { ...p, maxTokens: Number(e.target.value) || 2048 },
                            },
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Daily Limit</label>
                      <input
                        type="number"
                        min={10}
                        max={100000}
                        value={p.dailyLimit}
                        onChange={(e) =>
                          setAiConfig({
                            ...aiConfig,
                            providers: {
                              ...aiConfig.providers,
                              [pid]: { ...p, dailyLimit: Number(e.target.value) || 1500 },
                            },
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-zinc-500">
                      Today: {p.requestsToday} / {p.dailyLimit}
                    </span>
                    <button
                      type="button"
                      disabled={testingProvider === pid}
                      onClick={() => void handleTestProvider(pid)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-purple-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{testingProvider === pid ? 'Testing...' : 'Test Ping'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {testOutput && (
            <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-500/35 text-xs font-mono text-purple-200">
              {testOutput}
            </div>
          )}

          {/* Feature Switches */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-zinc-300">App AI Feature Toggles</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {(Object.keys(FEATURE_LABELS) as AiFeatureKey[]).map((fk) => (
                <label
                  key={fk}
                  className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-zinc-200 truncate">{FEATURE_LABELS[fk]}</span>
                  <input
                    type="checkbox"
                    checked={aiConfig.features[fk] !== false}
                    onChange={(e) =>
                      setAiConfig({
                        ...aiConfig,
                        features: { ...aiConfig.features, [fk]: e.target.checked },
                      })
                    }
                    className="accent-purple-500 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* AI Activity Logs */}
          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-purple-400" />
              <span>Recent AI Provider Activity</span>
            </h4>
            <div className="max-h-44 overflow-y-auto space-y-1.5">
              {aiLogs.length === 0 ? (
                <p className="text-xs text-zinc-500">No AI requests logged yet in this session.</p>
              ) : (
                aiLogs.slice(0, 20).map((log) => (
                  <div
                    key={log.id}
                    className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
                  >
                    <span className="text-purple-300">
                      {log.provider} · {log.feature} ({log.model})
                    </span>
                    <span className="text-zinc-400 truncate max-w-md">{log.detail}</span>
                    <span className="text-zinc-500">
                      {log.status} · {log.latencyMs}ms
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
