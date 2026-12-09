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
    trackAppDownload,
    claimAppReward,
  } = useApp();

  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const clientOs = useMemo(() => detectClientPlatform(), []);

  // Strictly select ONLY the app matching visitor OS (Android -> android APK; iOS -> ios; PC -> pc / pc_exe)
  const matchedApp = useMemo(() => {
    const candidates = appReleases.filter(
      (a) => a.isActive && a.showInPopup !== false && clientOs.platformKeys.includes(a.platform)
    );
    return candidates[0] || null;
  }, [appReleases, clientOs.platformKeys]);

  const audienceAllowed = useMemo(() => {
    if (!appPopupConfig.enabled) return false;
    if (currentUser?.role === 'admin') return false;
    if (!currentUser) return Boolean(appPopupConfig.showForNewUsers ?? appPopupConfig.showToNewUsers ?? true);
    return Boolean(appPopupConfig.showForExistingUsers ?? appPopupConfig.showToExistingUsers ?? true);
  }, [appPopupConfig, currentUser]);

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

  const handleClaimReward = async () => {
    if (!currentUser && onOpenAuth) {
      handleClose();
      onOpenAuth();
      return;
    }
    setClaiming(true);
    const res = await claimAppReward(
      matchedApp.id,
      `Downloaded & executed ${matchedApp.title} on ${clientOs.label}`,
      clientOs.label
    );
    setClaiming(false);
    if (res.success) {
      handleClose();
    }
  };

  const renderPlatformBadge = () => {
    if (clientOs.primaryKey === 'android') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
          <Smartphone className="w-3.5 h-3.5" /> Android APK Matched ({matchedApp.version})
        </span>
      );
    }
    if (clientOs.primaryKey === 'ios') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[11px] font-bold">
          <Apple className="w-3.5 h-3.5" /> iOS Edition Matched ({matchedApp.version})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 text-[11px] font-bold">
        <Monitor className="w-3.5 h-3.5" /> Desktop Software (.exe) Matched ({matchedApp.version})
      </span>
    );
  };

  const guideSummary = matchedApp.shortGuideText || matchedApp.guideText;
  const actionSummary =
    matchedApp.requiredActionsText || matchedApp.requiredActionLabel || 'Download, open app & sign in to verify.';
  const isFileDelivery = matchedApp.deliveryMode === 'file' || matchedApp.deliveryMode === 'file_upload';

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[95] w-[calc(100vw-2rem)] max-w-md rounded-3xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-2xl shadow-black/80 overflow-hidden animate-fadeIn"
      role="dialog"
      aria-label="Official Device App Download Offer"
    >
      <div className="px-5 py-4 bg-gradient-to-r from-red-950/80 via-zinc-950 to-zinc-950 border-b border-zinc-800 flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          {renderPlatformBadge()}
          <h3 className="text-base font-heading font-extrabold text-white leading-tight">
            {appPopupConfig.headline || 'Download Official Apex Tesla App'}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 cursor-pointer"
          aria-label="Dismiss app download popup"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
          <p className="text-sm font-bold text-white">{matchedApp.title}</p>
          <p className="text-xs text-zinc-400 leading-relaxed">{guideSummary}</p>
          <p className="text-[11px] text-amber-300/90 leading-relaxed pt-1">
            <strong>Action Guide:</strong> {actionSummary}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/35 text-xs">
          <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
            <Gift className="w-4 h-4" /> Fixed Completion Bonus
          </span>
          <span className="font-mono font-extrabold text-white flex items-center gap-1.5">
            ${matchedApp.rewardUsd} USD + <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            {matchedApp.rewardSpins ?? matchedApp.rewardFreeSpins ?? 15} Free Spins
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <a
            href={targetHref}
            target={isFileDelivery ? undefined : '_blank'}
            rel={isFileDelivery ? undefined : 'noopener noreferrer'}
            download={isFileDelivery ? (matchedApp.fileName || `${matchedApp.id}`) : undefined}
            onClick={handleDownloadClick}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer transition"
          >
            {isFileDelivery ? (
              <Download className="w-4 h-4" />
            ) : (
              <ExternalLink className="w-4 h-4" />
            )}
            <span>Download / Launch Now</span>
          </a>

          <button
            type="button"
            onClick={handleClaimReward}
            disabled={claiming}
            className={`flex-1 py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition ${
              hasDownloaded
                ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{claiming ? 'Verifying...' : `Claim +${matchedApp.rewardSpins ?? matchedApp.rewardFreeSpins ?? 15} Spins`}</span>
          </button>
        </div>

        {onNavigateToDashboardApps && currentUser && (
          <button
            type="button"
            onClick={() => {
              handleClose();
              onNavigateToDashboardApps();
            }}
            className="w-full text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
          >
            View all Android APK, iOS &amp; Desktop apps in Dashboard →
          </button>
        )}

        <p className="text-[10px] text-zinc-500 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Signed package verified by Apex Tesla Hub Security · Instant Vault Credit</span>
        </p>
      </div>
    </div>
  );
};
