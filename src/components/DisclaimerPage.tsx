import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  TrendingUp,
  Scale,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Lock,
  Clock,
  Globe,
  FileText,
  Printer,
  ArrowRight,
  Landmark,
  ShieldCheck,
  UserCheck,
  BarChart3,
  Zap,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

interface DisclaimerPageProps {
  onNavigate?: (tab: string) => void;
  onOpenAuth?: () => void;
}

interface DisclosureSection {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  summary: string;
  accent: 'red' | 'amber' | 'emerald' | 'cyan' | 'indigo';
  bullets: string[];
  callout?: string;
}

export const DisclaimerPage: React.FC<DisclaimerPageProps> = ({ onNavigate, onOpenAuth }) => {
  const { siteSettings, investmentPools, featuredStockPlans } = useApp();
  const { isLight, isBlue } = useTheme();
  const [openSectionIds, setOpenSectionIds] = useState<string[]>([
    'risk-factors',
    'growth-services',
    'age-eligibility',
  ]);
  const [acknowledged, setAcknowledged] = useState(false);

  const toggleSection = (id: string) => {
    setOpenSectionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const liveMetrics = useMemo(() => {
    const standardPools = investmentPools.filter((p) => !p.isFastFeatured);
    const fastPools = investmentPools.filter((p) => p.isFastFeatured);
    const activeStockFast = featuredStockPlans.filter(
      (s) => s.isActive !== false && Number(s.durationDays) <= 30
    );

    const stdMinAmt = standardPools.length
      ? Math.min(...standardPools.map((p) => p.minInvestmentUsd || 100))
      : 100;
    const stdMaxAmt = standardPools.length
      ? Math.max(...standardPools.map((p) => p.maxInvestmentUsd || 20000000))
      : 20000000;
    const stdMinApy = standardPools.length
      ? Math.min(...standardPools.map((p) => p.apyPercent ?? p.apy ?? 12))
      : 12;
    const stdMaxApy = standardPools.length
      ? Math.max(...standardPools.map((p) => p.apyPercent ?? p.apy ?? 40))
      : 40;
    const stdMinDays = standardPools.length
      ? Math.min(...standardPools.map((p) => p.durationDays ?? p.lockPeriodDays ?? 60))
      : 60;
    const stdMaxDays = standardPools.length
      ? Math.max(...standardPools.map((p) => p.durationDays ?? p.lockPeriodDays ?? 1200))
      : 1200;

    const fastRef = fastPools[0] || activeStockFast[0];
    const fastDays = fastRef ? (fastRef as any).durationDays ?? (fastRef as any).lockPeriodDays ?? 25 : 25;
    const fastApy = fastRef ? (fastRef as any).apyPercent ?? (fastRef as any).apy ?? 35 : 35;
    const fastMin = fastRef?.minInvestmentUsd ?? 1500;
    const fastMax = fastRef?.maxInvestmentUsd ?? 5000000;

    return {
      stdMinAmt,
      stdMaxAmt,
      stdMinApy,
      stdMaxApy,
      stdMinDays,
      stdMaxDays,
      fastDays,
      fastApy,
      fastMin,
      fastMax,
    };
  }, [investmentPools, featuredStockPlans]);

  const sections: DisclosureSection[] = [
    {
      id: 'growth-services',
      icon: TrendingUp,
      title: '1. Financial Management & Growth Services Overview',
      summary: 'How managed EV fleet pools, featured plans, and equity programs create value.',
      accent: 'emerald',
      bullets: [
        `${siteSettings.siteName} operates an integrated electric mobility and digital financial management platform connecting participants to commercial autonomous Robotaxi operations, V4 Supercharger Megawatt nodes, exotic EV rental fleets, and structured APTF / TSLA yield contracts.`,
        `Standard Managed Investment Plans run across flexible institutional horizons from ${liveMetrics.stdMinDays} days up to 365 days and ${liveMetrics.stdMaxDays.toLocaleString()} days, targeting ${liveMetrics.stdMinApy}% – ${liveMetrics.stdMaxApy}% annualized ROI/APR with allocations starting from $${liveMetrics.stdMinAmt.toLocaleString()} up to $${liveMetrics.stdMaxAmt.toLocaleString()}.`,
        `Fast / Featured Liquidity Plans operate on accelerated ${liveMetrics.fastDays}-day cycles targeting ${liveMetrics.fastApy}% ROI/APR, with entry thresholds from $${liveMetrics.fastMin.toLocaleString()} to $${liveMetrics.fastMax.toLocaleString()} for eligible participants.`,
        `Automated server-side cron settlement engines calculate daily accruals, maintain auditable transaction logs, return eligible principal at contract maturity, and synchronize platform records cleanly with encrypted database backups.`,
      ],
      callout:
        'Live plan parameters shown above are synchronized directly from Administrator controls. Always review the exact terms displayed on an investment card prior to committing capital.',
    },
    {
      id: 'risk-factors',
      icon: AlertTriangle,
      title: '2. Material Investment & Market Risk Disclosure',
      summary: 'Capital loss, volatility, liquidity lock-up, and operational exposure factors.',
      accent: 'red',
      bullets: [
        'No Guaranteed Returns: Target APY/APR figures, daily estimates, and maturity projections reflect operational targets and historical modeling—not guaranteed fixed income. Actual performance may fluctuate based on utilization, energy tariffs, equity price movement, and macroeconomic conditions.',
        'Principal & Market Risk: All investments, equity contracts (TSLA/APTF), and digital asset holdings carry the risk of partial or complete loss of capital. Never allocate funds you cannot afford to commit for the duration of a contract cycle.',
        'Liquidity & Lock-Up Periods: Capital allocated to fixed-cycle plans (such as 25-day featured cycles or 60–1,200-day standard mandates) is committed for the selected lock period. Early unstaking or withdrawal prior to maturity may incur administrative fees (currently 5% early-exit penalty on eligible running positions) or adjusted accrued yield.',
        'Digital Asset & Crypto Settlement Risk: Deposits and withdrawals denominated in BTC, ETH, USDT, XRP, or BNB are subject to blockchain network congestion, wallet address accuracy, irreversible transactions, exchange-rate volatility, and evolving custody regulations.',
        'Operational & Technology Risk: EV fleet uptime, autonomous software rollouts, insurance events, supply-chain delays, third-party cloud/API outages, or cybersecurity threats may temporarily impact service availability or projected payout schedules.',
      ],
      callout:
        'Past performance, simulated projections, live ticker feeds, or community reward distributions are never indicators or guarantees of future returns.',
    },
    {
      id: 'age-eligibility',
      icon: UserCheck,
      title: '3. Strict 18+ Age Eligibility & Jurisdictional Compliance',
      summary: 'Mandatory adult eligibility verification and regional regulatory obligations.',
      accent: 'amber',
      bullets: [
        'Strictly 18+ Above: This platform, including financial management growth services, investment plans, digital marketplace purchases, equity simulations, and promotional rewards, is strictly restricted to individuals who are 18 years of age or older (or the age of majority in their jurisdiction, whichever is higher).',
        'Account Registration Attestation: Every new user must explicitly confirm they are 18+ during signup. Accounts found to be created by minors, with falsified identity details, or using unauthorized payment instruments will be suspended immediately.',
        'Jurisdictional Restrictions: Certain digital asset, staking, or promotional features may be restricted or prohibited in specific countries, states, or territories. It is solely your responsibility to verify compliance with your local tax, securities, consumer protection, and anti-money laundering (AML) laws before using the platform.',
        'Tax Reporting Responsibility: Participants are independently responsible for reporting capital gains, staking dividends, rental rewards, referral commissions, and promotional winnings to their applicable tax authorities.',
      ],
    },
    {
      id: 'no-advice',
      icon: Scale,
      title: '4. No Personalized Financial, Legal, or Tax Advice',
      summary: 'Platform tools and analytics are informational and do not form a fiduciary relationship.',
      accent: 'cyan',
      bullets: [
        `${siteSettings.siteName} provides operational dashboards, telemetry, automated plan calculations, and educational content solely for informational and self-directed account management purposes.`,
        'Nothing published on this website—including calculators, ROI charts, eBooks, blog articles, stock indicators, or AI-assisted summaries—constitutes individualized investment advice, brokerage solicitation, legal counsel, or tax planning.',
        'Before committing significant capital (especially institutional allocations above $100,000), consult a licensed independent financial advisor, attorney, or certified public accountant in your jurisdiction.',
      ],
    },
    {
      id: 'security-custody',
      icon: ShieldCheck,
      title: '5. Security, Audit Trails & Platform Safeguards',
      summary: 'Role-protected database controls, automated cron auditing, and transparent accounting.',
      accent: 'indigo',
      bullets: [
        'Server-Side Ledger Validation: All investment stakes, ROI accruals, maturity principal settlements, deposits, and withdrawals are validated on the server with cryptographic integrity signatures and duplicate-payout protection.',
        'Database & Secret Isolation: Sensitive operational credentials remain strictly server-side behind environment variables. Administrative database synchronization and schema controls require verified Admin authentication.',
        'Account Protection: Users are strongly advised to use unique strong passwords, complete email OTP verification, monitor active sessions inside their Dashboard, and never share one-time verification codes.',
      ],
    },
  ];

  const cardBg = isBlue
    ? 'bg-white border-blue-200 shadow-blue-900/5'
    : isLight
    ? 'bg-white border-slate-200 shadow-slate-900/5'
    : 'bg-zinc-950/90 border-zinc-800';

  const mutedText = isLight || isBlue ? 'text-slate-600' : 'text-zinc-400';
  const headingText = isLight || isBlue ? 'text-slate-900' : 'text-white';

  const accentBadge = (accent: DisclosureSection['accent']) => {
    switch (accent) {
      case 'emerald':
        return 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400';
      case 'red':
        return 'bg-red-500/15 border-red-500/40 text-red-400';
      case 'amber':
        return 'bg-amber-500/15 border-amber-500/40 text-amber-400';
      case 'cyan':
        return 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400';
      case 'indigo':
        return 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Executive Header */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-10 shadow-2xl ${
          isBlue
            ? 'bg-gradient-to-br from-blue-950 via-slate-900 to-blue-900 border-blue-500/30 text-white'
            : isLight
            ? 'bg-gradient-to-br from-slate-900 via-zinc-900 to-slate-800 border-slate-700 text-white'
            : 'bg-gradient-to-br from-zinc-950 via-zinc-900/95 to-red-950/35 border-red-500/30 text-white'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>18+ Mandatory Risk Disclosure &amp; Platform Governance</span>
            </div>
            <h1 className="font-heading font-black text-3xl sm:text-5xl tracking-tight leading-tight">
              Financial Management Disclaimer &amp; Risk Disclosure
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Transparency comes first. Understand both the <strong className="text-emerald-300">growth opportunities and financial benefits</strong> of {siteSettings.siteName}&rsquo;s EV fleet investment plans and the <strong className="text-rose-300">material risks, lock-up rules, and eligibility requirements</strong> before allocating capital.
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
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                Strict 18+ Policy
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
            <button
              type="button"
              onClick={() =>
                setOpenSectionIds((prev) =>
                  prev.length === sections.length ? ['risk-factors'] : sections.map((s) => s.id)
                )
              }
              className="px-4 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>{openSectionIds.length === sections.length ? 'Collapse All' : 'Expand All Sections'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Parameter Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Standard Cycles</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <p className={`font-heading font-black text-2xl ${headingText}`}>
            {liveMetrics.stdMinDays} – {liveMetrics.stdMaxDays.toLocaleString()} Days
          </p>
          <p className={`text-xs ${mutedText}`}>Flexible 60d, 365d &amp; 1,200d horizons</p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Standard ROI / APR</span>
            <BarChart3 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="font-heading font-black text-2xl text-emerald-400">
            {liveMetrics.stdMinApy}% – {liveMetrics.stdMaxApy}%
          </p>
          <p className={`text-xs ${mutedText}`}>Range: ${liveMetrics.stdMinAmt.toLocaleString()} – ${liveMetrics.stdMaxAmt.toLocaleString()}</p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Fast / Featured Plan</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="font-heading font-black text-2xl text-amber-400">
            {liveMetrics.fastDays}D @ {liveMetrics.fastApy}% APR
          </p>
          <p className={`text-xs ${mutedText}`}>
            ${liveMetrics.fastMin.toLocaleString()} – ${liveMetrics.fastMax.toLocaleString()} allocation
          </p>
        </div>

        <div className={`rounded-2xl border p-5 space-y-1.5 shadow-lg ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono uppercase font-bold ${mutedText}`}>Eligibility Requirement</span>
            <UserCheck className="w-4 h-4 text-rose-400" />
          </div>
          <p className="font-heading font-black text-2xl text-rose-400">18+ Only</p>
          <p className={`text-xs ${mutedText}`}>Verified adult consent required at signup</p>
        </div>
      </div>

      {/* Benefits vs Risk Comparison Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${cardBg}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`font-heading font-black text-lg ${headingText}`}>
                Platform Benefits &amp; Growth Architecture
              </h2>
              <p className={`text-xs ${mutedText}`}>Structured wealth-management tooling &amp; operational transparency</p>
            </div>
          </div>
          <ul className="space-y-3 text-xs sm:text-sm">
            {[
              'Automated daily cron ROI calculation, activity ledger logging, and principal maturity settlement.',
              'Scalable allocations from $100 entry up to $20,000,000 institutional fleet capacity (and $1,500–$5,000,000 featured plans).',
              'Real-time synchronization between Admin settings, live calculators, customer dashboards, and Supabase backups.',
              'Multi-asset EV ecosystem combining Robotaxi fleets, Supercharger nodes, rentals, eBooks, and stock programs.',
              'Role-restricted administration, OTP email verification, scrypt password hashing, and signed ledger validation.',
            ].map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className={mutedText}>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xl ${cardBg}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`font-heading font-black text-lg ${headingText}`}>
                Key Risk Considerations
              </h2>
              <p className={`text-xs ${mutedText}`}>Essential factors every 18+ participant must evaluate</p>
            </div>
          </div>
          <ul className="space-y-3 text-xs sm:text-sm">
            {[
              'All projected yields, APY/APR targets, and growth estimates carry market risk and are never guaranteed fixed income.',
              'Fixed-cycle plans lock capital for 25 to 1,200 days; early exits incur an administrative penalty and adjusted payouts.',
              'Cryptocurrency deposits and equity valuations experience rapid price swings and irreversible blockchain transfers.',
              'Regulatory frameworks governing digital assets, automated yields, and EV securities vary by jurisdiction.',
              'Platform disclosures do not replace advice from a licensed independent financial, tax, or legal advisor.',
            ].map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className={mutedText}>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Expandable Full Legal Disclosure Accordion */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-amber-400" />
          <h2 className={`font-heading font-black text-xl sm:text-2xl ${headingText}`}>
            Comprehensive Legal &amp; Risk Disclosure Clauses
          </h2>
        </div>

        <div className="space-y-3">
          {sections.map((section) => {
            const isOpen = openSectionIds.includes(section.id);
            const Icon = section.icon;
            return (
              <div key={section.id} className={`rounded-2xl border overflow-hidden transition ${cardBg}`}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accentBadge(
                        section.accent
                      )}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className={`font-heading font-bold text-sm sm:text-base ${headingText}`}>
                        {section.title}
                      </h3>
                      <p className={`text-xs ${mutedText} mt-0.5`}>{section.summary}</p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${mutedText} ${
                      isOpen ? 'rotate-180 text-amber-400' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-6 pt-2 space-y-4 border-t border-zinc-800/40">
                    <ul className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
                      {section.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-2" />
                          <span className={mutedText}>{b}</span>
                        </li>
                      ))}
                    </ul>
                    {section.callout && (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                        <span className="leading-relaxed">{section.callout}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Acknowledgment & Action Footer */}
      <div className={`rounded-3xl border p-6 sm:p-8 shadow-xl space-y-5 ${cardBg}`}>
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-1 w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
          />
          <span className={`text-xs sm:text-sm leading-relaxed ${headingText}`}>
            I confirm that I am <strong>18 years of age or older</strong>, have read and understood the financial management benefits, risk disclosures, lock-up durations, and non-guarantee clauses above, and accept full responsibility for my investment decisions.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {onNavigate && (
            <button
              type="button"
              disabled={!acknowledged}
              onClick={() => onNavigate('investment')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-heading font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              <span>Explore Investment Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Create 18+ Account</span>
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className={`px-5 py-3 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                isLight || isBlue
                  ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'border-zinc-700 text-zinc-300 hover:bg-zinc-900'
              }`}
            >
              Contact Compliance Support
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
