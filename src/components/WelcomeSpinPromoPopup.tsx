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
        <motion.aside
          initial={{ opacity: 0, scale: 0.92, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-label="Free Spins Promotional Notification"
          className={`fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[96] w-[min(332px,calc(100vw-1.5rem))] min-h-[324px] rounded-2xl border shadow-2xl overflow-hidden flex flex-col justify-between ${
            isBlue
              ? 'bg-white border-blue-200 text-slate-900 shadow-blue-950/20'
              : isLight
              ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
              : 'bg-zinc-950 border-red-500/45 text-zinc-100 shadow-black/85'
          }`}
        >
          {/* Compact Accent Header */}
          <div
            className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${
              isBlue
                ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500 text-white'
                : 'bg-gradient-to-r from-red-950 via-zinc-900 to-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-200 truncate">
                {promoPopupConfig.badgeText || 'WELCOME JACKPOT'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close promotional popup"
              className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            {/* Spins Tag & Headline */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-mono font-bold uppercase tracking-wider truncate ${
                    isBlue ? 'text-blue-600' : 'text-red-500'
                  }`}
                >
                  {promoPopupConfig.jackpotHeadline || 'INSTANT SPIN BONUS'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono font-black text-[11px] shrink-0 ${
                    isLight || isBlue
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  <Gift className="w-3 h-3" />
                  {currentUser ? `${availableSpins} Spins` : `${welcomeFreeSpinsCount} Free Spins`}
                </span>
              </div>

              <h3 className="font-heading font-black text-lg leading-snug line-clamp-2">
                {promoPopupConfig.title}
              </h3>
              <p
                className={`text-xs leading-relaxed line-clamp-2 ${
                  isLight || isBlue ? 'text-slate-600' : 'text-zinc-300'
                }`}
              >
                {promoPopupConfig.subtitle}
              </p>
            </div>

            {/* Compact Jackpot & Top Slices */}
            <div className="space-y-2">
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
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isBlue
                        ? 'bg-blue-600 text-white'
                        : 'bg-red-600/20 border border-red-500/40 text-red-400'
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`text-[9px] font-mono uppercase block ${
                        isLight || isBlue ? 'text-slate-500' : 'text-zinc-400'
                      }`}
                    >
                      Grand Jackpot
                    </span>
                    <span className="font-bold text-xs block truncate">
                      {promoPopupConfig.highlightPrizeLabel}
                    </span>
                  </div>
                </div>
                <span className="font-heading font-black text-base text-emerald-500 tabular-nums shrink-0">
                  ${Number(promoPopupConfig.highlightJackpotAmountUsd || 25000).toLocaleString()}
                </span>
              </div>

              {topPrizes.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5">
                  {topPrizes.map((slice) => (
                    <div
                      key={slice.id}
                      className={`px-2 py-1.5 rounded-lg border text-center ${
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
                      <div className="font-heading font-bold text-[11px] truncate">{slice.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Compact Actions */}
            <div className="space-y-1.5 pt-0.5">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className={`w-full min-h-[44px] py-2.5 px-3.5 rounded-xl text-white font-heading font-bold text-xs shadow-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isBlue
                    ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25'
                    : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-red-900/35'
                }`}
              >
                <span className="truncate">
                  {currentUser
                    ? `Spin ${availableSpins} Free Spin${availableSpins === 1 ? '' : 's'} Now`
                    : promoPopupConfig.ctaButtonText || `Claim ${welcomeFreeSpinsCount} Free Spins`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div
                  className={`flex items-center gap-1 text-[10px] font-mono truncate ${
                    isLight || isBlue ? 'text-slate-500' : 'text-zinc-500'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span className="truncate">Provably Fair · Auto Credit</span>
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
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
