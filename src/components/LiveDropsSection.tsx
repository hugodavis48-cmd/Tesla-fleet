import React, { useMemo, useState, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { LiveDropCategory, WinRecord } from '../types';
import { DropSoundCategory, playDropSound, unlockAndResumeAudio } from '../lib/audioFeedback';
import {
  Activity,
  ArrowUpRight,
  Award,
  Check,
  Coins,
  Copy,
  Flame,
  Layers,
  LayoutGrid,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';

type FilterTab = 'all' | LiveDropCategory;

const CATEGORY_META: Record<
  LiveDropCategory,
  {
    label: string;
    shortLabel: string;
    accentText: string;
    accentLightText: string;
    borderAccent: string;
    cardGlow: string;
    avatarGradient: string;
    ctaLabel: string;
    defaultTab: NonNullable<WinRecord['targetTab']>;
  }
> = {
  investment: {
    label: 'Investment',
    shortLabel: 'Investment ROI',
    accentText: 'text-amber-400',
    accentLightText: 'text-amber-700',
    borderAccent: 'border-amber-500/40',
    cardGlow: 'from-amber-950/35 via-zinc-950/90 to-zinc-900',
    avatarGradient: 'from-amber-500 to-orange-600',
    ctaLabel: 'Explore Pools',
    defaultTab: 'investment',
  },
  staking: {
    label: 'Staking',
    shortLabel: 'Staking ROI',
    accentText: 'text-emerald-400',
    accentLightText: 'text-emerald-700',
    borderAccent: 'border-emerald-500/40',
    cardGlow: 'from-emerald-950/35 via-zinc-950/90 to-zinc-900',
    avatarGradient: 'from-emerald-500 to-teal-600',
    ctaLabel: 'Open Staking',
    defaultTab: 'investment',
  },
  aptf: {
    label: 'APTF Stock',
    shortLabel: 'APTF Stock ROI',
    accentText: 'text-cyan-400',
    accentLightText: 'text-cyan-700',
    borderAccent: 'border-cyan-500/40',
    cardGlow: 'from-cyan-950/35 via-zinc-950/90 to-zinc-900',
    avatarGradient: 'from-cyan-500 to-blue-600',
    ctaLabel: 'Trade APTF',
    defaultTab: 'stocks',
  },
  engagement: {
    label: 'Engagement ROI',
    shortLabel: 'Engagement ROI',
    accentText: 'text-violet-400',
    accentLightText: 'text-violet-700',
    borderAccent: 'border-violet-500/40',
    cardGlow: 'from-violet-950/35 via-zinc-950/90 to-zinc-900',
    avatarGradient: 'from-violet-500 to-fuchsia-600',
    ctaLabel: 'Earn Rewards',
    defaultTab: 'blog',
  },
};

const getDropCategory = (item: WinRecord): LiveDropCategory => {
  if (
    item.dropKind === 'investment' ||
    item.dropKind === 'staking' ||
    item.dropKind === 'aptf' ||
    item.dropKind === 'engagement'
  ) {
    return item.dropKind;
  }
  const text = `${item.type || ''} ${item.category || ''} ${item.poolOrTicker || ''} ${item.prize || ''}`.toLowerCase();
  if (text.includes('aptf')) return 'aptf';
  if (text.includes('engagement') || text.includes('streak') || text.includes('share') || text.includes('read')) {
    return 'engagement';
  }
  if (text.includes('staking') || text.includes('node') || text.includes('compound')) return 'staking';
  return 'investment';
};

const CategoryIcon: React.FC<{ category: LiveDropCategory; className?: string }> = ({
  category,
  className = 'w-4 h-4',
}) => {
  if (category === 'investment') return <Coins className={className} />;
  if (category === 'staking') return <Layers className={className} />;
  if (category === 'aptf') return <TrendingUp className={className} />;
  return <Award className={className} />;
};

const DropAvatar: React.FC<{ username: string; avatar?: string; category: LiveDropCategory; size?: 'sm' | 'lg' }> = ({
  username,
  avatar,
  category,
  size = 'sm',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CATEGORY_META[category];
  const initials = (username || 'AX')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'AX';

  const dimClass = size === 'lg' ? 'w-14 h-14 text-base rounded-2xl' : 'w-10 h-10 text-xs rounded-xl';

  if (avatar && !imgFailed) {
    return (
      <img
        src={avatar}
        alt={username}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dimClass} object-cover border ${meta.borderAccent} shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dimClass} bg-gradient-to-br ${meta.avatarGradient} text-white font-heading font-black flex items-center justify-center shadow-lg shrink-0 border border-white/15`}
    >
      {initials}
    </div>
  );
};

export const LiveDropsSection: React.FC = () => {
  const {
    liveDrops,
    autoDropsEnabled,
    setAutoDropsEnabled,
    autoDropIntervalMs,
    setAutoDropIntervalMs,
    dropSoundEnabled,
    toggleDropSoundEnabled,
    totalLiveDropsCount,
    totalLiveDropsVolumeUsd,
    triggerAutoDropNow,
    aptfQuote,
  } = useApp();
  const { isLight, isBlue } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'rail'>('grid');
  const [visibleLimit, setVisibleLimit] = useState(8);
  const [selectedProofDrop, setSelectedProofDrop] = useState<WinRecord | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Interactive 3D Pointer-Tilt state for Spotlight Card
  const spotlightRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleSpotlightMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !spotlightRef.current) return;
    const rect = spotlightRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: Number(((0.5 - py) * 10).toFixed(2)),
      ry: Number(((px - 0.5) * 12).toFixed(2)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  // Synchronized stats per ecosystem
  const statsByCategory = useMemo(() => {
    const acc: Record<LiveDropCategory, { count: number; volume: number }> = {
      investment: { count: 0, volume: 0 },
      staking: { count: 0, volume: 0 },
      aptf: { count: 0, volume: 0 },
      engagement: { count: 0, volume: 0 },
    };
    liveDrops.forEach((drop) => {
      const cat = getDropCategory(drop);
      acc[cat].count += 1;
      acc[cat].volume += Number(drop.valueUsd || 0);
    });
    return acc;
  }, [liveDrops]);

  const filteredDrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveDrops.filter((item) => {
      const cat = getDropCategory(item);
      if (filterTab !== 'all' && cat !== filterTab) return false;
      if (!q) return true;
      return (
        item.username.toLowerCase().includes(q) ||
        item.prize.toLowerCase().includes(q) ||
        (item.poolOrTicker || '').toLowerCase().includes(q) ||
        item.verifiedHash.toLowerCase().includes(q)
      );
    });
  }, [liveDrops, filterTab, searchQuery]);

  const spotlightDrop = filteredDrops[0] || liveDrops[0] || null;
  const feedDrops = filteredDrops.slice(0, visibleLimit);

  const navigateToTarget = (tab: NonNullable<WinRecord['targetTab']>) => {
    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: tab }));
  };

  const handleManualTrigger = () => {
    unlockAndResumeAudio();
    const targetCat: LiveDropCategory | undefined = filterTab === 'all' ? undefined : filterTab;
    const spawned = triggerAutoDropNow(targetCat);
    playDropSound(getDropCategory(spawned) as DropSoundCategory, { fromUserAction: true });
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleLoadMoreDrops = () => {
    unlockAndResumeAudio();
    if (visibleLimit < filteredDrops.length) {
      setVisibleLimit((v) => v + 8);
    } else {
      // Unlimited stream: generate fresh synchronized drops immediately when expanding beyond current window
      const targetCat: LiveDropCategory | undefined = filterTab === 'all' ? undefined : filterTab;
      triggerAutoDropNow(targetCat);
      triggerAutoDropNow(targetCat);
      setVisibleLimit((v) => v + 4);
    }
  };

  const surfaceClass = isBlue
    ? 'bg-white/95 border-blue-200 text-slate-900 shadow-xl shadow-blue-950/5'
    : isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-xl shadow-slate-900/5'
    : 'bg-zinc-950 border-zinc-800/90 text-white shadow-2xl shadow-black/60';

  const subCardClass = isBlue
    ? 'bg-blue-50/70 border-blue-200/80 hover:border-blue-400 text-slate-900'
    : isLight
    ? 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-900'
    : 'bg-zinc-900/75 border-zinc-800 hover:border-zinc-700 text-white';

  const mutedTextClass = isBlue || isLight ? 'text-slate-600' : 'text-zinc-400';

  return (
    <section
      aria-label="Synchronized Live Drops Stream"
      className={`apex-drop-3d-stage rounded-3xl border p-5 sm:p-8 space-y-6 ${surfaceClass}`}
    >
      {/* Top Header & Real-Time Controls */}
      <div
        className={`flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b pb-5 ${
          isBlue ? 'border-blue-100' : isLight ? 'border-slate-200' : 'border-zinc-800/80'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-400">
              <Activity className="w-4 h-4" />
              <span>Real-Time Auto-Drops</span>
            </span>
            <span className={mutedTextClass}>·</span>
            <span className={`tabular-nums ${mutedTextClass}`}>
              {totalLiveDropsCount.toLocaleString()} Verified Drops
            </span>
            <span className={mutedTextClass}>·</span>
            <span className="tabular-nums font-semibold text-cyan-400">
              ${totalLiveDropsVolumeUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })} Streamed
            </span>
          </div>
          <h3 className="font-heading font-black text-xl sm:text-2xl tracking-tight">
            Synchronized Unlimited Live Drops — Investment, Staking, APTF &amp; Engagement ROI
          </h3>
          <p className={`text-xs sm:text-sm max-w-3xl ${mutedTextClass}`}>
            Continuous real-time payouts synchronized directly with active Investment treasuries, Staking yield pools,
            APTF Official App Stock positions (${aptfQuote.price.toFixed(2)}), and Engagement ROI rewards.
          </p>
        </div>

        {/* Interactive Stream Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              unlockAndResumeAudio();
              setAutoDropsEnabled((v) => !v);
            }}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              autoDropsEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
                : isBlue || isLight
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-zinc-900 border-zinc-700 text-zinc-300'
            }`}
          >
            {autoDropsEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoDropsEnabled ? 'Auto-Drops Active' : 'Auto-Drops Paused'}</span>
          </button>

          {/* Cadence Speed Selector */}
          <div
            className={`inline-flex items-center rounded-xl border p-0.5 ${
              isBlue ? 'bg-blue-50 border-blue-200' : isLight ? 'bg-slate-100 border-slate-200' : 'bg-zinc-900 border-zinc-800'
            }`}
          >
            {[
              { ms: 3000, label: '3s' },
              { ms: 4500, label: '4.5s' },
              { ms: 7500, label: '7.5s' },
            ].map((speed) => (
              <button
                key={speed.ms}
                type="button"
                onClick={() => setAutoDropIntervalMs(speed.ms)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition cursor-pointer ${
                  autoDropIntervalMs === speed.ms
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : isBlue || isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {speed.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleDropSoundEnabled}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              dropSoundEnabled
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25'
                : isBlue || isLight
                ? 'bg-slate-100 border-slate-300 text-slate-600'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400'
            }`}
            title="Toggle synthesized 3D drop sounds"
          >
            {dropSoundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{dropSoundEnabled ? '3D Audio On' : 'Audio Muted'}</span>
          </button>

          <button
            type="button"
            onClick={handleManualTrigger}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-lg shadow-red-900/25 transition cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Trigger Drop</span>
          </button>
        </div>
      </div>

      {/* 4 Synchronized Ecosystem Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(['investment', 'staking', 'aptf', 'engagement'] as LiveDropCategory[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          const stat = statsByCategory[cat];
          const isSelected = filterTab === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setFilterTab(isSelected ? 'all' : cat);
                setVisibleLimit(8);
              }}
              className={`apex-drop-3d-card text-left p-4 rounded-2xl border transition cursor-pointer ${
                isSelected
                  ? `${meta.borderAccent} ${
                      isBlue || isLight ? 'bg-blue-50/90 ring-2 ring-cyan-500/30' : 'bg-zinc-900 ring-2 ring-cyan-500/25'
                    }`
                  : subCardClass
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${isBlue || isLight ? meta.accentLightText : meta.accentText}`}>
                  <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                  <span>{meta.label}</span>
                </span>
                <span className={`text-[11px] font-mono tabular-nums ${mutedTextClass}`}>
                  {stat.count} live
                </span>
              </div>
              <p className="mt-2 font-heading font-black text-lg tabular-nums">
                ${stat.volume.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
              <p className={`text-[11px] mt-0.5 truncate ${mutedTextClass}`}>
                {cat === 'aptf'
                  ? `Live APTF $${aptfQuote.price.toFixed(2)} · Spot & Plans`
                  : cat === 'staking'
                  ? 'Auto-Compound Node Pools'
                  : cat === 'investment'
                  ? 'Portfolio & Pool Settlements'
                  : 'Read · Share · Dwell · Streaks'}
              </p>
            </button>
          );
        })}
      </div>

      {/* 3D Interactive Spotlight Stage for Latest Synchronized Drop */}
      {spotlightDrop && (
        <div
          ref={spotlightRef}
          onMouseMove={handleSpotlightMouseMove}
          onMouseLeave={resetTilt}
          className="apex-drop-3d-stage"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={spotlightDrop.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateX: -12, rotateY: 6, scale: 0.97, y: 12 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, rotateX: tilt.rx, rotateY: tilt.ry, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateX: 10, scale: 0.98, y: -8 }
              }
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
              className={`apex-drop-3d-spotlight apex-drop-holo-sweep rounded-2xl border p-5 sm:p-6 ${
                isBlue
                  ? 'bg-gradient-to-br from-blue-50 via-white to-cyan-50/70 border-blue-200'
                  : isLight
                  ? 'bg-gradient-to-br from-slate-50 via-white to-amber-50/60 border-slate-200'
                  : `bg-gradient-to-br ${CATEGORY_META[getDropCategory(spotlightDrop)].cardGlow} ${CATEGORY_META[getDropCategory(spotlightDrop)].borderAccent}`
              }`}
            >
              {/* Pointer spotlight glow */}
              {!prefersReducedMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl opacity-50 transition-opacity"
                  style={{
                    background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(34,211,238,0.14), transparent 65%)`,
                  }}
                />
              )}

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <DropAvatar
                    username={spotlightDrop.username}
                    avatar={spotlightDrop.avatar}
                    category={getDropCategory(spotlightDrop)}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className={`flex flex-wrap items-center gap-2 text-[11px] font-mono ${mutedTextClass}`}>
                      <span
                        className={`font-bold uppercase tracking-wider ${
                          isBlue || isLight
                            ? CATEGORY_META[getDropCategory(spotlightDrop)].accentLightText
                            : CATEGORY_META[getDropCategory(spotlightDrop)].accentText
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                        Latest 3D Drop
                      </span>
                      <span>·</span>
                      <span>{CATEGORY_META[getDropCategory(spotlightDrop)].shortLabel}</span>
                      <span>·</span>
                      <span>{spotlightDrop.actionLabel || 'Live Sync'}</span>
                      <span>·</span>
                      <span>{spotlightDrop.timestamp}</span>
                    </div>

                    <h4 className="font-heading font-black text-lg sm:text-xl truncate">
                      {spotlightDrop.prize}
                    </h4>

                    <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedTextClass}`}>
                      <strong className={isBlue || isLight ? 'text-slate-900' : 'text-white'}>
                        {spotlightDrop.username}
                      </strong>
                      {spotlightDrop.poolOrTicker && (
                        <>
                          <span>·</span>
                          <span>{spotlightDrop.poolOrTicker}</span>
                        </>
                      )}
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedProofDrop(spotlightDrop)}
                        className="inline-flex items-center gap-1 font-mono text-emerald-400 hover:underline cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{spotlightDrop.verifiedHash}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="font-heading font-black text-2xl sm:text-3xl tabular-nums text-emerald-400">
                      +${spotlightDrop.valueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className={`text-[11px] font-mono tabular-nums ${mutedTextClass}`}>
                      {spotlightDrop.roiPercent
                        ? `+${spotlightDrop.roiPercent}% Annualized ROI`
                        : spotlightDrop.multiplierLabel
                        ? `${spotlightDrop.multiplierLabel} Multiplier`
                        : 'Instant Ledger Settlement'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigateToTarget(
                        spotlightDrop.targetTab ||
                          CATEGORY_META[getDropCategory(spotlightDrop)].defaultTab
                      )
                    }
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                      isBlue
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-white text-zinc-950 hover:bg-cyan-300'
                    }`}
                  >
                    <span>{CATEGORY_META[getDropCategory(spotlightDrop)].ctaLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Interactive Filter Tabs, Search & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: 'all', label: `All Drops (${liveDrops.length})` },
              { id: 'investment', label: `Investment (${statsByCategory.investment.count})` },
              { id: 'staking', label: `Staking (${statsByCategory.staking.count})` },
              { id: 'aptf', label: `APTF (${statsByCategory.aptf.count})` },
              { id: 'engagement', label: `Engagement ROI (${statsByCategory.engagement.count})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilterTab(tab.id);
                setVisibleLimit(8);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                filterTab === tab.id
                  ? isBlue
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-cyan-500 border-cyan-400 text-slate-950'
                  : isBlue
                  ? 'bg-blue-50 border-blue-200 text-slate-700 hover:border-blue-400'
                  : isLight
                  ? 'bg-slate-100 border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 md:w-56">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedTextClass}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user, pool, APTF, hash..."
              className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs outline-none transition ${
                isBlue
                  ? 'bg-white border-blue-200 text-slate-900 focus:border-blue-500'
                  : isLight
                  ? 'bg-white border-slate-200 text-slate-900 focus:border-slate-400'
                  : 'bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 focus:border-cyan-500/60'
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'grid' ? 'rail' : 'grid'))}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition ${
              isBlue
                ? 'bg-blue-50 border-blue-200 text-slate-800 hover:border-blue-400'
                : isLight
                ? 'bg-slate-100 border-slate-200 text-slate-800 hover:border-slate-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-zinc-600'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{viewMode === 'grid' ? '3D Grid' : '3D Rail'}</span>
          </button>
        </div>
      </div>

      {/* Synchronized Live Drops Feed */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'
            : 'flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        }
      >
        <AnimatePresence initial={false}>
          {feedDrops.map((drop) => {
            const cat = getDropCategory(drop);
            const meta = CATEGORY_META[cat];
            return (
              <motion.div
                key={drop.id}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, rotateX: -14, y: 12, scale: 0.96 }
                }
                animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelectedProofDrop(drop)}
                className={`apex-drop-3d-card apex-drop-holo-sweep rounded-2xl border p-4 flex flex-col justify-between gap-3 cursor-pointer ${
                  viewMode === 'rail' ? 'w-[280px] sm:w-[310px] shrink-0 snap-start' : ''
                } ${
                  isBlue
                    ? 'bg-white border-blue-200 hover:border-blue-400 shadow-sm'
                    : isLight
                    ? 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                    : `bg-gradient-to-br ${meta.cardGlow} ${meta.borderAccent}`
                }`}
              >
                <div className="flex items-start gap-3">
                  <DropAvatar username={drop.username} avatar={drop.avatar} category={cat} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-xs truncate">{drop.username}</h4>
                      <span className={`text-[10px] font-mono shrink-0 ${mutedTextClass}`}>
                        {drop.timestamp}
                      </span>
                    </div>
                    <div className={`flex items-center gap-1.5 mt-0.5 text-[11px] font-mono ${isBlue || isLight ? meta.accentLightText : meta.accentText}`}>
                      <CategoryIcon category={cat} className="w-3 h-3 shrink-0" />
                      <span className="truncate font-bold">{meta.shortLabel}</span>
                      {drop.roiPercent ? (
                        <span className="text-emerald-400 font-bold tabular-nums shrink-0">
                          · +{drop.roiPercent}%
                        </span>
                      ) : drop.multiplierLabel ? (
                        <span className="text-violet-400 font-bold tabular-nums shrink-0">
                          · {drop.multiplierLabel}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="font-heading font-bold text-sm leading-snug line-clamp-2">
                    {drop.prize}
                  </p>
                  {drop.poolOrTicker && (
                    <p className={`text-[11px] truncate ${mutedTextClass}`}>{drop.poolOrTicker}</p>
                  )}
                </div>

                <div
                  className={`flex items-center justify-between pt-2.5 border-t text-xs font-mono ${
                    isBlue ? 'border-blue-100' : isLight ? 'border-slate-200' : 'border-zinc-800/80'
                  }`}
                >
                  <span className="font-black text-emerald-400 tabular-nums">
                    +${drop.valueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[11px] ${mutedTextClass}`}>
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>{drop.verifiedHash}</span>
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Empty Search Fallback */}
      {feedDrops.length === 0 && (
        <div className={`rounded-2xl border p-8 text-center space-y-3 ${subCardClass}`}>
          <Sparkles className="w-6 h-6 mx-auto text-cyan-400" />
          <p className="text-sm font-semibold">No live drops match "{searchQuery}" in this filter.</p>
          <button
            type="button"
            onClick={() => {
              setFilterTab('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Unlimited Stream Load-More Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        <p className={`text-xs font-mono tabular-nums ${mutedTextClass}`}>
          Showing {feedDrops.length} of {filteredDrops.length} buffered drops · Unlimited auto-drop ledger active
        </p>
        <button
          type="button"
          onClick={handleLoadMoreDrops}
          className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition ${
            isBlue
              ? 'bg-blue-50 border-blue-300 text-blue-800 hover:bg-blue-100'
              : isLight
              ? 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-cyan-400 hover:text-white'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Load More Unlimited Drops</span>
        </button>
      </div>

      {/* Verified Drop Proof Modal */}
      {selectedProofDrop && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedProofDrop(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-3xl border p-6 space-y-5 shadow-2xl ${surfaceClass}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <DropAvatar
                  username={selectedProofDrop.username}
                  avatar={selectedProofDrop.avatar}
                  category={getDropCategory(selectedProofDrop)}
                  size="lg"
                />
                <div>
                  <p
                    className={`text-[11px] font-mono font-bold uppercase tracking-wider ${
                      isBlue || isLight
                        ? CATEGORY_META[getDropCategory(selectedProofDrop)].accentLightText
                        : CATEGORY_META[getDropCategory(selectedProofDrop)].accentText
                    }`}
                  >
                    {CATEGORY_META[getDropCategory(selectedProofDrop)].shortLabel}
                  </p>
                  <h4 className="font-heading font-black text-lg">{selectedProofDrop.username}</h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProofDrop(null)}
                className={`p-2 rounded-xl border cursor-pointer ${subCardClass}`}
                aria-label="Close verification modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`rounded-2xl border p-4 space-y-2 ${subCardClass}`}>
              <p className="font-heading font-bold text-base">{selectedProofDrop.prize}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-xl font-black text-emerald-400 tabular-nums">
                  +${selectedProofDrop.valueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                </span>
                <span className={mutedTextClass}>
                  {selectedProofDrop.actionLabel || 'Verified Settlement'} · {selectedProofDrop.timestamp}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className={mutedTextClass}>Cryptographic Ledger Proof</span>
                <span className="font-mono text-emerald-400">Verified On-Ledger</span>
              </div>
              <div className={`flex items-center justify-between gap-2 p-3 rounded-xl border font-mono text-[11px] ${subCardClass}`}>
                <span className="truncate">
                  {selectedProofDrop.txHashFull || selectedProofDrop.verifiedHash}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyHash(selectedProofDrop.txHashFull || selectedProofDrop.verifiedHash)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 font-bold shrink-0 cursor-pointer"
                >
                  {copiedHash === (selectedProofDrop.txHashFull || selectedProofDrop.verifiedHash) ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Hash</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  unlockAndResumeAudio();
                  playDropSound(getDropCategory(selectedProofDrop) as DropSoundCategory, {
                    fromUserAction: true,
                  });
                }}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${subCardClass}`}
              >
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Replay Drop Sound</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const tab =
                    selectedProofDrop.targetTab ||
                    CATEGORY_META[getDropCategory(selectedProofDrop)].defaultTab;
                  setSelectedProofDrop(null);
                  navigateToTarget(tab);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{CATEGORY_META[getDropCategory(selectedProofDrop)].ctaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
