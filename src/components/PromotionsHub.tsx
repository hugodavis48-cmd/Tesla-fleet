import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { ScratchCardTier, SpinDifficultyLevel } from '../types';
import { ScratchCardModal } from './ScratchCardModal';
import confetti from 'canvas-confetti';
import {
  Gift,
  Sparkles,
  Trophy,
  Award,
  ShieldCheck,
  Zap,
  ArrowRight,
  Flame,
  CheckCircle2,
  RefreshCw,
  Coins,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Car,
  TrendingUp,
  Pause,
  Play,
  Ticket,
  AlertTriangle,
  Lock,
} from 'lucide-react';

interface PromotionsHubProps {
  onOpenDeposit: () => void;
}

export const PromotionsHub: React.FC<PromotionsHubProps> = ({ onOpenDeposit }) => {
  const {
    currentUser,
    availableSpins,
    executeSpin,
    recentWinners,
    purchaseScratchCard,
    balances,
    activeDepositBalanceUsd,
    freeWinBalanceUsd,
    showToast,
    spinCostUsd,
    spinSystemConfig,
    promoProfile,
    getSpinStakeProfile,
    vehicleWinEligibility,
    getResolvedSpinContext,
    applyCoupon,
    scratchCardTiers,
    siteSettings,
    welcomeFreeSpinsCount,
    promoPopupConfig,
    promoQuests,
    promoTaskProgress,
    lockedTaskSpinsCount,
    completePromoQuestStep,
    claimPromoQuestReward,
    isCurrentUserBenefitsVerified,
    openVerificationPrompt,
    appReleases,
    appTaskProgress,
    refreshPromoTasks,
  } = useApp();

  const [busyQuestKey, setBusyQuestKey] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [useFreeSpinMode, setUseFreeSpinMode] = useState(true);
  const [selectedSpinStake, setSelectedSpinStake] = useState<number>(() =>
    Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150)
  );
  const [spinCouponCode, setSpinCouponCode] = useState('');
  const [lastWonPrize, setLastWonPrize] = useState<{
    prize: string;
    valueUsd: number;
    type?: string;
    vehicleModel?: string;
    resolvedLevel?: string;
    reason?: string;
    usedFreeSpin?: boolean;
  } | null>(null);
  const [selectedScratchTier, setSelectedScratchTier] = useState<ScratchCardTier | null>(null);
  const [activeScratchTicket, setActiveScratchTicket] = useState<{
    ticketId?: string;
    prize?: any;
    wonPrizeItem?: any;
    finalWallet?: { usd: number; depositUsd: number; freeWinUsd: number } | null;
    signature?: string;
  } | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const scratchSliderRef = useRef<HTMLDivElement>(null);

  // Live Community Win Ledger slider & filter state
  const [winFilter, setWinFilter] = useState<'all' | 'staking' | 'stock' | 'vehicle' | 'spin_scratch'>('all');
  const [winSlideIndex, setWinSlideIndex] = useState(0);
  const [winAutoSlide, setWinAutoSlide] = useState(true);
  const winSliderRef = useRef<HTMLDivElement>(null);

  const filteredWinners = React.useMemo(() => {
    if (winFilter === 'all') return recentWinners;
    return recentWinners.filter((w) => {
      if (winFilter === 'staking') return w.type === 'Staking ROI' || w.category === 'staking';
      if (winFilter === 'stock') return w.type === 'TSLA Stock ROI' || w.category === 'stock';
      if (winFilter === 'vehicle') return w.category === 'vehicle' || w.prize.toLowerCase().includes('tesla') || w.prize.toLowerCase().includes('cybertruck');
      return w.category === 'spin_scratch' || w.type === 'Wheel Spin' || w.type === 'Scratch & Win';
    });
  }, [recentWinners, winFilter]);

  const scrollChildHorizontally = React.useCallback((container: HTMLElement | null, index: number) => {
    if (!container) return;
    const target = container.children[index] as HTMLElement | undefined;
    if (!target) return;
    const cRect = container.getBoundingClientRect();
    const elRect = target.getBoundingClientRect();
    container.scrollTo({
      left: Math.max(0, container.scrollLeft + (elRect.left - cRect.left)),
      behavior: 'smooth',
    });
  }, []);

  React.useEffect(() => {
    if (!winAutoSlide || filteredWinners.length <= 1) return;
    const t = setInterval(() => {
      setWinSlideIndex((prev) => {
        const next = (prev + 1) % filteredWinners.length;
        scrollChildHorizontally(winSliderRef.current, next);
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [winAutoSlide, filteredWinners.length, scrollChildHorizontally]);

  const resolvedSpinCtx = getResolvedSpinContext(useFreeSpinMode && availableSpins > 0);
  const [wheelDisplayLevel, setWheelDisplayLevel] = useState<SpinDifficultyLevel>(
    resolvedSpinCtx.resolvedLevel
  );

  React.useEffect(() => {
    if (!isSpinning) {
      setWheelDisplayLevel(resolvedSpinCtx.resolvedLevel);
    }
    // Only re-sync display level when user/config mode toggles while idle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, useFreeSpinMode, availableSpins, spinSystemConfig.adminMode]);

  const minPaidSpinCost = Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150);
  const maxPaidSpinCost = Math.max(minPaidSpinCost + 100, Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));

  React.useEffect(() => {
    setSelectedSpinStake((prev) => Math.min(maxPaidSpinCost, Math.max(minPaidSpinCost, prev || minPaidSpinCost)));
  }, [minPaidSpinCost, maxPaidSpinCost]);

  const effectivePaidCostUsd = Math.min(maxPaidSpinCost, Math.max(minPaidSpinCost, selectedSpinStake));
  const stakeProfile = getSpinStakeProfile(
    effectivePaidCostUsd,
    resolvedSpinCtx.isUsingFreeSpin,
    resolvedSpinCtx.isNewFreeSpinBoost
  );
  const canWinVehicleThisSpin = stakeProfile.canWinVehicleByStake && vehicleWinEligibility.eligible;

  const wheelSlices = React.useMemo(() => {
    const levelPool = spinSystemConfig.levels?.[wheelDisplayLevel] || resolvedSpinCtx.slices || [];
    const active = levelPool.filter((s) => s.isActive !== false);
    return active.length > 0 ? active : levelPool;
  }, [spinSystemConfig.levels, wheelDisplayLevel, resolvedSpinCtx.slices]);

  // Synthesized mechanical ticking sound for the wheel
  const playTickSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.04);
    } catch {
      // Audio fallback
    }
  };

  const handleActivateSpinCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'redeem a free spin coupon' }));
      showToast('Please sign in to activate a free spin coupon.', 'error');
      return;
    }
    if (!spinCouponCode.trim()) return;
    const res = applyCoupon(spinCouponCode.trim(), 'spins');
    if (res.success && !res.asyncPending) {
      setSpinCouponCode('');
      setUseFreeSpinMode(true);
    }
  };

  const handleSpinClick = async () => {
    if (isSpinning) return;
    if (!currentUser) {
      window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'spin the promotional wheel' }));
      showToast('Please sign in or register to spin the promotional wheel.', 'error');
      return;
    }
    const wantFreeSpin = useFreeSpinMode && availableSpins > 0;
    if (!wantFreeSpin && balances.usd < effectivePaidCostUsd) {
      showToast(`Minimum paid spin cost is $${effectivePaidCostUsd} USD per spin. Please deposit funds or redeem a free-spin coupon.`, 'error');
      onOpenDeposit();
      return;
    }

    setIsSpinning(true);
    setLastWonPrize(null);

    let result: {
      prize: string;
      valueUsd: number;
      type: string;
      sliceId?: string;
      sliceIndex?: number;
      vehicleModel?: string;
      resolvedLevel?: string;
      reason?: string;
      usedFreeSpin?: boolean;
    };
    try {
      result = await executeSpin(wantFreeSpin, effectivePaidCostUsd);
    } catch (err: unknown) {
      const error = err as Error;
      setIsSpinning(false);
      showToast(error.message, 'error');
      return;
    }

    // Sound ticks during spin
    let tickCount = 0;
    const tickInterval = setInterval(() => {
      playTickSound();
      tickCount++;
      if (tickCount > 24) clearInterval(tickInterval);
    }, 150);

    // Sync SVG wheel slices to the exact server-resolved level before computing landing angle
    const targetLevel = (result.resolvedLevel as SpinDifficultyLevel) || wheelDisplayLevel;
    setWheelDisplayLevel(targetLevel);
    const levelPool = spinSystemConfig.levels?.[targetLevel] || wheelSlices;
    const activeTargetSlices = levelPool.filter((s) => s.isActive !== false);
    const targetSlices = activeTargetSlices.length > 0 ? activeTargetSlices : levelPool;

    // Compute exact wheel rotation so pointer at top (0 deg) lands on selected slice
    const count = Math.max(1, targetSlices.length);
    const sliceAngle = 360 / count;
    const idx =
      typeof result.sliceIndex === 'number' && result.sliceIndex >= 0 && result.sliceIndex < count
        ? result.sliceIndex
        : Math.max(0, targetSlices.findIndex((s) => s.id === result.sliceId));
    const centerDeg = idx * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.4);
    const targetMod = (360 - (centerDeg % 360) + jitter + 360) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    const deltaToTarget = (targetMod - currentMod + 360) % 360;
    const extraRounds = 360 * 6;
    const totalNewRotation = wheelRotation + extraRounds + deltaToTarget;
    setWheelRotation(totalNewRotation);

    setTimeout(() => {
      setIsSpinning(false);
      setLastWonPrize(result);

      if (result.type === 'try_again') {
        showToast('Wheel landed on Try Again! Spin again for cash or a Tesla vehicle.', 'info');
        return;
      }

      confetti({
        particleCount: result.type === 'car' ? 160 : 100,
        spread: result.type === 'car' ? 95 : 70,
        origin: { y: 0.6 },
        colors: ['#e82127', '#00f3ff', '#f59e0b', '#ffffff'],
      });

      if (result.type === 'car') {
        showToast(
          `JACKPOT TESLA WIN! You won a ${result.vehicleModel || result.prize}! Added to Won Prizes & Shipping in your Dashboard.`,
          'success'
        );
      } else {
        showToast(`WINNER! You landed on: ${result.prize} (+$${result.valueUsd.toLocaleString()} auto-added to your balance)!`, 'success');
      }
    }, 4200);
  };

  const handleBuyScratchCard = async (tier: ScratchCardTier) => {
    if (!currentUser) {
      window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'purchase scratch cards' }));
      showToast('Please sign in or register to purchase and play Scratch & Win cards.', 'error');
      return;
    }
    const res = await purchaseScratchCard(tier);
    if (res.success) {
      setActiveScratchTicket({
        ticketId: res.ticketId,
        prize: res.prize,
        wonPrizeItem: res.wonPrizeItem,
        finalWallet: res.finalWallet || null,
        signature: res.signature,
      });
      setSelectedScratchTier(res.tier || tier);
    } else if (res.error && res.error.toLowerCase().includes('insufficient')) {
      onOpenDeposit();
    }
  };

  return (
    <div id="promotions" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
      {/* Promotion Title */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs font-semibold uppercase tracking-wider">
          <Trophy className="w-3.5 h-3.5" />
          <span>Provably Fair Platform Promotions & Giveaways</span>
        </div>
        <h2 className="font-heading font-black text-3xl sm:text-5xl text-white">
          {siteSettings.promoBannerTitle}
        </h2>
        <p className="text-zinc-400 text-sm sm:text-base">
          {siteSettings.promoBannerSubtitle}
        </p>
      </div>

      {/* Section 0: Task-Unlocked Free Spins & Promo Quests */}
      {promoQuests.filter((q) => q.isActive).length > 0 && (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-5 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Server-Verified Quest Center</span>
                <span>·</span>
                <span className="text-zinc-400">Tasks Required Before Spin Credit</span>
              </div>
              <h3 className="font-heading font-black text-2xl sm:text-3xl text-white">
                Complete Promo Quests to Unlock Free Spins &amp; Cash
              </h3>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Free spins from welcome onboarding, companion app installs, EV article engagement, and daily check-ins stay locked until every required verification step passes server-side checks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-left">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">Unlocked Free Spins</span>
                <span className="font-heading font-black text-xl text-emerald-400 tabular-nums">
                  {availableSpins} Ready
                </span>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-amber-500/35 text-left">
                <span className="text-[10px] font-mono uppercase text-amber-300 block">Locked Quest &amp; App Spins</span>
                <span className="font-heading font-black text-xl text-amber-400 tabular-nums">
                  +{lockedTaskSpinsCount} Available
                </span>
              </div>
              <button
                type="button"
                onClick={() => void refreshPromoTasks()}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer transition"
                title="Refresh quest completion status"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-Check</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {promoQuests
              .filter((q) => q.isActive)
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
              .map((quest) => {
                const progress = promoTaskProgress[quest.id];
                const totalSteps = progress?.totalStepsCount ?? quest.steps.length;
                const completedCount = progress?.completedStepsCount ?? 0;
                const pct = totalSteps > 0 ? Math.min(100, Math.round((completedCount / totalSteps) * 100)) : 0;
                const isClaimed = Boolean(progress?.claimed);
                const canClaim = Boolean(progress?.allRequiredCompleted && progress?.canClaim && !isClaimed);
                const isClaimBusy = busyQuestKey === `claim:${quest.id}`;
                const remainingCount = Math.max(0, totalSteps - completedCount);

                const handleStepAction = async (step: (typeof quest.steps)[number]) => {
                  if (!currentUser) {
                    window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: `complete ${quest.title}` }));
                    return;
                  }
                  if (step.rule === 'verify_email') {
                    openVerificationPrompt(
                      quest.title,
                      'Verify your email with a 6-digit OTP code (valid 20 minutes) to unlock this promotional task.'
                    );
                    return;
                  }
                  if (step.rule === 'manual_confirm' || step.rule === 'promo_activation' || step.rule === 'account_created') {
                    setBusyQuestKey(`step:${quest.id}:${step.id}`);
                    try {
                      await completePromoQuestStep(quest.id, step.id);
                    } finally {
                      setBusyQuestKey(null);
                    }
                    return;
                  }
                  if (step.rule === 'app_downloaded' || step.rule === 'app_launch_verified') {
                    try {
                      sessionStorage.setItem('apex_dashboard_target_tab', 'apps');
                    } catch {
                      // ignore storage access issues
                    }
                    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                    window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'apps' }));
                    return;
                  }
                  if (step.rule === 'streak_checkin' || step.rule === 'streak_3d') {
                    try {
                      sessionStorage.setItem('apex_dashboard_target_tab', 'engagement');
                    } catch {
                      // ignore storage access issues
                    }
                    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                    window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'engagement' }));
                    return;
                  }
                  const destination = step.targetTab || 'blog';
                  window.dispatchEvent(new CustomEvent('apex:navigate', { detail: destination }));
                };

                return (
                  <div
                    key={quest.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                      isClaimed
                        ? 'bg-emerald-950/15 border-emerald-500/35'
                        : canClaim
                        ? 'bg-zinc-900/90 border-amber-500/50'
                        : 'bg-zinc-900/60 border-zinc-800'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                            <span className="text-amber-400 font-bold">{quest.badgeText || quest.category.replace('_', ' ')}</span>
                            <span> · </span>
                            <span>{completedCount}/{totalSteps} Tasks Complete</span>
                          </div>
                          <h4 className="font-heading font-black text-lg text-white leading-snug">
                            {quest.title}
                          </h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">{quest.subtitle}</p>
                        </div>

                        <div className="text-right shrink-0 space-y-0.5">
                          <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono font-bold text-xs tabular-nums">
                            +{quest.rewardSpins} Spins
                            {quest.rewardUsd > 0 ? ` · +$${quest.rewardUsd.toFixed(2)}` : ''}
                          </span>
                          <span className="block text-[10px] font-mono text-zinc-400">
                            {isClaimed ? 'Unlocked' : canClaim ? 'Ready to Claim' : 'Task-Locked'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="w-full h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isClaimed || canClaim ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        {quest.steps.map((step, sIdx) => {
                          const stepRes = progress?.stepResults?.[step.id];
                          const done = Boolean(stepRes?.completed || (step.rule === 'verify_email' && isCurrentUserBenefitsVerified));
                          const stepBusy = busyQuestKey === `step:${quest.id}:${step.id}`;
                          return (
                            <div
                              key={step.id}
                              className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                                done
                                  ? 'bg-emerald-950/20 border-emerald-500/30 text-zinc-200'
                                  : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <span className="w-4 h-4 rounded-full border border-zinc-600 text-[10px] font-mono flex items-center justify-center text-zinc-400 shrink-0">
                                    {sIdx + 1}
                                  </span>
                                )}
                                <span className={`truncate ${done ? 'text-emerald-200' : 'text-zinc-200'}`}>
                                  {step.label}
                                </span>
                              </div>
                              {!done && !isClaimed && (
                                <button
                                  type="button"
                                  disabled={stepBusy}
                                  onClick={() => void handleStepAction(step)}
                                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-black border border-zinc-700 text-[11px] font-bold text-amber-300 shrink-0 cursor-pointer transition disabled:opacity-50"
                                >
                                  {stepBusy ? 'Checking...' : step.actionLabel || 'Complete'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isClaimed || !canClaim || isClaimBusy}
                      onClick={async () => {
                        if (!currentUser) {
                          window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: `unlock ${quest.title}` }));
                          return;
                        }
                        setBusyQuestKey(`claim:${quest.id}`);
                        try {
                          await claimPromoQuestReward(quest.id);
                        } finally {
                          setBusyQuestKey(null);
                        }
                      }}
                      className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-heading font-bold text-xs flex items-center justify-center gap-2 transition ${
                        isClaimed
                          ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 cursor-default'
                          : canClaim
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg cursor-pointer'
                          : 'bg-zinc-950 border border-zinc-800 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      {isClaimed ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>
                            Unlocked · +{progress?.spinsAwarded ?? quest.rewardSpins} Free Spins Claimed
                          </span>
                        </>
                      ) : canClaim ? (
                        <>
                          <Gift className="w-4 h-4" />
                          <span>
                            {isClaimBusy
                              ? 'Unlocking Free Spins...'
                              : `Unlock +${quest.rewardSpins} Free Spins${
                                  quest.rewardUsd > 0 ? ` & $${quest.rewardUsd.toFixed(2)}` : ''
                                }`}
                          </span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-zinc-500" />
                          <span>
                            {currentUser
                              ? `Complete ${remainingCount} Remaining Task${remainingCount === 1 ? '' : 's'} to Unlock`
                              : 'Sign In & Complete Tasks to Unlock'}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
          </div>

          {appReleases.some((a) => a.isActive && !appTaskProgress[a.id]?.claimedAt) && (
            <div className="pt-2 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="text-zinc-400">
                App Vault Bonus: Download and verify any official desktop/mobile build for up to{' '}
                <strong className="text-emerald-300">+15 Free Spins per app</strong>.
              </span>
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem('apex_dashboard_target_tab', 'apps');
                  } catch {
                    // ignore
                  }
                  window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                  window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'apps' }));
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <span>Open Apps Vault Tasks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Section 1: The Interactive Spin Wheel */}
      <div className="rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-950 via-zinc-900/60 to-zinc-950 p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left: Interactive Wheel Canvas/SVG representation */}
          <div className="lg:col-span-7 flex flex-col items-center">
            {/* The Wheel Container */}
            <div className="relative w-[248px] h-[248px] sm:w-[360px] sm:h-[360px] lg:w-[420px] lg:h-[420px] max-w-full aspect-square flex items-center justify-center">
              {/* Outer Glowing Metallic Rim */}
              <div className="absolute inset-0 rounded-full border-8 border-zinc-800 shadow-[0_0_50px_rgba(232,33,39,0.3)] bg-zinc-950" />

              {/* Top Pointer Indicator */}
              <div className="absolute -top-3 z-30 flex flex-col items-center">
                <div className="w-6 h-8 bg-gradient-to-b from-yellow-300 via-amber-500 to-red-600 clip-triangle shadow-lg animate-bounce" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
              </div>

              {/* The Spinning Rotating Disc */}
              <div
                className="w-[94%] h-[94%] rounded-full overflow-hidden relative shadow-inner transition-transform"
                style={{
                  transform: `rotate(${wheelRotation}deg)`,
                  transitionDuration: isSpinning ? '4.2s' : '0s',
                  transitionTimingFunction: 'cubic-bezier(0.15, 0.9, 0.25, 1)',
                }}
              >
                {/* SVG Wheel Pie Wedges */}
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                  {wheelSlices.map((slice, i) => {
                    const angle = 360 / wheelSlices.length;
                    const startAngle = (i * angle * Math.PI) / 180;
                    const endAngle = ((i + 1) * angle * Math.PI) / 180;
                    const x1 = 50 + 50 * Math.cos(startAngle);
                    const y1 = 50 + 50 * Math.sin(startAngle);
                    const x2 = 50 + 50 * Math.cos(endAngle);
                    const y2 = 50 + 50 * Math.sin(endAngle);

                    return (
                      <g key={i}>
                        <path
                          d={`M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`}
                          fill={slice.color}
                          stroke="#18181b"
                          strokeWidth="0.8"
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Text overlays around the wheel */}
                {wheelSlices.map((slice, i) => {
                  const angle = (360 / wheelSlices.length) * i + 360 / (wheelSlices.length * 2);
                  return (
                    <div
                      key={i}
                      className="absolute inset-0 flex items-center justify-end pr-4 pointer-events-none"
                      style={{
                        transform: `rotate(${angle}deg)`,
                        transformOrigin: '50% 50%',
                      }}
                    >
                      <span
                        className="text-[9px] sm:text-[11px] font-heading font-black uppercase tracking-wider drop-shadow-md"
                        style={{ color: slice.textColor || '#ffffff' }}
                      >
                        {slice.label}
                      </span>

                    </div>
                  );
                })}
              </div>

              {/* Center Hub Emblem */}
              <div className="absolute z-20 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-zinc-900 via-black to-zinc-900 border-4 border-red-500 shadow-xl flex items-center justify-center cursor-pointer select-none">
                <div className="text-center">
                  <Zap className="w-6 h-6 text-red-500 fill-red-500 mx-auto" />
                  <span className="text-[9px] font-mono font-bold text-white block -mt-0.5">APEX</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Spin Controls & Information */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs uppercase font-mono font-bold text-yellow-400 tracking-wider">
                  Multi-Tier Cryptographic Wheel
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase border ${
                    wheelDisplayLevel === 'super_hard'
                      ? 'bg-red-600/20 border-red-500/50 text-red-300'
                      : wheelDisplayLevel === 'hard'
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  }`}
                >
                  Level: {wheelDisplayLevel.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <h3 className="font-heading font-black text-2xl sm:text-3xl text-white">
                SPIN TO WIN UP TO ${spinSystemConfig.maxCashWinUsd.toLocaleString()} OR A TESLA
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Choose your spin stake from <strong className="text-zinc-200">${minPaidSpinCost.toLocaleString()}</strong> up to{' '}
                <strong className="text-amber-400">${maxPaidSpinCost.toLocaleString()} USD</strong>, or{' '}
                {promoPopupConfig.requireTaskCompletionForFreeSpins !== false ? (
                  <>
                    unlock <strong className="text-emerald-300">{welcomeFreeSpinsCount} Free Welcome Spins</strong> by completing email OTP verification &amp; promo quests.
                  </>
                ) : (
                  <>
                    redeem your <strong className="text-emerald-300">{welcomeFreeSpinsCount} Free Welcome Spins</strong> on sign up.
                  </>
                )}{' '}
                <strong className="text-emerald-400">${maxPaidSpinCost.toLocaleString()} Max Spins</strong> and{' '}
                <strong className="text-emerald-300">Task-Unlocked Free Spins</strong> unlock live Tesla vehicles and the{' '}
                <strong className="text-emerald-400">${Number(promoPopupConfig.highlightJackpotAmountUsd || spinSystemConfig.maxCashWinUsd).toLocaleString()} Grand Jackpot</strong>.
              </p>

              {/* Active Level & Eligibility Specs */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    canWinVehicleThisSpin
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                >
                  <Car className="w-3 h-3" />
                  {canWinVehicleThisSpin
                    ? resolvedSpinCtx.isNewFreeSpinBoost
                      ? `Task-Unlocked Boost · ${wheelSlices.filter((s) => s.type === 'car').length} Tesla Vehicle Slices Active`
                      : `${wheelSlices.filter((s) => s.type === 'car').length} Tesla Vehicle Slices Active (${stakeProfile.vehicleWeightMultiplier}x)`
                    : !vehicleWinEligibility.eligible
                    ? 'Car Limit Reached (1/Wk · Ship Prior First)'
                    : `Vehicles Unlock at $${maxPaidSpinCost.toLocaleString()} Max Spin`}
                </span>
                {resolvedSpinCtx.isNewFreeSpinBoost && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                    Task-Unlocked VIP Vehicle Eligibility
                  </span>
                )}
              </div>
            </div>

            {/* Interactive Stake Slider ($150 Min -> $2,500 Max) */}
            {!resolvedSpinCtx.isUsingFreeSpin && (
              <div className="p-4 rounded-2xl bg-zinc-900/95 border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                    <span>Select Spin Stake</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                      stakeProfile.isMaxStake
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : stakeProfile.isMinOrFree
                        ? 'bg-zinc-800 border-zinc-700 text-zinc-300'
                        : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    {stakeProfile.isMaxStake
                      ? '$25,000 Max Jackpot & Tesla Live'
                      : stakeProfile.isMinOrFree
                      ? `$${minPaidSpinCost} Standard Stake`
                      : `Progressive ${Math.round(stakeProfile.stakeRatio * 100)}% Tier`}
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min={minPaidSpinCost}
                    max={maxPaidSpinCost}
                    step={50}
                    disabled={isSpinning}
                    value={effectivePaidCostUsd}
                    onChange={(e) => setSelectedSpinStake(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer disabled:opacity-50"
                  />
                  <div className="grid grid-cols-5 gap-1.5">
                    {[minPaidSpinCost, 500, 1000, 1750, maxPaidSpinCost]
                      .filter((v, idx, arr) => v >= minPaidSpinCost && v <= maxPaidSpinCost && arr.indexOf(v) === idx)
                      .map((preset) => {
                        const active = effectivePaidCostUsd === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            disabled={isSpinning}
                            onClick={() => setSelectedSpinStake(preset)}
                            className={`py-1.5 px-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer disabled:opacity-50 ${
                              active
                                ? 'bg-amber-500 border-amber-400 text-black'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                            }`}
                          >
                            ${preset.toLocaleString()}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="text-[10px] font-mono text-zinc-500 block">MAX CASH PAYOUT</span>
                    <span className={`font-heading font-black text-sm tabular-nums ${stakeProfile.isMaxStake ? 'text-emerald-400' : 'text-amber-300'}`}>
                      ${stakeProfile.maxAllowedCashUsd.toLocaleString()} USD
                    </span>
                    <span className="text-[9px] text-zinc-400 block">
                      {stakeProfile.canWinJackpotByStake ? 'Top $25k Jackpot Eligible' : `Max Jackpot unlocks at $${maxPaidSpinCost.toLocaleString()}`}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="text-[10px] font-mono text-zinc-500 block">TESLA VEHICLE ODDS</span>
                    <span className={`font-heading font-black text-sm ${canWinVehicleThisSpin ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {!vehicleWinEligibility.eligible
                        ? 'LOCKED'
                        : stakeProfile.canWinVehicleByStake
                        ? `${stakeProfile.vehicleWeightMultiplier}x Boosted`
                        : 'MAX STAKE ONLY'}
                    </span>
                    <span className="text-[9px] text-zinc-400 block">
                      {!vehicleWinEligibility.eligible
                        ? vehicleWinEligibility.reasonCode === 'UNSHIPPED_VEHICLE_PENDING'
                          ? 'Pay & ship won car first'
                          : '1 vehicle / week limit'
                        : stakeProfile.canWinVehicleByStake
                        ? `${stakeProfile.winBoostMultiplier}x High-Win Scaling`
                        : `Select $${maxPaidSpinCost.toLocaleString()} Max Spin to unlock`}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Spin Mode Toggle (Free Spins vs Paid $150+) */}
            {availableSpins > 0 && (
              <div className="p-3 rounded-2xl bg-zinc-900/90 border border-emerald-500/35 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Gift className="w-4 h-4" />
                    <span>{availableSpins} Free Bonus Spin(s) Available</span>
                  </span>
                  {resolvedSpinCtx.isNewFreeSpinBoost && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold">
                      TESLA VEHICLE ELIGIBLE
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setUseFreeSpinMode(true)}
                    className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer ${
                      useFreeSpinMode
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {resolvedSpinCtx.isNewFreeSpinBoost ? 'Use Free Spin (Tesla Boost)' : 'Use Free Bonus Spin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseFreeSpinMode(false)}
                    className={`py-2 px-3 rounded-xl font-bold border transition cursor-pointer ${
                      !useFreeSpinMode
                        ? 'bg-amber-500 border-amber-400 text-black'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Paid Spin (${effectivePaidCostUsd.toLocaleString()})
                  </button>
                </div>
                <p className="text-[10px] text-zinc-400">
                  {resolvedSpinCtx.isNewFreeSpinBoost
                    ? 'New member welcome & coupon free spins unlock boosted Tesla vehicle odds and $25,000 jackpot eligibility — spin to claim and schedule delivery in your Dashboard.'
                    : `Play your free bonus spin now or switch to Paid Spin ($${effectivePaidCostUsd.toLocaleString()}) with customizable stakes up to $${maxPaidSpinCost.toLocaleString()}.`}
                </p>
              </div>
            )}

            {/* Free Spin Coupon Activation */}
            <form onSubmit={handleActivateSpinCoupon} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Ticket className="w-3.5 h-3.5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={spinCouponCode}
                  onChange={(e) => setSpinCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter Free Spin Coupon (e.g. FREESPINS5)"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-amber-500 hover:text-black border border-zinc-700 text-xs font-bold text-amber-300 transition cursor-pointer shrink-0"
              >
                Activate
              </button>
            </form>

            {/* Spin cost & wallet banner */}
            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] text-zinc-400 block font-mono uppercase">
                  {resolvedSpinCtx.isUsingFreeSpin
                    ? resolvedSpinCtx.isNewFreeSpinBoost
                      ? 'New Member Free Bonus Spin'
                      : 'Free Bonus Spin Mode'
                    : stakeProfile.isMaxStake
                    ? 'Max Jackpot Spin Stake ($25k + Tesla)'
                    : 'Selected Paid Spin Stake'}
                </span>
                <span className="font-heading font-black text-2xl text-amber-400 tabular-nums">
                  {resolvedSpinCtx.isUsingFreeSpin ? '$0.00' : `$${effectivePaidCostUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}{' '}
                  <span className="text-xs font-normal text-zinc-300">
                    {resolvedSpinCtx.isUsingFreeSpin ? 'USD (1 Free Spin)' : 'USD / Spin'}
                  </span>
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] px-2.5 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 font-mono font-bold block mb-1">
                  {currentUser ? 'READY TO SPIN' : 'SIGN IN REQUIRED'}
                </span>
                {currentUser ? (
                  <span className="text-[10px] text-zinc-400 font-mono tabular-nums">
                    Deposits: ${activeDepositBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · Wins: ${freeWinBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'view your wallet and spin the wheel' }))}
                    className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                  >
                    Sign in to view wallet balance
                  </button>
                )}
              </div>
            </div>

            {/* Last Won Prize Callout */}
            {lastWonPrize && (
              lastWonPrize.type === 'try_again' ? (
                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-700 space-y-1 animate-in zoom-in-95">
                  <div className="flex items-center gap-2 text-zinc-300 text-xs font-bold uppercase tracking-wider">
                    <RefreshCw className="w-4 h-4 text-zinc-400" />
                    <span>WHEEL RESULT: TRY AGAIN</span>
                  </div>
                  <h4 className="font-heading font-black text-xl text-white">
                    {lastWonPrize.prize}
                  </h4>
                  <p className="text-zinc-400 text-xs">
                    No prize credited this round ($0.00 USD) — spin again to land on a cash jackpot or Tesla vehicle!
                  </p>
                </div>
              ) : lastWonPrize.type === 'car' ? (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-zinc-900 to-amber-950/60 border border-emerald-500/60 space-y-2.5 animate-in zoom-in-95">
                  <div className="flex items-center gap-2 text-yellow-300 text-xs font-bold uppercase tracking-wider">
                    <Car className="w-4 h-4 text-emerald-400" />
                    <span>TESLA VEHICLE JACKPOT WON!</span>
                  </div>
                  <h4 className="font-heading font-black text-xl text-white">
                    {lastWonPrize.vehicleModel || lastWonPrize.prize}
                  </h4>
                  <p className="text-emerald-300 text-xs font-semibold">
                    Added to Won Prizes &amp; Shipping in Dashboard (Est. Value ${lastWonPrize.valueUsd.toLocaleString()}). Fill in your shipping address and deposit processing, documentation &amp; shipping fees to dispatch.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        sessionStorage.setItem('apex_dashboard_target_tab', 'won_prizes');
                      } catch {
                        // ignore
                      }
                      window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                      window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'won_prizes' }));
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-lg"
                  >
                    <Car className="w-4 h-4" />
                    <span>Enter Shipping Address &amp; Deposit Fees in Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/60 to-zinc-900 border border-red-500/50 space-y-1 animate-in zoom-in-95">
                  <div className="flex items-center gap-2 text-yellow-400 text-xs font-bold uppercase tracking-wider">
                    <Trophy className="w-4 h-4 text-yellow-400" />
                    <span>JUST WON ON WHEEL</span>
                  </div>
                  <h4 className="font-heading font-black text-xl text-white">
                    {lastWonPrize.prize}
                  </h4>
                  <p className="text-emerald-400 text-xs font-semibold">
                    +${lastWonPrize.valueUsd.toLocaleString()} USD auto-added to your dashboard balance!
                  </p>
                </div>
              )
            )}

            {/* Spin CTA Button */}
            <button
              onClick={handleSpinClick}
              disabled={isSpinning}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-heading font-black text-base shadow-2xl shadow-red-950/70 flex items-center justify-center gap-2 transition hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              {isSpinning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>WHEEL IS SPINNING...</span>
                </>
              ) : resolvedSpinCtx.isUsingFreeSpin ? (
                <>
                  <Gift className="w-5 h-5 text-yellow-300" />
                  <span>USE FREE BONUS SPIN</span>
                </>
              ) : (
                <>
                  <Coins className="w-5 h-5 text-yellow-300" />
                  <span>SPIN WHEEL (${effectivePaidCostUsd.toLocaleString()} USD)</span>
                </>
              )}
            </button>

            <div className="flex items-start justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/60 border border-zinc-800 rounded-xl p-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {!vehicleWinEligibility.eligible
                    ? vehicleWinEligibility.message
                    : '1 Tesla vehicle win limit per week across Spins & Scratch Cards. Winning another vehicle requires paying, processing, and shipping your previously won vehicle in Dashboard.'}
                </span>
              </div>
              {vehicleWinEligibility.reasonCode === 'UNSHIPPED_VEHICLE_PENDING' && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      sessionStorage.setItem('apex_dashboard_target_tab', 'won_prizes');
                    } catch {
                      // ignore
                    }
                    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                    window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'won_prizes' }));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] shrink-0 cursor-pointer"
                >
                  Open Shipping
                </button>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Cryptographic Randomness (HMAC-SHA256 Server Verified)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Purchasable Scratch & Win Cards */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                <Flame className="w-4 h-4 text-amber-500" />
                <span>Purchasable Foil Scratch Cards ($50 Min — ${siteSettings.maxScratchPrizeUsd.toLocaleString()} Max)</span>
              </div>
              {currentUser && promoProfile.isNewUserForScratch && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                  NEW MEMBER JACKPOT BOOST
                </span>
              )}
            </div>
            <h3 className="font-heading font-black text-2xl sm:text-3xl text-white">
              SCRATCH & WIN JACKPOTS
            </h3>
            <p className="text-xs text-zinc-400 max-w-xl">
              Instant gratification. Slide through tiers and scratch off the metallic foil with your mouse or finger to uncover cash vault jackpots and Tesla vehicles (1 vehicle / week limit after prior shipment).
            </p>
            {currentUser && !vehicleWinEligibility.eligible && (
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-300 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{vehicleWinEligibility.message}</span>
                {vehicleWinEligibility.reasonCode === 'UNSHIPPED_VEHICLE_PENDING' && (
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        sessionStorage.setItem('apex_dashboard_target_tab', 'won_prizes');
                      } catch {
                        // ignore
                      }
                      window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
                      window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'won_prizes' }));
                    }}
                    className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold text-[10px] cursor-pointer"
                  >
                    Go to Dashboard Shipping
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Slider Controls & Wallet Balance (strictly shown to signed-in users only) */}
          <div className="flex flex-col sm:items-end gap-2">
            {currentUser ? (
              <div className="text-right">
                <span className="text-xs text-zinc-400 block">Your Wallet Balance:</span>
                <span className="font-heading font-bold text-lg text-emerald-400 tabular-nums">
                  ${balances.usd.toFixed(2)} USD
                </span>
              </div>
            ) : (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: 'view your wallet and play scratch cards' }))}
                  className="px-3.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-amber-500 text-xs font-semibold text-amber-300 transition cursor-pointer"
                >
                  Sign in to view wallet &amp; play
                </button>
              </div>
            )}

            {/* Slider Navigation Arrows */}
            {scratchCardTiers.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-zinc-400 mr-1">
                  <strong className="text-amber-400">{Math.min(activeSlideIndex + 1, scratchCardTiers.length)}</strong> of {scratchCardTiers.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const newIdx = Math.max(0, activeSlideIndex - 1);
                    setActiveSlideIndex(newIdx);
                    scrollChildHorizontally(scratchSliderRef.current, newIdx);
                  }}
                  disabled={activeSlideIndex === 0}
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-amber-500 text-zinc-300 hover:text-white disabled:opacity-40 transition cursor-pointer"
                  title="Previous Scratch Card"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const newIdx = Math.min(scratchCardTiers.length - 1, activeSlideIndex + 1);
                    setActiveSlideIndex(newIdx);
                    scrollChildHorizontally(scratchSliderRef.current, newIdx);
                  }}
                  disabled={activeSlideIndex >= scratchCardTiers.length - 1}
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-amber-500 text-zinc-300 hover:text-white disabled:opacity-40 transition cursor-pointer"
                  title="Next Scratch Card"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modern Interactive Scratch Card Slider / Carousel */}
        {scratchCardTiers.length === 0 ? (
          <div className="p-8 rounded-3xl border border-zinc-800 bg-zinc-950 text-center text-xs text-zinc-500">
            No active scratch card tiers configured in Site Editor.
          </div>
        ) : (
          <div className="relative">
            <div
              ref={scratchSliderRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const scrollLeft = el.scrollLeft;
                const itemWidth = el.scrollWidth / Math.max(1, scratchCardTiers.length);
                const idx = Math.round(scrollLeft / itemWidth);
                if (idx !== activeSlideIndex && idx >= 0 && idx < scratchCardTiers.length) {
                  setActiveSlideIndex(idx);
                }
              }}
              className="flex gap-6 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scroll-smooth no-scrollbar scrollbar-none"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {scratchCardTiers.map((tier, idx) => {
                const isCurrent = idx === activeSlideIndex;
                return (
                  <div
                    key={tier.id}
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`w-[260px] sm:w-[320px] lg:w-[340px] max-w-[calc(100vw-3rem)] shrink-0 snap-start rounded-3xl border bg-zinc-950 p-5 sm:p-6 flex flex-col justify-between shadow-2xl transition-all duration-300 group ${
                      isCurrent
                        ? 'border-amber-500/80 ring-2 ring-amber-500/20 scale-[1.01]'
                        : 'border-zinc-800 hover:border-zinc-700 opacity-90'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Header card badge */}
                      <div className={`p-4 rounded-2xl bg-gradient-to-r ${tier.gradient} text-white shadow-lg relative overflow-hidden`}>
                        <div className="flex justify-between items-start relative z-10">
                          <span className="text-[10px] uppercase font-mono font-bold tracking-wider opacity-90">
                            Apex Scratch Card
                          </span>
                          <Trophy className="w-4 h-4 text-yellow-300" />
                        </div>
                        <h4 className="font-heading font-black text-xl mt-1 relative z-10">{tier.name}</h4>
                        <div className="mt-2 text-right relative z-10">
                          <span className="text-[10px] block opacity-80 font-mono">MAX JACKPOT</span>
                          <span className="font-heading font-black text-2xl text-yellow-300">
                            ${tier.maxPrizeUsd.toLocaleString()}
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-white/5 opacity-40 mix-blend-overlay pointer-events-none" />
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed min-h-[36px]">
                        {tier.description}
                      </p>

                      {/* Possible wins list */}
                      <div className="space-y-1.5 text-[11px] text-zinc-400 border-t border-zinc-800/80 pt-3">
                        <span className="text-[10px] uppercase font-mono text-zinc-500 block mb-1">
                          Top Prize Payouts:
                        </span>
                        {tier.possiblePrizes.slice(0, 3).map((p, i) => (
                          <div key={i} className="flex justify-between items-center py-0.5 gap-2">
                            <span className="flex items-center gap-1 truncate text-zinc-200">
                              {p.isTeslaCar && <Car className="w-3 h-3 text-emerald-400 shrink-0" />}
                              <span className="truncate">{p.label}</span>
                            </span>
                            {p.isTeslaCar ? (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono font-bold shrink-0">
                                TESLA WIN
                              </span>
                            ) : (
                              <span className="text-yellow-400 font-mono font-semibold shrink-0">+${p.amountUsd.toLocaleString()}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-6">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBuyScratchCard(tier);
                        }}
                        className="w-full py-3.5 rounded-2xl bg-zinc-900 group-hover:bg-gradient-to-r group-hover:from-yellow-500 group-hover:to-amber-600 border border-zinc-700 group-hover:border-transparent text-white group-hover:text-black font-heading font-bold text-xs flex items-center justify-center gap-2 transition duration-200 shadow-md cursor-pointer"
                      >
                        <Coins className="w-4 h-4" />
                        <span>Buy & Scratch for ${tier.priceUsd}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Slider Pagination Dots */}
            <div className="flex items-center justify-center gap-2 pt-4">
              {scratchCardTiers.map((tier, idx) => (
                <button
                  key={tier.id}
                  onClick={() => {
                    setActiveSlideIndex(idx);
                    scrollChildHorizontally(scratchSliderRef.current, idx);
                  }}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeSlideIndex === idx
                      ? 'w-8 bg-amber-400 shadow-sm shadow-amber-400/50'
                      : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                  }`}
                  title={`Go to ${tier.name}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section 3: Modern Interactive Live Community Win History & ROI Ledger Slider */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <h3 className="font-heading font-bold text-xl text-white">
                Live Community Win History, Staking &amp; TSLA Stock ROI Ledger
              </h3>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              High-frequency real-time drops across Spin-and-Win jackpots, Scratch cards, Fleet Staking ROI yields, and TSLA Stock dividends.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-600/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Live Drops Every 6s</span>
            </div>
            <button
              type="button"
              onClick={() => setWinAutoSlide((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              {winAutoSlide ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{winAutoSlide ? 'Auto-Slide On' : 'Paused'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0, winSlideIndex - 1);
                setWinSlideIndex(next);
                scrollChildHorizontally(winSliderRef.current, next);
              }}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-yellow-500 text-zinc-200 cursor-pointer"
              aria-label="Previous win card"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = Math.min(filteredWinners.length - 1, winSlideIndex + 1);
                setWinSlideIndex(next);
                scrollChildHorizontally(winSliderRef.current, next);
              }}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-yellow-500 text-zinc-200 cursor-pointer"
              aria-label="Next win card"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Ledger Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: 'all', label: `All Drops (${recentWinners.length})` },
              { id: 'staking', label: 'Staking ROI' },
              { id: 'stock', label: 'TSLA Stock ROI' },
              { id: 'vehicle', label: 'Tesla Vehicle Jackpots' },
              { id: 'spin_scratch', label: 'Spin & Scratch' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setWinFilter(chip.id);
                setWinSlideIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap border transition cursor-pointer ${
                winFilter === chip.id
                  ? 'bg-amber-500 border-amber-400 text-black'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Modern Horizontal Ledger Slider */}
        <div
          ref={winSliderRef}
          className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {filteredWinners.map((win, idx) => {
            const isRoi = win.type === 'Staking ROI' || win.type === 'TSLA Stock ROI';
            const isVehicle = win.category === 'vehicle' || win.prize.toLowerCase().includes('cybertruck') || win.prize.toLowerCase().includes('model');
            return (
              <div
                key={win.id}
                onClick={() => setWinSlideIndex(idx)}
                className={`w-[260px] sm:w-[320px] max-w-[calc(100vw-3rem)] shrink-0 snap-start p-4 rounded-2xl border transition flex flex-col justify-between gap-3 cursor-pointer ${
                  isRoi
                    ? 'bg-gradient-to-br from-emerald-950/35 to-zinc-900 border-emerald-500/35 hover:border-emerald-400/60'
                    : isVehicle
                    ? 'bg-gradient-to-br from-red-950/40 to-zinc-900 border-red-500/40 hover:border-red-400'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={win.avatar}
                    alt={win.username}
                    className="w-11 h-11 rounded-xl object-cover border border-red-500/30 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-xs text-white truncate">{win.username}</h4>
                      <span className="text-[10px] text-zinc-500 shrink-0">{win.timestamp}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                          win.type === 'Staking ROI'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : win.type === 'TSLA Stock ROI'
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                            : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        }`}
                      >
                        {win.type}
                      </span>
                      {win.roiPercent ? (
                        <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-0.5">
                          <TrendingUp className="w-3 h-3" />+{win.roiPercent}%
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="font-heading font-bold text-sm text-yellow-400 line-clamp-1">
                    {win.prize}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 pt-2 border-t border-zinc-800/80 text-[11px] font-mono">
                    <span className="text-white font-bold">
                      +${win.valueUsd.toLocaleString()} USD
                    </span>
                    <span className="text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      {win.verifiedHash}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Slider Pagination Indicator */}
        <div className="flex items-center justify-center gap-1.5">
          {filteredWinners.slice(0, 10).map((w, idx) => (
            <button
              key={`wd-${w.id}`}
              type="button"
              onClick={() => {
                setWinSlideIndex(idx);
                scrollChildHorizontally(winSliderRef.current, idx);
              }}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                winSlideIndex === idx ? 'w-6 bg-yellow-400' : 'w-1.5 bg-zinc-700'
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Scratch Card Interactive Modal */}
      {selectedScratchTier && (
        <ScratchCardModal
          tier={selectedScratchTier}
          serverTicket={activeScratchTicket}
          isOpen={!!selectedScratchTier}
          onClose={() => {
            setSelectedScratchTier(null);
            setActiveScratchTicket(null);
          }}
        />
      )}
    </div>
  );
};
