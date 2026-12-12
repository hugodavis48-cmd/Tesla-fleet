import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { buildItemShareUrl } from '../lib/socialShare';

interface ShareEarnBarProps {
  tab: string;
  itemId: string;
  itemType: string;
  itemTitle: string;
  slug?: string;
  summary?: string;
  compact?: boolean;
}

export const ShareEarnBar: React.FC<ShareEarnBarProps> = ({
  tab,
  itemId,
  itemType,
  itemTitle,
  slug,
  summary,
  compact = false,
}) => {
  const {
    currentUser,
    claimUniversalShareReward,
    userShareLimits,
    engagementRewardConfig,
    showToast,
  } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const shareUrl = useMemo(
    () =>
      buildItemShareUrl({
        tab,
        itemId,
        slug,
        referralCode: currentUser?.referralCode || '',
      }),
    [tab, itemId, slug, currentUser?.referralCode]
  );

  const fullKey = `${itemType}:${itemId}`;
  const usedForThisItem = userShareLimits?.itemShareCountsToday?.[fullKey] ?? 0;
  const maxPerItem =
    userShareLimits?.maxDailySharesPerItemPerUser ??
    engagementRewardConfig.maxDailySharesPerItemPerUser ??
    1;
  const maxTotalToday =
    userShareLimits?.maxDailyShareRewardsPerUser ??
    engagementRewardConfig.maxDailyShareRewardsPerUser ??
    10;
  const usedTotalToday = userShareLimits?.shareCountsToday ?? 0;
  const commissionPct = engagementRewardConfig.referralMarketingPercent ?? 5;
  const itemLimitReached = usedForThisItem >= maxPerItem;
  const globalLimitReached = usedTotalToday >= maxTotalToday;

  const shareMessage = `${itemTitle} — ${summary || 'Explore verified Tesla & APTF investments on Apex Tesla Hub.'}`;

  const handleCopyShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast('Share link ready: ' + shareUrl, 'info');
    }
    setSharing(true);
    try {
      await claimUniversalShareReward({
        itemId,
        itemType,
        itemTitle,
        platform: 'copy_link',
        pageTab: tab,
      });
    } finally {
      setSharing(false);
    }
  };

  const handlePlatformShare = async (platform: 'twitter' | 'whatsapp' | 'telegram' | 'linkedin') => {
    setSharing(true);
    try {
      await claimUniversalShareReward({
        itemId,
        itemType,
        itemTitle,
        platform,
        pageTab: tab,
      });
    } finally {
      setSharing(false);
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareMessage);

  const links = {
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5 pt-2">
        <button
          type="button"
          onClick={() => void handleCopyShare()}
          disabled={sharing}
          title={`Share link for ${commissionPct}% referral commission`}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
            copied
              ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
              : isLight
              ? 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-amber-500/50 hover:text-amber-400'
          }`}
        >
          {copied ? <Check className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
          <span>{copied ? 'Link Copied' : `Share · ${commissionPct}% Ref`}</span>
        </button>

        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('whatsapp')}
          aria-label={`Share ${itemTitle} on WhatsApp`}
          className={`p-1.5 rounded-lg border text-[11px] transition-colors ${
            isLight
              ? 'bg-slate-100 border-slate-200 text-emerald-600 hover:bg-emerald-50'
              : 'bg-slate-800/80 border-slate-700 text-emerald-400 hover:bg-emerald-500/10'
          }`}
        >
          <MessageCircle className="w-3 h-3" />
        </a>
        <a
          href={links.telegram}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('telegram')}
          aria-label={`Share ${itemTitle} on Telegram`}
          className={`p-1.5 rounded-lg border text-[11px] transition-colors ${
            isLight
              ? 'bg-slate-100 border-slate-200 text-sky-600 hover:bg-sky-50'
              : 'bg-slate-800/80 border-slate-700 text-sky-400 hover:bg-sky-500/10'
          }`}
        >
          <Send className="w-3 h-3" />
        </a>

        {currentUser && (
          <span
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
              itemLimitReached || globalLimitReached
                ? 'text-slate-400'
                : 'text-amber-500'
            }`}
          >
            {itemLimitReached ? 'Item daily cap done' : `${usedForThisItem}/${maxPerItem} today`}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 transition-colors ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/75 border-slate-800'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/15 text-amber-500 border border-amber-500/30">
            <Gift className="w-3 h-3" /> {commissionPct}% Referral Commission
          </span>
          <span className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
            Share & Earn on Purchases
          </span>
        </div>

        {currentUser && (
          <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Item Quota: {usedForThisItem}/{maxPerItem} · Daily: {usedTotalToday}/{maxTotalToday}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopyShare()}
          disabled={sharing}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            copied
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Referral Link Copied' : 'Copy Referral Link'}</span>
        </button>

        <a
          href={links.twitter}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('twitter')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
            isLight
              ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500'
          }`}
        >
          Post on X
        </a>
        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('whatsapp')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
            isLight
              ? 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50'
              : 'bg-slate-900 border-slate-700 text-emerald-400 hover:border-emerald-500/40'
          }`}
        >
          WhatsApp
        </a>
        <a
          href={links.telegram}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('telegram')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
            isLight
              ? 'bg-white border-slate-200 text-sky-700 hover:bg-sky-50'
              : 'bg-slate-900 border-slate-700 text-sky-400 hover:border-sky-500/40'
          }`}
        >
          Telegram
        </a>
        <a
          href={links.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handlePlatformShare('linkedin')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
            isLight
              ? 'bg-white border-slate-200 text-blue-700 hover:bg-blue-50'
              : 'bg-slate-900 border-slate-700 text-blue-400 hover:border-blue-500/40'
          }`}
        >
          LinkedIn
        </a>
      </div>
    </div>
  );
};
