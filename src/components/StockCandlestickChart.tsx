import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { CandlestickPoint, StockCandleTimeframe, TeslaStockQuote } from '../types';

interface StockCandlestickChartProps {
  symbol: 'APTF' | 'TSLA';
  quote: TeslaStockQuote;
  timeframe?: StockCandleTimeframe;
  onTimeframeChange?: (tf: StockCandleTimeframe) => void;
  onSymbolChange?: (sym: 'APTF' | 'TSLA') => void;
  compact?: boolean;
  height?: number;
}

const TIMEFRAMES: { id: StockCandleTimeframe; label: string }[] = [
  { id: '5m', label: '5m' },
  { id: '30m', label: '30m' },
  { id: '1h', label: '1h' },
  { id: '6h', label: '6h' },
  { id: '24h', label: '24h' },
];

function buildFallbackCandles(symbol: 'APTF' | 'TSLA', tf: StockCandleTimeframe, livePrice: number): CandlestickPoint[] {
  const count = 36;
  const now = Date.now();
  const tfMsMap: Record<StockCandleTimeframe, number> = {
    '5m': 5 * 60_000,
    '30m': 30 * 60_000,
    '1h': 60 * 60_000,
    '6h': 6 * 60 * 60_000,
    '24h': 24 * 60 * 60_000,
  };
  const stepMs = tfMsMap[tf];
  const volScale = tf === '5m' ? 0.0045 : tf === '30m' ? 0.0085 : tf === '1h' ? 0.012 : tf === '6h' ? 0.02 : 0.032;
  const candles: CandlestickPoint[] = [];
  let cursor = Math.max(20, livePrice * (1 - volScale * 1.4));

  for (let i = 0; i < count; i++) {
    const ts = now - (count - 1 - i) * stepMs;
    const isLast = i === count - 1;
    const bias = symbol === 'APTF' ? 0.0014 : 0.0005;
    const seed = Math.sin(i * 1.37 + (symbol === 'APTF' ? 2.1 : 4.7)) * 0.5 + Math.cos(i * 0.81) * 0.5;
    const open = Number(cursor.toFixed(2));
    const close = isLast
      ? Number(livePrice.toFixed(2))
      : Number(Math.max(10, open * (1 + bias + seed * volScale)).toFixed(2));
    const high = Number((Math.max(open, close) * (1 + Math.abs(seed) * volScale * 0.6 + 0.0015)).toFixed(2));
    const low = Number(Math.max(5, Math.min(open, close) * (1 - Math.abs(seed) * volScale * 0.55 - 0.0015)).toFixed(2));
    const d = new Date(ts);
    const label =
      tf === '24h'
        ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    candles.push({
      time: label,
      timestamp: ts,
      open,
      high,
      low,
      close,
      volume: Math.round((symbol === 'APTF' ? 42000 : 880000) * (0.75 + Math.abs(seed) * 0.9)),
      isBullish: close >= open,
    });
    cursor = close;
  }
  return candles;
}

export const StockCandlestickChart: React.FC<StockCandlestickChartProps> = ({
  symbol,
  quote,
  timeframe: controlledTf,
  onTimeframeChange,
  onSymbolChange,
  compact = false,
  height = 310,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const prefersReducedMotion = useReducedMotion();

  const [internalTf, setInternalTf] = useState<StockCandleTimeframe>(controlledTf || '30m');
  const activeTf = controlledTf || internalTf;
  const setActiveTf = (tf: StockCandleTimeframe) => {
    setInternalTf(tf);
    onTimeframeChange?.(tf);
  };

  const [candles, setCandles] = useState<CandlestickPoint[]>(() =>
    buildFallbackCandles(symbol, activeTf, Number(quote.price) || 184.6)
  );
  const [autoTick, setAutoTick] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const tickCountRef = useRef(0);

  const loadCandles = async (sym: 'APTF' | 'TSLA', tf: StockCandleTimeframe) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/stocks/candles?symbol=${sym}&tf=${tf}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.candles) && data.candles.length > 0) {
          setCandles(data.candles);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // fall back to local generation
    }
    setCandles(buildFallbackCandles(sym, tf, Number(quote.price) || (sym === 'APTF' ? 184.6 : 322.4)));
    setIsLoading(false);
  };

  useEffect(() => {
    void loadCandles(symbol, activeTf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, activeTf]);

  // Keep latest candle aligned when global live quote ticks
  useEffect(() => {
    const livePrice = Number(quote.price);
    if (!Number.isFinite(livePrice) || livePrice <= 0) return;
    setCandles((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      const last = { ...copy[copy.length - 1] };
      last.close = Number(livePrice.toFixed(2));
      last.high = Number(Math.max(last.high, last.close).toFixed(2));
      last.low = Number(Math.min(last.low, last.close).toFixed(2));
      last.isBullish = last.close >= last.open;
      copy[copy.length - 1] = last;
      return copy;
    });
  }, [quote.price]);

  // Continuous live auto-movement (higher or lower micro-ticks on active timeframe)
  useEffect(() => {
    if (!autoTick) return;
    const volatilityMap: Record<StockCandleTimeframe, number> = {
      '5m': 0.0038,
      '30m': 0.0052,
      '1h': 0.0068,
      '6h': 0.0085,
      '24h': 0.011,
    };
    const interval = window.setInterval(() => {
      tickCountRef.current += 1;
      setCandles((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const last = copy[copy.length - 1];
        const driftBias = symbol === 'APTF' ? 0.00055 : 0.0002;
        const wave = (Math.random() - 0.46) * volatilityMap[activeTf];
        const nextClose = Number(Math.max(12, last.close * (1 + driftBias + wave)).toFixed(2));

        // Roll forward to a new bar every 6 ticks for realistic active charting
        if (tickCountRef.current % 6 === 0) {
          const d = new Date();
          const newTime =
            activeTf === '24h'
              ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
              : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).slice(0, 5);
          const open = last.close;
          const nextCandle: CandlestickPoint = {
            time: newTime,
            timestamp: Date.now(),
            open,
            high: Number(Math.max(open, nextClose).toFixed(2)),
            low: Number(Math.min(open, nextClose).toFixed(2)),
            close: nextClose,
            volume: Math.max(8000, Math.round(last.volume * (0.72 + Math.random() * 0.62))),
            isBullish: nextClose >= open,
          };
          return [...copy.slice(1), nextCandle];
        }

        const updated: CandlestickPoint = {
          ...last,
          close: nextClose,
          high: Number(Math.max(last.high, nextClose).toFixed(2)),
          low: Number(Math.min(last.low, nextClose).toFixed(2)),
          volume: last.volume + Math.round(Math.random() * 2400),
          isBullish: nextClose >= last.open,
        };
        copy[copy.length - 1] = updated;
        return copy;
      });
    }, 2200);
    return () => window.clearInterval(interval);
  }, [autoTick, activeTf, symbol]);

  const metrics = useMemo(() => {
    if (candles.length === 0) {
      return { minLow: 100, maxHigh: 200, maxVol: 1000, span: 100 };
    }
    const lows = candles.map((c) => c.low);
    const highs = candles.map((c) => c.high);
    const vols = candles.map((c) => c.volume);
    const rawMin = Math.min(...lows);
    const rawMax = Math.max(...highs);
    const pad = Math.max(0.5, (rawMax - rawMin) * 0.12);
    const minLow = rawMin - pad;
    const maxHigh = rawMax + pad;
    return {
      minLow,
      maxHigh,
      maxVol: Math.max(1, ...vols),
      span: Math.max(0.01, maxHigh - minLow),
    };
  }, [candles]);

  const activeCandle = hoveredIdx !== null && candles[hoveredIdx] ? candles[hoveredIdx] : candles[candles.length - 1];
  const latestCandle = candles[candles.length - 1];
  const firstCandle = candles[0];
  const periodChangeUsd = latestCandle && firstCandle ? Number((latestCandle.close - firstCandle.open).toFixed(2)) : 0;
  const periodChangePct =
    firstCandle && firstCandle.open > 0 ? Number(((periodChangeUsd / firstCandle.open) * 100).toFixed(2)) : 0;
  const isBullOverall = periodChangeUsd >= 0;

  const svgWidth = 760;
  const svgHeight = compact ? 220 : height;
  const chartTop = 14;
  const chartBottom = svgHeight - 44;
  const priceHeight = Math.max(90, chartBottom - chartTop);
  const volumeHeight = 28;
  const leftPad = 10;
  const rightPad = 62;
  const plotWidth = svgWidth - leftPad - rightPad;

  const yForPrice = (p: number) => chartTop + ((metrics.maxHigh - p) / metrics.span) * priceHeight;

  const handleMouseMoveCard = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || compact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-py * 3.2).toFixed(2)), ry: Number((px * 3.8).toFixed(2)) });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <motion.div
      onMouseMove={handleMouseMoveCard}
      onMouseLeave={() => {
        resetTilt();
        setHoveredIdx(null);
      }}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              rotateX: tilt.rx,
              rotateY: tilt.ry,
            }
      }
      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
      style={prefersReducedMotion ? undefined : { transformPerspective: 1100 }}
      className={`relative rounded-2xl border p-4 sm:p-5 transition-colors overflow-hidden ${
        isLight
          ? 'bg-white border-slate-200 shadow-lg'
          : 'bg-slate-900/90 border-slate-800 shadow-2xl'
      }`}
    >
      {/* Ambient 3D gradient highlight */}
      <div
        className={`pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full blur-3xl opacity-20 ${
          symbol === 'APTF' ? 'bg-amber-400' : 'bg-cyan-500'
        }`}
      />

      {/* Top Toolbar: Symbol + Timeframes + Live Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {onSymbolChange ? (
            <div
              className={`inline-flex rounded-xl p-1 border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950 border-slate-800'
              }`}
            >
              {(['APTF', 'TSLA'] as const).map((sym) => {
                const active = symbol === sym;
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => onSymbolChange(sym)}
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                      active
                        ? sym === 'APTF'
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow'
                          : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                        : isLight
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sym === 'APTF' && <Sparkles className="w-3 h-3" />}
                    <span>${sym}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <BarChart3 className={`w-4 h-4 ${symbol === 'APTF' ? 'text-amber-400' : 'text-cyan-400'}`} />
              <span className={`text-sm font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {symbol === 'APTF' ? 'APTF Official App Stock' : 'NASDAQ: TSLA'}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className={`text-lg sm:text-xl font-black font-mono ${isLight ? 'text-slate-900' : 'text-white'}`}>
              ${(activeCandle?.close ?? quote.price).toFixed(2)}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold ${
                isBullOverall
                  ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
              }`}
            >
              {isBullOverall ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {periodChangeUsd >= 0 ? '+' : ''}
              {periodChangeUsd.toFixed(2)} ({periodChangePct >= 0 ? '+' : ''}
              {periodChangePct.toFixed(2)}%)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TIMEFRAMES.map((tf) => {
            const active = activeTf === tf.id;
            return (
              <button
                key={tf.id}
                type="button"
                onClick={() => setActiveTf(tf.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  active
                    ? symbol === 'APTF'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-cyan-500 text-slate-950 shadow-sm'
                    : isLight
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tf.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAutoTick((v) => !v)}
            title={autoTick ? 'Pause live candlestick tick' : 'Resume live candlestick tick'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
              autoTick
                ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                : isLight
                ? 'bg-slate-100 text-slate-600 border-slate-200'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {autoTick ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoTick ? 'Live' : 'Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadCandles(symbol, activeTf)}
            disabled={isLoading}
            title="Reload OHLC candles"
            className={`p-1.5 rounded-lg border transition-colors ${
              isLight
                ? 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Live OHLCV HUD Bar */}
      {activeCandle && (
        <div
          className={`relative z-10 grid grid-cols-3 sm:grid-cols-6 gap-2 px-3 py-2 rounded-xl mb-3 text-[11px] font-mono border ${
            isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-950/75 border-slate-800 text-slate-300'
          }`}
        >
          <div>
            <span className="text-slate-400 mr-1">TIME:</span>
            <span className="font-bold">{activeCandle.time}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">O:</span>
            <span className="font-bold">${activeCandle.open.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">H:</span>
            <span className="font-bold text-emerald-500">${activeCandle.high.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">L:</span>
            <span className="font-bold text-rose-500">${activeCandle.low.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">C:</span>
            <span className={`font-bold ${activeCandle.isBullish ? 'text-emerald-500' : 'text-rose-500'}`}>
              ${activeCandle.close.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 mr-1">VOL:</span>
            <span className="font-bold">{activeCandle.volume.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* SVG Candlestick Canvas */}
      <div className="relative z-10 w-full select-none">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`${symbol} ${activeTf} candlestick chart`}
        >
          {/* Horizontal Price Grid Lines & Y-Axis Price Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const priceVal = metrics.maxHigh - ratio * metrics.span;
            const y = chartTop + ratio * priceHeight;
            return (
              <g key={ratio}>
                <line
                  x1={leftPad}
                  x2={svgWidth - rightPad}
                  y1={y}
                  y2={y}
                  stroke={isLight ? '#e2e8f0' : '#1e293b'}
                  strokeDasharray="3 4"
                  strokeWidth={1}
                />
                <text
                  x={svgWidth - rightPad + 6}
                  y={y + 3}
                  fontSize="10"
                  fontFamily="monospace"
                  fill={isLight ? '#64748b' : '#94a3b8'}
                >
                  ${priceVal.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Candlesticks + Volume Bars */}
          {candles.map((c, idx) => {
            const slotWidth = plotWidth / Math.max(1, candles.length);
            const cx = leftPad + idx * slotWidth + slotWidth / 2;
            const bodyWidth = Math.max(3.5, Math.min(13, slotWidth * 0.62));

            const yHigh = yForPrice(c.high);
            const yLow = yForPrice(c.low);
            const yOpen = yForPrice(c.open);
            const yClose = yForPrice(c.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

            const bullColor = '#10b981';
            const bearColor = '#f43f5e';
            const fill = c.isBullish ? bullColor : bearColor;
            const isHovered = hoveredIdx === idx;

            const volH = Math.max(2, (c.volume / metrics.maxVol) * volumeHeight);
            const volY = svgHeight - 16 - volH;

            return (
              <g
                key={`${c.timestamp}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                className="cursor-crosshair"
              >
                {/* Invisible wider hit zone */}
                <rect
                  x={cx - slotWidth / 2}
                  y={chartTop}
                  width={slotWidth}
                  height={svgHeight - chartTop - 16}
                  fill="transparent"
                />

                {isHovered && (
                  <line
                    x1={cx}
                    x2={cx}
                    y1={chartTop}
                    y2={svgHeight - 18}
                    stroke={isLight ? '#94a3b8' : '#475569'}
                    strokeDasharray="2 3"
                    strokeWidth={1}
                  />
                )}

                {/* Volume bar */}
                <rect
                  x={cx - bodyWidth / 2}
                  y={volY}
                  width={bodyWidth}
                  height={volH}
                  rx={1}
                  fill={fill}
                  opacity={isHovered ? 0.55 : 0.22}
                />

                {/* Wick */}
                <line
                  x1={cx}
                  x2={cx}
                  y1={yHigh}
                  y2={yLow}
                  stroke={fill}
                  strokeWidth={isHovered ? 2 : 1.4}
                />

                {/* Candle Body */}
                <rect
                  x={cx - bodyWidth / 2}
                  y={bodyTop}
                  width={bodyWidth}
                  height={bodyHeight}
                  rx={1.5}
                  fill={fill}
                  stroke={isHovered ? '#ffffff' : fill}
                  strokeWidth={isHovered ? 1 : 0.4}
                />

                {/* X-axis timestamps */}
                {(idx === 0 || idx === Math.floor(candles.length / 2) || idx === candles.length - 1) && (
                  <text
                    x={cx}
                    y={svgHeight - 3}
                    textAnchor={idx === 0 ? 'start' : idx === candles.length - 1 ? 'end' : 'middle'}
                    fontSize="9"
                    fontFamily="monospace"
                    fill={isLight ? '#64748b' : '#64748b'}
                  >
                    {c.time}
                  </text>
                )}
              </g>
            );
          })}

          {/* Current Price Line + Pill */}
          {latestCandle && (
            <g>
              <line
                x1={leftPad}
                x2={svgWidth - rightPad}
                y1={yForPrice(latestCandle.close)}
                y2={yForPrice(latestCandle.close)}
                stroke={symbol === 'APTF' ? '#f59e0b' : '#06b6d4'}
                strokeDasharray="4 3"
                strokeWidth={1.2}
              />
              <rect
                x={svgWidth - rightPad + 2}
                y={yForPrice(latestCandle.close) - 9}
                width={56}
                height={18}
                rx={4}
                fill={symbol === 'APTF' ? '#f59e0b' : '#06b6d4'}
              />
              <text
                x={svgWidth - rightPad + 30}
                y={yForPrice(latestCandle.close) + 3.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="bold"
                fontFamily="monospace"
                fill="#020617"
              >
                ${latestCandle.close.toFixed(2)}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Bottom status caption */}
      <div className="relative z-10 mt-2 flex items-center justify-between text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-500" />
          <span>
            {symbol === 'APTF'
              ? 'Official App Stock (APTF) — Enhanced APY & Automated Yield Backed'
              : 'NASDAQ: TSLA Live Market Stream'}
          </span>
        </span>
        <span className="font-mono">TF: {activeTf.toUpperCase()}</span>
      </div>
    </motion.div>
  );
};
