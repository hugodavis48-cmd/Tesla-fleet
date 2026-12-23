import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trophy, Timer, Move, Sparkles, Grid3x3 } from 'lucide-react';
import { playRewardSound } from '../../lib/audioFeedback';

interface VoltSlidePuzzleProps {
  initialGridSize?: 3 | 4;
  onFinish: (result: { outcome: 'won' | 'completed'; score: number; detail: string }) => void;
  disabled?: boolean;
}

function createSolvedBoard(size: number): number[] {
  const arr = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
  return arr;
}

function isSolved(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

// Performing valid random moves guarantees 100% solvability for any grid size.
function shuffleSolvable(size: number, steps: number): number[] {
  const board = createSolvedBoard(size);
  let emptyIdx = board.length - 1;
  let lastEmpty = -1;

  for (let s = 0; s < steps; s++) {
    const r = Math.floor(emptyIdx / size);
    const c = emptyIdx % size;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(emptyIdx - size);
    if (r < size - 1) neighbors.push(emptyIdx + size);
    if (c > 0) neighbors.push(emptyIdx - 1);
    if (c < size - 1) neighbors.push(emptyIdx + 1);

    const choices = neighbors.filter((n) => n !== lastEmpty);
    const pick = choices[Math.floor(Math.random() * choices.length)] ?? neighbors[0];
    [board[emptyIdx], board[pick]] = [board[pick], board[emptyIdx]];
    lastEmpty = emptyIdx;
    emptyIdx = pick;
  }

  if (isSolved(board)) {
    return shuffleSolvable(size, steps + 8);
  }
  return board;
}

export const VoltSlidePuzzle: React.FC<VoltSlidePuzzleProps> = ({
  initialGridSize = 3,
  onFinish,
  disabled = false,
}) => {
  const [gridSize, setGridSize] = useState<3 | 4>(initialGridSize);
  const [board, setBoard] = useState<number[]>(() => shuffleSolvable(initialGridSize, initialGridSize === 3 ? 28 : 54));
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [won, setWon] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() => {
    try {
      const v = localStorage.getItem(`aptfleet_slide_best_${initialGridSize}`);
      return v ? Number(v) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (won || disabled) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [won, disabled]);

  const startNewGame = useCallback((size: 3 | 4) => {
    setGridSize(size);
    setBoard(shuffleSolvable(size, size === 3 ? 28 : 54));
    setMoves(0);
    setElapsedSec(0);
    setWon(false);
    try {
      const v = localStorage.getItem(`aptfleet_slide_best_${size}`);
      setBestMoves(v ? Number(v) : null);
    } catch {
      setBestMoves(null);
    }
  }, []);

  const handleTileClick = (idx: number) => {
    if (won || disabled) return;
    const emptyIdx = board.indexOf(0);
    const r1 = Math.floor(idx / gridSize);
    const c1 = idx % gridSize;
    const r2 = Math.floor(emptyIdx / gridSize);
    const c2 = emptyIdx % gridSize;
    const isAdjacent = Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
    if (!isAdjacent) return;

    const next = [...board];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    const nextMoves = moves + 1;
    setBoard(next);
    setMoves(nextMoves);

    if (isSolved(next)) {
      setWon(true);
      playRewardSound();
      if (bestMoves === null || nextMoves < bestMoves) {
        setBestMoves(nextMoves);
        try {
          localStorage.setItem(`aptfleet_slide_best_${gridSize}`, String(nextMoves));
        } catch {
          // ignore
        }
      }
      const par = gridSize === 3 ? 40 : 120;
      const efficiency = Math.max(45, Math.min(100, Math.round((par / Math.max(12, nextMoves)) * 85)));
      onFinish({
        outcome: 'won',
        score: efficiency,
        detail: `Solved ${gridSize}×${gridSize} matrix in ${nextMoves} moves (${elapsedSec}s)`,
      });
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-5">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => startNewGame(3)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              gridSize === 3
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-zinc-900/60 text-zinc-300 border-zinc-700 hover:bg-zinc-800'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" /> 3×3 Standard
          </button>
          <button
            type="button"
            onClick={() => startNewGame(4)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              gridSize === 4
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-zinc-900/60 text-zinc-300 border-zinc-700 hover:bg-zinc-800'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" /> 4×4 Pro (+Bonus)
          </button>
        </div>

        <button
          type="button"
          onClick={() => startNewGame(gridSize)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-bold border border-zinc-700 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Shuffle
        </button>
      </div>

      {/* Telemetry HUD */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3 flex items-center gap-2.5">
          <Move className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Moves</div>
            <div className="font-mono font-black text-lg text-white leading-tight">{moves}</div>
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3 flex items-center gap-2.5">
          <Timer className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Time</div>
            <div className="font-mono font-black text-lg text-white leading-tight">{formatTime(elapsedSec)}</div>
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3 flex items-center gap-2.5">
          <Trophy className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Best</div>
            <div className="font-mono font-black text-lg text-white leading-tight">{bestMoves ?? '—'}</div>
          </div>
        </div>
      </div>

      {/* Matrix Board */}
      <div className="mx-auto max-w-sm">
        <div
          className={`grid gap-2.5 p-3 rounded-3xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl ${
            gridSize === 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {board.map((val, idx) => {
            const isCorrectPos = val !== 0 && val === idx + 1;
            if (val === 0) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="aspect-square rounded-2xl bg-black/50 border border-dashed border-zinc-800"
                />
              );
            }
            return (
              <button
                key={`tile-${val}`}
                type="button"
                onClick={() => handleTileClick(idx)}
                disabled={won || disabled}
                className={`aspect-square rounded-2xl font-mono font-black text-2xl sm:text-3xl flex flex-col items-center justify-center transition-all duration-150 select-none cursor-pointer active:scale-95 border shadow-lg ${
                  isCorrectPos
                    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-400 text-white shadow-emerald-500/20'
                    : 'bg-gradient-to-br from-blue-600 to-indigo-700 border-blue-400/50 text-white hover:brightness-110 shadow-blue-500/20'
                }`}
              >
                <span>{val}</span>
                {isCorrectPos && (
                  <span className="text-[9px] font-sans font-bold uppercase tracking-widest opacity-80 mt-0.5">
                    OK
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {won && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-emerald-400 font-black text-base">
            <Sparkles className="w-5 h-5" /> Matrix Solved in {moves} Moves!
          </div>
          <p className="text-xs text-zinc-300">
            Finished in {formatTime(elapsedSec)}. Claiming your verified coin reward...
          </p>
        </div>
      )}

      <p className="text-center text-[11px] text-zinc-500">
        Tap any tile adjacent to the empty slot to slide it. Tiles turn green when locked in their correct position.
      </p>
    </div>
  );
};
