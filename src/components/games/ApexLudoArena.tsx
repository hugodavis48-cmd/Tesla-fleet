import React, { useCallback, useEffect, useState } from 'react';
import { Dices, RotateCcw, Shield, Trophy, Bot, User } from 'lucide-react';
import { playRewardSound } from '../../lib/audioFeedback';

interface ApexLudoArenaProps {
  onFinish: (result: { outcome: 'won' | 'lost'; score: number; detail: string }) => void;
  disabled?: boolean;
}

type PlayerId = 0 | 1 | 2 | 3; // 0 = Red (Human), 1 = Blue (AI), 2 = Green (AI), 3 = Yellow (AI)

const PLAYERS: {
  id: PlayerId;
  name: string;
  isAi: boolean;
  startTrackIdx: number;
  bg: string;
  ring: string;
  text: string;
  dot: string;
}[] = [
  { id: 0, name: 'You (Apex Red)', isAi: false, startTrackIdx: 0, bg: 'bg-red-600', ring: 'ring-red-400', text: 'text-red-400', dot: 'bg-red-500' },
  { id: 1, name: 'Bot Alpha (Blue)', isAi: true, startTrackIdx: 13, bg: 'bg-blue-600', ring: 'ring-blue-400', text: 'text-blue-400', dot: 'bg-blue-500' },
  { id: 2, name: 'Bot Nova (Green)', isAi: true, startTrackIdx: 26, bg: 'bg-emerald-600', ring: 'ring-emerald-400', text: 'text-emerald-400', dot: 'bg-emerald-500' },
  { id: 3, name: 'Bot Volt (Amber)', isAi: true, startTrackIdx: 39, bg: 'bg-amber-500', ring: 'ring-amber-300', text: 'text-amber-400', dot: 'bg-amber-500' },
];

// Compact 28-square circular outer arena + 4-step home stretch makes matches brisk & super exciting
const TRACK_LEN = 28;
const HOME_STEPS = 4;
const TOKENS_PER_PLAYER = 3; // 3 tokens per player for snappy, strategic 2-4 minute matches
const SAFE_TRACK_INDICES = new Set([0, 7, 14, 21, 4, 11, 18, 25]);
const PLAYER_STARTS = [0, 7, 14, 21];

// Coordinates on a 9x9 grid for the 28-tile perimeter track
const TRACK_COORDS: [number, number][] = [
  [0, 3], [0, 4], [0, 5], [1, 5], [2, 5], [2, 6], [2, 7],
  [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [6, 7], [6, 6],
  [6, 5], [7, 5], [8, 5], [8, 4], [8, 3], [7, 3], [6, 3],
  [6, 2], [6, 1], [6, 0], [5, 0], [4, 0], [3, 0], [2, 0],
];

// progress: -1 = in yard, 0..27 = steps along track, 28..31 = home stretch, 32 = FINISHED
type TokenProgress = number;

function getTrackIndex(playerId: PlayerId, progress: TokenProgress): number | null {
  if (progress < 0 || progress >= TRACK_LEN) return null;
  return (PLAYER_STARTS[playerId] + progress) % TRACK_LEN;
}

export const ApexLudoArena: React.FC<ApexLudoArenaProps> = ({ onFinish, disabled = false }) => {
  const [tokens, setTokens] = useState<TokenProgress[][]>(() => [
    [-1, -1, -1],
    [-1, -1, -1],
    [-1, -1, -1],
    [-1, -1, -1],
  ]);
  const [turn, setTurn] = useState<PlayerId>(0);
  const [dieValue, setDieValue] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [winner, setWinner] = useState<PlayerId | null>(null);
  const [statusLog, setStatusLog] = useState('Roll a 6 to launch a token, or advance any active token!');
  const [capturesCount, setCapturesCount] = useState(0);

  const maxProgress = TRACK_LEN + HOME_STEPS;

  const getMovableTokenIndices = useCallback(
    (playerId: PlayerId, roll: number, state: TokenProgress[][]): number[] => {
      const movable: number[] = [];
      state[playerId].forEach((p, idx) => {
        if (p === maxProgress) return;
        if (p === -1) {
          if (roll === 6) movable.push(idx);
        } else if (p + roll <= maxProgress) {
          movable.push(idx);
        }
      });
      return movable;
    },
    [maxProgress]
  );

  const applyMove = useCallback(
    (playerId: PlayerId, tokenIdx: number, roll: number) => {
      setTokens((prev) => {
        const next = prev.map((arr) => [...arr]);
        const cur = next[playerId][tokenIdx];
        const nextPos = cur === -1 ? 0 : cur + roll;
        next[playerId][tokenIdx] = nextPos;

        let capturedName: string | null = null;
        const landedTrack = getTrackIndex(playerId, nextPos);
        if (landedTrack !== null && !SAFE_TRACK_INDICES.has(landedTrack)) {
          for (let opp = 0; opp < 4; opp++) {
            if (opp === playerId) continue;
            for (let t = 0; t < TOKENS_PER_PLAYER; t++) {
              const oppTrack = getTrackIndex(opp as PlayerId, next[opp][t]);
              if (oppTrack === landedTrack) {
                next[opp][t] = -1;
                capturedName = PLAYERS[opp].name;
                if (playerId === 0) {
                  setCapturesCount((c) => c + 1);
                }
              }
            }
          }
        }

        const finishedAll = next[playerId].every((p) => p === maxProgress);
        if (finishedAll) {
          setWinner(playerId);
          setStatusLog(`${PLAYERS[playerId].name} wins the Apex Ludo Arena!`);
          if (playerId === 0) {
            playRewardSound();
          }
          const humanFinished = next[0].filter((p) => p === maxProgress).length;
          const humanScore = playerId === 0
            ? Math.min(100, 82 + capturesCount * 6)
            : Math.min(70, 25 + humanFinished * 15 + capturesCount * 5);
          onFinish({
            outcome: playerId === 0 ? 'won' : 'lost',
            score: humanScore,
            detail: playerId === 0 ? 'Victory in Apex Ludo Arena' : `${PLAYERS[playerId].name} finished first`,
          });
          return next;
        }

        if (capturedName) {
          setStatusLog(`${PLAYERS[playerId].name} captured ${capturedName}! Extra roll!`);
        } else if (nextPos === maxProgress) {
          setStatusLog(`${PLAYERS[playerId].name} brought a token home!`);
        } else if (roll === 6) {
          setStatusLog(`${PLAYERS[playerId].name} rolled 6 — bonus turn!`);
        } else {
          const nextTurn = ((playerId + 1) % 4) as PlayerId;
          setStatusLog(`${PLAYERS[nextTurn].name}'s turn to roll.`);
          setTurn(nextTurn);
        }
        setDieValue(null);
        return next;
      });
    },
    [capturesCount, maxProgress, onFinish]
  );

  const performRoll = useCallback(
    (playerId: PlayerId) => {
      if (winner !== null || disabled || isRolling) return;
      setIsRolling(true);
      setTimeout(() => {
        const roll = Math.floor(Math.random() * 6) + 1;
        setDieValue(roll);
        setIsRolling(false);

        const movable = getMovableTokenIndices(playerId, roll, tokens);
        if (movable.length === 0) {
          const nextTurn = ((playerId + 1) % 4) as PlayerId;
          setStatusLog(`${PLAYERS[playerId].name} rolled ${roll} — no legal moves. Passing to ${PLAYERS[nextTurn].name}.`);
          setTimeout(() => {
            setDieValue(null);
            setTurn(nextTurn);
          }, 550);
          return;
        }

        if (playerId !== 0) {
          // Smart AI priority: capture > finish > exit yard > advance furthest
          let bestIdx = movable[0];
          let bestScore = -1;
          for (const idx of movable) {
            const cur = tokens[playerId][idx];
            const nxt = cur === -1 ? 0 : cur + roll;
            let s = nxt;
            if (nxt === maxProgress) s += 200;
            if (cur === -1) s += 80;
            const tr = getTrackIndex(playerId, nxt);
            if (tr !== null && !SAFE_TRACK_INDICES.has(tr)) {
              for (let opp = 0; opp < 4; opp++) {
                if (opp === playerId) continue;
                if (tokens[opp].some((op) => getTrackIndex(opp as PlayerId, op) === tr)) {
                  s += 140;
                }
              }
            }
            if (s > bestScore) {
              bestScore = s;
              bestIdx = idx;
            }
          }
          setTimeout(() => applyMove(playerId, bestIdx, roll), 550);
        } else if (movable.length === 1 && roll < 6) {
          // Auto-hint single legal move text
          setStatusLog(`You rolled ${roll}! Tap your highlighted Red token to move.`);
        } else {
          setStatusLog(`You rolled ${roll}! Select a glowing Red token to move.`);
        }
      }, 360);
    },
    [applyMove, disabled, getMovableTokenIndices, isRolling, maxProgress, tokens, winner]
  );

  // Trigger AI turns automatically
  useEffect(() => {
    if (winner !== null || disabled || turn === 0 || dieValue !== null || isRolling) return;
    const t = setTimeout(() => performRoll(turn), 600);
    return () => clearTimeout(t);
  }, [turn, dieValue, isRolling, winner, disabled, performRoll]);

  const handleHumanTokenClick = (tokenIdx: number) => {
    if (winner !== null || disabled || turn !== 0 || dieValue === null || isRolling) return;
    const movable = getMovableTokenIndices(0, dieValue, tokens);
    if (!movable.includes(tokenIdx)) return;
    applyMove(0, tokenIdx, dieValue);
  };

  const resetMatch = () => {
    setTokens([
      [-1, -1, -1],
      [-1, -1, -1],
      [-1, -1, -1],
      [-1, -1, -1],
    ]);
    setTurn(0);
    setDieValue(null);
    setIsRolling(false);
    setWinner(null);
    setCapturesCount(0);
    setStatusLog('New match started! Roll the die to launch your Apex Red tokens.');
  };

  const humanMovable = turn === 0 && dieValue !== null ? getMovableTokenIndices(0, dieValue, tokens) : [];

  // Map track cells to occupant tokens
  const trackOccupants = new Map<number, { playerId: PlayerId; tokenIdx: number }[]>();
  tokens.forEach((pTokens, pIdx) => {
    pTokens.forEach((prog, tIdx) => {
      const tr = getTrackIndex(pIdx as PlayerId, prog);
      if (tr !== null) {
        const list = trackOccupants.get(tr) || [];
        list.push({ playerId: pIdx as PlayerId, tokenIdx: tIdx });
        trackOccupants.set(tr, list);
      }
    });
  });

  return (
    <div className="space-y-4">
      {/* Turn Bar + Roll Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-3.5 h-3.5 rounded-full ${PLAYERS[turn].dot} animate-pulse shrink-0`} />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{PLAYERS[turn].name}</div>
            <div className="text-[11px] text-zinc-400 truncate">{statusLog}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => performRoll(0)}
            disabled={turn !== 0 || dieValue !== null || isRolling || winner !== null || disabled}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-black transition cursor-pointer shadow-lg shadow-red-600/20"
          >
            <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
            {dieValue !== null ? `Rolled ${dieValue}` : isRolling ? 'Rolling...' : 'Roll Die'}
          </button>
          <button
            type="button"
            onClick={resetMatch}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 cursor-pointer"
            title="Restart Ludo Match"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Player Status Grid + Selectable Human Tokens */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {PLAYERS.map((p) => {
          const finished = tokens[p.id].filter((x) => x === maxProgress).length;
          const isTurn = turn === p.id && winner === null;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-3 transition ${
                isTurn
                  ? 'bg-zinc-900 border-white/40 ring-2 ring-white/15'
                  : 'bg-zinc-950/80 border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold truncate ${p.text}`}>
                  {p.isAi ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                  {p.name.split(' ')[0]} {p.id === 0 ? '' : p.name.split(' ')[1]}
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  {finished}/{TOKENS_PER_PLAYER} Home
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {tokens[p.id].map((prog, tIdx) => {
                  const canMove = p.id === 0 && humanMovable.includes(tIdx);
                  const isHome = prog === maxProgress;
                  const inYard = prog === -1;
                  return (
                    <button
                      key={tIdx}
                      type="button"
                      onClick={() => (p.id === 0 ? handleHumanTokenClick(tIdx) : undefined)}
                      disabled={!canMove}
                      className={`flex-1 py-1.5 px-1 rounded-lg text-[10px] font-mono font-bold border transition ${
                        isHome
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : canMove
                          ? `${p.bg} border-white text-white ring-2 ring-amber-400 animate-bounce cursor-pointer`
                          : inYard
                          ? 'bg-zinc-900 border-zinc-700 text-zinc-400'
                          : `${p.bg}/30 border-zinc-600 text-zinc-100`
                      }`}
                    >
                      {isHome ? 'WIN' : inYard ? 'BAY' : `${prog}`}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive 9×9 Track Arena Board */}
      <div className="mx-auto max-w-md aspect-square rounded-3xl bg-zinc-950 border border-zinc-800 p-2.5 grid grid-cols-9 grid-rows-9 gap-1 shadow-2xl">
        {Array.from({ length: 81 }, (_, cellIdx) => {
          const r = Math.floor(cellIdx / 9);
          const c = cellIdx % 9;
          const trackIdx = TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);

          // Center trophy hub
          if (r === 4 && c === 4) {
            return (
              <div
                key={cellIdx}
                className="rounded-xl bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center shadow-inner"
              >
                <Trophy className="w-5 h-5 text-white" />
              </div>
            );
          }

          if (trackIdx === -1) {
            // Subtle inner home zone indicator
            const isInnerCross = (r === 4 && c >= 1 && c <= 7) || (c === 4 && r >= 1 && r <= 7);
            return (
              <div
                key={cellIdx}
                className={`rounded-lg ${
                  isInnerCross ? 'bg-zinc-900/70 border border-zinc-800/70' : 'bg-transparent'
                }`}
              />
            );
          }

          const isSafe = SAFE_TRACK_INDICES.has(trackIdx);
          const startOwner = PLAYER_STARTS.indexOf(trackIdx);
          const occupants = trackOccupants.get(trackIdx) || [];

          return (
            <div
              key={cellIdx}
              className={`rounded-lg border flex items-center justify-center relative p-0.5 ${
                startOwner === 0
                  ? 'bg-red-950/60 border-red-500/60'
                  : startOwner === 1
                  ? 'bg-blue-950/60 border-blue-500/60'
                  : startOwner === 2
                  ? 'bg-emerald-950/60 border-emerald-500/60'
                  : startOwner === 3
                  ? 'bg-amber-950/60 border-amber-500/60'
                  : isSafe
                  ? 'bg-zinc-800/80 border-amber-500/30'
                  : 'bg-zinc-900/90 border-zinc-800'
              }`}
            >
              {isSafe && occupants.length === 0 && (
                <Shield className="w-3 h-3 text-amber-400/60" />
              )}
              {occupants.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-0.5">
                  {occupants.slice(0, 4).map((occ, i) => {
                    const isClickable = occ.playerId === 0 && humanMovable.includes(occ.tokenIdx);
                    return (
                      <button
                        key={`${occ.playerId}-${occ.tokenIdx}-${i}`}
                        type="button"
                        onClick={() => (occ.playerId === 0 ? handleHumanTokenClick(occ.tokenIdx) : undefined)}
                        disabled={!isClickable}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border border-white/80 shadow ${
                          PLAYERS[occ.playerId].bg
                        } ${isClickable ? 'ring-2 ring-amber-400 scale-125 cursor-pointer animate-pulse' : ''}`}
                        title={`${PLAYERS[occ.playerId].name} Token ${occ.tokenIdx + 1}`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {winner !== null && (
        <div
          className={`rounded-2xl border p-4 text-center space-y-1 ${
            winner === 0
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
          }`}
        >
          <div className="font-black text-base flex items-center justify-center gap-2">
            <Trophy className="w-5 h-5" />
            {winner === 0 ? 'Victory! You conquered the Apex Ludo Arena!' : `${PLAYERS[winner].name} won this round.`}
          </div>
          <p className="text-xs text-zinc-300">
            Captures: {capturesCount} · Recording match result & coin credit...
          </p>
        </div>
      )}

      <p className="text-center text-[11px] text-zinc-500">
        Roll a 6 to launch tokens from BAY, land on rivals to send them back (safe shields protect you), and bring all 3 tokens past step {maxProgress - 1} to win!
      </p>
    </div>
  );
};
