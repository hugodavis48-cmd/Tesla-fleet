import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { PromoPopupConfig, SpinAdminMode, SpinDifficultyLevel, WheelReward } from '../types';
import {
  Sparkles,
  Gift,
  CheckCircle2,
  Eye,
  Plus,
  Edit3,
  Trash2,
  X,
  Car,
  Trophy,
  SlidersHorizontal,
  Clock,
  Check,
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

export const AdminPromoPopupManager: React.FC = () => {
  const {
    promoPopupConfig,
    updatePromoPopupConfig,
    spinSystemConfig,
    updateSpinSystemConfig,
    spinCostUsd,
    updateSpinCost,
    addWheelSliceForLevel,
    updateWheelSliceForLevel,
    deleteWheelSliceForLevel,
    showToast,
  } = useApp();

  const [form, setForm] = useState<PromoPopupConfig>({ ...promoPopupConfig });
  const [isSavingPopup, setIsSavingPopup] = useState(false);

  // Sync when backend/firestore updates
  useEffect(() => {
    setForm({ ...promoPopupConfig });
  }, [promoPopupConfig]);

  // Quick Spin System Controls synced with spinSystemConfig
  const [localSpinAdminMode, setLocalSpinAdminMode] = useState<SpinAdminMode>(spinSystemConfig.adminMode);
  const [localMinSpin, setLocalMinSpin] = useState<number>(Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150));
  const [localMaxSpin, setLocalMaxSpin] = useState<number>(Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));
  const [localMaxJackpot, setLocalMaxJackpot] = useState<number>(Math.min(25000, spinSystemConfig.maxCashWinUsd || 25000));
  const [activeSpinLevel, setActiveSpinLevel] = useState<SpinDifficultyLevel>('easy');

  useEffect(() => {
    setLocalSpinAdminMode(spinSystemConfig.adminMode);
    setLocalMinSpin(Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150));
    setLocalMaxSpin(Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));
    setLocalMaxJackpot(Math.min(25000, spinSystemConfig.maxCashWinUsd || 25000));
  }, [spinSystemConfig, spinCostUsd]);

  // Slice Editor Modal State
  const [isSliceModalOpen, setIsSliceModalOpen] = useState(false);
  const [editingSlice, setEditingSlice] = useState<WheelReward | null>(null);
  const [sliceForm, setSliceForm] = useState<Omit<WheelReward, 'id'>>({
    label: 'Cash Bonus $500',
    text: 'Cash Bonus $500',
    valueUsd: 500,
    value: 500,
    type: 'usd',
    vehicleModel: 'Tesla Model 3 Performance',
    color: '#10b981',
    textColor: '#ffffff',
    weight: 10,
    probabilityWeight: 10,
    isActive: true,
  });

  const levelSlices: WheelReward[] = spinSystemConfig.levels?.[activeSpinLevel] || [];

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

  const handleSaveSpinSettings = () => {
    const clampedMin = Math.max(150, localMinSpin);
    const clampedMax = Math.max(clampedMin + 100, Math.min(2500, localMaxSpin));
    updateSpinCost(clampedMin);
    updateSpinSystemConfig({
      minSpinCostUsd: clampedMin,
      maxSpinCostUsd: clampedMax,
      maxCashWinUsd: Math.min(25000, Math.max(500, localMaxJackpot)),
      adminMode: localSpinAdminMode,
    });
  };

  const handleOpenAddSlice = () => {
    setEditingSlice(null);
    setSliceForm({
      label: '$1,500 Cash Win',
      text: '$1,500 Cash Win',
      valueUsd: 1500,
      value: 1500,
      type: 'usd',
      vehicleModel: 'Tesla Model 3 Performance',
      color: '#10b981',
      textColor: '#ffffff',
      weight: 8,
      probabilityWeight: 8,
      isActive: true,
    });
    setIsSliceModalOpen(true);
  };

  const handleOpenEditSlice = (slice: WheelReward) => {
    setEditingSlice(slice);
    setSliceForm({
      label: slice.label ?? '',
      text: slice.text ?? slice.label ?? '',
      valueUsd: slice.valueUsd ?? slice.value ?? 0,
      value: slice.value ?? slice.valueUsd ?? 0,
      type: slice.type,
      vehicleModel: slice.vehicleModel ?? 'Tesla Model 3 Performance',
      color: slice.color ?? '#10b981',
      textColor: slice.textColor ?? '#ffffff',
      weight: slice.weight ?? slice.probabilityWeight ?? 5,
      probabilityWeight: slice.probabilityWeight ?? slice.weight ?? 5,
      isActive: slice.isActive !== false,
    });
    setIsSliceModalOpen(true);
  };

  const handleSaveSlice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sliceForm.label.trim()) {
      showToast('Enter a slice label.', 'error');
      return;
    }
    if (editingSlice) {
      updateWheelSliceForLevel(activeSpinLevel, editingSlice.id, sliceForm);
    } else {
      addWheelSliceForLevel(activeSpinLevel, sliceForm);
    }
    setIsSliceModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 text-xs">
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
              Live Modal Appearance Preview
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                form.enabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {form.enabled ? 'ACTIVE ON SITE' : 'DISABLED'}
            </span>
          </div>

          <div className="rounded-3xl border border-red-500/40 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-6 space-y-4 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold uppercase">
                <Sparkles className="w-3 h-3" />
                {form.badgeText || 'WELCOME OFFER'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono font-black text-xs">
                {form.welcomeFreeSpinsCount ?? 10} FREE SPINS
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-mono font-bold text-red-400 uppercase tracking-wider">
                {form.jackpotHeadline}
              </p>
              <h4 className="font-heading font-black text-xl sm:text-2xl text-white leading-tight">
                {form.title || 'Claim 10 Free Spins'}
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{form.subtitle}</p>
            </div>

            <div className="p-3 rounded-2xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/35 flex items-center justify-center text-red-400 shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono text-zinc-400 block">FEATURED JACKPOT PRIZE</span>
                  <span className="text-xs font-bold text-white truncate block">{form.highlightPrizeLabel}</span>
                </div>
              </div>
              <span className="font-heading font-black text-base text-emerald-400 shrink-0 tabular-nums">
                ${Number(form.highlightJackpotAmountUsd || 25000).toLocaleString()}
              </span>
            </div>

            <div className="space-y-2 pt-1">
              <div className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-heading font-bold text-center text-xs shadow-lg">
                {form.ctaButtonText || `Claim ${form.welcomeFreeSpinsCount} Free Spins`}
              </div>
              <div className="text-center text-[11px] text-zinc-500 font-medium">
                {form.secondaryButtonText || 'Dismiss'}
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

      {/* SECTION 2: WIN OPTIONS, JACKPOT CAP & SPIN WHEEL SLICES EDITOR */}
      <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
              <span>Win Options, Spin Stake Rules &amp; Wheel Slices ({levelSlices.length} Slices on {activeSpinLevel.toUpperCase()})</span>
            </h4>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Edit prize values, Tesla car rewards, probability weights, colors, or min/max spin stakes right here — changes update the Promotional Wheel and Popup live immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSpinSettings}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Save Spin Odds &amp; Jackpot Rules</span>
          </button>
        </div>

        {/* Quick Spin Rule Inputs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-zinc-400 block mb-1">Difficulty Engine Mode</label>
            <select
              value={localSpinAdminMode}
              onChange={(e) => setLocalSpinAdminMode(e.target.value as SpinAdminMode)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
            >
              <option value="auto">Auto (Smart Tiered)</option>
              <option value="easy">Force Easy (High Payout)</option>
              <option value="hard">Force Hard (Balanced)</option>
              <option value="super_hard">Force Super Hard</option>
            </select>
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Min Spin Cost ($150+)</label>
            <input
              type="number"
              min={150}
              max={2000}
              value={localMinSpin}
              onChange={(e) => setLocalMinSpin(Math.max(150, Number(e.target.value) || 150))}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400 font-mono"
            />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Max Spin Cost ($2,500 Cap)</label>
            <input
              type="number"
              min={250}
              max={2500}
              value={localMaxSpin}
              onChange={(e) => setLocalMaxSpin(Math.min(2500, Math.max(250, Number(e.target.value) || 2500)))}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-300 font-mono"
            />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Max Cash Jackpot ($25k Max)</label>
            <input
              type="number"
              min={500}
              max={25000}
              value={localMaxJackpot}
              onChange={(e) => setLocalMaxJackpot(Math.min(25000, Math.max(500, Number(e.target.value) || 25000)))}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 font-mono"
            />
          </div>
        </div>

        {/* Difficulty Slice Selector + Add Slice Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex flex-wrap gap-1.5">
            {(['easy', 'hard', 'super_hard'] as SpinDifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setActiveSpinLevel(lvl)}
                className={`px-3 py-1.5 rounded-xl font-bold uppercase cursor-pointer border ${
                  activeSpinLevel === lvl
                    ? lvl === 'super_hard'
                      ? 'bg-red-600 border-red-400 text-white'
                      : lvl === 'hard'
                      ? 'bg-amber-500 border-amber-400 text-black'
                      : 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {lvl.replace('_', ' ')} ({spinSystemConfig.levels?.[lvl]?.length || 0})
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleOpenAddSlice}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Spin Slice</span>
          </button>
        </div>

        {/* Slices Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 font-mono text-[11px]">
                <th className="pb-2.5 pr-3">COLOR</th>
                <th className="pb-2.5 pr-3">SLICE LABEL</th>
                <th className="pb-2.5 pr-3">TYPE</th>
                <th className="pb-2.5 pr-3">VALUE / VEHICLE</th>
                <th className="pb-2.5 pr-3">ODDS WEIGHT</th>
                <th className="pb-2.5 pr-3">STATUS</th>
                <th className="pb-2.5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 font-mono">
              {levelSlices.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/40">
                  <td className="py-2.5 pr-3">
                    <span
                      className="inline-block w-5 h-5 rounded-full border border-white/20 align-middle"
                      style={{ backgroundColor: s.color }}
                    />
                  </td>
                  <td className="py-2.5 pr-3 font-sans font-bold text-white">{s.label}</td>
                  <td className="py-2.5 pr-3 uppercase text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                      {s.type}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-emerald-400 font-bold">
                    {s.type === 'car' ? (
                      <span className="text-red-400 flex items-center gap-1">
                        <Car className="w-3.5 h-3.5" /> {s.vehicleModel || s.label}
                      </span>
                    ) : s.type === 'try_again' ? (
                      <span className="text-zinc-500">$0</span>
                    ) : (
                      `$${(s.valueUsd ?? s.value ?? 0).toLocaleString()}`
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-zinc-300">{s.weight ?? s.probabilityWeight ?? 1} pts</td>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateWheelSliceForLevel(activeSpinLevel, s.id, { isActive: !s.isActive })
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        s.isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {s.isActive ? 'ACTIVE' : 'PAUSED'}
                    </button>
                  </td>
                  <td className="py-2.5 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditSlice(s)}
                      className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWheelSliceForLevel(activeSpinLevel, s.id)}
                      className="p-1.5 rounded-lg bg-red-950/50 hover:bg-red-900/60 border border-red-500/30 text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Spin Slice Modal */}
      {isSliceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleSaveSlice}
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <span>{editingSlice ? `Edit ${activeSpinLevel} Slice` : `Add Slice to ${activeSpinLevel}`}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsSliceModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Slice Label*</label>
                <input
                  type="text"
                  required
                  value={sliceForm.label ?? ''}
                  onChange={(e) => setSliceForm({ ...sliceForm, label: e.target.value, text: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Outcome Type</label>
                  <select
                    value={sliceForm.type}
                    onChange={(e) => {
                      const t = e.target.value as WheelReward['type'];
                      setSliceForm({
                        ...sliceForm,
                        type: t,
                        value: t === 'try_again' ? 0 : sliceForm.valueUsd || 500,
                        valueUsd: t === 'try_again' ? 0 : sliceForm.valueUsd || 500,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                  >
                    <option value="usd">USD Cash Prize</option>
                    <option value="car">Tesla Car Win</option>
                    <option value="credits">Vault Credits</option>
                    <option value="free_spin">Bonus Free Spin</option>
                    <option value="coupon">Discount Coupon</option>
                    <option value="try_again">Try Again ($0)</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Value ($USD)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={sliceForm.type === 'try_again'}
                    value={sliceForm.valueUsd ?? 0}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value) || 0);
                      setSliceForm({ ...sliceForm, value: v, valueUsd: v });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-emerald-400 font-mono disabled:opacity-50"
                  />
                </div>
              </div>

              {sliceForm.type === 'car' && (
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Tesla Model Name</label>
                  <input
                    type="text"
                    value={sliceForm.vehicleModel ?? ''}
                    onChange={(e) => setSliceForm({ ...sliceForm, vehicleModel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-red-500/40 text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Probability Weight</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={sliceForm.weight ?? 5}
                    onChange={(e) => {
                      const w = Math.max(1, Number(e.target.value) || 1);
                      setSliceForm({ ...sliceForm, weight: w, probabilityWeight: w });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Slice Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={sliceForm.color ?? '#10b981'}
                      onChange={(e) => setSliceForm({ ...sliceForm, color: e.target.value })}
                      className="w-9 h-9 rounded border-0 cursor-pointer bg-transparent"
                    />
                    <span className="font-mono text-zinc-400">{sliceForm.color}</span>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(sliceForm.isActive)}
                  onChange={(e) => setSliceForm({ ...sliceForm, isActive: e.target.checked })}
                  className="accent-emerald-500"
                />
                <span className="text-zinc-200 font-semibold">Slice Active on Wheel</span>
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsSliceModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold cursor-pointer"
              >
                Save Slice
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
