import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CandlestickChart,
  Flame,
  Sparkles,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { StockCandlestickChart } from './StockCandlestickChart';
import { StockCandleTimeframe } from '../types';

export const StockQuickTradeModal: React.FC = () => {
  const {
    stockQuickTradeTarget,
    closeStockTradeModal,
    tslaQuote,
    aptfQuote,
    userSpotHolding,
    userAptfSpotHolding,
    buySpotStock,
    sellSpotStock,
    featuredStockPlans,
    investInFeaturedStock,
    balances,
    formatCurrency,
    setActiveRouteTab,
  } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const prefersReducedMotion = useReducedMotion();

  const [activeSymbol, setActiveSymbol] = useState<'APTF' | 'TSLA'>(stockQuickTradeTarget.symbol || 'APTF');
  const [tradeMode, setTradeMode] = useState<'buy' | 'sell' | 'plans'>(
    stockQuickTradeTarget.initialTab === 'plans' ? 'plans' : 'buy'
  );
  const [timeframe, setTimeframe] = useState<StockCandleTimeframe>('30m');
  const [buyUsd, setBuyUsd] = useState('1500');
  const [sellShares, setSellShares] = useState('1');
  const [planUsd, setPlanUsd] = useState('2500');

  useEffect(() => {
    if (stockQuickTradeTarget.open) {
      setActiveSymbol(stockQuickTradeTarget.symbol || 'APTF');
      setTradeMode(stockQuickTradeTarget.initialTab === 'plans' ? 'plans' : 'buy');
    }
  }, [stockQuickTradeTarget.open, stockQuickTradeTarget.symbol, stockQuickTradeTarget.initialTab]);

  if (!stockQuickTradeTarget.open) return null;

  const activeQuote = activeSymbol === 'APTF' ? aptfQuote : tslaQuote;
  const activeHolding = activeSymbol === 'APTF' ? userAptfSpotHolding : userSpotHolding;
  const relevantPlans = featuredStockPlans.filter((p) => {
    if (!p.isActive) return false;
    const isAptf = Boolean(p.isOfficialAppStock || p.symbolGroup === 'APTF' || p.ticker?.includes('APTF'));
    return activeSymbol === 'APTF' ? isAptf : !isAptf;
  });

  const handleBuy = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(buyUsd);
    if (Number.isNaN(amt) || amt < 500) return;
    if (buySpotStock(amt, activeSymbol)) {
      closeStockTradeModal();
    }
  };

  const handleSell = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(sellShares);
    if (Number.isNaN(qty) || qty <= 0) return;
    if (sellSpotStock(qty, activeSymbol)) {
      closeStockTradeModal();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeStockTradeModal();
      }}
    >
      <motion.div
        initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
        animate={prefersReducedMotion ? undefined : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`w-full max-w-5xl rounded-3xl border shadow-2xl overflow-hidden my-auto ${
          isLight ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-800 text-white'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b ${
            isLight ? 'bg-white border-slate-200' : 'bg-slate-950/80 border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                activeSymbol === 'APTF'
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                  : 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white'
              }`}
            >
              <CandlestickChart className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black">
                  Instant Stock Desk — ${activeSymbol}
                </h3>
                {activeSymbol === 'APTF' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    Official App Stock · Higher APY
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Buy or liquidate ${activeSymbol} shares anytime from anywhere in the app with live OHLC candlesticks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                closeStockTradeModal();
                setActiveRouteTab('stocks');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                isLight
                  ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Full Stocks Hub
            </button>
            <button
              type="button"
              onClick={closeStockTradeModal}
              aria-label="Close stock trade modal"
              className={`p-2 rounded-xl border transition-colors ${
                isLight
                  ? 'border-slate-200 hover:bg-slate-100 text-slate-600'
                  : 'border-slate-800 hover:bg-slate-800 text-slate-300'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[82vh] overflow-y-auto">
          <div className="lg:col-span-7">
            <StockCandlestickChart
              symbol={activeSymbol}
              quote={activeQuote}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
              onSymbolChange={setActiveSymbol}
              height={290}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Wallet & Holding Summary */}
            <div
              className={`rounded-2xl border p-4 grid grid-cols-2 gap-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/70 border-slate-800'
              }`}
            >
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Wallet className="w-3 h-3" /> Vault Balance
                </div>
                <div className="text-base font-black text-emerald-500 mt-0.5">
                  {formatCurrency(balances.usd)}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Your {activeSymbol} Shares
                </div>
                <div className="text-base font-black font-mono mt-0.5">
                  {activeHolding.shares.toFixed(4)} <span className="text-xs text-slate-400">({formatCurrency(activeHolding.currentEquityUsd)})</span>
                </div>
              </div>
            </div>

            {/* Action Tabs */}
            <div
              className={`grid grid-cols-3 p-1 rounded-xl border ${
                isLight ? 'bg-slate-200/70 border-slate-200' : 'bg-slate-950 border-slate-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setTradeMode('buy')}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
                  tradeMode === 'buy'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" /> Buy {activeSymbol}
              </button>
              <button
                type="button"
                onClick={() => setTradeMode('sell')}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
                  tradeMode === 'sell'
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" /> Sell {activeSymbol}
              </button>
              <button
                type="button"
                onClick={() => setTradeMode('plans')}
                className={`py-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
                  tradeMode === 'plans'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" /> ROI Plans
              </button>
            </div>

            {tradeMode === 'buy' && (
              <form
                onSubmit={handleBuy}
                className={`rounded-2xl border p-4 space-y-4 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span>Amount to Invest (Min $500)</span>
                    <span className="text-slate-400">≈ {((parseFloat(buyUsd) || 0) / activeQuote.price).toFixed(4)} {activeSymbol}</span>
                  </div>
                  <input
                    type="number"
                    min="500"
                    step="50"
                    value={buyUsd}
                    onChange={(e) => setBuyUsd(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border font-mono font-bold text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[500, 1500, 5000, 10000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setBuyUsd(String(amt))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          isLight
                            ? 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                            : 'bg-slate-900 border-slate-800 hover:border-emerald-500/40'
                        }`}
                      >
                        ${amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl font-black text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 shadow-lg flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4" />
                  <span>Buy ${activeSymbol} @ ${activeQuote.price.toFixed(2)}</span>
                </button>
              </form>
            )}

            {tradeMode === 'sell' && (
              <form
                onSubmit={handleSell}
                className={`rounded-2xl border p-4 space-y-4 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span>Shares to Sell (Max: {activeHolding.shares.toFixed(4)})</span>
                    <span className="text-emerald-500">
                      ≈ {formatCurrency((parseFloat(sellShares) || 0) * activeQuote.price)}
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0.0001"
                    max={Math.max(0.0001, activeHolding.shares)}
                    step="0.01"
                    value={sellShares}
                    onChange={(e) => setSellShares(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border font-mono font-bold text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                  />
                  <div className="flex gap-2 mt-2">
                    {[0.25, 0.5, 1].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSellShares(String(Number((activeHolding.shares * pct).toFixed(4))))}
                        className={`flex-1 py-1 rounded-lg text-xs font-bold border ${
                          isLight
                            ? 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                            : 'bg-slate-900 border-slate-800 hover:border-rose-500/40'
                        }`}
                      >
                        {pct * 100}%
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={activeHolding.shares <= 0}
                  className="w-full py-3 rounded-xl font-black text-sm text-white bg-gradient-to-r from-rose-600 to-orange-500 hover:brightness-110 disabled:opacity-45 shadow-lg"
                >
                  Liquidate ${activeSymbol} to USD Vault
                </button>
              </form>
            )}

            {tradeMode === 'plans' && (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-400">Stake Amount ($500+):</label>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    value={planUsd}
                    onChange={(e) => setPlanUsd(e.target.value)}
                    className={`w-32 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold ${
                      isLight ? 'bg-white border-slate-300' : 'bg-slate-950 border-slate-700'
                    }`}
                  />
                </div>
                {relevantPlans.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">No active plans for {activeSymbol}.</p>
                ) : (
                  relevantPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-xs font-black">{plan.title}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {(plan.apy || 0).toFixed(1)}% APR · {(plan.durationDays || 25)}d cycle · ${(plan.minInvestmentUsd || 100).toLocaleString()}–${(plan.maxInvestmentUsd || 20000000).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const minAllowed = Math.max(100, Number(plan.minInvestmentUsd) || 100);
                          const maxAllowed = Math.max(minAllowed, Number(plan.maxInvestmentUsd) || 20000000);
                          const amt = Math.min(maxAllowed, Math.max(minAllowed, parseFloat(planUsd) || minAllowed));
                          if (investInFeaturedStock(plan.id, amt)) {
                            closeStockTradeModal();
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shrink-0"
                      >
                        Subscribe
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
