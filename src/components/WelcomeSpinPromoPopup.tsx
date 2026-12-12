import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  Gift,
  Sparkles,
  Trophy,
  X,
  ArrowRight,
  ShieldCheck,
  Car,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import type { PromoPopupConfig } from '../types';

interface WelcomeSpinPromoPopupProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenRegister: () => void;
}

const DISMISS_STORAGE_KEY = 'apex_welcome_popup_dismissed_at_v1';

export function resolvePopupMotionClasses(config: Partial<PromoPopupConfig>) {
  const preset = config.animationPreset || 'spring_bounce';
  const intensity = config.bounceIntensity || 'high';
  const textStyle = config.textMotionStyle || 'gradient_wave';
  const glow = config.glowTheme || 'crimson_gold';

  let containerClass = '';
  if (preset === 'spring_bounce') {
    containerClass =
      intensity === 'gentle'
        ? 'apex-popup-spring-gentle'
        : intensity === 'medium'
        ? 'apex-popup-spring-medium'
        : 'apex-popup-spring-high';
  } else if (preset === 'kinetic_float') {
    containerClass = 'apex-popup-kinetic-float';
  } else if (preset === 'hyper_pop') {
    containerClass = 'apex-popup-hyper-pop';
  }

  let textMotionClass = '';
  if (textStyle === 'gradient_wave') {
    textMotionClass = 'apex-text-gradient-wave';
  } else if (textStyle === 'neon_shimmer') {
    textMotionClass = 'apex-text-neon-shimmer';
  } else if (textStyle === 'kinetic_bounce') {
    textMotionClass = 'apex-text-kinetic-bounce';
  }

  const glowThemeMap: Record<
    NonNullable<PromoPopupConfig['glowTheme']>,
    {
      borderClass: string;
      headerBg: string;
      beamGradient: string;
      ctaGradient: string;
      jackpotTextGradient: string;
      accentBadgeClass: string;
    }
  > = {
    crimson_gold: {
      borderClass: 'border-red-500/55 shadow-red-950/50',
      headerBg: 'from-red-950 via-rose-950/90 to-zinc-950',
      beamGradient: 'conic-gradient(from 0deg, transparent 0deg, #ef4444 90deg, #fbbf24 180deg, transparent 270deg)',
      ctaGradient: 'from-red-600 via-rose-500 to-amber-500 hover:from-red-500 hover:to-amber-400 shadow-red-900/45',
      jackpotTextGradient: 'from-amber-200 via-yellow-400 to-rose-400',
      accentBadgeClass: 'text-amber-300',
    },
    cyan_emerald: {
      borderClass: 'border-cyan-400/55 shadow-cyan-950/50',
      headerBg: 'from-cyan-950 via-teal-950/90 to-zinc-950',
      beamGradient: 'conic-gradient(from 0deg, transparent 0deg, #06b6d4 90deg, #10b981 180deg, transparent 270deg)',
      ctaGradient: 'from-cyan-600 via-teal-500 to-emerald-500 hover:from-cyan-500 hover:to-emerald-400 shadow-cyan-900/45',
      jackpotTextGradient: 'from-cyan-200 via-emerald-300 to-teal-200',
      accentBadgeClass: 'text-cyan-300',
    },
    royal_violet: {
      borderClass: 'border-violet-400/55 shadow-violet-950/50',
      headerBg: 'from-violet-950 via-fuchsia-950/90 to-zinc-950',
      beamGradient: 'conic-gradient(from 0deg, transparent 0deg, #8b5cf6 90deg, #ec4899 180deg, transparent 270deg)',
      ctaGradient: 'from-violet-600 via-fuchsia-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 shadow-violet-900/45',
      jackpotTextGradient: 'from-fuchsia-200 via-amber-200 to-violet-300',
      accentBadgeClass: 'text-fuchsia-300',
    },
    solar_amber: {
      borderClass: 'border-amber-400/60 shadow-amber-950/50',
      headerBg: 'from-amber-950 via-orange-950/90 to-zinc-950',
      beamGradient: 'conic-gradient(from 0deg, transparent 0deg, #f59e0b 90deg, #ef4444 180deg, transparent 270deg)',
      ctaGradient: 'from-amber-500 via-orange-500 to-red-600 hover:from-amber-400 hover:to-red-500 shadow-amber-900/45',
      jackpotTextGradient: 'from-yellow-200 via-amber-400 to-orange-300',
      accentBadgeClass: 'text-amber-300',
    },
  };

  return {
    containerClass,
    textMotionClass,
    theme: glowThemeMap[glow] || glowThemeMap.crimson_gold,
  };
}

export const WelcomeSpinPromoPopup: React.FC<WelcomeSpinPromoPopupProps> = ({
  activeTab,
  onNavigate,
  onOpenRegister,
}) => {
  const {
    promoPopupConfig,
    welcomeFreeSpinsCount,
    spinSystemConfig,
    currentUser,
    availableSpins,
    promoTaskProgress,
    isCurrentUserBenefitsVerified,
  } = useApp();
  const { isLight, isBlue } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);

  const welcomeQuestProgress = promoTaskProgress['quest-welcome-spins'];
  const welcomeClaimed = Boolean(welcomeQuestProgress?.claimed);
  const taskGated = promoPopupConfig.requireTaskCompletionForFreeSpins !== false;

  // Admin preview trigger listener
  useEffect(() => {
    const onPreview = () => setIsOpen(true);
    window.addEventListener('apex:preview-welcome-popup', onPreview);
    return () => window.removeEventListener('apex:preview-welcome-popup', onPreview);
  }, []);

  // Auto-trigger promo popup for eligible visitors
  useEffect(() => {
    if (!promoPopupConfig.enabled) {
      setIsOpen(false);
      return;
    }
    if (activeTab === 'admin') return;
    const allowedTabs = Array.isArray(promoPopupConfig.showOnTabs) ? promoPopupConfig.showOnTabs : ['home'];
    if (!allowedTabs.includes(activeTab)) return;

    if (promoPopupConfig.campaignExpiresAt) {
      const expMs = Date.parse(promoPopupConfig.campaignExpiresAt);
      if (Number.isFinite(expMs) && Date.now() > expMs) return;
    }

    const eligibleVisitor = !currentUser
      ? Boolean(promoPopupConfig.autoShowForGuests)
      : Boolean(
          promoPopupConfig.autoShowForNewUsers &&
            (availableSpins > 0 || (taskGated && !welcomeClaimed))
        );
    if (!eligibleVisitor) return;

    try {
      const lastDismissRaw = localStorage.getItem(DISMISS_STORAGE_KEY);
      if (lastDismissRaw) {
        const lastMs = Number(lastDismissRaw);
        const cooldownMs = Math.max(1, Number(promoPopupConfig.cooldownHours ?? 24)) * 3600 * 1000;
        if (Number.isFinite(lastMs) && Date.now() - lastMs < cooldownMs) {
          return;
        }
      }
    } catch {
      // ignore storage failure
    }

    const delayMs = Math.max(0, Number(promoPopupConfig.delaySeconds ?? 2)) * 1000;
    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    promoPopupConfig.enabled,
    promoPopupConfig.showOnTabs,
    promoPopupConfig.campaignExpiresAt,
    promoPopupConfig.autoShowForGuests,
    promoPopupConfig.autoShowForNewUsers,
    promoPopupConfig.cooldownHours,
    promoPopupConfig.delaySeconds,
    taskGated,
    welcomeClaimed,
    activeTab,
    currentUser,
    availableSpins,
  ]);

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const topPrizes = useMemo(() => {
    const easySlices = spinSystemConfig.levels?.easy || [];
    return easySlices
      .filter((s) => s.isActive && s.type !== 'try_again')
      .sort((a, b) => (b.valueUsd ?? b.value ?? 0) - (a.valueUsd ?? a.value ?? 0))
      .slice(0, 3);
  }, [spinSystemConfig.levels]);

  const checklistItems = useMemo(() => {
    const configured = promoPopupConfig.welcomeTaskChecklist;
    if (Array.isArray(configured) && configured.length > 0) {
      return configured.slice(0, 3);
    }
    return [
      'Create & sign in to your Apex account',
      'Verify email with 6-digit OTP code',
      'Activate promo pass in Promotions Hub',
    ];
  }, [promoPopupConfig.welcomeTaskChecklist]);

  const isChecklistItemDone = (idx: number) => {
    if (!currentUser) return false;
    if (idx === 0) return true;
    if (idx === 1) {
      return Boolean(
        welcomeQuestProgress?.stepResults?.['step-welcome-email-otp']?.completed ||
          isCurrentUserBenefitsVerified
      );
    }
    return Boolean(
      welcomeQuestProgress?.claimed ||
        welcomeQuestProgress?.stepResults?.['step-welcome-terms']?.completed
    );
  };

  const handlePrimaryAction = () => {
    handleDismiss();
    if (!currentUser && promoPopupConfig.requireSignupToSpin !== false) {
      onOpenRegister();
    } else if (currentUser && availableSpins > 0) {
      onNavigate('promotions');
    } else {
      onNavigate(taskGated && !welcomeClaimed ? 'quests' : 'promotions');
    }
  };

  const motionCfg = resolvePopupMotionClasses(promoPopupConfig);
  const enableBorderBeam = promoPopupConfig.enableBorderBeam !== false && !prefersReducedMotion;
  const enableSparkles = promoPopupConfig.enableSparkleBurst !== false && !prefersReducedMotion;
  const jackpotOfferText = promoPopupConfig.jackpotOfferLabel?.trim() || 'Welcome Jackpot Offer';
  const claimSpinsText = promoPopupConfig.claimSpinsLabel?.trim() || 'Claim Free Spins';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.72, y: 42 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.88, y: 24 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.15 }
              : { type: 'spring', stiffness: 360, damping: 20, mass: 0.85 }
          }
          role="dialog"
          aria-label="Welcome Jackpot Offer & Claim Free Spins"
          className={`fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[96] w-[min(346px,calc(100vw-1.5rem))] ${
            prefersReducedMotion ? '' : motionCfg.containerClass
          }`}
        >
          {/* Animated Orbiting Glow Frame */}
          <div className="relative p-[2px] rounded-2xl overflow-hidden shadow-2xl">
            {enableBorderBeam && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[100%] apex-border-beam-orbit opacity-80"
                style={{ backgroundImage: motionCfg.theme.beamGradient }}
              />
            )}

            <div
              className={`relative rounded-[14px] border overflow-hidden flex flex-col justify-between ${
                isBlue
                  ? 'bg-white border-blue-200 text-slate-900'
                  : isLight
                  ? 'bg-white border-slate-200 text-slate-900'
                  : `bg-zinc-950 ${motionCfg.theme.borderClass} text-zinc-100`
              }`}
            >
              {/* Floating Sparkle Accents */}
              {enableSparkles && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-10">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute top-11 right-4 apex-sparkle-twinkle" />
                  <Sparkles
                    className="w-3 h-3 text-cyan-300 absolute top-28 left-2.5 apex-sparkle-twinkle"
                    style={{ animationDelay: '0.6s' }}
                  />
                  <Sparkles
                    className="w-3 h-3 text-rose-300 absolute bottom-20 right-3 apex-sparkle-twinkle"
                    style={{ animationDelay: '1.1s' }}
                  />
                </div>
              )}

              {/* Flashy Kinetic Header */}
              <div
                className={`relative px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${
                  isBlue
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500 text-white'
                    : `bg-gradient-to-r ${motionCfg.theme.headerBg} border-zinc-800 text-white`
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Zap className={`w-3.5 h-3.5 shrink-0 ${motionCfg.theme.accentBadgeClass}`} />
                  <span
                    className={`text-[10px] font-mono font-black uppercase tracking-wider truncate bg-gradient-to-r ${motionCfg.theme.jackpotTextGradient} bg-clip-text text-transparent ${motionCfg.textMotionClass}`}
                  >
                    {jackpotOfferText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Close promotional popup"
                  className="w-7 h-7 -mr-1 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative p-4 space-y-2.5 flex-1 flex flex-col justify-between z-10">
                {/* Animated Headline + Spins Counter */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase tracking-wider truncate ${
                        isBlue ? 'text-blue-600' : motionCfg.theme.accentBadgeClass
                      }`}
                    >
                      {promoPopupConfig.badgeText || 'TASK-UNLOCKED JACKPOT'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono font-black text-[11px] shrink-0 tabular-nums ${
                        isLight || isBlue
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      } ${prefersReducedMotion ? '' : 'apex-text-kinetic-bounce'}`}
                    >
                      <Gift className="w-3 h-3" />
                      {currentUser && availableSpins > 0
                        ? `${availableSpins} Ready`
                        : `${welcomeFreeSpinsCount} Free Spins`}
                    </span>
                  </div>

                  {/* Kinetic Flashy Title Highlight */}
                  <h3 className="font-heading font-black text-base leading-snug">
                    <span
                      className={
                        isLight || isBlue
                          ? 'text-slate-900'
                          : `bg-gradient-to-r ${motionCfg.theme.jackpotTextGradient} bg-clip-text text-transparent ${motionCfg.textMotionClass}`
                      }
                    >
                      {promoPopupConfig.title}
                    </span>
                  </h3>

                  <p
                    className={`text-xs leading-relaxed line-clamp-2 ${
                      isLight || isBlue ? 'text-slate-600' : 'text-zinc-300'
                    }`}
                  >
                    {promoPopupConfig.subtitle}
                  </p>
                </div>

                {/* Required Onboarding Checklist (when task gating active) */}
                {taskGated && (
                  <div
                    className={`px-2.5 py-2 rounded-xl border space-y-1 text-[11px] ${
                      isLight || isBlue
                        ? 'bg-slate-50 border-slate-200 text-slate-700'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    {checklistItems.map((item, idx) => {
                      const done = isChecklistItemDone(idx);
                      return (
                        <div key={idx} className="flex items-center gap-1.5 min-w-0">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              done
                                ? 'text-emerald-500'
                                : isLight || isBlue
                                ? 'text-slate-400'
                                : 'text-zinc-500'
                            }`}
                          />
                          <span className={`truncate ${done ? 'line-through opacity-70' : ''}`}>{item}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Jackpot Highlight Box */}
                <div className="space-y-1.5">
                  <div
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                      isBlue
                        ? 'bg-blue-50 border-blue-200'
                        : isLight
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-zinc-900/90 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isBlue
                            ? 'bg-blue-600 text-white'
                            : 'bg-red-600/20 border border-red-500/40 text-red-400'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`text-[9px] font-mono uppercase block ${
                            isLight || isBlue ? 'text-slate-500' : 'text-zinc-400'
                          }`}
                        >
                          {promoPopupConfig.jackpotHeadline || 'Grand Jackpot Pool'}
                        </span>
                        <span className="font-bold text-xs block truncate">
                          {promoPopupConfig.highlightPrizeLabel}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-heading font-black text-base text-emerald-400 tabular-nums shrink-0 ${
                        prefersReducedMotion ? '' : 'apex-text-neon-shimmer'
                      }`}
                    >
                      ${Number(promoPopupConfig.highlightJackpotAmountUsd || 25000).toLocaleString()}
                    </span>
                  </div>

                  {topPrizes.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {topPrizes.map((slice) => (
                        <div
                          key={slice.id}
                          className={`px-2 py-1 rounded-lg border text-center ${
                            isLight || isBlue
                              ? 'bg-slate-50 border-slate-200 text-slate-800'
                              : 'bg-zinc-900/60 border-zinc-800 text-zinc-100'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 text-[9px] font-mono text-zinc-400">
                            {slice.type === 'car' ? (
                              <Car className="w-2.5 h-2.5 text-red-500" />
                            ) : (
                              <span
                                className="w-2 h-2 rounded-sm inline-block"
                                style={{ backgroundColor: slice.color }}
                              />
                            )}
                            <span className="uppercase">{slice.type === 'car' ? 'Tesla' : 'Cash'}</span>
                          </div>
                          <div className="font-heading font-bold text-[10px] truncate">{slice.label}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Animated Flash Sweep CTA ("Claim Free Spins") */}
                <div className="space-y-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className={`group relative w-full min-h-[46px] py-2.5 px-3.5 rounded-xl text-white font-heading font-black text-xs shadow-lg flex items-center justify-center gap-2 transition overflow-hidden cursor-pointer ${
                      isBlue
                        ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25'
                        : `bg-gradient-to-r ${motionCfg.theme.ctaGradient}`
                    }`}
                  >
                    {!prefersReducedMotion && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent apex-cta-flash-sweep"
                      />
                    )}
                    <Sparkles className="w-3.5 h-3.5 shrink-0 relative z-10" />
                    <span
                      className={`truncate relative z-10 tracking-wide ${
                        prefersReducedMotion ? '' : 'apex-text-kinetic-bounce'
                      }`}
                    >
                      {currentUser && availableSpins > 0
                        ? `Spin ${availableSpins} Free Spin${availableSpins === 1 ? '' : 's'} Now`
                        : `${claimSpinsText} (${welcomeFreeSpinsCount})`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 relative z-10 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div
                      className={`flex items-center gap-1 text-[10px] font-mono truncate ${
                        isLight || isBlue ? 'text-slate-500' : 'text-zinc-500'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {taskGated ? 'Verified Tasks · Provably Fair' : 'Provably Fair · Verified Spins'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className={`text-[11px] font-semibold px-1.5 py-1 cursor-pointer transition shrink-0 ${
                        isLight || isBlue ? 'text-slate-500 hover:text-slate-900' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {promoPopupConfig.secondaryButtonText || 'Dismiss'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
