import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { PromoPopupConfig, PromoQuestItem, PromoTaskStepRule } from '../types';
import { resolvePopupMotionClasses } from './WelcomeSpinPromoPopup';
import {
  Sparkles,
  CheckCircle2,
  Eye,
  Trophy,
  SlidersHorizontal,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
  ListChecks,
  ShieldCheck,
  Zap,
  Wand2,
} from 'lucide-react';

const POPUP_PAGE_TARGETS = [
  { id: 'home', label: 'Home Portal' },
  { id: 'vehicles', label: 'Tesla Vehicles' },
  { id: 'stocks', label: 'TSLA Stocks' },
  { id: 'investment', label: 'Fleet Staking' },
  { id: 'promotions', label: 'Promotions & Spins' },
  { id: 'quests', label: 'Quest Center' },
  { id: 'blog', label: 'Blogs & News' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'referrals', label: 'Referrals' },
  { id: 'shop', label: 'Hardware Shop' },
  { id: 'services', label: 'Service Bays' },
];

const QUEST_CATEGORIES: { id: PromoQuestItem['category']; label: string }[] = [
  { id: 'welcome_spins', label: 'Welcome Onboarding Spins' },
  { id: 'app_install', label: 'App Install & Verification' },
  { id: 'engagement', label: 'EV News Read & Share' },
  { id: 'daily_streak', label: 'Daily Streak Milestone' },
  { id: 'coupon_unlock', label: 'Coupon Task Gate' },
  { id: 'custom', label: 'Custom Promo Quest' },
];

const STEP_RULES: { id: PromoTaskStepRule; label: string }[] = [
  { id: 'account_created', label: 'Account Created / Signed In' },
  { id: 'verify_email', label: 'Email Ownership OTP Verified' },
  { id: 'promo_activation', label: 'Accept Promo Terms / Activate Pass' },
  { id: 'app_downloaded', label: 'Download Any Official App Build' },
  { id: 'app_launch_verified', label: 'Verify App Install & Sign-In' },
  { id: 'engagement_read', label: 'Complete Paid EV Briefing Read' },
  { id: 'engagement_share', label: 'Complete Verified Content Share' },
  { id: 'streak_checkin', label: 'Complete UTC Daily Streak Check-In' },
  { id: 'streak_3d', label: 'Reach 3-Day Consecutive Streak' },
  { id: 'manual_confirm', label: 'Click-Confirm Action Step' },
];

export const AdminPromoPopupManager: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({
  onNavigateTab,
}) => {
  const {
    promoPopupConfig,
    updatePromoPopupConfig,
    promoQuests,
    updatePromoQuests,
    spinSystemConfig,
    spinCostUsd,
    showToast,
  } = useApp();

  const [form, setForm] = useState<PromoPopupConfig>({ ...promoPopupConfig });
  const [questsDraft, setQuestsDraft] = useState<PromoQuestItem[]>(promoQuests);
  const [isSavingPopup, setIsSavingPopup] = useState(false);
  const [isSavingQuests, setIsSavingQuests] = useState(false);

  // Sync when backend/firestore updates (skip clobbering active focused input)
  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-promo-popup-form="true"]')) return;
    setForm({ ...promoPopupConfig });
  }, [promoPopupConfig]);

  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-promo-quests-form="true"]')) return;
    setQuestsDraft(promoQuests);
  }, [promoQuests]);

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

  const handleAddQuest = () => {
    const id = `quest-custom-${Date.now().toString(36)}`;
    const newQuest: PromoQuestItem = {
      id,
      title: 'New Custom Promo Quest',
      subtitle: 'Complete verified platform actions below to unlock bonus Free Spins.',
      category: 'custom',
      badgeText: 'CUSTOM QUEST',
      rewardSpins: 3,
      rewardUsd: 1,
      requireEmailVerification: true,
      requireAllSteps: true,
      isActive: true,
      order: questsDraft.length + 1,
      steps: [
        {
          id: `${id}-otp`,
          label: 'Verify email via 6-digit OTP code',
          rule: 'verify_email',
          targetTab: 'dashboard',
          actionLabel: 'Verify OTP',
        },
        {
          id: `${id}-action`,
          label: 'Confirm promotional participation',
          rule: 'manual_confirm',
          targetTab: 'promotions',
          actionLabel: 'Confirm Step',
        },
      ],
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setQuestsDraft((prev) => [...prev, newQuest]);
  };

  const handleUpdateQuest = (idx: number, updates: Partial<PromoQuestItem>) => {
    setQuestsDraft((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...updates } : q))
    );
  };

  const handleSaveAllQuests = async () => {
    setIsSavingQuests(true);
    await updatePromoQuests(
      questsDraft.map((q, idx) => ({
        ...q,
        order: idx + 1,
        rewardSpins: Math.max(0, Math.round(Number(q.rewardSpins) || 0)),
        rewardUsd: Math.max(0, Number(q.rewardUsd) || 0),
        updatedAt: new Date().toISOString().split('T')[0],
      }))
    );
    setIsSavingQuests(false);
  };

  const checklistLines = Array.isArray(form.welcomeTaskChecklist)
    ? form.welcomeTaskChecklist
    : [];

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
                <span>Welcome Free Spins Pop-Up &amp; Task-Gating Controls</span>
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Configure promotional pop-up rules and enforce server-verified task completion before free spins unlock. Saves propagate live across every page immediately.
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
              { key: 'autoShowForNewUsers' as const, label: 'Auto-Show New Users', hint: 'Signed-in accounts with locked or ready spins' },
              {
                key: 'requireTaskCompletionForFreeSpins' as const,
                label: 'Require Tasks Before Free Spins',
                hint: 'Blocks promo/coupon spins until tasks finish',
              },
              { key: 'autoClaimOnSignup' as const, label: 'Auto-Credit on Signup', hint: 'Only when task gate is disabled' },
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
                  checked={
                    item.key === 'requireTaskCompletionForFreeSpins'
                      ? form.requireTaskCompletionForFreeSpins !== false
                      : Boolean(form[item.key])
                  }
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
            <div className="sm:col-span-2">
              <label className="text-zinc-300 font-semibold block mb-1">
                Welcome Onboarding Task Checklist (one step per line)
              </label>
              <textarea
                rows={3}
                value={checklistLines.join('\n')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    welcomeTaskChecklist: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Create & sign in to your Apex Tesla Hub account&#10;Verify your email address via 6-digit OTP code&#10;Activate your Promo Pass inside Promotions Hub"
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

          {/* Bounce Animation, Kinetic Text & Glow Studio */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-amber-500/30 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-heading font-bold text-sm text-amber-300 flex items-center gap-2">
                <Wand2 className="w-4 h-4" />
                <span>Bounce Animation, Flashy Text &amp; Glow Studio</span>
              </h4>
              <span className="text-[10px] font-mono text-zinc-400">60fps GPU-Composited</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-300 font-semibold block mb-1">
                  Jackpot Offer Banner Text
                </label>
                <input
                  type="text"
                  value={form.jackpotOfferLabel ?? 'Welcome Jackpot Offer'}
                  onChange={(e) => setForm({ ...form, jackpotOfferLabel: e.target.value })}
                  placeholder="Welcome Jackpot Offer"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-amber-300 font-bold"
                />
              </div>
              <div>
                <label className="text-zinc-300 font-semibold block mb-1">
                  Animated CTA Spin Text
                </label>
                <input
                  type="text"
                  value={form.claimSpinsLabel ?? 'Claim Free Spins'}
                  onChange={(e) => setForm({ ...form, claimSpinsLabel: e.target.value })}
                  placeholder="Claim Free Spins"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-emerald-300 font-bold"
                />
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Popup Bounce Preset</label>
                <select
                  value={form.animationPreset || 'spring_bounce'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      animationPreset: e.target.value as PromoPopupConfig['animationPreset'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-semibold"
                >
                  <option value="spring_bounce">Spring Physics Bounce (Recommended)</option>
                  <option value="hyper_pop">Hyper Pop Elastic Pulse</option>
                  <option value="kinetic_float">Kinetic Orbit Float</option>
                  <option value="subtle_fade">Minimal Static Reveal</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Bounce Intensity</label>
                <select
                  value={form.bounceIntensity || 'high'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bounceIntensity: e.target.value as PromoPopupConfig['bounceIntensity'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-semibold"
                >
                  <option value="gentle">Gentle Float</option>
                  <option value="medium">Medium Spring</option>
                  <option value="high">High Energy Jackpot Bounce</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">
                  Flashy Text Motion Style
                </label>
                <select
                  value={form.textMotionStyle || 'gradient_wave'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      textMotionStyle: e.target.value as PromoPopupConfig['textMotionStyle'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-semibold"
                >
                  <option value="gradient_wave">Gradient Neon Wave</option>
                  <option value="neon_shimmer">Laser Neon Shimmer</option>
                  <option value="kinetic_bounce">Kinetic Letter Bounce</option>
                  <option value="none">Static Text</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Color Glow Theme</label>
                <select
                  value={form.glowTheme || 'crimson_gold'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      glowTheme: e.target.value as PromoPopupConfig['glowTheme'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-semibold"
                >
                  <option value="crimson_gold">Crimson &amp; Gold Jackpot</option>
                  <option value="cyan_emerald">Cyber Cyan &amp; Emerald</option>
                  <option value="royal_violet">Royal Violet &amp; Magenta</option>
                  <option value="solar_amber">Solar Amber Ignition</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableBorderBeam !== false}
                  onChange={(e) => setForm({ ...form, enableBorderBeam: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
                <span>Orbiting Glowing Border Beam</span>
              </label>
              <label className="inline-flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableSparkleBurst !== false}
                  onChange={(e) => setForm({ ...form, enableSparkleBurst: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
                <span>Twinkling Sparkle Burst Accents</span>
              </label>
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

          {(() => {
            const previewMotion = resolvePopupMotionClasses(form);
            return (
              <div className={`w-full max-w-[346px] mx-auto ${previewMotion.containerClass}`}>
                <div className="relative p-[2px] rounded-2xl overflow-hidden shadow-2xl">
                  {form.enableBorderBeam !== false && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-[100%] apex-border-beam-orbit opacity-80"
                      style={{ backgroundImage: previewMotion.theme.beamGradient }}
                    />
                  )}
                  <div
                    className={`relative rounded-[14px] border ${previewMotion.theme.borderClass} bg-zinc-950 overflow-hidden flex flex-col justify-between`}
                  >
                    <div
                      className={`px-3.5 py-2.5 border-b border-zinc-800 bg-gradient-to-r ${previewMotion.theme.headerBg} flex items-center justify-between gap-2`}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-black uppercase tracking-wider truncate bg-gradient-to-r ${previewMotion.theme.jackpotTextGradient} bg-clip-text text-transparent ${previewMotion.textMotionClass}`}
                      >
                        <Zap className={`w-3.5 h-3.5 shrink-0 ${previewMotion.theme.accentBadgeClass}`} />
                        {form.jackpotOfferLabel || 'Welcome Jackpot Offer'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono font-black text-[11px] shrink-0 apex-text-kinetic-bounce">
                        {form.welcomeFreeSpinsCount ?? 10} FREE SPINS
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <p className={`text-[10px] font-mono font-bold uppercase tracking-wider truncate ${previewMotion.theme.accentBadgeClass}`}>
                          {form.badgeText || 'TASK-UNLOCKED JACKPOT'}
                        </p>
                        <h4 className="font-heading font-black text-base leading-snug line-clamp-2">
                          <span
                            className={`bg-gradient-to-r ${previewMotion.theme.jackpotTextGradient} bg-clip-text text-transparent ${previewMotion.textMotionClass}`}
                          >
                            {form.title || 'Complete Tasks to Unlock 10 Spins'}
                          </span>
                        </h4>
                        <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">{form.subtitle}</p>
                      </div>

                      {form.requireTaskCompletionForFreeSpins !== false && checklistLines.length > 0 && (
                        <div className="px-2.5 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-1 text-[11px] text-zinc-300">
                          {checklistLines.slice(0, 3).map((line, i) => (
                            <div key={i} className="flex items-center gap-1.5 truncate">
                              <CheckCircle2 className="w-3 h-3 text-zinc-500 shrink-0" />
                              <span className="truncate">{line}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="px-3 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-red-600/20 border border-red-500/35 flex items-center justify-center text-red-400 shrink-0">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono text-zinc-400 uppercase block">
                              {form.jackpotHeadline || 'Grand Jackpot'}
                            </span>
                            <span className="text-xs font-bold text-white truncate block">{form.highlightPrizeLabel}</span>
                          </div>
                        </div>
                        <span className="font-heading font-black text-base text-emerald-400 shrink-0 tabular-nums apex-text-neon-shimmer">
                          ${Number(form.highlightJackpotAmountUsd || 25000).toLocaleString()}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div
                          className={`relative overflow-hidden w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r ${previewMotion.theme.ctaGradient} text-white font-heading font-black text-center text-xs shadow-lg`}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent apex-cta-flash-sweep"
                          />
                          <span className="relative z-10 apex-text-kinetic-bounce">
                            {form.claimSpinsLabel || 'Claim Free Spins'} ({form.welcomeFreeSpinsCount ?? 10})
                          </span>
                        </div>
                        <div className="text-center text-[11px] text-zinc-400 font-medium">
                          {form.secondaryButtonText || 'Dismiss'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-between gap-2">
            <span>
              Unlock Mode:{' '}
              <strong className="text-white">
                {form.requireTaskCompletionForFreeSpins !== false
                  ? 'Task-Gated (Server Verified)'
                  : `Instant ${form.welcomeFreeSpinsCount} Spins`}
              </strong>
            </span>
            <span className="font-mono text-emerald-400">Immediate Sync</span>
          </div>
        </div>
      </div>

      {/* SECTION 2: PROMO QUESTS & SPIN TASK BUILDER */}
      <div
        data-promo-quests-form="true"
        className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-emerald-400" />
              <span>Promo Quests &amp; Mandatory Task Builder ({questsDraft.length})</span>
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Define multi-step server-enforced tasks that members must finish to unlock Free Spins and USD promo rewards across Promotions Hub and Dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAddQuest}
              className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>New Promo Quest</span>
            </button>
            <button
              type="button"
              disabled={isSavingQuests}
              onClick={() => void handleSaveAllQuests()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSavingQuests ? 'Saving Quests...' : 'Save All Promo Quests'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {questsDraft.map((quest, qIdx) => (
            <div
              key={quest.id}
              className="p-4 sm:p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-amber-400 font-bold">
                    #{qIdx + 1} · {quest.id}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer ml-2">
                    <input
                      type="checkbox"
                      checked={quest.isActive}
                      onChange={(e) => handleUpdateQuest(qIdx, { isActive: e.target.checked })}
                      className="accent-emerald-500"
                    />
                    <span>Active</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer ml-2">
                    <input
                      type="checkbox"
                      checked={quest.requireEmailVerification}
                      onChange={(e) => handleUpdateQuest(qIdx, { requireEmailVerification: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Require Email OTP</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setQuestsDraft((prev) => prev.filter((_, i) => i !== qIdx))}
                  className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-red-950/60 border border-zinc-800 text-red-400 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className="text-zinc-400 block mb-1">Quest Title</label>
                  <input
                    type="text"
                    value={quest.title}
                    onChange={(e) => handleUpdateQuest(qIdx, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-semibold"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="text-zinc-400 block mb-1">Category</label>
                  <select
                    value={quest.category}
                    onChange={(e) =>
                      handleUpdateQuest(qIdx, { category: e.target.value as PromoQuestItem['category'] })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white"
                  >
                    {QUEST_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-zinc-400 block mb-1">Reward Spins</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={quest.rewardSpins}
                    onChange={(e) => handleUpdateQuest(qIdx, { rewardSpins: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-zinc-400 block mb-1">Reward USD ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={quest.rewardUsd}
                    onChange={(e) => handleUpdateQuest(qIdx, { rewardUsd: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-amber-400 font-mono font-bold"
                  />
                </div>
                <div className="md:col-span-9">
                  <label className="text-zinc-400 block mb-1">Quest Instructions / Subtitle</label>
                  <input
                    type="text"
                    value={quest.subtitle}
                    onChange={(e) => handleUpdateQuest(qIdx, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="text-zinc-400 block mb-1">Eyebrow Label</label>
                  <input
                    type="text"
                    value={quest.badgeText || ''}
                    onChange={(e) => handleUpdateQuest(qIdx, { badgeText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-amber-300 font-mono"
                  />
                </div>
              </div>

              {/* Steps Builder */}
              <div className="space-y-2 pt-2 border-t border-zinc-800/70">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-zinc-400">
                    Required Verification Steps ({quest.steps.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateQuest(qIdx, {
                        steps: [
                          ...quest.steps,
                          {
                            id: `step-${Date.now().toString(36)}`,
                            label: 'Complete required verification step',
                            rule: 'manual_confirm',
                            targetTab: 'promotions',
                            actionLabel: 'Complete',
                          },
                        ],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-cyan-300 cursor-pointer"
                  >
                    + Add Step
                  </button>
                </div>

                <div className="space-y-2">
                  {quest.steps.map((step, sIdx) => (
                    <div
                      key={step.id}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-zinc-950 border border-zinc-800"
                    >
                      <div className="md:col-span-4">
                        <input
                          type="text"
                          value={step.label}
                          placeholder="Step description"
                          onChange={(e) => {
                            const nextSteps = quest.steps.map((s, idx) =>
                              idx === sIdx ? { ...s, label: e.target.value } : s
                            );
                            handleUpdateQuest(qIdx, { steps: nextSteps });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-white"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <select
                          value={step.rule}
                          onChange={(e) => {
                            const nextSteps = quest.steps.map((s, idx) =>
                              idx === sIdx ? { ...s, rule: e.target.value as PromoTaskStepRule } : s
                            );
                            handleUpdateQuest(qIdx, { steps: nextSteps });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-cyan-300 font-mono text-[11px]"
                        >
                          {STEP_RULES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <select
                          value={step.targetTab || 'promotions'}
                          onChange={(e) => {
                            const nextSteps = quest.steps.map((s, idx) =>
                              idx === sIdx ? { ...s, targetTab: e.target.value } : s
                            );
                            handleUpdateQuest(qIdx, { steps: nextSteps });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 text-[11px]"
                        >
                          <option value="promotions">promotions</option>
                          <option value="dashboard">dashboard</option>
                          <option value="blog">blog</option>
                          <option value="coupons">coupons</option>
                          <option value="marketplace">marketplace</option>
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <input
                          type="text"
                          value={step.actionLabel || ''}
                          placeholder="Button text"
                          onChange={(e) => {
                            const nextSteps = quest.steps.map((s, idx) =>
                              idx === sIdx ? { ...s, actionLabel: e.target.value } : s
                            );
                            handleUpdateQuest(qIdx, { steps: nextSteps });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-amber-300 text-[11px]"
                        />
                      </div>
                      <div className="md:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const nextSteps = quest.steps.filter((_, idx) => idx !== sIdx);
                            handleUpdateQuest(qIdx, { steps: nextSteps });
                          }}
                          className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/60 text-red-400 cursor-pointer"
                          title="Remove step"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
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
