import React, { useMemo, useState } from 'react';
import {
  Cookie,
  ShieldCheck,
  Lock,
  EyeOff,
  Server,
  Globe,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  ShieldAlert,
  FileKey2,
  Ban,
  Fingerprint,
  Clock,
  Info,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

interface CookiePolicyPageProps {
  onNavigate?: (tab: string) => void;
}

type CookieCategory = 'all' | 'necessary' | 'preferences' | 'security' | 'ads';

interface CookieInventoryRow {
  name: string;
  storageType: 'HTTP-Only Cookie' | 'Runtime Memory' | 'Local Storage';
  category: Exclude<CookieCategory, 'all'>;
  duration: string;
  purpose: string;
  protection: string;
}

interface ExploitDefenseCard {
  id: string;
  threat: string;
  vector: string;
  mitigation: string;
  technicalControl: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'emerald' | 'cyan' | 'amber' | 'indigo' | 'rose';
}

interface PolicyClause {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
  callout?: string;
}

const CONSENT_STORAGE_KEY = 'aptfleet_cookie_preferences_v1';

interface SavedCookiePrefs {
  necessary: true;
  security: true;
  preferences: boolean;
  ads: boolean;
  updatedAt: string;
}

const loadSavedPrefs = (): SavedCookiePrefs => {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedCookiePrefs>;
      return {
        necessary: true,
        security: true,
        preferences: parsed.preferences !== false,
        ads: Boolean(parsed.ads),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    necessary: true,
    security: true,
    preferences: true,
    ads: false,
    updatedAt: '',
  };
};

export const CookiePolicyPage: React.FC<CookiePolicyPageProps> = ({ onNavigate }) => {
  const { siteSettings, showToast } = useApp();
  const { isLight, isBlue } = useTheme();

  const [categoryFilter, setCategoryFilter] = useState<CookieCategory>('all');
  const [prefs, setPrefs] = useState<SavedCookiePrefs>(() => loadSavedPrefs());
  const [openClauses, setOpenClauses] = useState<string[]>(['exploit-protections', 'your-rights']);

  const inventory: CookieInventoryRow[] = useMemo(
    () => [
      {
        name: 'apex_sid',
        storageType: 'HTTP-Only Cookie',
        category: 'necessary',
        duration: '24 Hours (max 30d bounded)',
        purpose: 'Maintains your authenticated user or administrator session securely across requests.',
        protection: 'HttpOnly, Path=/, Secure + SameSite=None + Partitioned (HTTPS) / SameSite=Lax (local)',
      },
      {
        name: 'In-Memory Session Bearer',
        storageType: 'Runtime Memory',
        category: 'security',
        duration: 'Current Tab Lifetime Only',
        purpose: 'Holds the short-lived authorization token strictly in JS runtime memory instead of persistent localStorage.',
        protection: 'Never persisted to localStorage or sessionStorage; cleared automatically on tab close or sign-out.',
      },
      {
        name: 'aptfleet_cookie_preferences_v1',
        storageType: 'Local Storage',
        category: 'preferences',
        duration: 'Until Cleared by User',
        purpose: 'Stores your explicit consent choices for optional preferences and sponsored ad modules.',
        protection: 'Contains non-sensitive boolean flags only; zero personal identifiers or credentials.',
      },
      {
        name: 'Theme & Language Preference',
        storageType: 'Local Storage',
        category: 'preferences',
        duration: 'Persistent (Client Device)',
        purpose: 'Remembers your preferred visual theme (Dark / Light / Blue) and interface language.',
        protection: 'Strictly client-side UI configuration; never transmitted for cross-site tracking.',
      },
      {
        name: 'Third-Party Sponsored Units',
        storageType: 'HTTP-Only Cookie',
        category: 'ads',
        duration: 'Provider-Controlled (Optional)',
        purpose: 'When enabled by an administrator and accepted by you, supports Google AdSense or partner ad slots.',
        protection: 'Off by default on Games Arcade unless toggled ON; isolated from authentication cookies via CHIPS partitioning.',
      },
    ],
    []
  );

  const filteredInventory = useMemo(
    () =>
      categoryFilter === 'all'
        ? inventory
        : inventory.filter((row) => row.category === categoryFilter),
    [categoryFilter, inventory]
  );

  const exploitDefenses: ExploitDefenseCard[] = [
    {
      id: 'xss-theft',
      threat: 'XSS Cookie Theft',
      vector: 'Malicious scripts trying to read document.cookie or steal tokens from localStorage.',
      mitigation: 'Session cookies are strictly marked HttpOnly and authentication bearer tokens never touch localStorage/sessionStorage.',
      technicalControl: 'HttpOnly flag + JS Runtime-Only Memory Token (sessionMemory.ts)',
      icon: EyeOff,
      accent: 'emerald',
    },
    {
      id: 'csrf',
      threat: 'Cross-Site Request Forgery (CSRF)',
      vector: 'External sites attempting to submit unauthorized POST, PUT, PATCH, or DELETE calls using your browser session.',
      mitigation: 'Every state-changing /api/* request validates the Origin header against the active host and blocks mismatched origins with HTTP 403.',
      technicalControl: 'Strict Origin Verification Middleware + SameSite Cookie Policies',
      icon: ShieldAlert,
      accent: 'rose',
    },
    {
      id: 'sniffing',
      threat: 'Man-in-the-Middle & Sniffing',
      vector: 'Network attackers intercepting plaintext HTTP cookie traffic or downgrading HTTPS connections.',
      mitigation: 'HTTPS requests enforce HSTS (max-age=31536000; includeSubDomains) and append the Secure flag on session cookies.',
      technicalControl: 'HSTS + Secure Flag + Referrer-Policy: strict-origin-when-cross-origin',
      icon: Lock,
      accent: 'cyan',
    },
    {
      id: 'cross-site-leak',
      threat: 'Cross-Site Cookie Leakage',
      vector: 'Embedded frames or third-party scripts abusing shared unpartitioned cookies across domains.',
      mitigation: 'On HTTPS, cookies use CHIPS Partitioned storage (SameSite=None; Partitioned; Secure), scoping each session strictly to the top-level site.',
      technicalControl: 'CHIPS Partitioning + Cross-Origin-Resource-Policy: same-site',
      icon: Layers,
      accent: 'indigo',
    },
    {
      id: 'mime-header',
      threat: 'MIME Sniffing & Content Exploits',
      vector: 'Uploaded media or files executed as scripts to hijack cookies or bypass same-origin isolation.',
      mitigation: 'Global X-Content-Type-Options: nosniff, restricted Permissions-Policy, and sandboxed Content-Security-Policy headers isolate uploaded assets.',
      technicalControl: 'CSP Sandbox + nosniff + X-DNS-Prefetch-Control: off',
      icon: FileKey2,
      accent: 'amber',
    },
    {
      id: 'fixation',
      threat: 'Session Fixation & Replay',
      vector: 'Reusing expired or revoked session cookies after sign-out or playing spoofed arcade sessions.',
      mitigation: 'Sign-out explicitly clears apex_sid (Max-Age=0) and revokes the session token server-side; game rewards require single-use HMAC nonces.',
      technicalControl: 'Bounded Max-Age + Immediate Revocation + Timing-Safe HMAC',
      icon: Fingerprint,
      accent: 'emerald',
    },
  ];

  const clauses: PolicyClause[] = [
    {
      id: 'exploit-protections',
      title: '1. Defense-in-Depth Architecture Against Cookie & Session Exploits',
      summary: 'How we eliminate the most common browser-based credential and session attacks.',
      bullets: [
        'Zero Token Exposure in Persistent Web Storage: Unlike legacy web apps that drop sensitive JWTs into localStorage, our frontend stores runtime bearer tokens exclusively inside volatile JavaScript memory and pairs them with an HttpOnly cookie (apex_sid).',
        'Strict Server-Side Origin Checking: Every mutating API route (POST, PUT, PATCH, DELETE) inspects request Origin headers and immediately rejects cross-origin forged calls with HTTP 403 (ORIGIN_MISMATCH).',
        'Hardened Browser Security Headers: Responses enforce X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, Permissions-Policy: camera=(), microphone=(), geolocation=(), Cross-Origin-Resource-Policy: same-site, and Strict-Transport-Security on HTTPS.',
        'Game & Financial Anti-Replay Controls: Even with valid cookies, sensitive financial transactions and Arcade coin rewards require server-side verification, idempotency locks, timing-safe HMAC signatures, and single-use session nonces.',
      ],
      callout:
        'Security is shared: never share one-time email verification codes, avoid installing untrusted browser extensions, and always click Sign Out on shared or public computers.',
    },
    {
      id: 'cookie-types',
      title: '2. Categories of Cookies & Browser Storage We Use',
      summary: 'Clear distinction between essential session mechanics and optional features.',
      bullets: [
        'Strictly Necessary (Always Active): Required for signing in, verifying 18+ account access, keeping your session isolated, and preventing CSRF attacks.',
        'Security & Anti-Fraud: Supports volatile in-memory session tokens, rate limiting, and protection against automated replay or bot abuse.',
        'UI Preferences (Optional): Saves harmless appearance settings such as dark/light/blue theme selection and display language so pages load the way you left them.',
        'Sponsored Ads & Third-Party Widgets (Optional): When enabled by platform administrators, Google AdSense or approved ad networks may process contextual delivery cookies subject to their own privacy notices and your preferences below.',
      ],
    },
    {
      id: 'your-rights',
      title: '3. Your Privacy Rights & Cookie Controls (GDPR / ePrivacy / CCPA)',
      summary: 'How to manage, revoke, or audit cookies at any time.',
      bullets: [
        'Granular On-Site Controls: Use the interactive Cookie Preference Center below to enable or disable optional Preference and Sponsored Ad storage at any moment.',
        'Browser-Level Controls: You may delete existing cookies, block third-party cookies, or enable Global Privacy Control (GPC) in Chrome, Safari, Firefox, Edge, or Brave settings. Note that blocking strictly necessary HttpOnly cookies will prevent account sign-in.',
        'No Covert Surveillance Pixels: We do not sell personal session cookies, inject hidden cross-site fingerprinting trackers, or expose user emails on public leaderboards.',
        'Data Requests & Compliance: Contact our compliance team via the Contact page for inquiries regarding account data export, session revocation, or cookie privacy.',
      ],
    },
    {
      id: 'updates',
      title: '4. Policy Updates & Incident Transparency',
      summary: 'How changes to our cookie stack or security headers are communicated.',
      bullets: [
        'Whenever new authentication flows, third-party payment gateways, or ad partners are integrated, this inventory and security posture matrix are reviewed and updated.',
        'Material changes take effect upon publication on this page with an updated effective timestamp below.',
      ],
    },
  ];

  const savePreferences = (next: { preferences: boolean; ads: boolean }, label: string) => {
    const record: SavedCookiePrefs = {
      necessary: true,
      security: true,
      preferences: next.preferences,
      ads: next.ads,
      updatedAt: new Date().toISOString(),
    };
    setPrefs(record);
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage errors
    }
    showToast(label, 'success');
  };

  const resetPreferences = () => {
    try {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setPrefs({
      necessary: true,
      security: true,
      preferences: true,
      ads: false,
      updatedAt: '',
    });
    showToast('Cookie preferences reset to safe defaults.', 'info');
  };

  const cardBg = isBlue
    ? 'bg-white border-blue-200 shadow-blue-900/5'
    : isLight
    ? 'bg-white border-slate-200 shadow-slate-900/5'
    : 'bg-zinc-950/90 border-zinc-800';

  const subtleBg = isBlue
    ? 'bg-blue-50/70 border-blue-100'
    : isLight
    ? 'bg-slate-50 border-slate-200'
    : 'bg-zinc-900/70 border-zinc-800';

  const mutedText = isLight || isBlue ? 'text-slate-600' : 'text-zinc-400';
  const headingText = isLight || isBlue ? 'text-slate-900' : 'text-white';

  const accentBadge = (accent: ExploitDefenseCard['accent']) => {
    switch (accent) {
      case 'emerald':
        return 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400';
      case 'cyan':
        return 'bg-cyan-500/15 border-cyan-500/35 text-cyan-400';
      case 'amber':
        return 'bg-amber-500/15 border-amber-500/35 text-amber-400';
      case 'indigo':
        return 'bg-indigo-500/15 border-indigo-500/35 text-indigo-400';
      case 'rose':
        return 'bg-rose-500/15 border-rose-500/35 text-rose-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Executive Header */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-10 shadow-2xl ${
          isBlue
            ? 'bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border-blue-500/30 text-white'
            : isLight
            ? 'bg-gradient-to-br from-slate-900 via-zinc-900 to-slate-800 border-slate-700 text-white'
            : 'bg-gradient-to-br from-zinc-950 via-slate-950 to-emerald-950/40 border-emerald-500/30 text-white'
        }`}
      >
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
              <Cookie className="w-3.5 h-3.5" />
              <span>Cookie Policy &amp; Exploit Protection Architecture</span>
            </div>
            <h1 className="font-heading font-black text-3xl sm:text-5xl tracking-tight leading-tight">
              Cookie Policy &amp; Session Security Center
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Full transparency into how <strong className="text-white">{siteSettings.siteName}</strong> uses cookies and volatile memory storage — and the cryptographic, header-level, and origin-protection defenses keeping your account safe from cookie theft, CSRF, hijacking, and cross-site exploits.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Effective: December 2026
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                Domain: aptfleet.store
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                HttpOnly + CHIPS Partitioned
              </span>
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('disclaimer')}
                className="px-4 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>View 18+ Risk Disclaimer</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Cookie Security Posture Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Session Cookie</span>
            <Lock className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-heading font-black text-xl text-emerald-400">HttpOnly + Secure</p>
          <p className={`text-xs ${mutedText}`}>Unreadable by client JavaScript (anti-XSS)</p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Cross-Site Scope</span>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>
          <p className={`font-heading font-black text-xl ${headingText}`}>CHIPS Partitioned</p>
          <p className={`text-xs ${mutedText}`}>SameSite=None; Partitioned on HTTPS</p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>CSRF Protection</span>
            <Ban className="w-4 h-4 text-rose-400" />
          </div>
          <p className="font-heading font-black text-xl text-rose-400">Origin Guarded</p>
          <p className={`text-xs ${mutedText}`}>Blocks cross-origin writes (HTTP 403)</p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Bearer Tokens</span>
            <Server className="w-4 h-4 text-indigo-400" />
          </div>
          <p className={`font-heading font-black text-xl ${headingText}`}>RAM-Only Storage</p>
          <p className={`text-xs ${mutedText}`}>Zero auth tokens in localStorage</p>
        </div>
      </div>

      {/* How Users Are Secured From Cookie Exploits */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className={`font-heading font-black text-xl sm:text-2xl flex items-center gap-2 ${headingText}`}>
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
              How You Are Protected From Cookie Exploits
            </h2>
            <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>
              Active server-side and browser-enforced controls protecting every authenticated session.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exploitDefenses.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 space-y-3 shadow-lg transition hover:border-emerald-500/40 ${cardBg}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accentBadge(
                      item.accent
                    )}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className={`font-heading font-bold text-sm sm:text-base ${headingText}`}>
                    {item.threat}
                  </h3>
                </div>
                <div className="space-y-2 text-xs leading-relaxed">
                  <p className={mutedText}>
                    <strong className={headingText}>Threat:</strong> {item.vector}
                  </p>
                  <p className={mutedText}>
                    <strong className="text-emerald-400">Defense:</strong> {item.mitigation}
                  </p>
                </div>
                <div className={`px-3 py-2 rounded-xl border font-mono text-[10px] leading-snug ${subtleBg} ${mutedText}`}>
                  {item.technicalControl}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Cookie & Storage Inventory */}
      <section className={`rounded-3xl border p-5 sm:p-7 space-y-5 shadow-xl ${cardBg}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className={`font-heading font-black text-lg sm:text-xl ${headingText}`}>
              Cookie &amp; Browser Storage Inventory
            </h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Every cookie and client-side storage mechanism used by the platform, audited transparently.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['all', 'All'],
                ['necessary', 'Necessary'],
                ['security', 'Security'],
                ['preferences', 'Preferences'],
                ['ads', 'Sponsored Ads'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition cursor-pointer ${
                  categoryFilter === key
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : `${subtleBg} ${mutedText} hover:border-emerald-500/40`
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-800/40">
          <table className="w-full text-xs text-left min-w-[680px]">
            <thead className={isLight || isBlue ? 'bg-slate-100 text-slate-700' : 'bg-zinc-900 text-zinc-400'}>
              <tr>
                <th className="py-3 px-4 font-bold uppercase text-[10px]">Name / Mechanism</th>
                <th className="py-3 px-4 font-bold uppercase text-[10px]">Storage Type</th>
                <th className="py-3 px-4 font-bold uppercase text-[10px]">Retention</th>
                <th className="py-3 px-4 font-bold uppercase text-[10px]">Purpose</th>
                <th className="py-3 px-4 font-bold uppercase text-[10px]">Exploit Protection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/30">
              {filteredInventory.map((row) => (
                <tr key={row.name} className={isLight || isBlue ? 'hover:bg-slate-50' : 'hover:bg-zinc-900/40'}>
                  <td className="py-3.5 px-4 font-mono font-bold whitespace-nowrap">{row.name}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${subtleBg}`}>
                      {row.storageType}
                    </span>
                  </td>
                  <td className={`py-3.5 px-4 whitespace-nowrap ${mutedText}`}>{row.duration}</td>
                  <td className={`py-3.5 px-4 leading-relaxed ${mutedText}`}>{row.purpose}</td>
                  <td className="py-3.5 px-4 text-[11px] font-mono text-emerald-400 leading-relaxed">
                    {row.protection}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Cookie Preference Center */}
      <section className={`rounded-3xl border p-5 sm:p-7 space-y-5 shadow-xl ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`font-heading font-black text-lg sm:text-xl ${headingText}`}>
                Manage Your Cookie Preferences
              </h2>
              <p className={`text-xs ${mutedText}`}>
                Control optional client preferences and sponsored ad units. Security cookies remain locked ON.
              </p>
            </div>
          </div>
          {prefs.updatedAt && (
            <span className={`text-[10px] font-mono ${mutedText}`}>
              Saved: {new Date(prefs.updatedAt).toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Strictly Necessary */}
          <div className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${subtleBg}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`font-bold text-sm ${headingText}`}>Strictly Necessary &amp; Security</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[9px] font-black uppercase">
                  Always ON
                </span>
              </div>
              <p className={`text-xs ${mutedText}`}>
                Powers HttpOnly authentication (apex_sid), CSRF Origin checks, and rate-limited API safety.
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          </div>

          {/* UI Preferences */}
          <label className={`rounded-2xl border p-4 flex items-start justify-between gap-4 cursor-pointer ${subtleBg}`}>
            <div className="space-y-1">
              <span className={`font-bold text-sm block ${headingText}`}>Interface Preferences</span>
              <p className={`text-xs ${mutedText}`}>
                Remembers theme selection (Dark / Light / Blue) and your chosen language locally.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.preferences}
              onChange={(e) => setPrefs((p) => ({ ...p, preferences: e.target.checked }))}
              className="mt-1 w-5 h-5 rounded accent-emerald-500 cursor-pointer shrink-0"
            />
          </label>

          {/* Sponsored Ads */}
          <label className={`rounded-2xl border p-4 flex items-start justify-between gap-4 cursor-pointer md:col-span-2 ${subtleBg}`}>
            <div className="space-y-1">
              <span className={`font-bold text-sm block ${headingText}`}>Optional Sponsored Ads &amp; Partner Delivery</span>
              <p className={`text-xs ${mutedText}`}>
                Allows optional contextual ad units on earning pages (when enabled by an administrator). Authentication cookies remain strictly isolated and are never shared with ad providers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={prefs.ads}
              onChange={(e) => setPrefs((p) => ({ ...p, ads: e.target.checked }))}
              className="mt-1 w-5 h-5 rounded accent-emerald-500 cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              savePreferences(
                { preferences: prefs.preferences, ads: prefs.ads },
                'Cookie preferences saved.'
              )
            }
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Save My Choices
          </button>
          <button
            type="button"
            onClick={() =>
              savePreferences({ preferences: true, ads: true }, 'All optional cookie categories enabled.')
            }
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs border border-zinc-700 transition cursor-pointer"
          >
            Accept All
          </button>
          <button
            type="button"
            onClick={() =>
              savePreferences({ preferences: false, ads: false }, 'Non-essential cookies rejected.')
            }
            className={`px-4 py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer ${subtleBg} ${mutedText}`}
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={resetPreferences}
            className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${subtleBg} ${mutedText}`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </section>

      {/* Expandable Policy & Security Clauses */}
      <div className="space-y-3">
        {clauses.map((clause) => {
          const isOpen = openClauses.includes(clause.id);
          return (
            <div key={clause.id} className={`rounded-2xl border overflow-hidden ${cardBg}`}>
              <button
                type="button"
                onClick={() =>
                  setOpenClauses((prev) =>
                    prev.includes(clause.id) ? prev.filter((id) => id !== clause.id) : [...prev, clause.id]
                  )
                }
                className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition"
              >
                <div className="min-w-0">
                  <h3 className={`font-heading font-bold text-sm sm:text-base ${headingText}`}>
                    {clause.title}
                  </h3>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>{clause.summary}</p>
                </div>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 transition-transform ${mutedText} ${
                    isOpen ? 'rotate-180 text-emerald-400' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-zinc-800/40 space-y-3">
                  <ul className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                    {clause.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-2" />
                        <span className={mutedText}>{b}</span>
                      </li>
                    ))}
                  </ul>
                  {clause.callout && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                      <span className="leading-relaxed">{clause.callout}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Cross-Links */}
      <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex items-center gap-2.5 text-xs">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className={mutedText}>
            Questions about cookie handling, session revocation, or security disclosures?
          </span>
        </div>
        {onNavigate && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${subtleBg} ${mutedText}`}
            >
              Operating Certificates
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              Contact Security Desk
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
