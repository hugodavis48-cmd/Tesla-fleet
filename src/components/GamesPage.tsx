import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Gamepad2,
  Coins,
  Trophy,
  Search,
  Sparkles,
  Play,
  X,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Grid3x3,
  Dices,
  HelpCircle,
  Layers,
  Globe,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import type {
  GameCatalogItem,
  GameCompleteResponse,
  GamesConfig,
  GameSessionStartResponse,
  GameUserStats,
} from '../types';
import { DEFAULT_GAMES_CONFIG } from '../data/gamesCatalog';
import { AdSlotBanner } from './AdSlotBanner';
import { VoltSlidePuzzle } from './games/VoltSlidePuzzle';
import { ApexLudoArena } from './games/ApexLudoArena';
import { EvMillionaireQuiz } from './games/EvMillionaireQuiz';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { GamesUserStatsPanel } from './games/GamesUserStatsPanel';
import { GamesLeaderboard } from './games/GamesLeaderboard';
import { GamesDailyCheckInCard } from './games/GamesDailyCheckInCard';
import { JackpotWinnersMarquee } from './games/JackpotWinnersMarquee';
import {
  isAudioFeedbackEnabled,
  playHighScoreFanfare,
  playPayoutCoinSound,
  setAudioFeedbackEnabled,
} from '../lib/audioFeedback';
import { fireHighScoreConfetti, firePayoutConfetti } from '../lib/gamesCelebration';

interface GamesPageProps {
  onNavigate?: (tab: string) => void;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
}

const CATEGORIES = ['All', 'Puzzle', 'Board', 'Trivia', 'Strategy', 'Arcade', 'External'] as const;

export const GamesPage: React.FC<GamesPageProps> = ({ onNavigate, onOpenAuth }) => {
  const { currentUser: user, showToast } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isBlue = theme === 'blue';

  const [games, setGames] = useState<GameCatalogItem[]>([]);
  const [config, setConfig] = useState<GamesConfig>(DEFAULT_GAMES_CONFIG);
  const [coinsBalance, setCoinsBalance] = useState(0);
  const [dailyCoinsEarned, setDailyCoinsEarned] = useState(0);
  const [playsByGame, setPlaysByGame] = useState<Record<string, number>>({});
  const [userStats, setUserStats] = useState<GameUserStats | null>(null);
  const [leaderboardRefreshKey, setLeaderboardRefreshKey] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => isAudioFeedbackEnabled());
  const [celebrationTag, setCelebrationTag] = useState<'highscore' | 'payout' | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Active Game Session Modal
  const [activeGame, setActiveGame] = useState<GameCatalogItem | null>(null);
  const [activeSession, setActiveSession] = useState<GameSessionStartResponse | null>(null);
  const [sessionStatusMsg, setSessionStatusMsg] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [claimResult, setClaimResult] = useState<GameCompleteResponse | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);
  const claimedForSessionRef = useRef<string | null>(null);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const fetchCatalog = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/games', { headers: authHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.games)) setGames(data.games);
      if (data.config) setConfig(data.config);
      if (data.userSummary) {
        setCoinsBalance(Number(data.userSummary.coinsBalance || 0));
        setDailyCoinsEarned(Number(data.userSummary.dailyCoinsEarned || 0));
        setPlaysByGame(data.userSummary.playsByGame || {});
        if (data.userSummary.stats) {
          setUserStats(data.userSummary.stats as GameUserStats);
        }
      } else if (!user) {
        setUserStats(null);
      }
    } catch {
      // keep current state
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog, user?.id]);

  // Listen to real-time SSE admin updates for games catalog / config
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ scopes?: string[] }>).detail;
      if (!detail?.scopes || detail.scopes.includes('games') || detail.scopes.includes('site_state')) {
        void fetchCatalog();
      }
    };
    window.addEventListener('apex:live-sync', handler);
    return () => window.removeEventListener('apex:live-sync', handler);
  }, [fetchCatalog]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      if (!g.isActive) return false;
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      if (q) {
        const hay = `${g.title} ${g.subtitle} ${g.description} ${g.category} ${(g.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [games, selectedCategory, searchQuery]);

  const startGame = async (game: GameCatalogItem) => {
    setActiveGame(game);
    setActiveSession(null);
    setSessionError(null);
    setSessionStatusMsg(null);
    setClaimResult(null);
    setCelebrationTag(null);
    claimedForSessionRef.current = null;
    setReplaySeed((s) => s + 1);

    if (!user) {
      setSessionStatusMsg('Practice Preview Mode — Sign in to earn verified Aptfleet Coins!');
      return;
    }

    setIsStartingSession(true);
    try {
      const res = await fetch('/api/games/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ gameId: game.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSessionError(data.error || 'Could not start rewarded session — playing in practice mode.');
        return;
      }
      setActiveSession(data as GameSessionStartResponse);
      setSessionStatusMsg(`Verified session active · Play at least ${data.minPlaySeconds}s to qualify for up to +${data.maxRewardCoins} coins.`);
    } catch {
      setSessionError('Network error starting session — playing in practice mode.');
    } finally {
      setIsStartingSession(false);
    }
  };

  const handleGameFinish = useCallback(
    async (result: { outcome: 'won' | 'completed' | 'walkaway' | 'lost'; score: number; detail: string }) => {
      if (!activeGame) return;
      if (!user || !activeSession) {
        if (result.outcome === 'won' || result.score >= 85) {
          setCelebrationTag('highscore');
          fireHighScoreConfetti();
          playHighScoreFanfare();
        }
        setSessionStatusMsg(`Finished (${result.detail}). Sign in next time to earn Aptfleet Coins!`);
        return;
      }
      if (claimedForSessionRef.current === activeSession.sessionId) return;
      claimedForSessionRef.current = activeSession.sessionId;
      setIsClaiming(true);

      const attemptClaim = async () => {
        const res = await fetch('/api/games/session/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({
            sessionId: activeSession.sessionId,
            nonce: activeSession.nonce,
            signature: activeSession.signature,
            score: result.score,
            outcome: result.outcome,
          }),
        });
        const data = (await res.json()) as GameCompleteResponse;
        if (!res.ok || !data.success) {
          setSessionError(data.error || 'Unable to credit game reward.');
          claimedForSessionRef.current = null;
          return;
        }
        setClaimResult(data);
        setCoinsBalance(Number(data.userCoinsBalance || 0));
        setDailyCoinsEarned(Number(data.dailyCoinsEarned || 0));

        const prevBest = Number(userStats?.bestScore || 0);
        const achievedHighScore =
          result.outcome === 'won' ||
          result.score >= 85 ||
          (result.score > 0 && prevBest > 0 && result.score > prevBest);

        if (achievedHighScore) {
          setCelebrationTag('highscore');
          fireHighScoreConfetti();
          playHighScoreFanfare();
        } else if (data.coinsAwarded > 0) {
          setCelebrationTag('payout');
          firePayoutConfetti();
          playPayoutCoinSound();
        }

        showToast(data.message, data.coinsAwarded > 0 ? 'success' : 'info');
        setLeaderboardRefreshKey((k) => k + 1);
        void fetchCatalog();
      };

      try {
        await attemptClaim();
      } catch {
        setSessionError('Network error claiming coins.');
        claimedForSessionRef.current = null;
      } finally {
        setIsClaiming(false);
      }
    },
    [activeGame, activeSession, authHeaders, fetchCatalog, showToast, user, userStats?.bestScore]
  );

  const getGameIcon = (type: GameCatalogItem['type']) => {
    switch (type) {
      case 'slide_puzzle':
        return <Grid3x3 className="w-5 h-5" />;
      case 'ludo':
        return <Dices className="w-5 h-5" />;
      case 'millionaire_quiz':
        return <HelpCircle className="w-5 h-5" />;
      case 'memory_puzzle':
        return <Layers className="w-5 h-5" />;
      case 'external_url':
      default:
        return <Globe className="w-5 h-5" />;
    }
  };

  const dailyPct = Math.min(100, Math.round((dailyCoinsEarned / Math.max(1, config.dailyCoinCapPerUser || 500)) * 100));
  const usdEstimate = (coinsBalance * (config.coinToUsdRate || 0.01)).toFixed(2);

  const cardSurface = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm hover:border-blue-300'
    : isBlue
    ? 'bg-white/95 border-blue-200 text-slate-900 shadow-sm hover:border-blue-400'
    : 'bg-zinc-950/90 border-zinc-800 text-zinc-100 hover:border-zinc-600';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      {/* Arcade Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-2xl">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <Gamepad2 className="w-3.5 h-3.5" /> Aptfleet Games Arcade · Play & Earn Coins
            </div>
            <h1 className="font-heading font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight">
              Play Skill Games. <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-red-400">Earn Verified Coins.</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Challenge yourself on Volt Slide Puzzle, Apex Ludo Arena, and EV Millionaire Quiz — plus freshly published community & AI-crafted games. Every rewarded session is verified server-side for fair play.
            </p>
          </div>

          {/* User Coin Balance Panel */}
          <div className="w-full lg:w-80 rounded-2xl bg-black/50 backdrop-blur-md border border-white/10 p-4 sm:p-5 space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" /> My Arcade Coins
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !sfxEnabled;
                    setSfxEnabled(next);
                    setAudioFeedbackEnabled(next);
                    if (next) playPayoutCoinSound();
                  }}
                  title={sfxEnabled ? 'Mute arcade sound effects' : 'Enable arcade sound effects'}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-zinc-200 transition cursor-pointer"
                >
                  {sfxEnabled ? <Volume2 className="w-3 h-3 text-emerald-400" /> : <VolumeX className="w-3 h-3 text-zinc-400" />}
                  {sfxEnabled ? 'SFX' : 'Muted'}
                </button>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Protected
                </span>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono font-black text-3xl text-amber-400">
                {user ? coinsBalance.toLocaleString() : '—'}
              </span>
              <span className="text-xs text-zinc-400 font-semibold">
                {user ? `≈ $${usdEstimate} value` : 'Coins'}
              </span>
            </div>
            {user ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>Daily Progress</span>
                  <span className="font-mono font-bold text-white">
                    {dailyCoinsEarned} / {config.dailyCoinCapPerUser}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth?.('login')}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition cursor-pointer"
              >
                Sign In to Earn Coins
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Real-time Scratch Card & Spin Jackpot Winners Marquee */}
      <JackpotWinnersMarquee onNavigate={onNavigate} />

      {/* Top Sponsored Placement */}
      {config.showAdsOnGamesPage !== false && (
        <AdSlotBanner placement="games" currentTab="games" className="!px-0" />
      )}

      {!config.enabled && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center gap-3 text-amber-500 text-sm font-semibold">
          <AlertCircle className="w-5 h-5 shrink-0" />
          The Games Arcade is temporarily paused by the administrator for maintenance.
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-red-600 text-white border-red-500'
                  : isLight || isBlue
                  ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search games..."
            className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs border outline-none transition ${
              isLight || isBlue
                ? 'bg-white border-slate-200 text-slate-900 focus:border-blue-400'
                : 'bg-zinc-950 border-zinc-800 text-white focus:border-red-500'
            }`}
          />
        </div>
      </div>

      {/* Games Grid */}
      {isLoading && games.length === 0 ? (
        <div className="py-16 text-center text-sm text-zinc-500">Loading Games Arcade...</div>
      ) : filteredGames.length === 0 ? (
        <div className={`rounded-3xl border p-10 text-center space-y-2 ${cardSurface}`}>
          <Gamepad2 className="w-8 h-8 mx-auto text-zinc-500" />
          <div className="font-bold">
            {games.length === 0 ? 'Games are currently turned off' : 'No matching games found'}
          </div>
          <p className="text-xs text-zinc-500">
            {games.length === 0
              ? 'An administrator has not enabled any games for display yet. Check back soon!'
              : 'Try clearing your search filter or check back after the admin publishes new games.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGames.map((game) => {
            const playsToday = Number(playsByGame[game.id] || 0);
            const limitReached = user && playsToday >= game.maxDailyPlaysPerUser;
            return (
              <div
                key={game.id}
                className={`group rounded-3xl border overflow-hidden flex flex-col transition-all ${cardSurface}`}
              >
                {/* Cover Header */}
                <div className="relative h-44 bg-zinc-900 overflow-hidden">
                  {game.coverImageUrl ? (
                    <img
                      src={game.coverImageUrl}
                      alt={game.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{
                        background: `linear-gradient(135deg, ${game.accentColor}44, #09090b)`,
                      }}
                    >
                      <div className="p-4 rounded-2xl bg-black/40 border border-white/15 text-white">
                        {getGameIcon(game.type)}
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur border border-white/15 text-white">
                      {game.category}
                    </span>
                    {game.isFeatured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-black flex items-center gap-1">
                        <Trophy className="w-2.5 h-2.5" /> Featured
                      </span>
                    )}
                    {game.isAiGenerated && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-600/90 text-white flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" /> AI Edition
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-heading font-black text-lg text-white leading-tight">{game.title}</h3>
                      <p className="text-[11px] text-zinc-300 line-clamp-1">{game.subtitle}</p>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <p className={`text-xs leading-relaxed line-clamp-3 ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'}`}>
                      {game.description}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className={`rounded-xl px-2.5 py-2 border ${isLight || isBlue ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/70 border-zinc-800'}`}>
                        <span className="text-zinc-500 block text-[10px] uppercase font-bold">Reward</span>
                        <span className="font-mono font-bold text-amber-500 flex items-center gap-1">
                          <Coins className="w-3 h-3" /> {game.rewardCoinsMin}–{game.rewardCoinsMax}
                        </span>
                      </div>
                      <div className={`rounded-xl px-2.5 py-2 border ${isLight || isBlue ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/70 border-zinc-800'}`}>
                        <span className="text-zinc-500 block text-[10px] uppercase font-bold">Daily Plays</span>
                        <span className="font-mono font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-400" />
                          {user ? `${playsToday}/${game.maxDailyPlaysPerUser}` : `${game.maxDailyPlaysPerUser}/day`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!config.enabled}
                    onClick={() => void startGame(game)}
                    className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer bg-red-600 hover:bg-red-500 disabled:bg-zinc-700 text-white shadow-lg shadow-red-600/20"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {limitReached ? 'Play Practice Mode' : 'Play & Earn Coins'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily Quest Check-In Bonus (Free Spins or Bonus Credits every 24h) */}
      <GamesDailyCheckInCard
        onOpenAuth={onOpenAuth}
        onBonusClaimed={(newBal) => {
          setCoinsBalance(newBal);
          setLeaderboardRefreshKey((k) => k + 1);
          void fetchCatalog();
        }}
      />

      {/* User Statistics Panel */}
      <GamesUserStatsPanel
        isAuthenticated={Boolean(user)}
        stats={userStats}
        coinToUsdRate={config.coinToUsdRate || 0.01}
        isLoading={isLoading}
        onOpenAuth={onOpenAuth}
      />

      {/* Live High-Score Leaderboard & Recent Payouts */}
      <GamesLeaderboard
        games={games.filter((g) => g.isActive)}
        refreshKey={leaderboardRefreshKey}
      />

      {/* Bottom Sponsored Placement */}
      {config.showAdsOnGamesPage !== false && (
        <AdSlotBanner placement="games" currentTab="games" className="!px-0 pt-2" />
      )}

      {/* Active Game Play Stage Modal */}
      {activeGame && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 backdrop-blur-sm p-2 sm:p-5">
          <div className="w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden">
            {/* Stage Header */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-zinc-900/90 border-b border-zinc-800">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="p-2 rounded-xl text-white shrink-0"
                  style={{ backgroundColor: activeGame.accentColor }}
                >
                  {getGameIcon(activeGame.type)}
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading font-black text-base sm:text-lg text-white truncate">
                    {activeGame.title}
                  </h2>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                    <span className="text-amber-400 font-mono font-bold">
                      {activeGame.rewardCoinsMin}–{activeGame.rewardCoinsMax} Coins
                    </span>
                    <span>·</span>
                    <span>{activeGame.difficulty}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void startGame(activeGame)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold border border-zinc-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> New Round
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGame(null)}
                  className="p-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                  aria-label="Close game"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Status / Claim Banner */}
            {(isStartingSession || isClaiming || sessionError || claimResult || sessionStatusMsg) && (
              <div className="px-4 sm:px-6 pt-3">
                {claimResult ? (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
                    <span className="flex flex-wrap items-center gap-2 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      {celebrationTag === 'highscore' && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-black uppercase tracking-wider">
                          High Score!
                        </span>
                      )}
                      {celebrationTag === 'payout' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-black uppercase tracking-wider">
                          Payout Won!
                        </span>
                      )}
                      {claimResult.message}
                    </span>
                    <span className="font-mono font-black text-amber-300">
                      Balance: {claimResult.userCoinsBalance.toLocaleString()} coins
                    </span>
                  </div>
                ) : sessionError ? (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-4 py-2 text-xs text-amber-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {sessionError}
                  </div>
                ) : (
                  <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-2 text-[11px] text-zinc-300 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {isClaiming
                      ? 'Verifying match result & crediting Aptfleet Coins...'
                      : isStartingSession
                      ? 'Securing signed game session...'
                      : sessionStatusMsg}
                  </div>
                )}
              </div>
            )}

            {/* Game Canvas Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {activeGame.type === 'slide_puzzle' && (
                <VoltSlidePuzzle
                  key={`${activeGame.id}-${replaySeed}`}
                  initialGridSize={activeGame.puzzleGridSize || 3}
                  onFinish={handleGameFinish}
                  disabled={isClaiming}
                />
              )}
              {activeGame.type === 'ludo' && (
                <ApexLudoArena
                  key={`${activeGame.id}-${replaySeed}`}
                  onFinish={handleGameFinish}
                  disabled={isClaiming}
                />
              )}
              {activeGame.type === 'millionaire_quiz' && (
                <EvMillionaireQuiz
                  key={`${activeGame.id}-${replaySeed}`}
                  questions={activeGame.quizQuestions || []}
                  onFinish={handleGameFinish}
                  disabled={isClaiming}
                />
              )}
              {activeGame.type === 'memory_puzzle' && (
                <MemoryMatchGame
                  key={`${activeGame.id}-${replaySeed}`}
                  pairs={activeGame.memoryPairs || []}
                  onFinish={handleGameFinish}
                  disabled={isClaiming}
                />
              )}
              {activeGame.type === 'external_url' && activeGame.externalUrl && (
                <div className="space-y-3">
                  <div className="rounded-2xl overflow-hidden border border-zinc-800 bg-black">
                    <iframe
                      src={activeGame.externalUrl}
                      title={activeGame.title}
                      sandbox="allow-scripts allow-same-origin allow-forms"
                      className="w-full h-[500px] border-0"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                    <span>External game running inside a restricted sandbox frame.</span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleGameFinish({
                          outcome: 'completed',
                          score: 65,
                          detail: `Completed external game session: ${activeGame.title}`,
                        })
                      }
                      disabled={isClaiming || Boolean(claimResult)}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-700 text-black font-black cursor-pointer"
                    >
                      Claim Engagement Coins
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
