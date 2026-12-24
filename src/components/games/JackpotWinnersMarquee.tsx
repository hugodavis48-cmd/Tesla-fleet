import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Trophy,
  Sparkles,
  Ticket,
  Car,
  ShieldCheck,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export interface JackpotWinnerEntry {
  id: string;
  displayName: string;
  source: 'Wheel Spin' | 'Scratch & Win' | string;
  prizeTitle: string;
  amountUsd: number;
  isVehicle?: boolean;
  isJackpot?: boolean;
  wonAt: string;
}

interface JackpotWinnersMarqueeProps {
  onNavigate?: (tab: string) => void;
}

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function formatUsd(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '$0';
  return val >= 1000
    ? `$${Math.round(val).toLocaleString()}`
    : `$${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export const JackpotWinnersMarquee: React.FC<JackpotWinnersMarqueeProps> = ({
  onNavigate,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isBlue = theme === 'blue';
  const prefersReducedMotion = useReducedMotion();

  const [winners, setWinners] = useState<JackpotWinnerEntry[]>([]);
  const [isPaused, setIsPaused] = useState(false);

  const fetchWinners = useCallback(async () => {
    try {
      const res = await fetch('/api/games/jackpot-winners');
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && Array.isArray(data.winners)) {
        setWinners(data.winners);
      }
    } catch {
      // Keep last known live feed
    }
  }, []);

  useEffect(() => {
    void fetchWinners();
  }, [fetchWinners]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ scopes?: string[] }>).detail;
      if (
        !detail?.scopes ||
        detail.scopes.includes('games') ||
        detail.scopes.includes('site_state')
      ) {
        void fetchWinners();
      }
    };
    window.addEventListener('apex:live-sync', handler);
    return () => window.removeEventListener('apex:live-sync', handler);
  }, [fetchWinners]);

  const containerClasses = isLight
    ? 'bg-white border-amber-200/80 text-slate-900 shadow-sm'
    : isBlue
    ? 'bg-white/95 border-blue-200 text-slate-900 shadow-sm'
    : 'bg-zinc-950/90 border-amber-500/25 text-zinc-100 shadow-lg shadow-black/30';

  const pillClasses = isLight
    ? 'bg-amber-50/90 border-amber-200 text-slate-900'
    : isBlue
    ? 'bg-blue-50/90 border-blue-200 text-slate-900'
    : 'bg-zinc-900/90 border-zinc-800 text-zinc-100';

  const subTextClasses = isLight || isBlue ? 'text-slate-500' : 'text-zinc-400';

  const hasWinners = winners.length > 0;
  // Duplicate items for seamless infinite horizontal loop
  const trackItems = hasWinners
    ? [...winners, ...winners, ...winners.slice(0, Math.max(0, 6 - winners.length))]
    : [];
  const loopItems = hasWinners ? [...trackItems, ...trackItems] : [];
  const durationSec = Math.max(22, Math.min(70, trackItems.length * 5.5));

  const renderBadge = (entry: JackpotWinnerEntry) => {
    if (entry.isVehicle) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
          <Car className="w-2.5 h-2.5" />
          Tesla Vehicle
        </span>
      );
    }
    if (entry.source === 'Scratch & Win') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
          <Ticket className="w-2.5 h-2.5" />
          Scratch Win
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30 shrink-0">
        <Sparkles className="w-2.5 h-2.5" />
        Spin Jackpot
      </span>
    );
  };

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${containerClasses}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Live scratch card and spin jackpot winners marquee"
    >
      {/* Top compact header strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b ${
          isLight
            ? 'bg-gradient-to-r from-amber-50 via-white to-rose-50 border-amber-100'
            : isBlue
            ? 'bg-gradient-to-r from-blue-50 via-white to-amber-50 border-blue-100'
            : 'bg-gradient-to-r from-amber-950/40 via-zinc-900/90 to-red-950/35 border-zinc-800/80'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-[10px] font-black uppercase tracking-wider shrink-0">
            <Radio className="w-3 h-3 animate-pulse" />
            Live
          </span>
          <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="text-xs font-heading font-black tracking-tight truncate">
            Scratch Card &amp; Spin Jackpot Winners
          </span>
          <span className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-mono ${subTextClasses}`}>
            <ShieldCheck className="w-3 h-3 text-emerald-500" />
            Verified server payouts
          </span>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('promotions')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-black transition cursor-pointer shrink-0"
          >
            <span>Play Spin &amp; Scratch</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Animated marquee rail */}
      <div className="relative py-2.5 overflow-hidden">
        {/* Left & right fade masks */}
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 w-10 z-10 bg-gradient-to-r ${
            isLight || isBlue ? 'from-white to-transparent' : 'from-zinc-950 to-transparent'
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 w-10 z-10 bg-gradient-to-l ${
            isLight || isBlue ? 'from-white to-transparent' : 'from-zinc-950 to-transparent'
          }`}
        />

        {hasWinners ? (
          prefersReducedMotion ? (
            <div className="flex items-center gap-3 px-4 overflow-x-auto">
              {winners.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border shrink-0 ${pillClasses}`}
                >
                  {renderBadge(entry)}
                  <span className="text-xs font-bold whitespace-nowrap">{entry.displayName}</span>
                  <span className={`text-[11px] whitespace-nowrap ${subTextClasses}`}>won</span>
                  <span className="text-xs font-semibold truncate max-w-[180px]">
                    {entry.prizeTitle}
                  </span>
                  <span className="text-xs font-mono font-black text-amber-500 whitespace-nowrap">
                    {formatUsd(entry.amountUsd)}
                  </span>
                  <span className={`text-[10px] font-mono whitespace-nowrap ${subTextClasses}`}>
                    {formatRelativeTime(entry.wonAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <motion.div
              className="flex items-center gap-3 w-max px-3"
              animate={isPaused ? undefined : { x: ['0%', '-50%'] }}
              transition={{
                repeat: Infinity,
                repeatType: 'loop',
                ease: 'linear',
                duration: durationSec,
              }}
            >
              {loopItems.map((entry, idx) => (
                <div
                  key={`${entry.id}-${idx}`}
                  className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border shrink-0 ${pillClasses}`}
                >
                  {renderBadge(entry)}
                  <span className="text-xs font-bold whitespace-nowrap">{entry.displayName}</span>
                  <span className={`text-[11px] whitespace-nowrap ${subTextClasses}`}>won</span>
                  <span className="text-xs font-semibold whitespace-nowrap">
                    {entry.prizeTitle}
                  </span>
                  <span className="text-xs font-mono font-black text-amber-500 whitespace-nowrap">
                    {formatUsd(entry.amountUsd)}
                  </span>
                  <span className={`text-[10px] font-mono whitespace-nowrap ${subTextClasses}`}>
                    {formatRelativeTime(entry.wonAt)}
                  </span>
                </div>
              ))}
            </motion.div>
          )
        ) : (
          <div className="px-4 py-0.5 overflow-hidden">
            {prefersReducedMotion ? (
              <div className="flex items-center justify-center gap-2 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  Live Jackpot Feed Active — Spin the Wheel or Scratch a Card to be the next verified winner featured here!
                </span>
              </div>
            ) : (
              <motion.div
                className="flex items-center gap-8 w-max"
                animate={isPaused ? undefined : { x: ['0%', '-50%'] }}
                transition={{
                  repeat: Infinity,
                  repeatType: 'loop',
                  ease: 'linear',
                  duration: 28,
                }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs font-semibold whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      <Sparkles className="w-2.5 h-2.5" />
                      Standby
                    </span>
                    <span>
                      Live Jackpot Feed Active — Spin the Wheel or Scratch a Card to be featured here!
                    </span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
