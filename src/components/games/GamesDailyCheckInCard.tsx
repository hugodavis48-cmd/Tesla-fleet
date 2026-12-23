import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Gift,
  Lock,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { getMemorySessionToken } from '../../lib/sessionMemory';
import { playDailyBonusSound } from '../../lib/audioFeedback';
import { fireDailyBonusConfetti } from '../../lib/gamesCelebration';
import type {
  GamesCheckInChoice,
  GamesDailyCheckInClaimResponse,
  GamesDailyCheckInStatus,
} from '../../types';

interface GamesDailyCheckInCardProps {
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onBonusClaimed?: (newCoinsBalance: number) => void;
}

const formatCountdown = (ms: number): string => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
};

const TIER_PREVIEW = [
  { day: 1, spins: 1, credits: '$0.50' },
  { day: 2, spins: 1, credits: '$0.50' },
  { day: 3, spins: 2, credits: '$1.00' },
  { day: 4, spins: 2, credits: '$1.00' },
  { day: 5, spins: 2, credits: '$1.50' },
  { day: 6, spins: 2, credits: '$1.50' },
  { day: 7, spins: 3, credits: '$2.50' },
];

export const GamesDailyCheckInCard: React.FC<GamesDailyCheckInCardProps> = ({
  onOpenAuth,
  onBonusClaimed,
}) => {
  const { currentUser: user, showToast } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isBlue = theme === 'blue';

  const [status, setStatus] = useState<GamesDailyCheckInStatus | null>(null);
  const [choice, setChoice] = useState<GamesCheckInChoice>('free_spins');
  const [isLoading, setIsLoading] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [msLeft, setMsLeft] = useState(0);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const fetchStatus = useCallback(async () => {
    if (!user) {
      setStatus(null);
      setMsLeft(0);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/games/daily-checkin', { headers: authHeaders() });
      if (!res.ok) return;
      const data = (await res.json()) as GamesDailyCheckInStatus;
      if (data.success) {
        setStatus(data);
        setMsLeft(Number(data.msRemaining || 0));
      }
    } catch {
      // keep existing status
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders, user]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  // Live 24-hour countdown timer tick
  useEffect(() => {
    if (!status || status.canClaim || !status.nextClaimAt) return;
    const targetMs = new Date(status.nextClaimAt).getTime();
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setMsLeft(diff);
      if (diff === 0) {
        void fetchStatus();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [fetchStatus, status]);

  const handleClaim = async () => {
    if (!user) {
      onOpenAuth?.('login');
      return;
    }
    setIsClaiming(true);
    try {
      const res = await fetch('/api/games/daily-checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ choice }),
      });
      const data = (await res.json()) as GamesDailyCheckInClaimResponse & { error?: string };
      if (!res.ok || !data.success) {
        showToast(data.error || 'Unable to claim daily bonus right now.', 'info');
        if (data.nextClaimAt) {
          setStatus(data);
          setMsLeft(Number(data.msRemaining || 0));
        }
        return;
      }
      setStatus(data);
      setMsLeft(Number(data.msRemaining || 0));
      playDailyBonusSound();
      fireDailyBonusConfetti();
      showToast(data.message, 'success');
      onBonusClaimed?.(data.userCoinsBalance);
    } catch {
      showToast('Network error claiming daily bonus.', 'error');
    } finally {
      setIsClaiming(false);
    }
  };

  const cardBg = isLight
    ? 'bg-gradient-to-br from-white via-amber-50/40 to-indigo-50/40 border-amber-200 text-slate-900 shadow-sm'
    : isBlue
    ? 'bg-gradient-to-br from-white via-blue-50/50 to-amber-50/30 border-blue-200 text-slate-900 shadow-sm'
    : 'bg-gradient-to-br from-zinc-950 via-amber-950/20 to-indigo-950/25 border-amber-500/30 text-zinc-100';

  const tileBg = isLight
    ? 'bg-white border-slate-200'
    : isBlue
    ? 'bg-white/90 border-blue-100'
    : 'bg-black/40 border-zinc-800';

  const mutedText = isLight || isBlue ? 'text-slate-600' : 'text-zinc-400';

  const nextDay = status?.upcoming?.nextStreakDay ?? 1;
  const activeLadderDay = Math.min(7, Math.max(1, ((nextDay - 1) % 7) + 1));
  const spinsPreview = status?.upcoming?.freeSpinsOption ?? { freeSpins: 1, bonusCoins: 20 };
  const creditsPreview = status?.upcoming?.bonusCreditsOption ?? { bonusCreditsUsd: 0.5, bonusCoins: 25 };
  const canClaim = Boolean(user && status?.canClaim && msLeft === 0);

  return (
    <section
      aria-label="Daily Quest Check-In Bonus"
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 shadow-lg ${cardBg}`}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading font-black text-lg sm:text-xl leading-tight">
                Daily Quest Check-In Bonus
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                <Flame className="w-3 h-3" />
                {user ? `Day ${status?.streakDays || 0} Streak` : 'Every 24 Hours'}
              </span>
            </div>
            <p className={`text-xs ${mutedText}`}>
              Check in once every 24 hours to claim either <strong>Free Spins</strong> or{' '}
              <strong>Bonus Credits</strong> plus streak-scaled Arcade Coins.
            </p>
          </div>
        </div>

        {/* Claim CTA / 24h Countdown */}
        <div className="shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => onOpenAuth?.('login')}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Sign In to Claim Bonus
            </button>
          ) : canClaim ? (
            <button
              type="button"
              disabled={isClaiming || isLoading}
              onClick={() => void handleClaim()}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:from-amber-400 hover:to-red-400 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {isClaiming
                ? 'Crediting Bonus...'
                : choice === 'free_spins'
                ? `Claim +${spinsPreview.freeSpins} Free Spin${spinsPreview.freeSpins > 1 ? 's' : ''} + ${spinsPreview.bonusCoins} Coins`
                : `Claim +$${creditsPreview.bonusCreditsUsd.toFixed(2)} + ${creditsPreview.bonusCoins} Coins`}
            </button>
          ) : (
            <div className={`px-4 py-2.5 rounded-xl border flex items-center gap-2.5 text-xs ${tileBg}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="leading-tight">
                <div className="font-bold text-emerald-400">Claimed for Today</div>
                <div className={`font-mono text-[11px] flex items-center gap-1 ${mutedText}`}>
                  <Clock className="w-3 h-3" /> Next in {formatCountdown(msLeft)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reward Choice Selector (Free Spins vs Bonus Credits) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setChoice('free_spins')}
          disabled={isClaiming}
          className={`rounded-2xl border p-4 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
            choice === 'free_spins'
              ? 'border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/40'
              : `${tileBg} hover:border-amber-500/40`
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm flex items-center gap-1.5">
                <span>Free Spins Bundle</span>
                {choice === 'free_spins' && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black uppercase">
                    Selected
                  </span>
                )}
              </div>
              <p className={`text-xs ${mutedText}`}>
                Use immediately on Spin &amp; Win promotional wheel
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono font-black text-amber-400 text-base">
              +{spinsPreview.freeSpins} {spinsPreview.freeSpins === 1 ? 'Spin' : 'Spins'}
            </div>
            <div className={`text-[10px] font-mono flex items-center justify-end gap-1 ${mutedText}`}>
              <Coins className="w-3 h-3 text-amber-400" /> +{spinsPreview.bonusCoins} coins
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setChoice('bonus_credits')}
          disabled={isClaiming}
          className={`rounded-2xl border p-4 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
            choice === 'bonus_credits'
              ? 'border-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-400/40'
              : `${tileBg} hover:border-emerald-500/40`
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm flex items-center gap-1.5">
                <span>Bonus Credits Bundle</span>
                {choice === 'bonus_credits' && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-black text-[9px] font-black uppercase">
                    Selected
                  </span>
                )}
              </div>
              <p className={`text-xs ${mutedText}`}>
                Promotional USD wallet credit + extra Arcade Coins
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono font-black text-emerald-400 text-base">
              +${creditsPreview.bonusCreditsUsd.toFixed(2)}
            </div>
            <div className={`text-[10px] font-mono flex items-center justify-end gap-1 ${mutedText}`}>
              <Coins className="w-3 h-3 text-amber-400" /> +{creditsPreview.bonusCoins} coins
            </div>
          </div>
        </button>
      </div>

      {/* 7-Day Streak Ladder */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {TIER_PREVIEW.map((tier) => {
          const completed = user && (status?.streakDays || 0) >= tier.day && !status?.canClaim;
          const isCurrent = user && activeLadderDay === tier.day && Boolean(status?.canClaim);
          return (
            <div
              key={tier.day}
              className={`rounded-xl border px-2.5 py-2 text-center transition ${
                isCurrent
                  ? 'border-amber-400 bg-amber-500/15'
                  : completed
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : tileBg
              }`}
            >
              <div className={`text-[10px] font-mono uppercase font-bold ${mutedText}`}>
                Day {tier.day}
              </div>
              <div className="text-[11px] font-bold text-amber-400 font-mono">
                {tier.spins} Spin{tier.spins > 1 ? 's' : ''}
              </div>
              <div className="text-[10px] text-emerald-400 font-mono">
                or {tier.credits}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
