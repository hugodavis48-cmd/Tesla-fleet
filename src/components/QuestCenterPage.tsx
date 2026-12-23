import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AdSlotBanner } from './AdSlotBanner';
import {
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Gift,
  Lock,
  ArrowRight,
  HelpCircle,
  Smartphone,
  Sparkles,
  BookOpen,
  CalendarCheck2,
  ListChecks,
} from 'lucide-react';
import { PromoQuestItem } from '../types';
import { LiveDropsSection } from './LiveDropsSection';

interface QuestCenterPageProps {
  onNavigate: (tab: string) => void;
  onOpenAuth: () => void;
}

type QuestCategoryFilter = 'all' | 'welcome_spins' | 'app_install' | 'engagement' | 'daily_streak' | 'other';

export const QuestCenterPage: React.FC<QuestCenterPageProps> = ({ onNavigate, onOpenAuth }) => {
  const {
    currentUser,
    availableSpins,
    promoQuests,
    promoTaskProgress,
    lockedTaskSpinsCount,
    completePromoQuestStep,
    claimPromoQuestReward,
    isCurrentUserBenefitsVerified,
    openVerificationPrompt,
    appReleases,
    appTaskProgress,
    refreshPromoTasks,
  } = useApp();

  const [busyQuestKey, setBusyQuestKey] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<QuestCategoryFilter>('all');

  const activeQuests = useMemo(
    () =>
      promoQuests
        .filter((q) => q.isActive)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [promoQuests]
  );

  const filteredQuests = useMemo(() => {
    if (categoryFilter === 'all') return activeQuests;
    if (categoryFilter === 'other') {
      return activeQuests.filter(
        (q) => !['welcome_spins', 'app_install', 'engagement', 'daily_streak'].includes(q.category)
      );
    }
    return activeQuests.filter((q) => q.category === categoryFilter);
  }, [activeQuests, categoryFilter]);

  const completedQuestCount = useMemo(
    () => activeQuests.filter((q) => Boolean(promoTaskProgress[q.id]?.claimed)).length,
    [activeQuests, promoTaskProgress]
  );

  const readyToClaimCount = useMemo(
    () =>
      activeQuests.filter((q) => {
        const p = promoTaskProgress[q.id];
        return Boolean(p?.allRequiredCompleted && p?.canClaim && !p?.claimed);
      }).length,
    [activeQuests, promoTaskProgress]
  );

  const handleStepAction = async (
    quest: PromoQuestItem,
    step: PromoQuestItem['steps'][number]
  ) => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    if (step.rule === 'verify_email') {
      openVerificationPrompt(
        quest.title,
        'Verify your email with a 6-digit OTP code (valid 20 minutes) to unlock this promotional task.'
      );
      return;
    }
    if (
      step.rule === 'manual_confirm' ||
      step.rule === 'promo_activation' ||
      step.rule === 'account_created'
    ) {
      setBusyQuestKey(`step:${quest.id}:${step.id}`);
      try {
        await completePromoQuestStep(quest.id, step.id);
      } finally {
        setBusyQuestKey(null);
      }
      return;
    }
    if (step.rule === 'app_downloaded' || step.rule === 'app_launch_verified') {
      try {
        sessionStorage.setItem('apex_dashboard_target_tab', 'apps');
      } catch {
        // ignore storage access issues
      }
      onNavigate('dashboard');
      window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'apps' }));
      return;
    }
    if (step.rule === 'streak_checkin' || step.rule === 'streak_3d') {
      try {
        sessionStorage.setItem('apex_dashboard_target_tab', 'engagement');
      } catch {
        // ignore storage access issues
      }
      onNavigate('dashboard');
      window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'engagement' }));
      return;
    }
    onNavigate(step.targetTab || 'blog');
  };

  const categoryTabs: { id: QuestCategoryFilter; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'All Quests', Icon: ListChecks },
    { id: 'welcome_spins', label: 'Welcome Onboarding', Icon: Sparkles },
    { id: 'app_install', label: 'Companion App', Icon: Smartphone },
    { id: 'engagement', label: 'EV News & Share', Icon: BookOpen },
    { id: 'daily_streak', label: 'Daily Streak', Icon: CalendarCheck2 },
  ];

  return (
    <section className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header & Live Summary Strip */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/95 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-zinc-800 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Server-Verified Quest Center</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-400">Tasks Required Before Spin Credit</span>
            </div>
            <h1 className="font-heading font-black text-3xl sm:text-4xl text-white tracking-tight text-balance">
              Complete Promo Quests to Unlock Free Spins &amp; Cash
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Free spins from welcome onboarding, companion app installs, EV article engagement, and daily check-ins stay locked until every required verification step passes server-side checks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void refreshPromoTasks()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-2 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Refresh quest completion status"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-Check Status</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('promotions')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition shadow-lg shadow-red-950/40 whitespace-nowrap shrink-0"
            >
              <Gift className="w-4 h-4" />
              <span>Open Spin &amp; Win Wheel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Summary Metrics Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-1">
            <span className="text-[11px] font-mono uppercase text-zinc-400 block">Unlocked Free Spins</span>
            <span className="font-heading font-black text-2xl text-emerald-400 tabular-nums block">
              {availableSpins} Ready
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-900/90 border border-amber-500/35 space-y-1">
            <span className="text-[11px] font-mono uppercase text-amber-300 block">Locked Quest &amp; App Spins</span>
            <span className="font-heading font-black text-2xl text-amber-400 tabular-nums block">
              +{lockedTaskSpinsCount} Available
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-1">
            <span className="text-[11px] font-mono uppercase text-zinc-400 block">Quests Claimed</span>
            <span className="font-heading font-black text-2xl text-white tabular-nums block">
              {completedQuestCount} / {activeQuests.length}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-1">
            <span className="text-[11px] font-mono uppercase text-zinc-400 block">Ready to Unlock</span>
            <span className="font-heading font-black text-2xl text-cyan-400 tabular-nums block">
              {readyToClaimCount} Pending Claim
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categoryTabs.map(({ id, label, Icon }) => {
            const active = categoryFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategoryFilter(id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shrink-0 whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? 'bg-amber-500 border-amber-400 text-black font-bold'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quest Cards Grid */}
      {filteredQuests.length === 0 ? (
        <div className="p-10 rounded-3xl border border-zinc-800 bg-zinc-950 text-center space-y-3">
          <p className="text-sm text-zinc-300 font-semibold">
            No quests match this category filter right now.
          </p>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
          >
            Show All Quests
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredQuests.map((quest) => {
            const progress = promoTaskProgress[quest.id];
            const totalSteps = progress?.totalStepsCount ?? quest.steps.length;
            const completedCount = progress?.completedStepsCount ?? 0;
            const pct = totalSteps > 0 ? Math.min(100, Math.round((completedCount / totalSteps) * 100)) : 0;
            const isClaimed = Boolean(progress?.claimed);
            const canClaim = Boolean(progress?.allRequiredCompleted && progress?.canClaim && !isClaimed);
            const isClaimBusy = busyQuestKey === `claim:${quest.id}`;
            const remainingCount = Math.max(0, totalSteps - completedCount);

            return (
              <article
                key={quest.id}
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-4 transition ${
                  isClaimed
                    ? 'bg-emerald-950/15 border-emerald-500/35'
                    : canClaim
                    ? 'bg-zinc-900/95 border-amber-500/50'
                    : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                        <span className="text-amber-400 font-bold">
                          {quest.badgeText || quest.category.replace('_', ' ')}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {completedCount}/{totalSteps} Tasks Complete
                        </span>
                      </div>
                      <h2 className="font-heading font-black text-lg sm:text-xl text-white leading-snug">
                        {quest.title}
                      </h2>
                      <p className="text-xs text-zinc-400 leading-relaxed">{quest.subtitle}</p>
                    </div>

                    <div className="text-right shrink-0 space-y-0.5">
                      <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono font-bold text-xs tabular-nums">
                        +{quest.rewardSpins} Spins
                        {quest.rewardUsd > 0 ? ` · +$${quest.rewardUsd.toFixed(2)}` : ''}
                      </span>
                      <span className="block text-[10px] font-mono text-zinc-400">
                        {isClaimed ? 'Unlocked' : canClaim ? 'Ready to Claim' : 'Task-Locked'}
                      </span>
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div className="space-y-1">
                    <div className="w-full h-2 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isClaimed || canClaim ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Step Checklist */}
                  <div className="space-y-2">
                    {quest.steps.map((step, sIdx) => {
                      const stepRes = progress?.stepResults?.[step.id];
                      const done = Boolean(
                        stepRes?.completed || (step.rule === 'verify_email' && isCurrentUserBenefitsVerified)
                      );
                      const stepBusy = busyQuestKey === `step:${quest.id}:${step.id}`;
                      return (
                        <div
                          key={step.id}
                          className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                            done
                              ? 'bg-emerald-950/20 border-emerald-500/30 text-zinc-200'
                              : 'bg-zinc-900/75 border-zinc-800 text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <span className="w-5 h-5 rounded-full border border-zinc-600 text-[10px] font-mono flex items-center justify-center text-zinc-400 shrink-0 tabular-nums">
                                {sIdx + 1}
                              </span>
                            )}
                            <span className={`truncate ${done ? 'text-emerald-200' : 'text-zinc-200'}`}>
                              {step.label}
                            </span>
                          </div>
                          {!done && !isClaimed && (
                            <button
                              type="button"
                              disabled={stepBusy}
                              onClick={() => void handleStepAction(quest, step)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-black border border-zinc-700 text-[11px] font-bold text-amber-300 shrink-0 cursor-pointer transition disabled:opacity-50 whitespace-nowrap"
                            >
                              {stepBusy ? 'Checking...' : step.actionLabel || 'Complete'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isClaimed || !canClaim || isClaimBusy}
                  onClick={async () => {
                    if (!currentUser) {
                      onOpenAuth();
                      return;
                    }
                    setBusyQuestKey(`claim:${quest.id}`);
                    try {
                      await claimPromoQuestReward(quest.id);
                    } finally {
                      setBusyQuestKey(null);
                    }
                  }}
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-heading font-bold text-xs flex items-center justify-center gap-2 transition ${
                    isClaimed
                      ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 cursor-default'
                      : canClaim
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg cursor-pointer'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-400 cursor-not-allowed'
                  }`}
                >
                  {isClaimed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        Unlocked · +{progress?.spinsAwarded ?? quest.rewardSpins} Free Spins Claimed
                      </span>
                    </>
                  ) : canClaim ? (
                    <>
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>
                        {isClaimBusy
                          ? 'Unlocking Free Spins...'
                          : `Unlock +${quest.rewardSpins} Free Spins${
                              quest.rewardUsd > 0 ? ` & $${quest.rewardUsd.toFixed(2)}` : ''
                            }`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span>
                        {currentUser
                          ? `Complete ${remainingCount} Remaining Task${remainingCount === 1 ? '' : 's'} to Unlock`
                          : 'Sign In & Complete Tasks to Unlock'}
                      </span>
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Companion App Vault Bonus & FAQ Footer Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {appReleases.some((a) => a.isActive && !appTaskProgress[a.id]?.claimedAt) && (
          <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Official Companion App Vault</span>
              </span>
              <p className="text-xs text-zinc-400">
                Download and verify any official desktop or mobile build for up to{' '}
                <strong className="text-emerald-300">+15 Free Spins per app</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.setItem('apex_dashboard_target_tab', 'apps');
                } catch {
                  // ignore
                }
                onNavigate('dashboard');
                window.dispatchEvent(new CustomEvent('apex:dashboard-tab', { detail: 'apps' }));
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap self-start sm:self-center"
            >
              <span>Open Apps Vault</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>Quest Verification &amp; Payout Rules</span>
            </span>
            <p className="text-xs text-zinc-400">
              Review OTP verification limits, spin eligibility, and vehicle shipping policies in our FAQ Knowledge Base.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap self-start sm:self-center"
          >
            <span>Browse Platform FAQs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Synchronized Unlimited Live Payouts 3D Slider */}
      <LiveDropsSection initialFilter="engagement" />
      <AdSlotBanner placement="quests" currentTab="quests" className="!px-0 mt-6" />
    </section>
  );
};
