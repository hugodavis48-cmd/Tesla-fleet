import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { LiveDropCategory } from '../types';
import { unlockAndResumeAudio } from '../lib/audioFeedback';
import {
  Activity,
  ArrowUpRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Layers,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Truck,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

interface LiveWinningTickerProps {
  onNavigateToCoupons?: () => void;
  onNavigateToTracking?: () => void;
  onNavigateToInvestment?: () => void;
  onNavigateToStocks?: () => void;
  onNavigateToPromotions?: () => void;
}

const getCategoryMeta = (kind?: LiveDropCategory) => {
  if (kind === 'aptf') {
    return {
      label: 'APTF Stock ROI',
      accentClass: 'text-cyan-400',
      ctaClass: 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300 hover:text-white',
      ctaLabel: 'Trade APTF',
      targetTab: 'stocks' as const,
      Icon: TrendingUp,
    };
  }
  if (kind === 'staking') {
    return {
      label: 'Staking ROI',
      accentClass: 'text-emerald-400',
      ctaClass: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300 hover:text-white',
      ctaLabel: 'Open Staking',
      targetTab: 'investment' as const,
      Icon: Layers,
    };
  }
  if (kind === 'engagement') {
    return {
      label: 'Engagement ROI',
      accentClass: 'text-violet-400',
      ctaClass: 'bg-violet-950/80 border-violet-500/40 text-violet-300 hover:text-white',
      ctaLabel: 'Earn Rewards',
      targetTab: 'blog' as const,
      Icon: Award,
    };
  }
  return {
    label: 'Investment ROI',
    accentClass: 'text-amber-400',
    ctaClass: 'bg-amber-950/80 border-amber-500/40 text-amber-300 hover:text-white',
    ctaLabel: 'View Pools',
    targetTab: 'investment' as const,
    Icon: Coins,
  };
};

export const LiveWinningTicker: React.FC<LiveWinningTickerProps> = ({
  onNavigateToCoupons,
  onNavigateToTracking,
  onNavigateToInvestment,
  onNavigateToStocks,
}) => {
  const {
    liveDrops,
    totalLiveDropsCount,
    dropSoundEnabled,
    toggleDropSoundEnabled,
    coupons,
    claimCoupon,
    aptfQuote,
    siteSettings,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activePromoCoupon = coupons.find((c) => c.isActive && c.code === 'CYBER20') || coupons[0];
  const latestDrop = liveDrops[0];
  const latestInvestmentOrStakingDrop = useMemo(
    () =>
      liveDrops.find((d) => d.dropKind === 'staking' || d.dropKind === 'investment') ||
      latestDrop,
    [liveDrops, latestDrop]
  );
  const latestEngagementDrop = useMemo(
    () => liveDrops.find((d) => d.dropKind === 'engagement') || latestDrop,
    [liveDrops, latestDrop]
  );

  const slides = useMemo(
    () => [
      ...(siteSettings.announcementBanner?.trim()
        ? [{ id: 'announcement', type: 'announcement' }]
        : []),
      { id: 'live_auto_drop', type: 'live_auto_drop' },
      { id: 'aptf_live', type: 'aptf_live' },
      { id: 'staking_yield', type: 'staking_yield' },
      { id: 'engagement_roi', type: 'engagement_roi' },
      { id: 'coupons', type: 'coupons' },
      { id: 'shipping', type: 'shipping' },
    ],
    [siteSettings.announcementBanner]
  );

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3600);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const navigateSlideTarget = (tab: 'investment' | 'stocks' | 'blog' | 'quests' | 'dashboard') => {
    if (tab === 'investment' && onNavigateToInvestment) {
      onNavigateToInvestment();
      return;
    }
    if (tab === 'stocks' && onNavigateToStocks) {
      onNavigateToStocks();
      return;
    }
    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: tab }));
  };

  const handleCopy = (code: string) => {
    claimCoupon(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const activeSlide = slides[currentSlide % slides.length];
  const latestMeta = getCategoryMeta(latestDrop?.dropKind);

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="apex-drop-3d-stage bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border-b border-cyan-500/25 text-xs py-2 px-3 sm:px-6 relative z-30 select-none overflow-hidden transition-all duration-300"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Left Slider Arrow Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
            className="p-1 rounded-md bg-zinc-900/90 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Previous notification"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
            className="p-1 rounded-md bg-zinc-900/90 hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Next notification"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Central 3D Dynamic Sliding Display Area */}
        <div className="flex-1 min-w-0 flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeSlide?.id || 'slide'}-${activeSlide?.id === 'live_auto_drop' ? latestDrop?.id || '0' : 'static'}`}
              style={{ transformPerspective: 900 }}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateX: -22, scale: 0.97, y: 7 }
              }
              animate={{ opacity: 1, rotateX: 0, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateX: 20, scale: 0.97, y: -7 }
              }
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex items-center justify-center truncate"
            >
              {activeSlide?.id === 'announcement' && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-amber-300 text-[11px] font-bold uppercase shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Notice</span>
                  </span>
                  <span className="text-zinc-500">·</span>
                  <span className="text-zinc-100 font-medium truncate">
                    {siteSettings.announcementBanner}
                  </span>
                </div>
              )}

              {/* Synchronized Unlimited Live Auto-Drop */}
              {activeSlide?.id === 'live_auto_drop' && latestDrop && (
                <div className="flex items-center gap-2.5 truncate">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase shrink-0 ${latestMeta.accentClass}`}
                  >
                    <latestMeta.Icon className="w-3.5 h-3.5" />
                    <span>{latestMeta.label}</span>
                  </span>

                  <span className="text-zinc-300 truncate flex items-center gap-1.5">
                    <strong className="text-white">{latestDrop.username}</strong>
                    <span className="text-zinc-500">·</span>
                    <strong className="text-emerald-400 font-mono tabular-nums">
                      +${latestDrop.valueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </strong>
                    {latestDrop.roiPercent ? (
                      <span className="text-emerald-300 font-mono text-[11px] tabular-nums hidden sm:inline">
                        (+{latestDrop.roiPercent}% ROI)
                      </span>
                    ) : latestDrop.multiplierLabel ? (
                      <span className="text-violet-300 font-mono text-[11px] hidden sm:inline">
                        ({latestDrop.multiplierLabel})
                      </span>
                    ) : null}
                    <span className="text-zinc-400 hidden md:inline truncate">
                      · {latestDrop.prize}
                    </span>
                    <span className="text-emerald-400 text-[10px] font-mono hidden lg:inline-flex items-center gap-0.5">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{latestDrop.verifiedHash}</span>
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => navigateSlideTarget(latestDrop.targetTab || latestMeta.targetTab)}
                    className={`shrink-0 px-2.5 py-0.5 rounded border text-[10px] font-bold hidden sm:inline-flex items-center gap-1 transition cursor-pointer ${latestMeta.ctaClass}`}
                  >
                    <span>{latestMeta.ctaLabel}</span>
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}

              {/* Official App Stock ($APTF) Live Feed */}
              {activeSlide?.id === 'aptf_live' && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-cyan-300 text-[11px] font-bold uppercase shrink-0">
                    <Zap className="w-3.5 h-3.5 text-cyan-400" />
                    <span>APTF Stock Live</span>
                  </span>

                  <span className="text-zinc-200 truncate flex items-center gap-2">
                    <strong>OFFICIAL: APTF</strong>
                    <span className="font-mono font-bold text-white tabular-nums">
                      ${aptfQuote.price.toFixed(2)}
                    </span>
                    <span className="text-emerald-400 font-mono text-[11px] font-bold inline-flex items-center tabular-nums">
                      <ArrowUpRight className="w-3 h-3" />
                      <span>+{aptfQuote.changePercent}%</span>
                    </span>
                    <span className="text-zinc-400 hidden sm:inline">
                      · Spot &amp; Fast-ROI Payouts Synchronized
                    </span>
                  </span>

                  {onNavigateToStocks && (
                    <button
                      type="button"
                      onClick={onNavigateToStocks}
                      className="shrink-0 px-2.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 hover:text-white text-[10px] font-bold hidden sm:block transition cursor-pointer"
                    >
                      Trade APTF
                    </button>
                  )}
                </div>
              )}

              {/* Staking & Investment Yield Feed */}
              {activeSlide?.id === 'staking_yield' && latestInvestmentOrStakingDrop && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-emerald-300 text-[11px] font-bold uppercase shrink-0">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{latestInvestmentOrStakingDrop.type}</span>
                  </span>

                  <span className="text-zinc-300 truncate flex items-center gap-1.5">
                    <strong className="text-white">{latestInvestmentOrStakingDrop.username}</strong>
                    <span>settled</span>
                    <strong className="text-emerald-400 font-mono tabular-nums">
                      +${latestInvestmentOrStakingDrop.valueUsd.toLocaleString()} USD
                    </strong>
                    <span className="text-zinc-400 hidden sm:inline">
                      · {latestInvestmentOrStakingDrop.prize}
                    </span>
                  </span>

                  {onNavigateToInvestment && (
                    <button
                      type="button"
                      onClick={onNavigateToInvestment}
                      className="shrink-0 px-2.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 hover:text-white text-[10px] font-bold hidden sm:block transition cursor-pointer"
                    >
                      View Yields
                    </button>
                  )}
                </div>
              )}

              {/* Engagement ROI & Rewards Drop Feed */}
              {activeSlide?.id === 'engagement_roi' && latestEngagementDrop && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-violet-300 text-[11px] font-bold uppercase shrink-0">
                    <Award className="w-3.5 h-3.5 text-violet-400" />
                    <span>Engagement ROI</span>
                  </span>

                  <span className="text-zinc-300 truncate flex items-center gap-1.5">
                    <strong className="text-white">{latestEngagementDrop.username}</strong>
                    <span>earned</span>
                    <strong className="text-violet-300 font-mono tabular-nums">
                      +${latestEngagementDrop.valueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </strong>
                    <span className="text-zinc-400 hidden sm:inline truncate">
                      · {latestEngagementDrop.prize}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => navigateSlideTarget('blog')}
                    className="shrink-0 px-2.5 py-0.5 rounded bg-violet-950/80 border border-violet-500/40 text-violet-300 hover:text-white text-[10px] font-bold hidden sm:block transition cursor-pointer"
                  >
                    Earn Rewards
                  </button>
                </div>
              )}

              {/* Active Flash Promo Coupons */}
              {activeSlide?.id === 'coupons' && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-yellow-300 text-[11px] font-bold uppercase shrink-0">
                    <Tag className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Flash Coupon</span>
                  </span>

                  <span className="text-zinc-200 truncate">
                    Use code{' '}
                    <strong className="text-yellow-400 font-mono font-bold">
                      {activePromoCoupon?.code || 'CYBER20'}
                    </strong>{' '}
                    for 20% off wraps, accessories &amp; parts
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCopy(activePromoCoupon?.code || 'CYBER20')}
                    className="shrink-0 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
                  >
                    {copiedCode === (activePromoCoupon?.code || 'CYBER20') ? (
                      <>
                        <Check className="w-2.5 h-2.5 text-emerald-400" />
                        <span>COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-2.5 h-2.5" />
                        <span>COPY</span>
                      </>
                    )}
                  </button>

                  {onNavigateToCoupons && (
                    <button
                      type="button"
                      onClick={onNavigateToCoupons}
                      className="shrink-0 px-2 py-0.5 rounded bg-yellow-950/70 border border-yellow-500/40 text-yellow-300 hover:text-white text-[10px] font-bold hidden md:block transition cursor-pointer"
                    >
                      All Coupons
                    </button>
                  )}
                </div>
              )}

              {/* Nationwide Shipping Dispatches */}
              {activeSlide?.id === 'shipping' && (
                <div className="flex items-center gap-2.5 truncate">
                  <span className="inline-flex items-center gap-1 text-cyan-300 text-[11px] font-bold uppercase shrink-0">
                    <Truck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Nationwide Shipping</span>
                  </span>

                  <span className="text-zinc-300 truncate">
                    Enclosed Carrier: 2026 Model S Plaid dispatched to Austin, TX · 7-Day Guarantee
                  </span>

                  {onNavigateToTracking && (
                    <button
                      type="button"
                      onClick={onNavigateToTracking}
                      className="shrink-0 px-2.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 hover:text-white text-[10px] font-bold hidden sm:block transition cursor-pointer"
                    >
                      Track Order
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Controls: Total Drops Counter, Drop Audio Toggle, Indicators & APTF Hub */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline-block text-[10px] font-mono text-zinc-400 tabular-nums">
            {totalLiveDropsCount.toLocaleString()} verified payouts
          </span>

          <button
            type="button"
            onClick={() => {
              unlockAndResumeAudio();
              toggleDropSoundEnabled();
            }}
            className="p-1 rounded-md bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-cyan-400 transition cursor-pointer"
            aria-label={dropSoundEnabled ? 'Mute 3D Audio' : 'Enable 3D Audio'}
            title={dropSoundEnabled ? '3D Audio' : '3D Audio Muted'}
          >
            {dropSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </button>

          <div className="hidden sm:flex items-center gap-1">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  currentSlide % slides.length === idx
                    ? 'w-4 bg-cyan-400'
                    : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          {onNavigateToStocks && (
            <button
              type="button"
              onClick={onNavigateToStocks}
              className="hidden lg:flex items-center gap-1 text-[11px] text-zinc-300 hover:text-cyan-400 transition ml-1 cursor-pointer"
            >
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>APTF Hub</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle GPU-composited slide cadence line */}
      {!isPaused && !prefersReducedMotion && (
        <motion.div
          key={`ticker-progress-${currentSlide % slides.length}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 3.6, ease: 'linear' }}
          style={{ transformOrigin: 'left center' }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-cyan-500/80 via-emerald-400/80 to-violet-500/80"
        />
      )}
    </div>
  );
};
