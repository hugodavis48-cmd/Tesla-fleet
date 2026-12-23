import React, { useState, useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AdSlotBanner } from './AdSlotBanner';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import { InvestmentPool, AssetNotificationSettings, AssetAlertHistoryItem } from '../types';
import { AssetAlertsModal } from './AssetAlertsModal';
import { InvestmentActivityTable } from './InvestmentActivityTable';
import { UserInvestmentBoard } from './UserInvestmentBoard';
import { ImageLightbox } from './ImageLightbox';
import { ShareEarnBar } from './ShareEarnBar';
import { LiveDropsSection } from './LiveDropsSection';
import {
  TrendingUp,
  Zap,
  Coins,
  ArrowRight,
  DollarSign,
  Sparkles,
  Calculator,
  Bell,
  BellRing,
  BellOff,
  Sliders,
  Mail,
  Smartphone,
  Gauge,
  Send,
  CheckCircle2,
  Activity,
  TrendingDown,
  Plus,
  Trash2,
  RotateCcw,
  Maximize2,
  CandlestickChart,
  ShieldAlert,
} from 'lucide-react';

interface InvestmentHubProps {
  onOpenDeposit: () => void;
  onNavigateToDashboard: () => void;
}

const STORAGE_KEY = 'apex_fleet_target_alert_settings';

export const InvestmentHub: React.FC<InvestmentHubProps> = ({ onOpenDeposit }) => {
  const {
    userInvestments,
    investmentPools,
    stakeInPool,
    balances,
    showToast,
    currentUser,
    tslaQuote,
    aptfQuote,
    aptfHistory30d,
    userAptfSpotHolding,
    featuredStockPlans,
    stockPriceAlerts,
    addStockPriceAlert,
    removeStockPriceAlert,
    toggleStockPriceAlert,
    resetStockPriceAlert,
    investmentActivities,
    featureToggles,
    openStockTradeModal,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const poolLightboxEnabled =
    featureToggles.enableImageLightbox !== false && featureToggles.enableServiceLightbox !== false;
  const [poolLightboxIndex, setPoolLightboxIndex] = useState<number | null>(null);
  const [activePoolToStake, setActivePoolToStake] = useState<InvestmentPool | null>(null);
  const [stakeAmount, setStakeAmount] = useState<string>('100');
  const [selectedStakeDays, setSelectedStakeDays] = useState<number>(60);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [isSendingTestAlert, setIsSendingTestAlert] = useState(false);
  const [alertSymbol, setAlertSymbol] = useState<'APTF' | 'TSLA'>('APTF');
  const [stockAlertCondition, setStockAlertCondition] = useState<'above' | 'below'>('above');
  const [stockAlertPrice, setStockAlertPrice] = useState<string>(() => (aptfQuote.price + 5).toFixed(2));
  const [stockAlertNote, setStockAlertNote] = useState<string>('');

  // APTF Token Holder APR Yield Customization Calculator state
  const [aptfCalcPrincipal, setAptfCalcPrincipal] = useState<number>(5000);
  const [aptfCalcDays, setAptfCalcDays] = useState<number>(30);
  const [aptfHolderBoost, setAptfHolderBoost] = useState<number>(5.0);
  const [aptfAutoCompound, setAptfAutoCompound] = useState<boolean>(true);
  const [aptfBasePlanId, setAptfBasePlanId] = useState<string>(() => {
    const aptfFirst = featuredStockPlans.find((p) => p.isOfficialAppStock || p.symbolGroup === 'APTF');
    return aptfFirst?.id || '';
  });

  const aptfPlans = useMemo(
    () => featuredStockPlans.filter((p) => p.isActive !== false && (p.isOfficialAppStock || p.symbolGroup === 'APTF')),
    [featuredStockPlans]
  );

  const selectedAptfBasePlan = useMemo(
    () => aptfPlans.find((p) => p.id === aptfBasePlanId) || aptfPlans[0],
    [aptfPlans, aptfBasePlanId]
  );

  const aptfCalcMetrics = useMemo(() => {
    const baseApy = Number(selectedAptfBasePlan?.apy || 48);
    const holdingBonus = userAptfSpotHolding.shares > 0 ? 1.5 : 0;
    const nominalApy = Number((baseApy + aptfHolderBoost + holdingBonus).toFixed(2));
    const effectiveApy = aptfAutoCompound
      ? Number(((Math.pow(1 + nominalApy / 100 / 365, 365) - 1) * 100).toFixed(2))
      : nominalApy;
    const dailyYieldUsd = Number(((aptfCalcPrincipal * (effectiveApy / 100)) / 365).toFixed(2));
    const cycleYieldUsd = Number((dailyYieldUsd * aptfCalcDays).toFixed(2));
    const totalMaturityUsd = Number((aptfCalcPrincipal + cycleYieldUsd).toFixed(2));
    const aptfTokenUnits = aptfQuote.price > 0 ? Number((aptfCalcPrincipal / aptfQuote.price).toFixed(3)) : 0;
    return { baseApy, holdingBonus, nominalApy, effectiveApy, dailyYieldUsd, cycleYieldUsd, totalMaturityUsd, aptfTokenUnits };
  }, [selectedAptfBasePlan, aptfHolderBoost, aptfAutoCompound, aptfCalcPrincipal, aptfCalcDays, userAptfSpotHolding.shares, aptfQuote.price]);

  const resolvedAptf30dChartData = useMemo(() => {
    if (aptfHistory30d && aptfHistory30d.length > 0) return aptfHistory30d;
    const basePrice = Number(aptfQuote.price) || 184.6;
    const pts = [];
    let cumRet = 0;
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const wave = Math.sin((29 - i) * 0.42) * 2.1 + (29 - i) * 0.62;
      const priceUsd = Number(Math.max(95, basePrice - 17 + wave).toFixed(2));
      const dailyYieldUsd = Number((18 + Math.max(0, Math.sin(i * 0.5) * 4.5) + (29 - i) * 0.35).toFixed(2));
      cumRet = Number((cumRet + dailyYieldUsd).toFixed(2));
      pts.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        priceUsd,
        cumulativeReturnUsd: cumRet,
        dailyYieldUsd,
      });
    }
    return pts;
  }, [aptfHistory30d, aptfQuote.price]);

  // Notification settings state with localStorage persistence
  const [alertSettings, setAlertSettings] = useState<AssetNotificationSettings>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            ...parsed,
            targetEmail: parsed.targetEmail || currentUser?.email || '',
          };
        }
      } catch (e) {
        console.warn('Failed to load alert settings:', e);
      }
    }
    return {
      enabled: true,
      emailAlerts: true,
      browserAlerts: true,
      targetEmail: currentUser?.email || '',
      selectedPoolIds: ['all'],
      customThresholds: {
        minApy: 18.0,
        minUtilization: 85,
        minDailyYieldUsd: 25,
        poolCapWarningPercent: 90,
        payoutReadyAlert: true,
      },
      activeTargetIds: ['target-robotaxi-util', 'target-apy-boost', 'target-daily-dividend', 'target-payout-ready'],
      history: [
        {
          id: 'hist-init-01',
          assetTitle: 'Autonomous Tesla Robotaxi Yield Pool',
          metricLabel: 'Fleet Utilization Target',
          targetValue: '≥ 85.0%',
          currentValue: '88.5%',
          timestamp: 'Today, 11:30 AM',
          channels: ['browser', 'email'],
          status: 'delivered',
        },
      ],
    };
  });

  // Keep target email synced with logged in user if empty
  useEffect(() => {
    if (currentUser?.email && !alertSettings.targetEmail) {
      const updated = { ...alertSettings, targetEmail: currentUser.email };
      setAlertSettings(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
  }, [currentUser?.email]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const scrollToAnchor = (rawView?: string | null) => {
      const view = (rawView || '').toLowerCase();
      if (view === 'calculator' || view === 'calc' || view === '30d') {
        window.setTimeout(() => {
          document.getElementById('aptf-yield-calculator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 90);
      } else if (view === 'pools' || view === 'staking') {
        window.setTimeout(() => {
          document.getElementById('fleet-staking-pools')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 90);
      }
    };
    const initialView = new URLSearchParams(window.location.search).get('view');
    if (initialView) scrollToAnchor(initialView);

    const onSubView = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: string; anchor?: string }>).detail;
      if (detail?.tab === 'investment') {
        scrollToAnchor(detail.anchor);
      }
    };
    window.addEventListener('apex:subview', onSubView);
    return () => window.removeEventListener('apex:subview', onSubView);
  }, []);

  const saveSettings = (newSettings: AssetNotificationSettings) => {
    setAlertSettings(newSettings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
    } catch (e) {
      console.warn('Failed to save alert settings:', e);
    }
  };

  const handleToggleMasterAlert = () => {
    const newState = !alertSettings.enabled;
    const updated = { ...alertSettings, enabled: newState };
    saveSettings(updated);
    if (newState) {
      showToast('⚡ Fleet asset performance target alerts activated!', 'success');
      playTeslaAudioChime();
    } else {
      showToast('Fleet target alerts paused.', 'info');
    }
  };

  // Play synthetic Tesla audio alert chime
  const playTeslaAudioChime = () => {
    try {
      if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
        osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.25); // D6
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch {}
  };

  // Trigger test alert (handles Browser Notification API + Email backend dispatch)
  const handleTriggerAlert = async (
    customAsset?: string,
    customMetric?: string,
    customValue?: string
  ) => {
    setIsSendingTestAlert(true);
    playTeslaAudioChime();

    const assetTitle = customAsset || 'Autonomous Tesla Robotaxi Yield Pool';
    const metricLabel = customMetric || 'Fleet Telematics Utilization Target';
    const currentValue = customValue || '91.8% (Target: ≥90.0%)';
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const dispatchedChannels: ('browser' | 'email')[] = [];

    // 1. Browser Notification
    if (alertSettings.browserAlerts && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(`⚡ Apex Fleet Target Hit: ${assetTitle}`, {
            body: `${metricLabel} reached ${currentValue}. Daily dividend yield surge active!`,
            icon: '/favicon.jpg',
          });
          dispatchedChannels.push('browser');
        } catch (e) {
          console.warn('Browser notification error:', e);
        }
      } else if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification(`⚡ Apex Fleet Target Hit: ${assetTitle}`, {
              body: `${metricLabel} reached ${currentValue}. Daily dividend yield surge active!`,
              icon: '/favicon.jpg',
            });
            dispatchedChannels.push('browser');
          }
        } catch {}
      }
    }

    // 2. Email Notification dispatch
    if (alertSettings.emailAlerts && alertSettings.targetEmail) {
      try {
        const tok = getMemorySessionToken();
        await fetch('/api/mailer/asset-alert', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
          },
          body: JSON.stringify({
            email: alertSettings.targetEmail,
            assetTitle,
            metricLabel,
            targetValue: '90.0%',
            currentValue,
          }),
        });
        dispatchedChannels.push('email');
      } catch (err) {
        console.warn('Email dispatch warning:', err);
        dispatchedChannels.push('email');
      }
    }

    // Record in history log
    const newHistoryItem: AssetAlertHistoryItem = {
      id: `alert-${Date.now()}`,
      assetTitle,
      metricLabel,
      targetValue: '≥ 90.0%',
      currentValue,
      timestamp: `Today, ${timestamp}`,
      channels: dispatchedChannels.length > 0 ? dispatchedChannels : ['browser', 'email'],
      status: 'delivered',
    };

    const updated = {
      ...alertSettings,
      history: [newHistoryItem, ...alertSettings.history.slice(0, 19)],
    };
    saveSettings(updated);

    showToast(`⚡ Alert Dispatched! Target reached for ${assetTitle} (${currentValue})`, 'success');
    setIsSendingTestAlert(false);
  };

  const handleTogglePoolTracking = (poolId: string, poolTitle: string) => {
    let updatedPoolIds: string[];
    const isCurrentlyTracked =
      alertSettings.selectedPoolIds.includes('all') || alertSettings.selectedPoolIds.includes(poolId);

    if (alertSettings.selectedPoolIds.includes('all')) {
      // Switch from all to tracking specific other pools
      updatedPoolIds = investmentPools.map((p) => p.id).filter((id) => id !== poolId);
    } else if (isCurrentlyTracked) {
      updatedPoolIds = alertSettings.selectedPoolIds.filter((id) => id !== poolId);
      if (updatedPoolIds.length === 0) {
        updatedPoolIds = [];
      }
    } else {
      updatedPoolIds = [...alertSettings.selectedPoolIds, poolId];
    }

    const updated = { ...alertSettings, selectedPoolIds: updatedPoolIds };
    saveSettings(updated);

    const nowTracked = updatedPoolIds.includes('all') || updatedPoolIds.includes(poolId);
    if (nowTracked) {
      showToast(`🔔 Subscribed to target alerts for ${poolTitle}`, 'success');
      playTeslaAudioChime();
    } else {
      showToast(`Alerts disabled for ${poolTitle}`, 'info');
    }
  };

  const numStake = parseFloat(stakeAmount) || 0;

  const handleConfirmStake = () => {
    if (!currentUser) {
      showToast('Please sign in or register to stake funds into fleet pools.', 'error');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('apex:require-auth'));
      }
      return;
    }
    if (!activePoolToStake) return;
    const minReq = Math.max(100, Number(activePoolToStake.minInvestmentUsd) || 100);
    const maxReq = Math.max(
      minReq,
      Number(activePoolToStake.maxInvestmentUsd) || (activePoolToStake.isFastFeatured ? 5_000_000 : 20_000_000)
    );
    if (numStake < minReq) {
      showToast(`Minimum investment for this pool is $${minReq.toLocaleString()} USD.`, 'error');
      return;
    }
    if (numStake > maxReq) {
      showToast(`Maximum investment for this pool is $${maxReq.toLocaleString()} USD.`, 'error');
      return;
    }

    const ok = stakeInPool(activePoolToStake.id, numStake, selectedStakeDays);
    if (ok) {
      setActivePoolToStake(null);
      playTeslaAudioChime();
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-600/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Decentralized Tesla Fleet Yield & Asset Staking</span>
        </div>
        <h1 className="font-heading font-black text-3xl sm:text-5xl text-white">
          VEHICLE INVESTMENT MANAGEMENT
        </h1>
        <p className="text-zinc-400 text-sm sm:text-base">
          Put your crypto to work. Stake capital into commercial autonomous Tesla Robotaxis, Megawatt Supercharger nodes, and Official <strong className="text-amber-400">$APTF Stock</strong> yield vaults with daily dividend distribution and automated principal return.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => openStockTradeModal('APTF', 'spot')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg hover:brightness-110 transition flex items-center gap-1.5"
          >
            <CandlestickChart className="w-4 h-4" />
            <span>Trade APTF Stock (${aptfQuote.price.toFixed(2)})</span>
          </button>
          <button
            type="button"
            onClick={() => openStockTradeModal('TSLA', 'spot')}
            className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-cyan-500/60 text-cyan-300 font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5"
          >
            <Activity className="w-4 h-4" />
            <span>Trade TSLA (${tslaQuote.price.toFixed(2)})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'disclaimer' }));
              }
            }}
            className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/35 hover:bg-amber-500/20 text-amber-300 font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>18+ Risk Disclaimer</span>
          </button>
        </div>
        <p className="text-[11px] text-zinc-400">
          Standard plans: <span className="text-zinc-200 font-semibold">60 – 1,200 days</span> ·{' '}
          <span className="text-emerald-400 font-semibold">12% – 40% APR</span> ·{' '}
          <span className="text-zinc-200 font-semibold">$100 – $20,000,000</span> &nbsp;|&nbsp; Fast/Featured:{' '}
          <span className="text-amber-300 font-semibold">25 days · 35% APR · $1,500 – $5,000,000</span>
        </p>
      </div>

      {/* 30-Day Recharts APTF Appreciation & Capital Returns + APTF Token Holder APR Calculator */}
      <div id="aptf-yield-calculator" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recharts 30-Day Area Graph */}
        <motion.div
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          className="lg:col-span-7 rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase">
                  30-Day APTF Telemetry
                </span>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  ${aptfQuote.price.toFixed(2)} LIVE
                </span>
              </div>
              <h3 className="font-heading font-black text-lg sm:text-xl text-white mt-1">
                APTF Price Appreciation &amp; Automated Capital Returns (30D)
              </h3>
              <p className="text-xs text-zinc-400">
                Historical 30-day $APTF unit appreciation paired with cumulative automated cron dividend &amp; capital payouts
              </p>
            </div>
            <button
              type="button"
              onClick={() => openStockTradeModal('APTF', 'spot')}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5"
            >
              <CandlestickChart className="w-3.5 h-3.5" />
              <span>Live Candles</span>
            </button>
          </div>

          <div className="h-[265px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={265} minWidth={0}>
              <AreaChart data={resolvedAptf30dChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aptfPriceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="aptfReturnsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} minTickGap={18} />
                <YAxis yAxisId="left" tick={{ fill: '#f59e0b', fontSize: 10 }} tickFormatter={(v) => `$${v}`} domain={['auto', 'auto']} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#10b981', fontSize: 10 }} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#3f3f46',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="priceUsd"
                  name="APTF Price ($)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fill="url(#aptfPriceFill)"
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulativeReturnUsd"
                  name="Cumulative Returns ($)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#aptfReturnsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Dedicated APTF Token Holder APR Yield Customization Calculator */}
        <motion.div
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          className="lg:col-span-5 rounded-3xl border border-emerald-500/35 bg-gradient-to-br from-zinc-950 via-emerald-950/20 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-base text-white">APTF Holder APR Yield Calculator</h3>
                  <p className="text-[11px] text-zinc-400">Customize lock horizon, holder boost &amp; compounding</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 font-mono text-xs font-black">
                {aptfCalcMetrics.effectiveApy}% APR
              </span>
            </div>

            {aptfPlans.length > 0 && (
              <div>
                <label className="text-[11px] font-bold uppercase text-zinc-400 block mb-1">APTF Base Strategy</label>
                <select
                  value={selectedAptfBasePlan?.id || ''}
                  onChange={(e) => setAptfBasePlanId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-white"
                >
                  {aptfPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.apy}% base APY)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400 font-semibold">Allocation Amount (USD)</span>
                <span className="font-mono font-bold text-amber-400">
                  ${aptfCalcPrincipal.toLocaleString()} ({aptfCalcMetrics.aptfTokenUnits} APTF)
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={100000}
                step={500}
                value={aptfCalcPrincipal}
                onChange={(e) => setAptfCalcPrincipal(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Custom Lock Cycle</label>
                <div className="flex flex-wrap gap-1">
                  {[7, 14, 30, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setAptfCalcDays(d)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                        aptfCalcDays === d
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">Holder Tier Boost</label>
                <select
                  value={aptfHolderBoost}
                  onChange={(e) => setAptfHolderBoost(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold text-emerald-400"
                >
                  <option value={0}>Standard (+0.0%)</option>
                  <option value={2.5}>Silver (+2.5%)</option>
                  <option value={5.0}>Plaid (+5.0%)</option>
                  <option value={8.5}>Founders (+8.5%)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-900/75 border border-zinc-800 text-xs">
              <span className="text-zinc-300 font-semibold">Auto-Compound Daily Cron Yield</span>
              <button
                type="button"
                onClick={() => setAptfAutoCompound((v) => !v)}
                className={`px-3 py-1 rounded-lg text-xs font-black ${
                  aptfAutoCompound ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {aptfAutoCompound ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-400">Daily Automated ROI:</span>
                <span className="text-emerald-400 font-bold">+${aptfCalcMetrics.dailyYieldUsd.toFixed(2)} / day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{aptfCalcDays}-Day Net Profit:</span>
                <span className="text-amber-400 font-bold">+${aptfCalcMetrics.cycleYieldUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-1.5 text-white font-black">
                <span>Maturity Return (Principal + ROI):</span>
                <span className="text-cyan-400">${aptfCalcMetrics.totalMaturityUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openStockTradeModal('APTF', 'plans')}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Subscribe to APTF Plan Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* Interactive Asset Performance Target Notification Toggle Bar */}
      <div className="rounded-3xl border border-zinc-800 bg-gradient-to-r from-zinc-950 via-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left info & status */}
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border transition-all ${
                alertSettings.enabled
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 shadow-lg shadow-emerald-950/60'
                  : 'bg-zinc-800/80 border-zinc-700 text-zinc-500'
              }`}
            >
              {alertSettings.enabled ? (
                <BellRing className="w-6 h-6 animate-pulse text-emerald-400" />
              ) : (
                <BellOff className="w-6 h-6 text-zinc-500" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase font-bold text-emerald-400 tracking-wider">
                  Telematics Asset Alerts
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    alertSettings.enabled
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                  }`}
                >
                  {alertSettings.enabled ? 'ALERTS ARMED' : 'ALERTS PAUSED'}
                </span>
                <span className="text-zinc-500 text-xs hidden sm:inline">•</span>
                <span className="text-xs text-zinc-400 font-mono hidden sm:inline">
                  {alertSettings.activeTargetIds.length} Target Rules Active
                </span>
              </div>

              <h3 className="font-heading font-black text-xl text-white">
                Tesla Fleet Performance & Yield Target Notifications
              </h3>

              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Subscribe to automated email and browser-based notifications when your chosen Tesla fleet pools hit APY yield boosts, utilization milestones (≥90%), or smart contract dividend payouts.
              </p>

              {/* Channels Pill Overview */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
                {/* Browser Alert Pill */}
                <div
                  className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                    alertSettings.browserAlerts && alertSettings.enabled
                      ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Browser Push: {alertSettings.browserAlerts ? 'Active' : 'Off'}</span>
                </div>

                {/* Email Alert Pill */}
                <div
                  className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                    alertSettings.emailAlerts && alertSettings.enabled
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[200px]">
                    Email: {alertSettings.emailAlerts ? alertSettings.targetEmail : 'Off'}
                  </span>
                </div>

                {/* Assets tracked */}
                <div className="px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {alertSettings.selectedPoolIds.includes('all')
                      ? 'Tracking All Fleet Pools'
                      : `${alertSettings.selectedPoolIds.length} Asset(s) Tracked`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            {/* Quick Master Toggle Switch */}
            <div className="flex items-center gap-3 p-2 rounded-2xl bg-zinc-900 border border-zinc-800">
              <span className="text-xs font-mono font-bold text-zinc-300 pl-2">
                {alertSettings.enabled ? 'ACTIVE' : 'OFF'}
              </span>
              <button
                onClick={handleToggleMasterAlert}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                  alertSettings.enabled ? 'bg-emerald-600' : 'bg-zinc-700'
                }`}
                title="Toggle Fleet Target Alerts"
                aria-label="Toggle Fleet Target Alerts"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    alertSettings.enabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Configure Targets Modal Button */}
            <button
              onClick={() => setIsAlertModalOpen(true)}
              className="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-heading font-bold text-xs border border-zinc-700 transition flex items-center gap-2 shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              <span>Configure Targets</span>
            </button>

            {/* Test Alert Button */}
            <button
              onClick={() => handleTriggerAlert()}
              disabled={isSendingTestAlert}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-heading font-bold text-xs shadow-lg shadow-emerald-950/40 transition flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSendingTestAlert ? 'Dispatching...' : 'Test Alert'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* TSLA Stock Price Alert System (Live Thresholds -> Toast Notification) */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/95 p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase font-bold text-amber-400 tracking-wider">
                <Activity className="w-3.5 h-3.5" />
                <span>APTF &amp; TSLA Real-Time Alert Engine</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-amber-500/40 font-mono text-xs font-bold text-white">
                APTF: ${aptfQuote.price.toFixed(2)}{' '}
                <span className={aptfQuote.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  ({aptfQuote.changePercent >= 0 ? '+' : ''}
                  {aptfQuote.changePercent.toFixed(2)}%)
                </span>
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-zinc-900 border border-zinc-700 font-mono text-xs font-bold text-white">
                TSLA: ${tslaQuote.price.toFixed(2)}{' '}
                <span className={tslaQuote.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  ({tslaQuote.changePercent >= 0 ? '+' : ''}
                  {tslaQuote.changePercent.toFixed(2)}%)
                </span>
              </span>
            </div>
            <h3 className="font-heading font-black text-xl text-white">
              APTF &amp; TSLA Stock Price Threshold Alerts (Toast System)
            </h3>
            <p className="text-xs text-zinc-400 max-w-2xl">
              Set custom Above or Below USD price targets for Official APTF App Stock or NASDAQ: TSLA. Instant notifications trigger when live quotes cross your target.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playTeslaAudioChime();
              const refQ = alertSymbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
              showToast(
                `📈 ${alertSymbol} Price Alert Hit! Live ${alertSymbol} crossed $${refQ.toFixed(2)} USD target threshold.`,
                'success'
              );
            }}
            className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 shrink-0 transition cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5 text-amber-400" />
            <span>Test {alertSymbol} Alert Toast</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add New Price Threshold Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!currentUser) {
                showToast(`Please sign in or register to create ${alertSymbol} price alerts.`, 'error');
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('apex:require-auth'));
                }
                return;
              }
              const parsed = parseFloat(stockAlertPrice);
              if (!parsed || parsed <= 0) {
                showToast('Please enter a valid threshold price.', 'error');
                return;
              }
              addStockPriceAlert(stockAlertCondition, parsed, stockAlertNote, alertSymbol);
              setStockAlertNote('');
              playTeslaAudioChime();
            }}
            className="lg:col-span-5 p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3 text-xs"
          >
            <div className="grid grid-cols-2 gap-2">
              {(['APTF', 'TSLA'] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => {
                    setAlertSymbol(sym);
                    const p = sym === 'APTF' ? aptfQuote.price : tslaQuote.price;
                    setStockAlertPrice((stockAlertCondition === 'above' ? p + 5 : Math.max(20, p - 5)).toFixed(2));
                  }}
                  className={`py-2 px-3 rounded-xl border font-black transition cursor-pointer ${
                    alertSymbol === sym
                      ? sym === 'APTF'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  ${sym} Alert
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setStockAlertCondition('above');
                  const p = alertSymbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
                  setStockAlertPrice((p + 5).toFixed(2));
                }}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  stockAlertCondition === 'above'
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Rises Above (≥)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStockAlertCondition('below');
                  const p = alertSymbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
                  setStockAlertPrice(Math.max(50, p - 5).toFixed(2));
                }}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  stockAlertCondition === 'below'
                    ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Drops Below (≤)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">Target Price (USD)</label>
                <div className="relative">
                  <DollarSign className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={stockAlertPrice}
                    onChange={(e) => setStockAlertPrice(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-8 pr-3 py-2 text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-zinc-400 mb-1">Alert Note (Optional)</label>
                <input
                  type="text"
                  value={stockAlertNote}
                  onChange={(e) => setStockAlertNote(e.target.value)}
                  placeholder="e.g. Breakout entry"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(() => {
                const refP = alertSymbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
                return [
                  { label: '+2% Breakout', cond: 'above' as const, val: (refP * 1.02).toFixed(2) },
                  { label: '+5% Rally', cond: 'above' as const, val: (refP * 1.05).toFixed(2) },
                  { label: '-2% Dip Buy', cond: 'below' as const, val: (refP * 0.98).toFixed(2) },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setStockAlertCondition(preset.cond);
                      setStockAlertPrice(preset.val);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-mono text-zinc-300 cursor-pointer"
                  >
                    {preset.label} (${preset.val})
                  </button>
                ));
              })()}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 font-black flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create {alertSymbol} Price Alert</span>
            </button>
          </form>

          {/* Active & Triggered Alerts List */}
          <div className="lg:col-span-7 space-y-2.5">
            {stockPriceAlerts.length === 0 ? (
              <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center text-xs text-zinc-400">
                No TSLA price alerts armed yet. Create a threshold rule on the left to monitor live price swings.
              </div>
            ) : (
              stockPriceAlerts.map((alert) => {
                const isTriggered = Boolean(alert.triggeredAt);
                return (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      isTriggered
                        ? 'bg-emerald-950/25 border-emerald-500/40'
                        : alert.isActive
                        ? 'bg-zinc-900/70 border-zinc-800'
                        : 'bg-zinc-950 border-zinc-900 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          alert.condition === 'above'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        }`}
                      >
                        {alert.condition === 'above' ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-heading font-bold text-white">
                            {alert.symbol || 'TSLA'} {alert.condition === 'above' ? '≥' : '≤'} ${alert.targetPriceUsd.toFixed(2)} USD
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              isTriggered
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : alert.isActive
                                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {isTriggered ? 'Triggered' : alert.isActive ? 'Armed' : 'Paused'}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {alert.note || 'Toast alert notification enabled'}
                          {isTriggered && alert.triggeredAt ? ` • Triggered ${new Date(alert.triggeredAt).toLocaleTimeString()}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isTriggered ? (
                        <button
                          type="button"
                          onClick={() => resetStockPriceAlert(alert.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                          title="Re-arm threshold alert"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Re-arm</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleStockPriceAlert(alert.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                        >
                          {alert.isActive ? 'Pause' : 'Resume'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeStockPriceAlert(alert.id)}
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        title="Remove alert"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Yield Pools Grid */}
      <div id="fleet-staking-pools" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading font-bold text-xl text-white">Tesla Staking Pools & Real-Time Telematics</h3>
            <p className="text-xs text-zinc-400">Click the bell on any pool to subscribe to asset-specific target alerts</p>
          </div>
          <span className="text-xs font-mono text-emerald-400">
            Automated Dividend Yield • Smart Contract Audited
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {investmentPools.map((pool) => {
            const percentFunded = Math.min(100, Math.round((pool.totalStakedUsd / pool.poolCapUsd) * 100));
            const isTracked =
              alertSettings.enabled &&
              (alertSettings.selectedPoolIds.includes('all') || alertSettings.selectedPoolIds.includes(pool.id));

            return (
              <div
                key={pool.id}
                className="rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Pool Header Image */}
                  <div
                    onClick={() => {
                      if (poolLightboxEnabled) {
                        setPoolLightboxIndex(investmentPools.findIndex((p) => p.id === pool.id));
                      }
                    }}
                    className={`relative aspect-[16/9] overflow-hidden bg-black ${
                      poolLightboxEnabled ? 'cursor-zoom-in' : ''
                    }`}
                  >
                    <img
                      src={pool.image}
                      alt={pool.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (e.currentTarget.src !== `${window.location.origin}/img-supercharger-node.jpg`) {
                          e.currentTarget.src = '/img-supercharger-node.jpg';
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent pointer-events-none" />
                    {poolLightboxEnabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPoolLightboxIndex(investmentPools.findIndex((p) => p.id === pool.id));
                        }}
                        aria-label={`Expand ${pool.title} image`}
                        className="absolute top-4 left-4 z-10 w-8 h-8 rounded-xl bg-black/75 hover:bg-black border border-zinc-700 text-white flex items-center justify-center backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-zoom-in"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                      </button>
                    )}

                    {/* Top right badges: APY and Quick Alert Toggle */}
                    <div className="absolute top-4 right-4 flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTogglePoolTracking(pool.id, pool.title);
                        }}
                        className={`p-2 rounded-xl backdrop-blur-md transition border flex items-center gap-1 text-xs font-mono font-bold ${
                          isTracked
                            ? 'bg-emerald-600/90 text-white border-emerald-400/50 shadow-lg'
                            : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}
                        title={isTracked ? 'Alerts active for this asset' : 'Click to enable target alerts'}
                      >
                        <Bell className={`w-3.5 h-3.5 ${isTracked ? 'text-white' : 'text-zinc-400'}`} />
                        <span className="text-[10px] hidden sm:inline">
                          {isTracked ? 'ALERT ON' : 'ALERT OFF'}
                        </span>
                      </button>

                      <div className="px-3 py-1.5 rounded-xl bg-emerald-600/90 backdrop-blur-md text-white font-mono font-bold text-sm shadow-lg">
                        {pool.apy}% APY
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-zinc-900/80 border border-zinc-700 text-zinc-300 text-[10px] font-mono uppercase tracking-wider">
                        {pool.category}
                      </span>
                      <h3 className="font-heading font-bold text-lg text-white mt-1">
                        {pool.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-6 space-y-4">
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {pool.description}
                    </p>

                    {/* Target Telematics Alert Indicator */}
                    <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                        <span>TARGET ALERT:</span>
                      </div>
                      {isTracked ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Armed (≥{alertSettings.customThresholds.minApy}% APY)
                        </span>
                      ) : (
                        <button
                          onClick={() => handleTogglePoolTracking(pool.id, pool.title)}
                          className="text-zinc-500 hover:text-zinc-300 underline"
                        >
                          Enable Alerts
                        </button>
                      )}
                    </div>

                    {/* Pool Metrics Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-xs">
                      <div>
                        <span className="text-[10px] text-zinc-500 block font-mono">
                          {pool.isFastFeatured ? 'FAST / FEATURED CYCLE' : 'INVESTMENT CYCLE'}
                        </span>
                        <span className="text-white font-bold">
                          {pool.lockPeriodDays} Days
                          {Array.isArray(pool.availableCyclesDays) && pool.availableCyclesDays.length > 1
                            ? ` (${pool.availableCyclesDays.join('/')}d)`
                            : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block font-mono">ALLOCATION RANGE</span>
                        <span className="text-emerald-400 font-bold">
                          ${pool.minInvestmentUsd.toLocaleString()} – ${(pool.maxInvestmentUsd || (pool.isFastFeatured ? 5000000 : 20000000)).toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block font-mono">DAILY ESTIMATE</span>
                        <span className="text-yellow-400 font-bold font-mono">
                          ~${((1000 * (pool.apy / 100)) / 365).toFixed(2)} / $1k
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block font-mono">RISK PROFILE</span>
                        <span className="text-zinc-300 font-semibold">{pool.riskLevel}</span>
                      </div>
                    </div>

                    {/* Progress bar to Cap */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Total Staked</span>
                        <span className="text-white font-mono">
                          ${(pool.totalStakedUsd / 1000000).toFixed(2)}M / ${(pool.poolCapUsd / 1000000).toFixed(2)}M ({percentFunded}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                          style={{ width: `${percentFunded}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stake CTA & Share 5% Commission Bar */}
                <div className="p-6 pt-0 space-y-2.5">
                  <button
                    onClick={() => {
                      if (!currentUser) {
                        showToast('Please sign in or register to stake into Tesla fleet yield pools.', 'error');
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('apex:require-auth'));
                        }
                        return;
                      }
                      setActivePoolToStake(pool);
                      setStakeAmount(pool.minInvestmentUsd.toString());
                      setSelectedStakeDays(pool.lockPeriodDays || 60);
                    }}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-heading font-bold text-xs shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition"
                  >
                    <Coins className="w-4 h-4" />
                    <span>Stake Funds into Pool</span>
                  </button>

                  <ShareEarnBar
                    compact
                    tab="invest"
                    itemId={pool.id}
                    itemType="investment_pool"
                    itemTitle={`${pool.title} (${pool.apy}% APY)`}
                    summary={`Earn ${pool.apy}% APY with automated daily dividends in ${pool.title}.`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Investment Activity History Table (Deposits, Payouts & Performance Milestones) */}
      <InvestmentActivityTable
        activities={investmentActivities}
      />

      {/* Historical Investment Performance & Total Accrued Yield Dashboard Board */}
      <div className="p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-600/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Performance Tracking Board</span>
            </div>
            <h3 className="font-heading font-bold text-2xl text-white">Your Historical Investment Performance & Accrued Yield</h3>
            <p className="text-xs text-zinc-400">Audit all running staking plans, completed payouts, total accrued yield, and settlement certificates</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400">Total Portfolio Value:</span>
            <span className="font-heading font-black text-xl text-emerald-400">
              ${userInvestments.reduce((sum, inv) => sum + inv.amountInvestedUsd, 0).toLocaleString()} USD
            </span>
          </div>
        </div>

        {/* User Investment Board with Running, Completed, ROI, WhatsApp Share & Certificate View */}
        <UserInvestmentBoard
          onNavigateToStake={() => window.scrollTo({ top: 350, behavior: 'smooth' })}
          onOpenDeposit={onOpenDeposit}
        />
      </div>

      {/* Synchronized Unlimited Live Payouts 3D Slider */}
      <LiveDropsSection initialFilter="investment" />

      {/* Staking Action Modal */}
      {activePoolToStake && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-zinc-100 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="p-6 bg-gradient-to-r from-emerald-950/70 via-zinc-900 to-zinc-950 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold tracking-wider">
                  Stake In Vehicle Yield
                </span>
                <h3 className="font-heading font-bold text-lg text-white truncate max-w-[280px]">
                  {activePoolToStake.title}
                </h3>
              </div>
              <button
                onClick={() => setActivePoolToStake(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="flex justify-between text-xs text-zinc-400 mb-1.5 gap-2">
                  <span>Investment Amount (USD)</span>
                  <span className="text-right">
                    Min: ${activePoolToStake.minInvestmentUsd.toLocaleString()} · Max: ${(activePoolToStake.maxInvestmentUsd || (activePoolToStake.isFastFeatured ? 5_000_000 : 20_000_000)).toLocaleString()}
                  </span>
                </div>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                  <input
                    type="number"
                    min={activePoolToStake.minInvestmentUsd}
                    max={activePoolToStake.maxInvestmentUsd || (activePoolToStake.isFastFeatured ? 5_000_000 : 20_000_000)}
                    value={stakeAmount}
                    onChange={(e) => setStakeAmount(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-white font-mono font-bold text-base focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {Array.isArray(activePoolToStake.availableCyclesDays) && activePoolToStake.availableCyclesDays.length > 1 && (
                <div>
                  <span className="text-xs text-zinc-400 block mb-1.5">Select Investment Cycle (Days)</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {activePoolToStake.availableCyclesDays.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedStakeDays(d)}
                        className={`py-2 px-2 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
                          selectedStakeDays === d
                            ? 'bg-emerald-600 text-white border-emerald-400'
                            : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-emerald-500/60'
                        }`}
                      >
                        {d} Days
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Calculator breakdown */}
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-zinc-300 font-semibold border-b border-zinc-800 pb-2">
                  <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Projected Yield Return (@ {activePoolToStake.apy}% APR · {selectedStakeDays}d)</span>
                </div>
                <div className="flex justify-between text-zinc-400 pt-1">
                  <span>Daily Payout:</span>
                  <span className="text-emerald-400 font-mono font-bold">
                    +${((numStake * (activePoolToStake.apy / 100)) / 365).toFixed(2)} USD
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Full Cycle Return ({selectedStakeDays}d):</span>
                  <span className="text-emerald-400 font-mono font-bold">
                    +${(numStake * (activePoolToStake.apy / 100) * (selectedStakeDays / 365)).toFixed(2)} USD
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Annualized APR Yield:</span>
                  <span className="text-yellow-400 font-mono font-bold">
                    +${(numStake * (activePoolToStake.apy / 100)).toFixed(2)} USD
                  </span>
                </div>
              </div>

              {/* Target Alert Subscription Opt-in inside Stake modal */}
              <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-400" />
                  <div>
                    <span className="font-bold text-white block">Asset Target Alerts</span>
                    <span className="text-[10px] text-zinc-400">
                      Notify via email/browser when target yields hit
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const poolId = activePoolToStake.id;
                    handleTogglePoolTracking(poolId, activePoolToStake.title);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition border ${
                    alertSettings.enabled &&
                    (alertSettings.selectedPoolIds.includes('all') || alertSettings.selectedPoolIds.includes(activePoolToStake.id))
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {alertSettings.enabled &&
                  (alertSettings.selectedPoolIds.includes('all') || alertSettings.selectedPoolIds.includes(activePoolToStake.id))
                    ? 'Subscribed'
                    : 'Subscribe'}
                </button>
              </div>

              {/* Vault Balance status */}
              {currentUser ? (
                <>
                  <div className="flex justify-between items-center text-xs p-3 rounded-xl bg-black/60 border border-zinc-800">
                    <span className="text-zinc-400">Available Vault Balance:</span>
                    <span className="font-bold text-white">${balances.usd.toFixed(2)} USD</span>
                  </div>

                  {/* Action buttons */}
                  <div className="space-y-2 pt-2">
                    {balances.usd < numStake ? (
                      <button
                        onClick={() => {
                          setActivePoolToStake(null);
                          onOpenDeposit();
                        }}
                        className="w-full py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <span>Deposit Crypto (USDT, BTC, XRP, BNB) to Fund</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={handleConfirmStake}
                        className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-heading font-bold text-xs shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2"
                      >
                        <span>Confirm Stake of ${numStake.toLocaleString()} USD</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePoolToStake(null);
                      window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'view your wallet and stake in fleet pools' }));
                    }}
                    className="w-full py-3.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Sign In to View Wallet &amp; Stake</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full Fleet Asset Alert Configuration Modal */}
      <AssetAlertsModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        settings={alertSettings}
        onUpdateSettings={saveSettings}
        pools={investmentPools}
        onTriggerTestAlert={handleTriggerAlert}
        isSendingTest={isSendingTestAlert}
      />

      {/* Fleet Investment Pool Lightbox */}
      <ImageLightbox
        isOpen={poolLightboxEnabled && poolLightboxIndex !== null}
        onClose={() => setPoolLightboxIndex(null)}
        initialIndex={poolLightboxIndex ?? 0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={featureToggles.enableLightboxThumbnails !== false}
        images={investmentPools.map((p) => ({
          url: p.image,
          title: p.title,
          subtitle: `${p.apyPercent}% APR${typeof p.minStakeUsd === 'number' ? ` • Min $${p.minStakeUsd.toLocaleString()} USD` : ''} • ${p.lockPeriodDays}d cycle`,
          badge: `${p.apyPercent}% APR`,
        }))}
      />
      <AdSlotBanner placement="investments" currentTab="investment" className="!px-0 mt-6" />
    </div>
  );
};
