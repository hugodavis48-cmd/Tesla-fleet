import React, { useEffect, useMemo, useState } from 'react';
import {
  Phone,
  Users,
  Scissors,
  Trophy,
  Timer,
  Flag,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import type { GameQuizQuestion } from '../../types';
import { playRewardSound } from '../../lib/audioFeedback';

interface EvMillionaireQuizProps {
  questions: GameQuizQuestion[];
  onFinish: (result: { outcome: 'won' | 'walkaway' | 'lost'; score: number; detail: string }) => void;
  disabled?: boolean;
}

const PRIZE_LADDER_15 = [
  100, 200, 300, 500, 1000,
  2000, 4000, 8000, 16000, 32000,
  64000, 125000, 250000, 500000, 1000000,
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const EvMillionaireQuiz: React.FC<EvMillionaireQuizProps> = ({
  questions,
  onFinish,
  disabled = false,
}) => {
  const activeQuestions = useMemo(() => questions.slice(0, 15), [questions]);
  const ladder = useMemo(() => {
    const n = activeQuestions.length;
    if (n === 15) return PRIZE_LADDER_15;
    return PRIZE_LADDER_15.slice(PRIZE_LADDER_15.length - Math.max(1, n));
  }, [activeQuestions.length]);

  const safeIndexes = useMemo(() => {
    const n = activeQuestions.length;
    if (n >= 12) return new Set([4, 9]);
    if (n >= 6) return new Set([Math.floor(n / 3)]);
    return new Set<number>();
  }, [activeQuestions.length]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [revealState, setRevealState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [timeLeft, setTimeLeft] = useState(30);
  const [finished, setFinished] = useState(false);

  // Lifelines
  const [used5050, setUsed5050] = useState(false);
  const [usedAudience, setUsedAudience] = useState(false);
  const [usedPhone, setUsedPhone] = useState(false);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [audiencePoll, setAudiencePoll] = useState<number[] | null>(null);
  const [phoneHint, setPhoneHint] = useState<string | null>(null);

  const currentQ = activeQuestions[currentIdx];

  useEffect(() => {
    if (finished || disabled || revealState !== 'idle' || !currentQ) return;
    if (timeLeft <= 0) {
      setRevealState('wrong');
      setFinished(true);
      const score = Math.round((currentIdx / Math.max(1, activeQuestions.length)) * 100);
      onFinish({
        outcome: 'lost',
        score,
        detail: `Time expired on Q${currentIdx + 1}`,
      });
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timeLeft, finished, disabled, revealState, currentQ, currentIdx, activeQuestions.length, onFinish]);

  if (!currentQ) {
    return (
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 text-center text-sm text-zinc-400">
        No quiz questions are configured for this game yet.
      </div>
    );
  }

  const trigger5050 = () => {
    if (used5050 || revealState !== 'idle' || finished) return;
    const wrong = [0, 1, 2, 3].filter((i) => i !== currentQ.correctIndex);
    const shuffled = wrong.sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedOpts(shuffled);
    setUsed5050(true);
  };

  const triggerAudience = () => {
    if (usedAudience || revealState !== 'idle' || finished) return;
    const pcts = [0, 0, 0, 0];
    const correctBoost = currentQ.difficulty === 'easy' ? 68 : currentQ.difficulty === 'medium' ? 54 : 44;
    let remaining = 100 - correctBoost;
    pcts[currentQ.correctIndex] = correctBoost;
    const others = [0, 1, 2, 3].filter((i) => i !== currentQ.correctIndex && !eliminatedOpts.includes(i));
    others.forEach((optIdx, i) => {
      if (i === others.length - 1) {
        pcts[optIdx] = remaining;
      } else {
        const slice = Math.floor(Math.random() * remaining * 0.6);
        pcts[optIdx] = slice;
        remaining -= slice;
      }
    });
    setAudiencePoll(pcts);
    setUsedAudience(true);
  };

  const triggerPhone = () => {
    if (usedPhone || revealState !== 'idle' || finished) return;
    setPhoneHint(
      currentQ.hint || `I'm fairly confident the answer leans toward option ${OPTION_LETTERS[currentQ.correctIndex]}.`
    );
    setUsedPhone(true);
  };

  const handleWalkAway = () => {
    if (finished || revealState !== 'idle' || disabled) return;
    setFinished(true);
    const pct = Math.round((currentIdx / Math.max(1, activeQuestions.length)) * 100);
    const prize = currentIdx > 0 ? ladder[currentIdx - 1] : 0;
    onFinish({
      outcome: 'walkaway',
      score: Math.max(15, pct),
      detail: `Walked away after Q${currentIdx} with virtual $${prize.toLocaleString()}`,
    });
  };

  const handleSelectOption = (idx: number) => {
    if (finished || revealState !== 'idle' || disabled || eliminatedOpts.includes(idx)) return;
    setSelectedIdx(idx);
    const isCorrect = idx === currentQ.correctIndex;
    setRevealState(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      playRewardSound();
      if (currentIdx + 1 >= activeQuestions.length) {
        setFinished(true);
        onFinish({
          outcome: 'won',
          score: 100,
          detail: `Conquered all ${activeQuestions.length} tiers — Virtual $1,000,000 Winner!`,
        });
      } else {
        setTimeout(() => {
          setCurrentIdx((i) => i + 1);
          setSelectedIdx(null);
          setRevealState('idle');
          setTimeLeft(30);
          setEliminatedOpts([]);
          setAudiencePoll(null);
          setPhoneHint(null);
        }, 1250);
      }
    } else {
      setFinished(true);
      const safeCount = Array.from(safeIndexes).filter((s) => s < currentIdx).length;
      const score = Math.max(10, Math.round(((currentIdx + safeCount) / Math.max(1, activeQuestions.length)) * 75));
      onFinish({
        outcome: 'lost',
        score,
        detail: `Missed Q${currentIdx + 1}. Safe tier locked.`,
      });
    }
  };

  const currentPrize = ladder[currentIdx] || 100;
  const securedPrize = currentIdx > 0 ? ladder[currentIdx - 1] : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Main Quiz Stage */}
      <div className="lg:col-span-8 space-y-4">
        {/* Top HUD */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3.5">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-black">
              Q{currentIdx + 1} / {activeQuestions.length}
            </span>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Playing For</div>
              <div className="font-mono font-black text-amber-400 text-sm">${currentPrize.toLocaleString()}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono font-black text-xs border ${
                timeLeft <= 8
                  ? 'bg-red-500/20 border-red-500/40 text-red-400 animate-pulse'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-200'
              }`}
            >
              <Timer className="w-3.5 h-3.5" /> {timeLeft}s
            </span>
            {currentIdx > 0 && !finished && revealState === 'idle' && (
              <button
                type="button"
                onClick={handleWalkAway}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold border border-zinc-700 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" /> Walk Away (${securedPrize.toLocaleString()})
              </button>
            )}
          </div>
        </div>

        {/* Lifelines */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={trigger5050}
            disabled={used5050 || finished || revealState !== 'idle'}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-indigo-600/20 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/30"
          >
            <Scissors className="w-3.5 h-3.5" /> 50:50
          </button>
          <button
            type="button"
            onClick={triggerAudience}
            disabled={usedAudience || finished || revealState !== 'idle'}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-cyan-600/20 border-cyan-500/40 text-cyan-300 hover:bg-cyan-600/30"
          >
            <Users className="w-3.5 h-3.5" /> Audience
          </button>
          <button
            type="button"
            onClick={triggerPhone}
            disabled={usedPhone || finished || revealState !== 'idle'}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-amber-600/20 border-amber-500/40 text-amber-300 hover:bg-amber-600/30"
          >
            <Phone className="w-3.5 h-3.5" /> Phone Friend
          </button>
        </div>

        {/* Lifeline Visuals */}
        {audiencePoll && (
          <div className="rounded-2xl bg-cyan-950/30 border border-cyan-500/30 p-3.5 space-y-2">
            <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">Live Audience Poll</div>
            <div className="grid grid-cols-4 gap-2">
              {audiencePoll.map((pct, i) => (
                <div key={i} className="space-y-1 text-center">
                  <div className="h-16 bg-zinc-900 rounded-lg flex items-end overflow-hidden border border-zinc-800">
                    <div
                      className="w-full bg-gradient-to-t from-cyan-600 to-cyan-400 transition-all duration-500"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[10px] font-mono font-bold text-zinc-200">
                    {OPTION_LETTERS[i]}: {pct}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {phoneHint && (
          <div className="rounded-2xl bg-amber-950/30 border border-amber-500/30 p-3.5 text-xs text-amber-200">
            <span className="font-bold text-amber-400">Advisor Tip: </span>
            {phoneHint}
          </div>
        )}

        {/* Question Card */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/70 to-zinc-950 border border-indigo-500/30 p-5 sm:p-6 shadow-xl space-y-2">
          <span className="inline-block text-[10px] uppercase tracking-widest font-bold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-full">
            {currentQ.category} · {currentQ.difficulty}
          </span>
          <h3 className="font-heading font-bold text-base sm:text-xl text-white leading-snug">
            {currentQ.question}
          </h3>
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentQ.options.map((opt, idx) => {
            const isEliminated = eliminatedOpts.includes(idx);
            const isSelected = selectedIdx === idx;
            const isCorrect = idx === currentQ.correctIndex;
            let btnClass =
              'bg-zinc-900/90 border-zinc-700 hover:border-amber-400 hover:bg-zinc-800 text-zinc-100';
            if (revealState !== 'idle') {
              if (isCorrect) {
                btnClass = 'bg-emerald-600/30 border-emerald-400 text-emerald-100';
              } else if (isSelected && !isCorrect) {
                btnClass = 'bg-red-600/30 border-red-400 text-red-100';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={isEliminated || finished || revealState !== 'idle' || disabled}
                onClick={() => handleSelectOption(idx)}
                className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition cursor-pointer disabled:cursor-not-allowed ${
                  isEliminated ? 'opacity-20 line-through' : ''
                } ${btnClass}`}
              >
                <span className="w-7 h-7 rounded-lg bg-black/40 border border-white/15 flex items-center justify-center font-mono font-black text-xs text-amber-400 shrink-0">
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-xs sm:text-sm font-semibold leading-snug flex-1">{opt}</span>
                {revealState !== 'idle' && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {revealState === 'wrong' && isSelected && !isCorrect && (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {revealState !== 'idle' && currentQ.explanation && (
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5 text-xs text-zinc-300">
            <span className="font-bold text-white">Insight: </span>
            {currentQ.explanation}
          </div>
        )}

        {finished && (
          <div
            className={`rounded-2xl border p-4 text-center space-y-1 ${
              revealState === 'correct'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
            }`}
          >
            <div className="font-black text-base flex items-center justify-center gap-2">
              {revealState === 'correct' ? <Sparkles className="w-5 h-5" /> : <Trophy className="w-5 h-5" />}
              {revealState === 'correct'
                ? 'GRAND MILLIONAIRE! All tiers cleared!'
                : `Game Over — Recording your tier reward!`}
            </div>
            <p className="text-xs text-zinc-300">
              Note: Dollar ladder values are virtual quiz score tiers; verified Aptfleet Coins are credited upon completion.
            </p>
          </div>
        )}
      </div>

      {/* Prize Ladder Sidebar */}
      <div className="lg:col-span-4 rounded-2xl bg-zinc-950 border border-zinc-800 p-3.5 space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 pb-2 border-b border-zinc-800 flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-amber-400" /> Virtual Prize Ladder
        </div>
        <div className="space-y-1 max-h-[420px] overflow-y-auto pt-1">
          {[...ladder].reverse().map((amount, revIdx) => {
            const idx = ladder.length - 1 - revIdx;
            const isCurrent = idx === currentIdx && !finished;
            const isPassed = idx < currentIdx || (finished && revealState === 'correct');
            const isSafe = safeIndexes.has(idx);
            return (
              <div
                key={idx}
                className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-mono ${
                  isCurrent
                    ? 'bg-amber-500 text-black font-black'
                    : isPassed
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : isSafe
                    ? 'bg-zinc-900 text-white font-bold border border-zinc-700'
                    : 'text-zinc-500'
                }`}
              >
                <span>{idx + 1}</span>
                <span>
                  ${amount.toLocaleString()} {isSafe ? '★' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
