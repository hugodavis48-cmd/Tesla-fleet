import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { Gift, Sparkles, Trophy, X, ArrowRight, ShieldCheck, Car } from 'lucide-react';

interface WelcomeSpinPromoPopupProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenRegister: () => void;
}

const DISMISS_STORAGE_KEY = 'apex_welcome_popup_dismissed_at_v1';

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
  } = useApp();
  const { isLight, isBlue } = useTheme();

  const [isOpen, setIsOpen] = useState(false);

  // Admin preview trigger listener
  useEffect(() => {
    const onPreview = () => setIsOpen(true);
    window.addEventListener('apex:preview-welcome-popup', onPreview);
    return () => window.removeEventListener('apex:preview-welcome-popup', onPreview);
  }, []);

  // Auto-trigger promo popup for new guests or unclaimed users on allowed routes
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
      : Boolean(promoPopupConfig.autoShowForNewUsers && availableSpins > 0);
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

  const handlePrimaryAction = () => {
    handleDismiss();
    if (!currentUser && promoPopupConfig.requireSignupToSpin !== false) {
      onOpenRegister();
    } else {
      onNavigate('promotions');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={handleDismiss}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden ${
              isBlue
                ? 'bg-white border-blue-200 text-slate-900'
                : isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-zinc-950 border-red-500/40 text-zinc-100'
            }`}
          >
            {/* Accent Top Header Strip */}
            <div
              className={`px-6 py-4 border-b flex items-center justify-between ${
                isBlue
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500 text-white'
                  : 'bg-gradient-to-r from-red-950/90 via-zinc-900 to-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-300">
                  {promoPopupConfig.badgeText || 'WELCOME JACKPOT OFFER'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close promotional popup"
                className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Spins Badge & Headline */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-mono font-bold uppercase tracking-wider ${
                    isBlue ? 'text-blue-600' : 'text-red-500'
                  }`}
                >
                  {promoPopupConfig.jackpotHeadline}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 font-mono font-black text-xs">
                  <Gift className="w-3.5 h-3.5" />
                  {currentUser ? `${availableSpins} Spins Ready` : `${welcomeFreeSpinsCount} Free Spins`}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="font-heading font-black text-2xl sm:text-3xl leading-tight">
                  {promoPopupConfig.title}
                </h3>
                <p className={`text-sm leading-relaxed ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-300'}`}>
                  {promoPopupConfig.subtitle}
                </p>
              </div>

              {/* Featured Jackpot Highlight */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  isBlue
                    ? 'bg-blue-50 border-blue-200'
                    : isLight
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-zinc-900/90 border-zinc-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isBlue ? 'bg-blue-600 text-white' : 'bg-red-600/20 border border-red-500/40 text-red-400'
                    }`}
                  >
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className={`text-[10px] font-mono uppercase block ${isLight || isBlue ? 'text-slate-500' : 'text-zinc-400'}`}>
                      Grand Jackpot Potential
                    </span>
                    <span className="font-bold text-xs sm:text-sm block truncate">
                      {promoPopupConfig.highlightPrizeLabel}
                    </span>
                  </div>
                </div>
                <span className="font-heading font-black text-xl text-emerald-500 tabular-nums shrink-0">
                  ${Number(promoPopupConfig.highlightJackpotAmountUsd || 25000).toLocaleString()}
                </span>
              </div>

              {/* Live Spin Wheel Top Slices Preview */}
              {topPrizes.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {topPrizes.map((slice) => (
                    <div
                      key={slice.id}
                      className={`p-2.5 rounded-xl border text-center space-y-0.5 ${
                        isBlue
                          ? 'bg-slate-50 border-slate-200'
                          : isLight
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-zinc-900/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1 text-[10px] font-mono text-zinc-400">
                        {slice.type === 'car' ? (
                          <Car className="w-3 h-3 text-red-500" />
                        ) : (
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{ backgroundColor: slice.color }}
                          />
                        )}
                        <span className="uppercase">{slice.type === 'car' ? 'Tesla' : 'Cash'}</span>
                      </div>
                      <div className="font-heading font-bold text-xs truncate">{slice.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className={`w-full py-3.5 px-5 rounded-xl text-white font-heading font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer ${
                    isBlue
                      ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25'
                      : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-red-900/35'
                  }`}
                >
                  <span>
                    {currentUser
                      ? `Go Spin Your ${availableSpins} Free Spin${availableSpins === 1 ? '' : 's'} Now`
                      : promoPopupConfig.ctaButtonText || `Sign Up & Claim ${welcomeFreeSpinsCount} Free Spins`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDismiss}
                  className={`w-full py-2 text-xs font-medium cursor-pointer transition ${
                    isLight || isBlue ? 'text-slate-500 hover:text-slate-800' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {promoPopupConfig.secondaryButtonText || 'Dismiss for Now'}
                </button>
              </div>

              <div className={`flex items-center justify-center gap-1.5 text-[10px] font-mono ${isLight || isBlue ? 'text-slate-400' : 'text-zinc-500'}`}>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Provably Fair Wheel • Automatic Welcome Credit on Sign Up</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
