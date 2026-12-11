import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { PromoPopupConfig } from '../types';
import {
  Sparkles,
  Gift,
  CheckCircle2,
  Eye,
  Trophy,
  SlidersHorizontal,
  Clock,
  ExternalLink,
} from 'lucide-react';

const POPUP_PAGE_TARGETS = [
  { id: 'home', label: 'Home Portal' },
  { id: 'vehicles', label: 'Tesla Vehicles' },
  { id: 'stocks', label: 'TSLA Stocks' },
  { id: 'investment', label: 'Fleet Staking' },
  { id: 'promotions', label: 'Promotions & Spins' },
  { id: 'blog', label: 'Blogs & News' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'referrals', label: 'Referrals' },
  { id: 'shop', label: 'Hardware Shop' },
  { id: 'services', label: 'Service Bays' },
];

export const AdminPromoPopupManager: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({
  onNavigateTab,
}) => {
  const {
    promoPopupConfig,
    updatePromoPopupConfig,
    spinSystemConfig,
    spinCostUsd,
    showToast,
  } = useApp();

  const [form, setForm] = useState<PromoPopupConfig>({ ...promoPopupConfig });
  const [isSavingPopup, setIsSavingPopup] = useState(false);

  // Sync when backend/firestore updates (skip clobbering active focused input)
  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-promo-popup-form="true"]')) return;
    setForm({ ...promoPopupConfig });
  }, [promoPopupConfig]);

  const easyCount = spinSystemConfig.levels?.easy?.length || 0;
  const hardCount = spinSystemConfig.levels?.hard?.length || 0;
  const superHardCount = spinSystemConfig.levels?.super_hard?.length || 0;
  const totalSlices = easyCount + hardCount + superHardCount;

  const handleToggleTargetTab = (tabId: string) => {
    setForm((prev) => {
      const current = Array.isArray(prev.showOnTabs) ? prev.showOnTabs : [];
      const exists = current.includes(tabId);
      return {
        ...prev,
        showOnTabs: exists ? current.filter((t) => t !== tabId) : [...current, tabId],
      };
    });
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPopup(true);
    await updatePromoPopupConfig({
      ...form,
      welcomeFreeSpinsCount: Math.max(0, Math.min(100, Number(form.welcomeFreeSpinsCount ?? 10))),
      delaySeconds: Math.max(0, Math.min(60, Number(form.delaySeconds ?? 2))),
      cooldownHours: Math.max(0, Math.min(720, Number(form.cooldownHours ?? 24))),
      highlightJackpotAmountUsd: Math.max(0, Math.min(1000000, Number(form.highlightJackpotAmountUsd ?? 25000))),
    });
    setIsSavingPopup(false);
  };

  return (
    <div data-promo-popup-form="true" className="space-y-6 animate-in fade-in duration-200 text-xs min-w-0">
      {/* SECTION 1: WELCOME PROMO POP-UP SETTINGS + LIVE PREVIEW */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form Controls */}
        <form
          onSubmit={handleSavePopup}
          className="xl:col-span-7 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <h3 className="font-heading font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Welcome Free Spins Pop-Up &amp; Auto-Reward Controls</span>
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Configure the automated promotional pop-up alerting visitors to 10 free signup spins &amp; Tesla jackpot odds. Saves propagate live across every page immediately.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('apex:preview-welcome-popup'));
                  showToast('Triggered live promotional pop-up preview.', 'info');
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Live Popup</span>
              </button>
              <button
                type="submit"
                disabled={isSavingPopup}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSavingPopup ? 'Publishing...' : 'Save & Publish Changes'}</span>
              </button>
            </div>
          </div>

          {/* Toggles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { key: 'enabled' as const, label: 'Enable Promo Pop-up', hint: 'Master visibility switch' },
              { key: 'autoShowForGuests' as const, label: 'Auto-Show to Guests', hint: 'Visitors without active login' },
              { key: 'autoShowForNewUsers' as const, label: 'Auto-Show New Users', hint: 'Signed-in accounts with free spins' },
              { key: 'autoClaimOnSignup' as const, label: 'Auto-Credit on Signup', hint: 'Grant spins automatically on join' },
              { key: 'requireSignupToSpin' as const, label: 'Require Signup to Spin', hint: 'Routes guests straight to signup' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-2 p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 cursor-pointer hover:border-zinc-700"
              >
                <div>
                  <span className="text-white font-bold block">{item.label}</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">{item.hint}</span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="w-4 h-4 mt-0.5 accent-amber-500 cursor-pointer shrink-0"
                />
              </label>
            ))}
          </div>

          {/* Numbers Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Welcome Free Spins</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.welcomeFreeSpinsCount ?? 10}
                onChange={(e) =>
                  setForm({ ...form, welcomeFreeSpinsCount: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-amber-500/40 text-amber-400 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Jackpot Amount ($)</label>
              <input
                type="number"
                min={100}
                max={1000000}
                step={500}
                value={form.highlightJackpotAmountUsd ?? 25000}
                onChange={(e) =>
                  setForm({ ...form, highlightJackpotAmountUsd: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Popup Delay (sec)</label>
              <input
                type="number"
                min={0}
                max={60}
                value={form.delaySeconds ?? 2}
                onChange={(e) => setForm({ ...form, delaySeconds: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Dismiss Cooldown (hr)</label>
              <input
                type="number"
                min={1}
                max={720}
                value={form.cooldownHours ?? 24}
                onChange={(e) => setForm({ ...form, cooldownHours: Math.max(1, Number(e.target.value) || 24) })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
              />
            </div>
          </div>

          {/* Copywriting Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Promo Badge Text</label>
              <input
                type="text"
                value={form.badgeText ?? ''}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-300 font-mono"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Jackpot Eyebrow Headline</label>
              <input
                type="text"
                value={form.jackpotHeadline ?? ''}
                onChange={(e) => setForm({ ...form, jackpotHeadline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-zinc-300 font-semibold block mb-1">Main Pop-Up Title*</label>
              <input
                type="text"
                required
                value={form.title ?? ''}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-zinc-300 font-semibold block mb-1">Promotional Message Body*</label>
              <textarea
                rows={3}
                value={form.subtitle ?? ''}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 leading-relaxed"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Featured Prize Highlight Label</label>
              <input
                type="text"
                value={form.highlightPrizeLabel ?? ''}
                onChange={(e) => setForm({ ...form, highlightPrizeLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-violet-400" /> Campaign Expiry (Auto-Disable Cron)
              </label>
              <input
                type="datetime-local"
                value={form.campaignExpiresAt ? form.campaignExpiresAt.slice(0, 16) : ''}
                onChange={(e) => setForm({ ...form, campaignExpiresAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Primary CTA Button Text</label>
              <input
                type="text"
                value={form.ctaButtonText ?? ''}
                onChange={(e) => setForm({ ...form, ctaButtonText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-semibold"
              />
            </div>
            <div>
              <label className="text-zinc-300 font-semibold block mb-1">Secondary Dismiss Button Text</label>
              <input
                type="text"
                value={form.secondaryButtonText ?? ''}
                onChange={(e) => setForm({ ...form, secondaryButtonText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300"
              />
            </div>
          </div>

          {/* Target Display Tabs */}
          <div className="pt-2 border-t border-zinc-900 space-y-2">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">
              Active Display Pages (Auto-triggers on selected sections)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {POPUP_PAGE_TARGETS.map((pg) => {
                const active = (form.showOnTabs || []).includes(pg.id);
                return (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => handleToggleTargetTab(pg.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer transition ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {pg.label}
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Live Interactive Pop-Up Preview */}
        <div className="xl:col-span-5 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-amber-400 font-bold tracking-wider">
              Live Medium Square Banner Preview
            </span>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                form.enabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {form.enabled ? 'ACTIVE ON SITE' : 'DISABLED'}
            </span>
          </div>

          <div className="w-full max-w-[332px] min-h-[324px] mx-auto rounded-2xl border border-red-500/45 bg-zinc-950 overflow-hidden shadow-2xl flex flex-col justify-between">
            <div className="px-3.5 py-2.5 border-b border-zinc-800 bg-gradient-to-r from-red-950 via-zinc-900 to-zinc-950 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-200 truncate">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                {form.badgeText || 'WELCOME OFFER'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono font-black text-[11px] shrink-0">
                {form.welcomeFreeSpinsCount ?? 10} FREE SPINS
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <p className="text-[10px] font-mono font-bold text-red-400 uppercase tracking-wider truncate">
                  {form.jackpotHeadline}
                </p>
                <h4 className="font-heading font-black text-lg text-white leading-snug line-clamp-2">
                  {form.title || 'Claim 10 Free Spins'}
                </h4>
                <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">{form.subtitle}</p>
              </div>

              <div className="px-3 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/35 flex items-center justify-center text-red-400 shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-mono text-zinc-400 uppercase block">Grand Jackpot</span>
                    <span className="text-xs font-bold text-white truncate block">{form.highlightPrizeLabel}</span>
                  </div>
                </div>
                <span className="font-heading font-black text-base text-emerald-400 shrink-0 tabular-nums">
                  ${Number(form.highlightJackpotAmountUsd || 25000).toLocaleString()}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-heading font-bold text-center text-xs shadow-lg">
                  {form.ctaButtonText || `Claim ${form.welcomeFreeSpinsCount} Free Spins`}
                </div>
                <div className="text-center text-[11px] text-zinc-400 font-medium">
                  {form.secondaryButtonText || 'Dismiss'}
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-between gap-2">
            <span>
              Signup Grant: <strong className="text-white">{form.welcomeFreeSpinsCount} Spins</strong> (+2 with Referral Code)
            </span>
            <span className="font-mono text-emerald-400">Immediate Sync</span>
          </div>
        </div>
      </div>

      {/* Linked Canonical Spin Wheel Summary (No Duplicate Editor) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-400 shrink-0" />
            <h4 className="font-heading font-bold text-sm text-white">
              Connected Spin Wheel &amp; Jackpot Rules (Managed in Spins CMS)
            </h4>
          </div>
          <p className="text-[11px] text-zinc-400">
            Wheel slices, prize odds, Tesla car awards, and min/max stake bounds are centrally managed on the dedicated Spins &amp; Wheel CMS page to keep one source of truth.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
              Mode: <strong className="text-cyan-400 uppercase">{String(spinSystemConfig.adminMode || 'auto').replace('_', ' ')}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
              Stake: <strong className="text-amber-400">${Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150).toLocaleString()} – ${Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500).toLocaleString()}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
              Max Cash Win: <strong className="text-emerald-400">${Math.min(25000, spinSystemConfig.maxCashWinUsd || 25000).toLocaleString()}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200">
              Slices: <strong className="text-white">{totalSlices}</strong> ({easyCount}E / {hardCount}H / {superHardCount}SH)
            </span>
          </div>
        </div>

        {onNavigateTab && (
          <button
            type="button"
            onClick={() => onNavigateTab('spins_cms')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition shrink-0 self-start lg:self-auto"
          >
            <span>Edit Wheel Slices &amp; Odds in Spins CMS</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
