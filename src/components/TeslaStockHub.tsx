import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AdSlotBanner } from './AdSlotBanner';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { FeaturedStockPlan, StockCandleTimeframe } from '../types';
import { StockCandlestickChart } from './StockCandlestickChart';
import { ShareEarnBar } from './ShareEarnBar';
import { LiveDropsSection } from './LiveDropsSection';
import {
  TrendingUp,
  Activity,
  Zap,
  ShieldCheck,
  Clock,
  ArrowRight,
  Flame,
  CheckCircle2,
  Sparkles,
  Coins,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

interface TeslaStockHubProps {
  onOpenDeposit: () => void;
  onNavigateToDashboard?: () => void;
}

export const TeslaStockHub: React.FC<TeslaStockHubProps> = ({ onOpenDeposit }) => {
  const {
    tslaQuote,
    aptfQuote,
    featuredStockPlans,
    userSpotHolding,
    userAptfSpotHolding,
    buySpotStock,
    sellSpotStock,
    investInFeaturedStock,
    balances,
    showToast,
    currentUser,
  } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const prefersReducedMotion = useReducedMotion();

  const [selectedSymbol, setSelectedSymbol] = useState<'APTF' | 'TSLA'>('APTF');
  const [candleTimeframe, setCandleTimeframe] = useState<StockCandleTimeframe>('30m');
  const [activeTab, setActiveTab] = useState<'featured' | 'spot'>(() => {
    if (typeof window !== 'undefined') {
      const view = (new URLSearchParams(window.location.search).get('view') || '').toLowerCase();
      if (view === 'spot' || view === 'candles') return 'spot';
    }
    return 'featured';
  });
  const [planSymbolFilter, setPlanSymbolFilter] = useState<'ALL' | 'APTF' | 'TSLA'>('ALL');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applySubView = (rawView?: string | null) => {
      const view = (rawView || '').toLowerCase();
      if (view === 'spot' || view === 'candles') {
        setActiveTab('spot');
        window.setTimeout(() => {
          document.getElementById('stock-candlestick-chart')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else if (view === 'featured' || view === 'roi' || view === 'plans') {
        setActiveTab('featured');
        window.setTimeout(() => {
          document.getElementById('stock-fast-roi-plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    };

    const initialView = new URLSearchParams(window.location.search).get('view');
    if (initialView) applySubView(initialView);

    const onSubView = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: string; anchor?: string }>).detail;
      if (detail?.tab === 'stocks') {
        applySubView(detail.anchor);
      }
    };
    window.addEventListener('apex:subview', onSubView);
    return () => window.removeEventListener('apex:subview', onSubView);
  }, []);
  const [spotAmountUsd, setSpotAmountUsd] = useState<string>('500');
  const [selectedPlanForInvest, setSelectedPlanForInvest] = useState<FeaturedStockPlan | null>(null);
  const [planAmountUsd, setPlanAmountUsd] = useState<string>('500');
  const [isSellModalOpen, setIsSellModalOpen] = useState<boolean>(false);
  const [sellTargetSymbol, setSellTargetSymbol] = useState<'APTF' | 'TSLA'>('APTF');
  const [sharesToSell, setSharesToSell] = useState<string>('1');

  const activeQuote = selectedSymbol === 'APTF' ? aptfQuote : tslaQuote;
  const activeHolding = selectedSymbol === 'APTF' ? userAptfSpotHolding : userSpotHolding;
  const currentPrice = activeQuote.price;
  const numSpot = parseFloat(spotAmountUsd) || 0;
  const estimatedShares = currentPrice > 0 && numSpot > 0 ? (numSpot / currentPrice).toFixed(4) : '0.0000';

  const filteredPlans = useMemo(() => {
    const active = featuredStockPlans.filter((p) => p.isActive !== false);
    if (planSymbolFilter === 'ALL') {
      // List APTF official higher-APY plans first
      return [...active].sort((a, b) => {
        const aAptf = a.isOfficialAppStock || a.symbolGroup === 'APTF' ? 1 : 0;
        const bAptf = b.isOfficialAppStock || b.symbolGroup === 'APTF' ? 1 : 0;
        if (aAptf !== bAptf) return bAptf - aAptf;
        return (b.apy || 0) - (a.apy || 0);
      });
    }
    return active.filter((p) => {
      const isAptf = Boolean(p.isOfficialAppStock || p.symbolGroup === 'APTF' || p.ticker?.includes('APTF'));
      return planSymbolFilter === 'APTF' ? isAptf : !isAptf;
    });
  }, [featuredStockPlans, planSymbolFilter]);

  const promptAuth = (action: string) => {
    showToast(`Please sign in or register to ${action}.`, 'error');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:require-auth'));
    }
  };

  const handleSpotBuySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      promptAuth(`buy ${selectedSymbol} spot shares`);
      return;
    }
    if (numSpot < 500) {
      showToast(`Minimum ${selectedSymbol} stock investment is strictly $500.00 USD and above.`, 'error');
      return;
    }
    if (balances.usd < numSpot) {
      showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit funds to buy ${selectedSymbol} stock.`, 'error');
      onOpenDeposit();
      return;
    }
    buySpotStock(numSpot, selectedSymbol);
  };

  const handleSellSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      promptAuth(`sell ${sellTargetSymbol} shares`);
      return;
    }
    const targetHolding = sellTargetSymbol === 'APTF' ? userAptfSpotHolding : userSpotHolding;
    const numSell = parseFloat(sharesToSell) || 0;
    if (numSell <= 0 || numSell > targetHolding.shares) {
      showToast(`Invalid shares amount. You currently hold ${targetHolding.shares.toFixed(4)} ${sellTargetSymbol} shares.`, 'error');
      return;
    }
    if (sellSpotStock(numSell, sellTargetSymbol)) {
      setIsSellModalOpen(false);
    }
  };

  const handleFeaturedInvestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      promptAuth('invest in accelerated stock contracts');
      return;
    }
    if (!selectedPlanForInvest) return;
    const numPlan = parseFloat(planAmountUsd) || 0;
    const minRequired = Math.max(100, Number(selectedPlanForInvest.minInvestmentUsd) || 100);
    const maxAllowed = Math.max(minRequired, Number(selectedPlanForInvest.maxInvestmentUsd) || 20_000_000);
    if (numPlan < minRequired) {
      showToast(`Minimum investment for ${selectedPlanForInvest.title} is $${minRequired.toLocaleString()} USD.`, 'error');
      return;
    }
    if (numPlan > maxAllowed) {
      showToast(`Maximum investment for ${selectedPlanForInvest.title} is $${maxAllowed.toLocaleString()} USD.`, 'error');
      return;
    }
    if (balances.usd < numPlan) {
      showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit funds to stake.`, 'error');
      onOpenDeposit();
      return;
    }
    if (investInFeaturedStock(selectedPlanForInvest.id, numPlan)) {
      setSelectedPlanForInvest(null);
    }
  };

  const sellPrice = sellTargetSymbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
  const sellHolding = sellTargetSymbol === 'APTF' ? userAptfSpotHolding : userSpotHolding;

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Top Banner & Dual-Ticker Live Comparison Cards */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-zinc-800 pb-8">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>APTF Official App Stock + NASDAQ: TSLA</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Live Market Connected" />
          </div>

          <h1 className="font-heading font-black text-3xl sm:text-5xl text-white tracking-tight">
            <span>APTF &amp; TESLA LIVE STOCKS</span>
          </h1>

          <p className="text-zinc-400 text-sm sm:text-base max-w-2xl">
            Trade Official <strong className="text-amber-400">APTF App Stock</strong> and <strong className="text-cyan-400">NASDAQ: TSLA</strong> with live OHLC candlesticks. Fast/Featured plans: <strong>25 days · 35% APR · $1,500–$5M</strong>. Standard plans: <strong>60–1,200 days · 12%–40% APR · $100–$20M</strong>.
          </p>
        </div>

        {/* Interactive Dual-Asset 3D Ticker Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full lg:w-auto">
          {[
            { sym: 'APTF' as const, q: aptfQuote, tag: 'Official App Stock · Higher APY' },
            { sym: 'TSLA' as const, q: tslaQuote, tag: 'NASDAQ: TSLA Institutional' },
          ].map(({ sym, q, tag }) => {
            const selected = selectedSymbol === sym;
            const pos = q.changeUsd >= 0;
            return (
              <motion.button
                key={sym}
                type="button"
                onClick={() => setSelectedSymbol(sym)}
                whileHover={prefersReducedMotion ? undefined : { y: -3, scale: 1.015 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className={`text-left p-4 rounded-2xl border transition-all min-w-[235px] ${
                  selected
                    ? sym === 'APTF'
                      ? 'bg-gradient-to-br from-amber-950/60 via-zinc-900 to-zinc-950 border-amber-400/70 shadow-xl shadow-amber-950/30'
                      : 'bg-gradient-to-br from-cyan-950/50 via-zinc-900 to-zinc-950 border-cyan-400/70 shadow-xl shadow-cyan-950/30'
                    : isLight
                    ? 'bg-white border-slate-200 hover:border-slate-300'
                    : 'bg-zinc-900/75 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className={`text-[10px] font-black uppercase tracking-wider ${sym === 'APTF' ? 'text-amber-400' : 'text-cyan-400'}`}>
                    {tag}
                  </span>
                  {selected && (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-heading font-black text-xl text-white">${sym}</span>
                  <span className="font-mono font-black text-2xl text-white">${q.price.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono mt-1">
                  <span className={`flex items-center font-bold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {pos ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    {pos ? '+' : ''}{q.changeUsd.toFixed(2)} ({pos ? '+' : ''}{q.changePercent.toFixed(2)}%)
                  </span>
                  <span className="text-zinc-400 text-[10px]">Vol: {q.volume}</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Live Candlestick Chart (All Timeframes 5m, 30m, 1h, 6h, 24h) */}
      <div id="stock-candlestick-chart">
        <StockCandlestickChart
          symbol={selectedSymbol}
          quote={activeQuote}
          timeframe={candleTimeframe}
          onTimeframeChange={setCandleTimeframe}
          onSymbolChange={setSelectedSymbol}
          height={330}
        />
      </div>

      {/* Share & Earn 5% Referral Bar for Active Stock */}
      <ShareEarnBar
        tab="stocks"
        itemId={selectedSymbol}
        itemType="stock"
        itemTitle={selectedSymbol === 'APTF' ? 'APTF Official App Stock & Automated Yield Plans' : 'Tesla (TSLA) Spot & Fast-ROI Stock Hub'}
        summary={`Trade $${selectedSymbol} live on Aptfleet and earn 5% referral rewards on every sale or plan subscription.`}
      />

      {/* Combined APTF + TSLA Spot Portfolio Summary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[
          { sym: 'APTF' as const, holding: userAptfSpotHolding, quote: aptfQuote, title: 'APTF Official App Stock Vault', accent: 'amber' },
          { sym: 'TSLA' as const, holding: userSpotHolding, quote: tslaQuote, title: 'NASDAQ: TSLA Spot Portfolio', accent: 'red' },
        ].map(({ sym, holding, quote, title, accent }) => (
          <div
            key={sym}
            className={`rounded-3xl p-6 border shadow-xl flex flex-col justify-between gap-4 ${
              accent === 'amber'
                ? 'bg-gradient-to-br from-amber-950/30 via-zinc-900 to-zinc-950 border-amber-500/35'
                : 'bg-gradient-to-br from-red-950/30 via-zinc-900 to-zinc-950 border-red-500/35'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${accent === 'amber' ? 'text-amber-400' : 'text-red-400'}`}>
                  <Coins className="w-4 h-4" />
                  <span>{title}</span>
                </span>
                <h2 className="font-heading font-black text-2xl text-white mt-1">
                  {holding.shares > 0 ? `${holding.shares.toFixed(4)} ${sym} Shares` : `No ${sym} Spot Shares Yet`}
                </h2>
                <p className="text-xs text-zinc-300 mt-1">
                  Equity: <strong className="text-emerald-400 font-mono">${holding.currentEquityUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })} USD</strong> · Live Quote: <span className="font-mono">${quote.price.toFixed(2)}</span>
                </p>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-3.5 py-2 text-right">
                <span className="text-[10px] text-zinc-400 block uppercase">Unrealized P&amp;L</span>
                <span className={`font-mono font-bold text-sm ${holding.pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {holding.pnlUsd >= 0 ? `+$${holding.pnlUsd.toFixed(2)}` : `-$${Math.abs(holding.pnlUsd).toFixed(2)}`} ({holding.pnlPercent.toFixed(2)}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedSymbol(sym);
                  setActiveTab('spot');
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white transition flex items-center gap-1.5 ${
                  accent === 'amber'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 hover:brightness-110'
                    : 'bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Buy {sym} (Min $500)</span>
              </button>
              {holding.shares > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSellTargetSymbol(sym);
                    setSharesToSell(holding.shares.toString());
                    setIsSellModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Coins className="w-3.5 h-3.5 text-yellow-400" />
                  <span>Sell {sym} Shares</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-3 border-b border-zinc-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('featured')}
          className={`pb-2 px-4 text-sm font-heading font-black tracking-wide uppercase transition border-b-2 flex items-center gap-2 ${
            activeTab === 'featured'
              ? 'border-amber-400 text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Flame className="w-4 h-4 text-amber-400" />
          <span>APTF &amp; TSLA Fast-ROI Stock Plans</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
            APTF Boosted APY
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('spot')}
          className={`pb-2 px-4 text-sm font-heading font-black tracking-wide uppercase transition border-b-2 flex items-center gap-2 ${
            activeTab === 'spot'
              ? 'border-cyan-400 text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Spot Market Buy (${selectedSymbol} Direct)</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-600/30 text-cyan-300 font-mono">
            Min $500
          </span>
        </button>
      </div>

      {/* TAB 1: FEATURED STOCKS BUY FOR FASTER ROI (APTF + TSLA) */}
      {activeTab === 'featured' && (
        <div id="stock-fast-roi-plans" className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-850">
            <div>
              <h3 className="font-heading font-black text-xl text-white">Accelerated Institutional APTF &amp; TSLA Contracts</h3>
              <p className="text-xs text-zinc-400">
                Official App Stock (<strong className="text-amber-400">APTF</strong>) contracts deliver higher APY yields than standard equities, with automated cron ROI &amp; 100% principal return at maturity.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
              {(['ALL', 'APTF', 'TSLA'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPlanSymbolFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    planSymbolFilter === f
                      ? f === 'APTF'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {f === 'ALL' ? 'All Plans' : f === 'APTF' ? 'APTF Official' : 'TSLA NASDAQ'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlans.map((plan) => {
              const isAptfPlan = Boolean(plan.isOfficialAppStock || plan.symbolGroup === 'APTF' || plan.ticker?.includes('APTF'));
              return (
                <motion.div
                  key={plan.id}
                  whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                  className={`rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 group relative overflow-hidden ${
                    isAptfPlan
                      ? 'border-amber-500/45 hover:border-amber-400 bg-gradient-to-b from-amber-950/25 via-zinc-950 to-zinc-950 shadow-xl shadow-amber-950/15'
                      : 'border-zinc-800 hover:border-red-500/60 bg-gradient-to-b from-zinc-900/90 via-zinc-950 to-zinc-950 shadow-xl'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
                        isAptfPlan
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-red-600/20 text-red-400 border-red-500/30'
                      }`}
                    >
                      {plan.badge || (isAptfPlan ? 'Official App Stock' : 'High Yield')}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-zinc-400">{plan.ticker}</span>
                  </div>

                  <div className="space-y-3 mb-5">
                    <h4 className={`font-heading font-black text-lg text-white transition ${isAptfPlan ? 'group-hover:text-amber-300' : 'group-hover:text-red-400'}`}>
                      {plan.title}
                    </h4>
                    <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed">
                      {plan.description}
                    </p>

                    <div className="bg-zinc-950 rounded-2xl p-4 border border-zinc-800/80 space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-zinc-400">Target APY:</span>
                        <span className="font-heading font-black text-2xl text-emerald-400">
                          {plan.apy}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs border-t border-zinc-850 pt-2">
                        <span className="text-zinc-400">Lock Cycle:</span>
                        <span className="font-mono font-bold text-white flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{plan.durationDays} Days</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400">Min Investment:</span>
                        <span className="font-mono font-bold text-yellow-400">
                          ${plan.minInvestmentUsd.toLocaleString()} USD
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400">Daily Return:</span>
                        <span className="text-emerald-400 font-mono font-bold">
                          ~{(plan.dailyYieldPercent ?? Number(((plan.apy || 36) / 365).toFixed(2)))}% / day
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          promptAuth(`invest in ${plan.title}`);
                          return;
                        }
                        setSelectedPlanForInvest(plan);
                        setPlanAmountUsd(String(plan.minInvestmentUsd || 500));
                      }}
                      className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition ${
                        isAptfPlan
                          ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 hover:brightness-110'
                          : 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white hover:brightness-110'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Invest in {isAptfPlan ? 'APTF' : 'TSLA'} Fast ROI</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <ShareEarnBar
                      compact
                      tab="stocks"
                      itemId={plan.id}
                      itemType="stock_plan"
                      itemTitle={`${plan.title} (${plan.apy}% APY)`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SPOT BUY INVESTMENT ($APTF & $TSLA DIRECT) */}
      {activeTab === 'spot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-850 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-xl text-white">
                    {selectedSymbol === 'APTF' ? 'Official App Stock ($APTF) Spot Buy' : 'Tesla ($TSLA) Spot Market Buy'}
                  </h3>
                  <p className="text-xs text-zinc-400">Direct equity ownership at live quote • Instant execution • 0% Fee</p>
                </div>
              </div>

              <div className="flex rounded-xl p-1 bg-zinc-900 border border-zinc-800">
                {(['APTF', 'TSLA'] as const).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setSelectedSymbol(sym)}
                    className={`px-3 py-1 rounded-lg text-xs font-black transition ${
                      selectedSymbol === sym
                        ? sym === 'APTF'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-cyan-500 text-slate-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    ${sym}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSpotBuySubmit} className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-zinc-300 uppercase tracking-wider">
                    Investment Amount (USD)
                  </label>
                  {currentUser ? (
                    <span className="text-zinc-400">
                      Vault Balance: <strong className="text-emerald-400 font-mono">${balances.usd.toFixed(2)}</strong>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: `view wallet and buy ${selectedSymbol} stock` }))}
                      className="text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
                    >
                      Sign in to view balance
                    </button>
                  )}
                </div>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">$</span>
                  <input
                    type="number"
                    min="500"
                    step="50"
                    value={spotAmountUsd}
                    onChange={(e) => setSpotAmountUsd(e.target.value)}
                    placeholder="Minimum 500"
                    className="w-full pl-8 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono font-bold text-lg focus:outline-none focus:border-amber-500 transition"
                    required
                  />
                </div>

                <p className="text-[11px] text-yellow-400 flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Strict Requirement: Minimum spot investment is $500.00 USD and above.</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-400 block font-semibold uppercase">Quick Investment Presets</span>
                <div className="grid grid-cols-5 gap-2">
                  {[500, 1000, 2500, 5000, 10000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSpotAmountUsd(amt.toString())}
                      className={`py-2 rounded-xl text-xs font-mono font-bold border transition ${
                        numSpot === amt
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800'
                      }`}
                    >
                      ${amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-zinc-900/70 rounded-2xl p-4 border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Current {selectedSymbol} Price:</span>
                  <span className="font-mono text-white">${currentPrice.toFixed(2)} USD / Share</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Estimated {selectedSymbol} Shares:</span>
                  <span className="font-mono text-cyan-400 font-bold text-sm">~{estimatedShares} {selectedSymbol}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>Owned Shares:</span>
                  <span className="font-mono text-emerald-400 font-bold">{activeHolding.shares.toFixed(4)} {selectedSymbol}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={numSpot < 500}
                className={`w-full py-3.5 rounded-xl font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-xl ${
                  numSpot >= 500
                    ? selectedSymbol === 'APTF'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 hover:brightness-110'
                      : 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:brightness-110 text-white'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Buy ${selectedSymbol} Spot (${numSpot.toLocaleString()} USD)</span>
              </button>
            </form>
          </div>

          {/* Right Column: Live Market Executions */}
          <div className="lg:col-span-5 bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-7 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-850 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <h4 className="font-heading font-bold text-sm text-white uppercase tracking-wider">
                  Live ${selectedSymbol} Executions
                </h4>
              </div>
              <span className="text-[10px] text-zinc-400 font-mono">Real-time Stream</span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              {[
                { type: 'FAST_ROI', sym: 'APTF', shares: '64.200', price: aptfQuote.price, time: '16:04:18' },
                { type: 'BUY', sym: 'APTF', shares: '28.500', price: Number((aptfQuote.price - 0.14).toFixed(2)), time: '16:03:55' },
                { type: 'BUY', sym: 'TSLA', shares: '18.420', price: tslaQuote.price, time: '16:02:41' },
                { type: 'FAST_ROI', sym: 'APTF', shares: '95.000', price: Number((aptfQuote.price - 0.31).toFixed(2)), time: '16:01:29' },
                { type: 'BUY', sym: 'TSLA', shares: '120.000', price: Number((tslaQuote.price - 0.45).toFixed(2)), time: '15:59:10' },
                { type: 'FAST_ROI', sym: 'TSLA', shares: '30.000', price: Number((tslaQuote.price - 0.6).toFixed(2)), time: '15:58:34' },
              ].map((trade, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-850 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        trade.type === 'FAST_ROI'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {trade.type}
                    </span>
                    <span className="text-white font-bold">{trade.shares} {trade.sym}</span>
                  </div>

                  <div className="text-right">
                    <span className="text-zinc-200 block">${trade.price.toFixed(2)}</span>
                    <span className="text-[10px] text-zinc-400 block">{trade.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Synchronized Unlimited Live Payouts 3D Slider */}
      <LiveDropsSection initialFilter="aptf" />

      {/* MODAL: INVEST IN FEATURED FAST-ROI PLAN */}
      {selectedPlanForInvest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-amber-500/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-zinc-100 p-5 sm:p-8 space-y-6 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-xl text-white">{selectedPlanForInvest.title}</h3>
                  <p className="text-xs text-zinc-400 font-mono">
                    {selectedPlanForInvest.ticker} • {selectedPlanForInvest.apy}% APY • {selectedPlanForInvest.durationDays} Days
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlanForInvest(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFeaturedInvestSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <label className="font-semibold text-zinc-300 uppercase tracking-wider">
                    Investment Amount (USD)
                  </label>
                  <span className="text-zinc-400 text-right">
                    Min: <strong className="text-yellow-400">${Math.max(100, selectedPlanForInvest.minInvestmentUsd).toLocaleString()}</strong> · Max: <strong className="text-zinc-200">${Math.max(100, selectedPlanForInvest.maxInvestmentUsd || 20_000_000).toLocaleString()}</strong>
                  </span>
                </div>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">$</span>
                  <input
                    type="number"
                    min={Math.max(100, selectedPlanForInvest.minInvestmentUsd)}
                    max={selectedPlanForInvest.maxInvestmentUsd || 20_000_000}
                    value={planAmountUsd}
                    onChange={(e) => setPlanAmountUsd(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono font-bold text-base focus:outline-none focus:border-amber-500 transition"
                    required
                  />
                </div>
              </div>

              {(() => {
                const amt = parseFloat(planAmountUsd) || 0;
                const dailyRate = (amt * (selectedPlanForInvest.apy / 100)) / 365;
                const totalRoi = dailyRate * selectedPlanForInvest.durationDays;
                return (
                  <div className="bg-zinc-900/80 rounded-2xl p-4 border border-zinc-800 space-y-2 text-xs font-mono">
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Daily Automated ROI:</span>
                      <span className="text-emerald-400 font-bold">+${dailyRate.toFixed(2)} USD / Day</span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Total Expected Accrued ROI:</span>
                      <span className="text-emerald-400 font-bold">+${totalRoi.toFixed(2)} USD</span>
                    </div>
                    <div className="flex items-center justify-between text-white font-bold border-t border-zinc-800 pt-2">
                      <span>Total Payout at Maturity ({selectedPlanForInvest.durationDays}d):</span>
                      <span className="text-cyan-400 text-sm">${(amt + totalRoi).toFixed(2)} USD</span>
                    </div>
                  </div>
                );
              })()}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 font-heading font-black text-xs uppercase tracking-wider transition shadow-lg flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Investment &amp; Start ROI Cycle</span>
              </button>
              <p className="text-[11px] text-zinc-400 text-center">
                18+ only. Subject to our{' '}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlanForInvest(null);
                    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'disclaimer' }));
                  }}
                  className="underline text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  Risk Disclaimer &amp; Financial Management Disclosures
                </button>
                .
              </p>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SELL / LIQUIDATE SPOT SHARES (APTF OR TSLA) */}
      {isSellModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl shadow-2xl p-5 sm:p-8 space-y-5 text-zinc-100 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-black text-lg text-white">
                Liquidate {sellTargetSymbol} Spot Shares
              </h3>
              <button type="button" onClick={() => setIsSellModalOpen(false)} className="text-zinc-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSellSubmit} className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-400">Shares to Liquidate:</span>
                  <span className="text-zinc-400">Owned: <strong className="text-white font-mono">{sellHolding.shares.toFixed(4)} {sellTargetSymbol}</strong></span>
                </div>
                <input
                  type="number"
                  step="0.0001"
                  max={sellHolding.shares}
                  min="0.0001"
                  value={sharesToSell}
                  onChange={(e) => setSharesToSell(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono font-bold"
                  required
                />
              </div>

              {(() => {
                const s = parseFloat(sharesToSell) || 0;
                const proceeds = s * sellPrice;
                return (
                  <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 text-xs flex items-center justify-between">
                    <span className="text-zinc-400">Vault USD Proceeds:</span>
                    <span className="font-mono font-bold text-emerald-400 text-sm">+${proceeds.toFixed(2)} USD</span>
                  </div>
                );
              })()}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs uppercase tracking-wider transition"
              >
                Confirm {sellTargetSymbol} Sale &amp; Credit Vault
              </button>
            </form>
          </div>
        </div>
      )}
      <AdSlotBanner placement="stocks" currentTab="stocks" className="!px-0 mt-6" />
    </div>
  );
};
