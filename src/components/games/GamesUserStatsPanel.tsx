import React from 'react';
import {
  Activity,
  Award,
  Coins,
  Gamepad2,
  Lock,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { GameUserStats } from '../../types';

interface GamesUserStatsPanelProps {
  isAuthenticated: boolean;
  stats: GameUserStats | null;
  coinToUsdRate: number;
  isLoading?: boolean;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
}

const formatRelativeTime = (iso: string): string => {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
};

const outcomeBadge = (outcome: 'won' | 'completed' | 'walkaway' | 'lost') => {
  switch (outcome) {
    case 'won':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'completed':
      return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    case 'walkaway':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    default:
      return 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30';
  }
};

export const GamesUserStatsPanel: React.FC<GamesUserStatsPanelProps> = ({
  isAuthenticated,
  stats,
  coinToUsdRate,
  isLoading = false,
  onOpenAuth,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isBlue = theme === 'blue';

  const panelBg = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : isBlue
    ? 'bg-white/95 border-blue-200 text-slate-900 shadow-sm'
    : 'bg-zinc-950/90 border-zinc-800 text-zinc-100';

  const tileBg = isLight
    ? 'bg-slate-50 border-slate-200'
    : isBlue
    ? 'bg-blue-50/70 border-blue-100'
    : 'bg-zinc-900/75 border-zinc-800/90';

  const mutedText = isLight || isBlue ? 'text-slate-600' : 'text-zinc-400';

  const gamesPlayed = stats?.gamesPlayed ?? 0;
  const winRate = stats?.winRate ?? 0;
  const wins = stats?.wins ?? 0;
  const completed = stats?.completed ?? 0;
  const walkaways = stats?.walkaways ?? 0;
  const losses = stats?.losses ?? 0;
  const totalRewardsCoins = stats?.totalRewardsCoins ?? 0;
  const totalRewardsUsd = stats?.totalRewardsUsd ?? totalRewardsCoins * (coinToUsdRate || 0.01);
  const bestScore = stats?.bestScore ?? 0;
  const averageScore = stats?.averageScore ?? 0;

  return (
    <section
      aria-label="Your Gaming Statistics"
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${panelBg}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-heading font-black text-lg sm:text-xl leading-tight">
              Your Arcade Statistics
            </h2>
            <p className={`text-xs ${mutedText}`}>
              {isAuthenticated
                ? 'Live server-verified match history, win efficiency & total lifetime payouts.'
                : 'Sign in to track your games played, win rate, best score, and coin payouts.'}
            </p>
          </div>
        </div>

        {isAuthenticated && stats?.favoriteGameTitle && (
          <div className={`px-3 py-1.5 rounded-xl border text-[11px] flex items-center gap-1.5 self-start sm:self-auto ${tileBg}`}>
            <Gamepad2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className={mutedText}>Top Game:</span>
            <span className="font-bold truncate max-w-[160px]">{stats.favoriteGameTitle}</span>
          </div>
        )}
      </div>

      {!isAuthenticated ? (
        <div className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${tileBg}`}>
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sm">Personal Stats Locked (Guest Preview)</p>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                Create or sign in to your 18+ account to record verified games played, track win rate, climb the live leaderboard, and collect Aptfleet Coin rewards.
              </p>
            </div>
          </div>
          {onOpenAuth && (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs whitespace-nowrap transition cursor-pointer shrink-0"
            >
              Sign In to Track Stats
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Primary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Games Played */}
            <div className={`rounded-2xl border p-4 space-y-2 ${tileBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Games Played
                </span>
                <Gamepad2 className="w-4 h-4 text-blue-400" />
              </div>
              <div className="font-mono font-black text-2xl sm:text-3xl tabular-nums">
                {isLoading && !stats ? '…' : gamesPlayed.toLocaleString()}
              </div>
              <div className={`text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5 ${mutedText}`}>
                <span className="text-emerald-400 font-semibold">{wins}W</span>
                <span>·</span>
                <span className="text-blue-400 font-semibold">{completed + walkaways}C</span>
                <span>·</span>
                <span>{losses}L</span>
              </div>
            </div>

            {/* Win Rate */}
            <div className={`rounded-2xl border p-4 space-y-2 ${tileBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Win Rate
                </span>
                <Target className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono font-black text-2xl sm:text-3xl text-emerald-400 tabular-nums">
                  {isLoading && !stats ? '…' : `${winRate.toFixed(1)}%`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-500/25 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, winRate))}%` }}
                />
              </div>
            </div>

            {/* Total Rewards Earned */}
            <div className={`rounded-2xl border p-4 space-y-2 ${tileBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Total Rewards Earned
                </span>
                <Coins className="w-4 h-4 text-amber-400" />
              </div>
              <div className="font-mono font-black text-2xl sm:text-3xl text-amber-400 tabular-nums">
                {isLoading && !stats ? '…' : totalRewardsCoins.toLocaleString()}
              </div>
              <div className={`text-[11px] font-mono ${mutedText}`}>
                Coins ≈ ${totalRewardsUsd.toFixed(2)} USD value
              </div>
            </div>

            {/* Best & Average Score */}
            <div className={`rounded-2xl border p-4 space-y-2 ${tileBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Best / Avg Score
                </span>
                <Trophy className="w-4 h-4 text-purple-400" />
              </div>
              <div className="flex items-baseline gap-2 font-mono font-black text-2xl sm:text-3xl tabular-nums">
                <span>{isLoading && !stats ? '…' : bestScore}</span>
                <span className={`text-sm font-bold ${mutedText}`}>/ 100</span>
              </div>
              <div className={`text-[11px] flex items-center gap-1 ${mutedText}`}>
                <TrendingUp className="w-3 h-3 text-purple-400" />
                Avg Score: <strong className="font-mono">{averageScore}</strong>
              </div>
            </div>
          </div>

          {/* Recent Verified Matches */}
          {stats && stats.recentPlays.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  Your Recent Verified Matches
                </h3>
                <span className={`text-[10px] font-mono flex items-center gap-1 ${mutedText}`}>
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> HMAC Audited
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {stats.recentPlays.slice(0, 6).map((play) => (
                  <div
                    key={play.id}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${tileBg}`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{play.gameTitle}</div>
                      <div className={`flex items-center gap-2 text-[10px] mt-0.5 ${mutedText}`}>
                        <span className={`px-1.5 py-0.5 rounded border uppercase font-bold ${outcomeBadge(play.outcome)}`}>
                          {play.outcome}
                        </span>
                        <span className="font-mono">Score {play.score}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(play.completedAt)}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-amber-400">
                        +{play.coinsAwarded.toLocaleString()}
                      </div>
                      <div className={`text-[10px] font-mono ${mutedText}`}>
                        ${play.usdEquivalent.toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
