import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Activity, Sparkles, TrendingUp, TrendingDown, ArrowRight, Radio } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface HeroLiveTelemetryStripProps {
  onNavigate: (tab: string) => void;
}

type TickDirection = 'up' | 'down' | 'neutral';

/**
 * Splits a formatted currency string (e.g. "$185.72") into individual characters
 * and animates only the digits that change via a directional odometer roll.
 */
const OdometerPrice: React.FC<{
  value: number;
  direction: TickDirection;
  colorClass: string;
}> = ({ value, direction, colorClass }) => {
  const shouldReduceMotion = useReducedMotion();
  const formatted = `$${value.toFixed(2)}`;
  const chars = formatted.split('');
  const yOffset = direction === 'down' ? -14 : 14;

  return (
    <span
      className={`inline-flex items-center font-mono font-extrabold tabular-nums tracking-tight ${colorClass}`}
      aria-label={formatted}
    >
      {chars.map((char, idx) => {
        const isNumeric = /[0-9]/.test(char);
        const slotKey = `${idx}-${char}`;
        if (!isNumeric || shouldReduceMotion) {
          return (
            <span key={idx} className="inline-block">
              {char}
            </span>
          );
        }
        return (
          <span
            key={idx}
            className="relative inline-flex h-[1.25em] overflow-hidden items-center justify-center"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={slotKey}
                initial={{ y: yOffset, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -yOffset, opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block leading-none"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
};

/**
 * Compact live SVG sparkline generated directly from quote history points
 * with a glowing animated terminal node.
 */
const LiveMiniSparkline: React.FC<{
  points: { time: string; price: number }[];
  strokeColor: string;
  dotColor: string;
}> = ({ points, strokeColor, dotColor }) => {
  const shouldReduceMotion = useReducedMotion();

  const { pathD, lastX, lastY } = useMemo(() => {
    const sample = points.length >= 2 ? points.slice(-12) : [{ time: '0', price: 100 }, { time: '1', price: 101 }];
    const prices = sample.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const width = 40;
    const height = 14;
    const padY = 2;

    const coords = sample.map((p, i) => {
      const x = (i / Math.max(1, sample.length - 1)) * width;
      const y = height - padY - ((p.price - min) / range) * (height - padY * 2);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const d = coords.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`).join(' ');
    const last = coords[coords.length - 1] || { x: width, y: height / 2 };
    return { pathD: d, lastX: last.x, lastY: last.y };
  }, [points]);

  return (
    <svg
      width="42"
      height="16"
      viewBox="-1 -1 42 16"
      className="hidden sm:inline-block shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <motion.path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldReduceMotion ? false : { pathLength: 0.25, opacity: 0.5 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />
      <circle cx={lastX} cy={lastY} r="2.2" fill={dotColor} />
      {!shouldReduceMotion && (
        <motion.circle
          cx={lastX}
          cy={lastY}
          r="2.2"
          fill={dotColor}
          initial={{ scale: 1, opacity: 0.75 }}
          animate={{ scale: 2.5, opacity: 0 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: `${lastX}px ${lastY}px` }}
        />
      )}
    </svg>
  );
};

interface StockPillProps {
  label: string;
  price: number;
  changePct: number;
  history: { time: string; price: number }[];
  actionHint: string;
  accent: 'amber' | 'emerald';
  sheenClass: string;
  delay?: number;
  onClick: () => void;
}

const LiveAnimatedStockChip: React.FC<StockPillProps> = ({
  label,
  price,
  changePct,
  history,
  actionHint,
  accent,
  sheenClass,
  delay = 0,
  onClick,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const { isLight, isBlue } = useTheme();
  const prevPriceRef = useRef<number>(price);
  const [tickDir, setTickDir] = useState<TickDirection>('neutral');
  const [flashKey, setFlashKey] = useState<number>(0);

  useEffect(() => {
    const prev = prevPriceRef.current;
    if (price !== prev) {
      setTickDir(price > prev ? 'up' : 'down');
      setFlashKey((k) => k + 1);
      prevPriceRef.current = price;
      const timer = window.setTimeout(() => {
        setTickDir('neutral');
      }, 1200);
      return () => window.clearTimeout(timer);
    }
  }, [price]);

  const isPositive = changePct >= 0;
  const formattedPct = `${isPositive ? '+' : ''}${changePct.toFixed(2)}%`;

  const containerClasses =
    accent === 'amber'
      ? isLight
        ? isBlue
          ? 'bg-amber-50/95 border-amber-400/70 hover:border-amber-500 text-amber-900 shadow-sm shadow-amber-900/10'
          : 'bg-amber-50/95 border-amber-400/70 hover:border-amber-500 text-amber-900 shadow-sm shadow-amber-900/10'
        : 'bg-amber-500/15 border-amber-500/45 hover:border-amber-400 text-amber-200 shadow-lg shadow-amber-950/25'
      : isLight
        ? isBlue
          ? 'bg-blue-50/95 border-blue-400/60 hover:border-blue-500 text-blue-950 shadow-sm shadow-blue-900/10'
          : 'bg-emerald-50/95 border-emerald-400/70 hover:border-emerald-500 text-emerald-950 shadow-sm shadow-emerald-900/10'
        : 'bg-emerald-950/45 border-emerald-500/35 hover:border-emerald-400/70 text-emerald-200 shadow-lg shadow-emerald-950/25';

  const priceColorClass =
    tickDir === 'up'
      ? isLight
        ? 'text-emerald-700'
        : 'text-emerald-300'
      : tickDir === 'down'
        ? isLight
          ? 'text-red-600'
          : 'text-rose-400'
        : accent === 'amber'
          ? isLight
            ? 'text-amber-700'
            : 'text-amber-300'
          : isLight
            ? isBlue
              ? 'text-blue-700'
              : 'text-emerald-700'
            : 'text-emerald-300';

  const sparkStroke =
    accent === 'amber'
      ? isLight
        ? '#d97706'
        : '#fbbf24'
      : isBlue
        ? '#2563eb'
        : isLight
          ? '#059669'
          : '#34d399';

  const labelGradientClass = isLight
    ? isBlue
      ? 'bg-gradient-to-r from-slate-900 via-blue-700 to-slate-900'
      : accent === 'amber'
        ? 'bg-gradient-to-r from-slate-900 via-amber-700 to-slate-900'
        : 'bg-gradient-to-r from-slate-900 via-emerald-700 to-slate-900'
    : accent === 'amber'
      ? 'bg-gradient-to-r from-white via-amber-200 to-white'
      : 'bg-gradient-to-r from-white via-emerald-200 to-white';

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.025 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      className={`group relative overflow-hidden inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold transition-colors max-w-full cursor-pointer ${containerClasses}`}
    >
      {/* Periodic Diagonal Specular Sheen */}
      {!shouldReduceMotion && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 -left-10 w-16 bg-gradient-to-r from-transparent via-white/25 to-transparent ${sheenClass}`}
        />
      )}

      {/* Directional Tick Shockwave Flash */}
      <AnimatePresence>
        {!shouldReduceMotion && flashKey > 0 && tickDir !== 'neutral' && (
          <motion.span
            key={flashKey}
            aria-hidden="true"
            initial={{ opacity: 0.55, scale: 0.95 }}
            animate={{ opacity: 0, scale: 1.06 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className={`pointer-events-none absolute inset-0 rounded-full ${
              tickDir === 'up' ? 'bg-emerald-400/25' : 'bg-red-500/25'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Live Pulse Icon */}
      <span className="relative flex items-center justify-center shrink-0">
        <Activity
          className={`w-3.5 h-3.5 ${
            accent === 'amber'
              ? isLight
                ? 'text-amber-600'
                : 'text-amber-400'
              : isBlue
                ? 'text-blue-600'
                : isLight
                  ? 'text-emerald-600'
                  : 'text-emerald-400'
          } ${shouldReduceMotion ? '' : 'animate-pulse'}`}
        />
      </span>

      {/* Shimmering Stock Label */}
      <span
        className={`relative z-10 font-mono font-extrabold tracking-tight bg-clip-text text-transparent apex-telemetry-shimmer ${labelGradientClass}`}
      >
        {label}
      </span>

      {/* Live Rolling Odometer Price */}
      <span className="relative z-10 flex items-center gap-1">
        <OdometerPrice value={price} direction={tickDir} colorClass={priceColorClass} />
      </span>

      {/* Live Sparkline */}
      <LiveMiniSparkline points={history} strokeColor={sparkStroke} dotColor={sparkStroke} />

      {/* Animated Percentage Change Pill */}
      <motion.span
        key={formattedPct}
        initial={shouldReduceMotion ? false : { scale: 0.88, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 inline-flex items-center gap-0.5 text-[10px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-full ${
          isPositive
            ? isLight
              ? 'bg-emerald-600/15 text-emerald-700'
              : 'bg-emerald-500/20 text-emerald-300'
            : isLight
              ? 'bg-red-600/15 text-red-700'
              : 'bg-red-500/20 text-red-300'
        }`}
      >
        {isPositive ? (
          <TrendingUp className="w-2.5 h-2.5 shrink-0" />
        ) : (
          <TrendingDown className="w-2.5 h-2.5 shrink-0" />
        )}
        <span>{formattedPct}</span>
      </motion.span>

      {/* Action Hint */}
      <span
        className={`relative z-10 text-[10px] hidden sm:inline-flex items-center gap-0.5 transition-transform duration-200 group-hover:translate-x-0.5 ${
          accent === 'amber'
            ? isLight
              ? 'text-amber-700/80'
              : 'text-amber-200/85'
            : isLight
              ? 'text-slate-600'
              : 'text-zinc-300/85'
        }`}
      >
        <span>{actionHint}</span>
        <ArrowRight className="w-2.5 h-2.5" />
      </span>
    </motion.button>
  );
};

export const HeroLiveTelemetryStrip: React.FC<HeroLiveTelemetryStripProps> = ({ onNavigate }) => {
  const { tslaQuote, aptfQuote, openStockTradeModal, featureToggles, siteSettings } = useApp();
  const { t } = useLanguage();
  const { isLight, isBlue } = useTheme();
  const shouldReduceMotion = useReducedMotion();

  // Split heroBadge cleanly around bullet separator if present so both sides animate smoothly
  const rawHeroBadge = siteSettings.heroBadge || t('hero.badge', 'APEX TESLA ECOSYSTEM 2026');
  const [badgePrimary, badgeSecondary] = useMemo(() => {
    const parts = rawHeroBadge.split('•').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return [parts[0], parts.slice(1).join(' • ')];
    }
    return [rawHeroBadge, t('hero.subBadge', 'Mobile Ranger & Center Bays Active')];
  }, [rawHeroBadge, t]);

  // Subtle status highlight cycle on the secondary telemetry readout
  const [bayPulseIdx, setBayPulseIdx] = useState(0);
  useEffect(() => {
    if (shouldReduceMotion) return;
    const interval = window.setInterval(() => {
      setBayPulseIdx((p) => (p + 1) % 2);
    }, 3600);
    return () => window.clearInterval(interval);
  }, [shouldReduceMotion]);

  const aptfPct = aptfQuote.change24h ?? aptfQuote.changePercent ?? 0;
  const tslaPct = tslaQuote.change24h ?? tslaQuote.changePercent ?? 0;
  const jackpotFormatted = `$${siteSettings.maxScratchPrizeUsd.toLocaleString()}`;

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-6">
      {/* 1. APEX TESLA ECOSYSTEM 2026 • Mobile Ranger & Center Bays Active */}
      <motion.button
        type="button"
        onClick={() => onNavigate('services')}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.018 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
        className={`group relative overflow-hidden inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold shadow-lg max-w-full cursor-pointer transition-colors ${
          isLight
            ? isBlue
              ? 'bg-white/95 border-blue-300 hover:border-blue-500 text-slate-800 shadow-blue-900/10'
              : 'bg-white/95 border-red-300 hover:border-red-500 text-slate-800 shadow-red-900/10'
            : 'bg-zinc-900/95 border-red-500/35 hover:border-red-400/70 text-zinc-200 shadow-red-950/25'
        }`}
      >
        {/* Rotating Orbital Border Highlight */}
        {!shouldReduceMotion && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-[1px] rounded-full opacity-25 group-hover:opacity-60 transition-opacity`}
          />
        )}

        {/* Sweeping Glass Glint */}
        {!shouldReduceMotion && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-10 w-20 bg-gradient-to-r from-transparent via-white/25 to-transparent apex-card-sheen"
          />
        )}

        {/* Live Telemetry Ping Beacon */}
        <span className="relative flex h-2.5 w-2.5 items-center justify-center shrink-0">
          {!shouldReduceMotion && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isBlue ? 'bg-blue-500' : 'bg-red-400'
              }`}
            />
          )}
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              isBlue ? 'bg-blue-600' : 'bg-red-500'
            }`}
          />
        </span>

        {/* Primary Shimmering Brand Telemetry */}
        <span className="relative z-10 flex items-center gap-1.5 min-w-0 truncate font-mono uppercase tracking-wide">
          <span
            className={`font-extrabold bg-clip-text text-transparent apex-telemetry-shimmer shrink-0 ${
              isLight
                ? isBlue
                  ? 'bg-gradient-to-r from-slate-900 via-blue-600 to-slate-900'
                  : 'bg-gradient-to-r from-slate-900 via-red-600 to-slate-900'
                : 'bg-gradient-to-r from-white via-red-300 to-white'
            }`}
          >
            {badgePrimary}
          </span>

          {badgeSecondary && (
            <>
              <span
                aria-hidden="true"
                className={isLight ? 'text-slate-400' : 'text-zinc-500'}
              >
                •
              </span>
              <span className="relative inline-flex items-center gap-1 truncate">
                <Radio
                  className={`w-3 h-3 shrink-0 hidden sm:inline ${
                    isBlue
                      ? 'text-blue-600'
                      : isLight
                        ? 'text-emerald-600'
                        : 'text-emerald-400'
                  } ${!shouldReduceMotion && bayPulseIdx === 1 ? 'scale-110 transition-transform' : 'transition-transform'}`}
                />
                <motion.span
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          opacity: bayPulseIdx === 0 ? [0.82, 1, 0.88] : [0.88, 1, 0.85],
                        }
                  }
                  transition={{ duration: 1.8, ease: 'easeInOut' }}
                  className={`normal-case font-sans font-semibold truncate ${
                    isLight ? 'text-slate-700' : 'text-zinc-200'
                  }`}
                >
                  {badgeSecondary}
                </motion.span>
              </span>
            </>
          )}
        </span>
      </motion.button>

      {/* 2 & 3. OFFICIAL: APTF & NASDAQ: TSLA Live Rolling Stock Displays */}
      {featureToggles.teslaStocksEnabled && (
        <>
          <LiveAnimatedStockChip
            label="OFFICIAL: APTF"
            price={aptfQuote.price}
            changePct={aptfPct}
            history={aptfQuote.history || []}
            actionHint="Buy / Sell"
            accent="amber"
            sheenClass="apex-card-sheen-delayed-1"
            delay={0.07}
            onClick={() => openStockTradeModal('APTF', 'spot')}
          />

          <LiveAnimatedStockChip
            label="NASDAQ: TSLA"
            price={tslaQuote.price}
            changePct={tslaPct}
            history={tslaQuote.history || []}
            actionHint="Spot & Fast ROI $500+"
            accent="emerald"
            sheenClass="apex-card-sheen-delayed-2"
            delay={0.14}
            onClick={() => onNavigate('stocks')}
          />
        </>
      )}

      {/* 4. Spin & Win $80,000 Scratch Jackpots Open */}
      <motion.button
        type="button"
        onClick={() => onNavigate('promotions')}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.21, ease: [0.16, 1, 0.3, 1] }}
        whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.025 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
        className={`group relative overflow-hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold max-w-full cursor-pointer transition-colors ${
          isLight
            ? 'bg-amber-50/95 border-amber-400/75 hover:border-amber-500 text-amber-900 shadow-sm shadow-amber-900/10'
            : 'bg-yellow-500/12 border-yellow-500/40 hover:border-yellow-400/80 text-yellow-200 shadow-lg shadow-yellow-950/20'
        }`}
      >
        {/* Sweeping Golden Specular Glint */}
        {!shouldReduceMotion && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-10 w-16 bg-gradient-to-r from-transparent via-yellow-200/35 to-transparent apex-card-sheen-delayed-3"
          />
        )}

        {/* Twinkling Rotating Sparkle */}
        <motion.span
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  rotate: [0, 360],
                  scale: [1, 1.15, 1],
                }
          }
          transition={{
            rotate: { duration: 7, repeat: Infinity, ease: 'linear' },
            scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="relative z-10 inline-flex shrink-0"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isLight ? 'text-amber-600' : 'text-yellow-400'}`} />
        </motion.span>

        <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
          <span
            className={`font-bold bg-clip-text text-transparent apex-jackpot-shimmer ${
              isLight
                ? 'bg-gradient-to-r from-amber-800 via-amber-600 to-amber-800'
                : 'bg-gradient-to-r from-yellow-200 via-amber-100 to-yellow-300'
            }`}
          >
            Spin &amp; Win
          </span>

          <motion.span
            key={jackpotFormatted}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    scale: [1, 1.06, 1],
                  }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className={`font-mono font-black tabular-nums px-1.5 py-0.5 rounded-full text-[11px] ${
              isLight
                ? 'bg-amber-600/15 text-amber-800'
                : 'bg-yellow-400/20 text-yellow-200'
            }`}
          >
            {jackpotFormatted}
          </motion.span>

          <span
            className={`truncate font-semibold bg-clip-text text-transparent apex-jackpot-shimmer ${
              isLight
                ? 'bg-gradient-to-r from-amber-900 via-yellow-700 to-amber-900'
                : 'bg-gradient-to-r from-yellow-200 via-white to-amber-300'
            }`}
          >
            Scratch Jackpots Open
          </span>
        </span>
      </motion.button>
    </div>
  );
};
