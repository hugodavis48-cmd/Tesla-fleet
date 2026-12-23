import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Medal,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { getMemorySessionToken } from '../../lib/sessionMemory';
import type {
  GameCatalogItem,
  GameLeaderboardEntry,
  GameRecentPayout,
  GamesLeaderboardResponse,
} from '../../types';

interface GamesLeaderboardProps {
  games: GameCatalogItem[];
  refreshKey?: number;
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

const rankBadge = (rank: number) => {
  if (rank === 1) {
    return (
      <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-400 flex items-center justify-center shrink-0">
        <Crown className="w-4 h-4" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="w-7 h-7 rounded-lg bg-slate-400/20 border border-slate-300/40 text-slate-300 flex items-center justify-center shrink-0">
        <Medal className="w-4 h-4" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="w-7 h-7 rounded-lg bg-orange-600/20 border border-orange-400/40 text-orange-400 flex items-center justify-center shrink-0">
        <Award className="w-4 h-4" />
      </span>
    );
  }
  return (
    <span className="w-7 h-7 rounded-lg bg-zinc-500/15 border border-zinc-500/30 font-mono font-bold text-xs flex items-center justify-center shrink-0">
      #{rank}
    </span>
  );
};

export const GamesLeaderboard: React.FC<GamesLeaderboardProps> = ({ games, refreshKey = 0 }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isBlue = theme === 'blue';

  const [selectedGameId, setSelectedGameId] = useState<string>('all');
  const [leaderboard, setLeaderboard] = useState<GameLeaderboardEntry[]>([]);
  const [recentPayouts, setRecentPayouts] = useState<GameRecentPayout[]>([]);
  const [totals, setTotals] = useState({
    totalGamesPlayed: 0,
    totalCoinsPaid: 0,
    totalUsdPaid: 0,
    activePlayers: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const tok = getMemorySessionToken();
      const headers: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
      const qs = new URLSearchParams({ limit: '10' });
      if (selectedGameId && selectedGameId !== 'all') qs.set('gameId', selectedGameId);
      const res = await fetch(`/api/games/leaderboard?${qs.toString()}`, { headers });
      if (!res.ok) return;
      const data = (await res.json()) as GamesLeaderboardResponse;
      if (data.success) {
        setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
        setRecentPayouts(Array.isArray(data.recentPayouts) ? data.recentPayouts : []);
        if (data.totals) setTotals(data.totals);
        setLastUpdated(data.updatedAt || new Date().toISOString());
      }
    } catch {
      // keep previous snapshot
    } finally {
      setIsLoading(false);
    }
  }, [selectedGameId]);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard, refreshKey]);

  // Real-time SSE updates when any game reward is settled
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ scopes?: string[] }>).detail;
      if (!detail?.scopes || detail.scopes.includes('games') || detail.scopes.includes('site_state')) {
        void fetchLeaderboard();
      }
    };
    window.addEventListener('apex:live-sync', handler);
    return () => window.removeEventListener('apex:live-sync', handler);
  }, [fetchLeaderboard]);

  const cardBg = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : isBlue
    ? 'bg-white/95 border-blue-200 text-slate-900 shadow-sm'
    : 'bg-zinc-950/90 border-zinc-800 text-zinc-100';

  const rowBg = isLight
    ? 'bg-slate-50/90 border-slate-200/80'
    : isBlue
    ? 'bg-blue-50/60 border-blue-100'
    : 'bg-zinc-900/65 border-zinc-800/80';

  const mutedText = isLight || isBlue ? 'text-slate-600' : 'text-zinc-400';

  return (
    <section
      aria-label="Live High-Score Leaderboard and Recent Payouts"
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${cardBg}`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading font-black text-lg sm:text-xl leading-tight">
                Live High-Score Leaderboard &amp; Payouts
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
              </span>
            </div>
            <p className={`text-xs ${mutedText}`}>
              Privacy-masked rankings and HMAC-verified coin payouts across Aptfleet Arcade.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Aggregate stats badges */}
          <div className={`px-3 py-1.5 rounded-xl border text-[11px] flex items-center gap-1.5 ${rowBg}`}>
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-mono font-bold">{totals.activePlayers}</span>
            <span className={mutedText}>players</span>
          </div>
          <div className={`px-3 py-1.5 rounded-xl border text-[11px] flex items-center gap-1.5 ${rowBg}`}>
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono font-bold text-amber-400">
              {totals.totalCoinsPaid.toLocaleString()}
            </span>
            <span className={mutedText}>paid (${totals.totalUsdPaid.toFixed(2)})</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchLeaderboard()}
            disabled={isLoading}
            className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${rowBg} hover:border-amber-500/40`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Game Filter Pills */}
      {games.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedGameId('all')}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition cursor-pointer ${
              selectedGameId === 'all'
                ? 'bg-amber-500 text-black border-amber-400'
                : `${rowBg} hover:border-amber-500/40`
            }`}
          >
            All Games
          </button>
          {games.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGameId(g.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition cursor-pointer ${
                selectedGameId === g.id
                  ? 'bg-amber-500 text-black border-amber-400'
                  : `${rowBg} hover:border-amber-500/40`
              }`}
            >
              {g.title}
            </button>
          ))}
        </div>
      )}

      {/* Two-Column Split: Top Players Table + Recent Payouts Stream */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Top Players */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              Top Players
            </h3>
            <span className={`text-[10px] font-mono ${mutedText}`}>
              Ranked by verified coins &amp; high score
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className={`rounded-2xl border p-8 text-center space-y-2 ${rowBg}`}>
              <Sparkles className="w-7 h-7 mx-auto text-amber-400/70" />
              <div className="font-bold text-sm">No Ranked Scores Yet</div>
              <p className={`text-xs max-w-sm mx-auto ${mutedText}`}>
                Complete a verified game round while signed in to claim the #1 spot on the live leaderboard!
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800/40">
              <table className="w-full text-xs text-left">
                <thead className={isLight || isBlue ? 'bg-slate-100 text-slate-600' : 'bg-zinc-900 text-zinc-400'}>
                  <tr>
                    <th className="py-2.5 px-3 font-bold uppercase text-[10px]">Rank</th>
                    <th className="py-2.5 px-3 font-bold uppercase text-[10px]">Player</th>
                    <th className="py-2.5 px-3 font-bold uppercase text-[10px] text-right">Best Score</th>
                    <th className="py-2.5 px-3 font-bold uppercase text-[10px] text-right hidden sm:table-cell">Win Rate</th>
                    <th className="py-2.5 px-3 font-bold uppercase text-[10px] text-right">Rewards</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {leaderboard.map((entry) => (
                    <tr
                      key={entry.playerKey}
                      className={`transition ${
                        entry.isCurrentUser
                          ? 'bg-amber-500/10'
                          : isLight || isBlue
                          ? 'hover:bg-slate-50'
                          : 'hover:bg-zinc-900/50'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center">{rankBadge(entry.rank)}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold truncate">{entry.displayName}</span>
                          {entry.isCurrentUser && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black uppercase shrink-0">
                              You
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] ${mutedText}`}>
                          {entry.gamesPlayed} {entry.gamesPlayed === 1 ? 'game' : 'games'} · {entry.wins}W
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                        {entry.bestScore}
                        <span className={`text-[10px] font-normal ${mutedText}`}>/100</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-400 hidden sm:table-cell tabular-nums">
                        {entry.winRate.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="font-mono font-black text-amber-400 tabular-nums">
                          {entry.totalCoinsEarned.toLocaleString()}
                        </div>
                        <div className={`text-[10px] font-mono ${mutedText}`}>
                          ${entry.totalUsdEarned.toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Payouts Feed */}
        <div className="xl:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              Recent Verified Payouts
            </h3>
            <span className={`text-[10px] font-mono flex items-center gap-1 ${mutedText}`}>
              <ShieldCheck className="w-3 h-3 text-emerald-400" /> Server Signed
            </span>
          </div>

          {recentPayouts.length === 0 ? (
            <div className={`rounded-2xl border p-8 text-center space-y-2 ${rowBg}`}>
              <Coins className="w-7 h-7 mx-auto text-emerald-400/70" />
              <div className="font-bold text-sm">Awaiting First Payout</div>
              <p className={`text-xs ${mutedText}`}>
                Verified coin rewards appear here in real time the moment a match finishes.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {recentPayouts.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition ${
                    p.isCurrentUser ? 'border-amber-500/40 bg-amber-500/10' : rowBg
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-bold truncate">{p.displayName}</span>
                      {p.verifiedHmac && (
                        <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                      )}
                      <span className={`text-[10px] ${mutedText}`}>· {formatRelativeTime(p.completedAt)}</span>
                    </div>
                    <div className={`text-[11px] truncate ${mutedText}`}>
                      <span className="font-medium">{p.gameTitle}</span> · Score{' '}
                      <span className="font-mono font-semibold">{p.score}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-black text-xs text-emerald-400 tabular-nums">
                      +{p.coinsAwarded.toLocaleString()} coins
                    </div>
                    <div className={`text-[10px] font-mono ${mutedText}`}>
                      ${p.usdEquivalent.toFixed(2)} USD
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {lastUpdated && (
        <div className={`text-[10px] font-mono text-right ${mutedText}`}>
          Last synced: {new Date(lastUpdated).toLocaleTimeString()} · Names masked to protect member privacy
        </div>
      )}
    </section>
  );
};
