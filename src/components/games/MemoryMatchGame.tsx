import React, { useMemo, useState } from 'react';
import { RotateCcw, Sparkles, Timer, Layers } from 'lucide-react';
import type { GameMemoryPair } from '../../types';
import { playRewardSound } from '../../lib/audioFeedback';

interface MemoryMatchGameProps {
  pairs: GameMemoryPair[];
  onFinish: (result: { outcome: 'won'; score: number; detail: string }) => void;
  disabled?: boolean;
}

interface CardItem {
  uid: string;
  pairId: string;
  label: string;
  icon: string;
  fact?: string;
}

function buildDeck(pairs: GameMemoryPair[]): CardItem[] {
  const safePairs =
    pairs.length >= 2
      ? pairs.slice(0, 10)
      : [
          { id: 'd1', label: 'Solar Array', icon: '☀', fact: 'Clean solar offsets charging costs.' },
          { id: 'd2', label: 'Battery Pack', icon: '⚡', fact: 'High-density LFP & NMC cells.' },
          { id: 'd3', label: 'Fleet Yield', icon: '📈', fact: 'Compounded daily earnings.' },
          { id: 'd4', label: 'EV Aero', icon: '🏎', fact: 'Low drag extends highway range.' },
        ];
  const deck: CardItem[] = [];
  safePairs.forEach((p, idx) => {
    deck.push({ uid: `${p.id}-a-${idx}`, pairId: p.id, label: p.label, icon: p.icon, fact: p.fact });
    deck.push({ uid: `${p.id}-b-${idx}`, pairId: p.id, label: p.label, icon: p.icon, fact: p.fact });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const MemoryMatchGame: React.FC<MemoryMatchGameProps> = ({
  pairs,
  onFinish,
  disabled = false,
}) => {
  const [seed, setSeed] = useState(0);
  const deck = useMemo(() => buildDeck(pairs), [pairs, seed]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [lastFact, setLastFact] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const totalPairs = deck.length / 2;
  const won = matched.length === totalPairs && totalPairs > 0;

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLastFact(null);
    setLocked(false);
  };

  const handleCardClick = (card: CardItem) => {
    if (disabled || locked || won) return;
    if (flipped.includes(card.uid) || matched.includes(card.pairId)) return;

    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const first = deck.find((c) => c.uid === nextFlipped[0]);
      if (first && first.pairId === card.pairId) {
        const nextMatched = [...matched, card.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        if (card.fact) setLastFact(card.fact);
        if (nextMatched.length === totalPairs) {
          playRewardSound();
          const score = Math.max(50, Math.min(100, Math.round((totalPairs / Math.max(totalPairs, nextMoves)) * 120)));
          onFinish({
            outcome: 'won',
            score,
            detail: `Matched all ${totalPairs} pairs in ${nextMoves} flips`,
          });
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-white">
            <Layers className="w-3.5 h-3.5 text-emerald-400" /> {matched.length}/{totalPairs} Matched
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-white">
            <Timer className="w-3.5 h-3.5 text-blue-400" /> {moves} Flips
          </span>
        </div>
        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold border border-zinc-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {deck.map((card) => {
          const isRevealed = flipped.includes(card.uid) || matched.includes(card.pairId);
          const isMatched = matched.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(card)}
              className={`aspect-square rounded-2xl border p-2 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${
                isMatched
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : isRevealed
                  ? 'bg-blue-600/30 border-blue-400 text-white'
                  : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600 text-zinc-500'
              }`}
            >
              {isRevealed ? (
                <>
                  <span className="text-2xl mb-1">{card.icon}</span>
                  <span className="text-[11px] font-bold leading-tight">{card.label}</span>
                </>
              ) : (
                <span className="font-mono font-black text-xl opacity-50">?</span>
              )}
            </button>
          );
        })}
      </div>

      {lastFact && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-200">
          {lastFact}
        </div>
      )}

      {won && (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 text-center text-emerald-300 font-black text-sm flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4" /> All Pairs Matched in {moves} Flips!
        </div>
      )}
    </div>
  );
};
