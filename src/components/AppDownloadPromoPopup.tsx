import React, { useEffect, useMemo, useState } from 'react';
import {
  Smartphone,
  Apple,
  Monitor,
  Download,
  ExternalLink,
  Gift,
  Sparkles,
  X,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { AppPlatformType } from '../types';

interface AppDownloadPromoPopupProps {
  onNavigateToDashboardApps?: () => void;
  onOpenAuth?: () => void;
}

function detectClientPlatform(): {
  platformKeys: AppPlatformType[];
  primaryKey: AppPlatformType;
  label: string;
} {
  if (typeof navigator === 'undefined') {
    return { platformKeys: ['pc', 'pc_exe'], primaryKey: 'pc', label: 'Desktop PC' };
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  const plat = (navigator.platform || '').toLowerCase();
  if (/android/.test(ua)) {
    return { platformKeys: ['android'], primaryKey: 'android', label: 'Android Mobile' };
  }
  if (/iphone|ipad|ipod/.test(ua) || (/mac/.test(plat) && navigator.maxTouchPoints > 1)) {
    return { platformKeys: ['ios'], primaryKey: 'ios', label: 'iOS / iPadOS' };
  }
  return { platformKeys: ['pc', 'pc_exe'], primaryKey: 'pc', label: 'Windows / Desktop PC' };
}

export const AppDownloadPromoPopup: React.FC<AppDownloadPromoPopupProps> = ({
  onNavigateToDashboardApps,
  onOpenAuth,
}) => {
  const {
    currentUser,
    appReleases,
    appPopupConfig,
    appTaskProgress,
    trackAppDownload,
    completeAppTaskStep,
    claimAppReward,
    isCurrentUserBenefitsVerified,
    openVerificationPrompt,
  } = useApp();
  const { isLight, isBlue } = useTheme();

  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const clientOs = useMemo(() => detectClientPlatform(), []);

  // Strictly select ONLY the app matching visitor OS (Android -> android APK; iOS -> ios; PC -> pc / pc_exe)
  const matchedApp = useMemo(() => {
    const candidates = appReleases.filter(
      (a) => a.isActive && a.showInPopup !== false && clientOs.platformKeys.includes(a.platform)
    );
    return candidates[0] || null;
  }, [appReleases, clientOs.platformKeys]);

  const tp = matchedApp ? appTaskProgress[matchedApp.id] : undefined;
  const emailVerifiedOk = tp ? tp.emailVerified : isCurrentUserBenefitsVerified;
  const downloadedDone = Boolean(tp?.downloadedAt || hasDownloaded);
  const launchVerifiedDone = Boolean(
    tp?.launchVerifiedAt || (matchedApp && matchedApp.requireTaskCompletion === false)
  );
  const alreadyClaimed = Boolean(tp?.claimedAt);

  const audienceAllowed = useMemo(() => {
    if (!appPopupConfig.enabled) return false;
    if (currentUser?.role === 'admin') return false;
    if (alreadyClaimed) return false;
    if (!currentUser) return Boolean(appPopupConfig.showForNewUsers ?? appPopupConfig.showToNewUsers ?? true);
    return Boolean(appPopupConfig.showForExistingUsers ?? appPopupConfig.showToExistingUsers ?? true);
  }, [appPopupConfig, currentUser, alreadyClaimed]);

  useEffect(() => {
    if (dismissed || !audienceAllowed || !matchedApp) {
      setVisible(false);
      return;
    }
    try {
      const seenKey = `apex_app_popup_seen_${matchedApp.id}`;
      if (sessionStorage.getItem(seenKey) === '1') return;
    } catch {
      // ignore storage restrictions
    }
    const timer = window.setTimeout(
      () => setVisible(true),
      Math.max(1500, Number(appPopupConfig.delaySeconds || 3) * 1000)
    );
    return () => window.clearTimeout(timer);
  }, [dismissed, audienceAllowed, matchedApp, appPopupConfig.delaySeconds]);

  if (!visible || !matchedApp) return null;

  const handleClose = () => {
    setDismissed(true);
    setVisible(false);
    try {
      sessionStorage.setItem(`apex_app_popup_seen_${matchedApp.id}`, '1');
    } catch {
      // ignore
    }
  };

  const targetHref =
    (matchedApp.deliveryMode === 'file' || matchedApp.deliveryMode === 'file_upload') && matchedApp.fileUrl
      ? `/api/apps/${encodeURIComponent(matchedApp.id)}/download`
      : matchedApp.externalUrl || matchedApp.fileUrl || '#';

  const handleDownloadClick = () => {
    setHasDownloaded(true);
    void trackAppDownload(matchedApp.id, clientOs.label);
  };

  const handleVerifyStep = async () => {
    if (!currentUser && onOpenAuth) {
      handleClose();
      onOpenAuth();
      return;
    }
    if (!emailVerifiedOk) {
      openVerificationPrompt('App Install Task Verification');
      return;
    }
    setVerifying(true);
    await completeAppTaskStep(matchedApp.id, 2, clientOs.label);
    setVerifying(false);
  };

  const handleClaimReward = async () => {
    if (!currentUser && onOpenAuth) {
      handleClose();
      onOpenAuth();
      return;
    }
    if (!emailVerifiedOk) {
      openVerificationPrompt('App Download & Engagement Rewards');
      return;
    }
    if (downloadedDone && !launchVerifiedDone) {
      await handleVerifyStep();
      return;
    }
    setClaiming(true);
    const res = await claimAppReward(
      matchedApp.id,
      `Downloaded & verified ${matchedApp.title} on ${clientOs.label}`,
      clientOs.label
    );
    setClaiming(false);
    if (res.success) {
      handleClose();
    }
  };

  const renderPlatformTag = () => {
    if (clientOs.primaryKey === 'android') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>Android APK · v{matchedApp.version}</span>
        </span>
      );
    }
    if (clientOs.primaryKey === 'ios') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-sky-300">
          <Apple className="w-3.5 h-3.5 shrink-0" />
          <span>iOS Edition · v{matchedApp.version}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300">
        <Monitor className="w-3.5 h-3.5 shrink-0" />
        <span>Desktop App · v{matchedApp.version}</span>
      </span>
    );
  };

  const guideSummary = matchedApp.shortGuideText || matchedApp.guideText;
  const isFileDelivery = matchedApp.deliveryMode === 'file' || matchedApp.deliveryMode === 'file_upload';
  const spinsBonus = matchedApp.rewardSpins ?? matchedApp.rewardFreeSpins ?? 15;
  const readyToClaim = Boolean(emailVerifiedOk && downloadedDone && launchVerifiedDone);

  return (
    <aside
      className={`fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-[95] w-[min(324px,calc(100vw-1.5rem))] min-h-[308px] rounded-2xl border shadow-2xl overflow-hidden flex flex-col justify-between animate-fadeIn ${
        isBlue
          ? 'bg-white border-blue-200 text-slate-900 shadow-blue-950/20'
          : isLight
          ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
          : 'bg-zinc-950/95 backdrop-blur-xl border-zinc-800 text-zinc-100 shadow-black/80'
      }`}
      role="dialog"
      aria-label="Official Device App Download Offer"
    >
      <div
        className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${
          isBlue
            ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500 text-white'
            : 'bg-gradient-to-r from-red-950 via-zinc-900 to-zinc-950 border-zinc-800 text-white'
        }`}
      >
        <div className="min-w-0 truncate">{renderPlatformTag()}</div>
        <button
          type="button"
          onClick={handleClose}
          className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 cursor-pointer shrink-0 transition"
          aria-label="Dismiss app download popup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <h3 className="text-base font-heading font-extrabold leading-snug line-clamp-2">
            {appPopupConfig.headline || 'Download Official Apex Tesla App'}
          </h3>
          <p className="text-xs font-semibold truncate">{matchedApp.title}</p>
          <p
            className={`text-xs leading-relaxed line-clamp-2 ${
              isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'
            }`}
          >
            {guideSummary}
          </p>
        </div>

        {/* Compact 3-Step Verification Progress */}
        <div
          className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-mono flex items-center justify-between gap-1 ${
            isLight || isBlue
              ? 'bg-slate-50 border-slate-200 text-slate-700'
              : 'bg-zinc-900/80 border-zinc-800 text-zinc-300'
          }`}
        >
          <span className={emailVerifiedOk ? 'text-emerald-500 font-bold' : ''}>
            {emailVerifiedOk ? '✓' : '1.'} OTP
          </span>
          <span className="opacity-40">·</span>
          <span className={downloadedDone ? 'text-emerald-500 font-bold' : ''}>
            {downloadedDone ? '✓' : '2.'} Download
          </span>
          <span className="opacity-40">·</span>
          <span className={launchVerifiedDone ? 'text-emerald-500 font-bold' : ''}>
            {launchVerifiedDone ? '✓' : '3.'} Verify
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
            isLight || isBlue
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
          }`}
        >
          <span className="font-semibold flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Task Reward</span>
          </span>
          <span className="font-mono font-extrabold flex items-center gap-1 tabular-nums">
            ${matchedApp.rewardUsd} + <Sparkles className="w-3 h-3 text-amber-400" />
            {spinsBonus} Spins
          </span>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <a
              href={targetHref}
              target={isFileDelivery ? undefined : '_blank'}
              rel={isFileDelivery ? undefined : 'noopener noreferrer'}
              download={isFileDelivery ? (matchedApp.fileName || `${matchedApp.id}`) : undefined}
              onClick={handleDownloadClick}
              className={`min-h-[44px] py-2 px-3 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition ${
                isBlue
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500'
              }`}
            >
              {isFileDelivery ? (
                <Download className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{downloadedDone ? 'Downloaded' : 'Download'}</span>
            </a>

            {downloadedDone && !launchVerifiedDone ? (
              <button
                type="button"
                onClick={handleVerifyStep}
                disabled={verifying}
                className="min-h-[44px] py-2 px-3 rounded-xl border border-amber-500 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{verifying ? 'Checking...' : 'Verify Steps'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClaimReward}
                disabled={claiming}
                className={`min-h-[44px] py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  readyToClaim
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'
                    : isLight || isBlue
                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{claiming ? 'Checking...' : `Claim +${spinsBonus}`}</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span
              className={`flex items-center gap-1 truncate ${
                isLight || isBlue ? 'text-slate-500' : 'text-zinc-500'
              }`}
            >
              <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
              <span>Complete Tasks to Unlock +{spinsBonus} Spins</span>
            </span>
            {onNavigateToDashboardApps && currentUser && (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onNavigateToDashboardApps();
                }}
                className={`font-semibold underline cursor-pointer shrink-0 ${
                  isLight || isBlue ? 'text-blue-600 hover:text-blue-800' : 'text-cyan-400 hover:text-cyan-300'
                }`}
              >
                All Apps
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
