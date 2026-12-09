import React, { useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { AdUnitFormat, AdUnitItem, AdUnitPlacement } from '../types';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { ArrowUpRight, Sparkles } from 'lucide-react';

interface AdSlotBannerProps {
  placement: AdUnitPlacement;
  currentTab?: string;
  className?: string;
  maxUnits?: number;
}

const getFormatDimensions = (format: AdUnitFormat): { heightPx: number; maxWidthClass: string } => {
  switch (format) {
    case 'leaderboard_728x90':
      return { heightPx: 94, maxWidthClass: 'max-w-[760px]' };
    case 'rectangle_300x250':
      return { heightPx: 256, maxWidthClass: 'max-w-[340px]' };
    case 'skyscraper_160x600':
      return { heightPx: 600, maxWidthClass: 'max-w-[180px]' };
    case 'mobile_320x100':
      return { heightPx: 104, maxWidthClass: 'max-w-[360px]' };
    case 'in_article':
    case 'native':
      return { heightPx: 132, maxWidthClass: 'max-w-4xl' };
    case 'responsive':
    default:
      return { heightPx: 108, maxWidthClass: 'max-w-6xl' };
  }
};

const GoogleAdSenseIns: React.FC<{ clientId: string; slotId: string; format: AdUnitFormat }> = ({
  clientId,
  slotId,
  format,
}) => {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current) return;
    pushedRef.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore if AdSense script is blocked by adblocker
    }
  }, [clientId, slotId]);

  const adFormatAttr =
    format === 'rectangle_300x250'
      ? 'rectangle'
      : format === 'leaderboard_728x90'
      ? 'horizontal'
      : format === 'skyscraper_160x600'
      ? 'vertical'
      : 'auto';

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block', minHeight: format === 'rectangle_300x250' ? '250px' : '90px' }}
      data-ad-client={clientId}
      data-ad-slot={slotId}
      data-ad-format={adFormatAttr}
      data-full-width-responsive="true"
    />
  );
};

export const AdSlotBanner: React.FC<AdSlotBannerProps> = ({
  placement,
  currentTab = 'home',
  className = '',
  maxUnits = 1,
}) => {
  const { adManagerConfig, trackAdEvent } = useApp();
  const { isLight, isBlue } = useTheme();
  const trackedImpressionsRef = useRef<Set<string>>(new Set());

  const activeUnits: AdUnitItem[] = useMemo(() => {
    const excluded = adManagerConfig.excludedTabs || ['admin'];
    if (excluded.includes(currentTab)) return [];

    const nowMs = Date.now();
    return (adManagerConfig.adUnits || [])
      .filter((u) => {
        if (!u || !u.isEnabled) return false;
        const matchesLoc = u.locations.includes(placement) || u.locations.includes('global');
        if (!matchesLoc) return false;

        if (u.scheduleEnabled) {
          if (u.startAt) {
            const s = Date.parse(u.startAt);
            if (Number.isFinite(s) && nowMs < s) return false;
          }
          if (u.endAt) {
            const e = Date.parse(u.endAt);
            if (Number.isFinite(e) && nowMs > e) return false;
          }
        }

        const isGoogle = u.network === 'google_adsense' || u.network === 'google_ads_tag';
        if (isGoogle && !adManagerConfig.googleAdsEnabled) return false;
        if (!isGoogle && !adManagerConfig.thirdPartyAdsEnabled) return false;

        const hasAdSense = Boolean(
          isGoogle &&
            /^ca-pub-\d{10,20}$/i.test((u.adClientId || adManagerConfig.googleAdSensePublisherId || '').trim()) &&
            /^\d{4,20}$/.test((u.adSlotId || '').trim())
        );
        const hasThirdPartyCode = Boolean(u.htmlOrScriptCode && u.htmlOrScriptCode.trim().length > 0);
        const hasFallbackCard = Boolean(
          (u.fallbackHeadline && u.fallbackHeadline.trim().length > 0) ||
            (u.fallbackImageUrl && u.fallbackImageUrl.trim().length > 0)
        );

        return hasAdSense || hasThirdPartyCode || hasFallbackCard;
      })
      .sort((a, b) => (a.priority || 1) - (b.priority || 1))
      .slice(0, maxUnits);
  }, [adManagerConfig, currentTab, placement, maxUnits]);

  useEffect(() => {
    for (const unit of activeUnits) {
      const key = `${unit.id}::${placement}`;
      if (!trackedImpressionsRef.current.has(key)) {
        trackedImpressionsRef.current.add(key);
        trackAdEvent(unit.id, 'impression');
      }
    }
  }, [activeUnits, placement, trackAdEvent]);

  if (activeUnits.length === 0) return null;

  const surfaceClass = isBlue
    ? 'bg-white/90 border-blue-200 text-slate-900 shadow-sm'
    : isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : 'bg-zinc-950/90 border-zinc-800 text-zinc-100';

  const handleInternalOrExternalClick = (unit: AdUnitItem, e: React.MouseEvent<HTMLAnchorElement>) => {
    trackAdEvent(unit.id, 'click');
    const href = String(unit.ctaUrl || '').trim();
    if (href.startsWith('/?tab=')) {
      e.preventDefault();
      try {
        const parsed = new URL(href, window.location.origin);
        const tab = parsed.searchParams.get('tab');
        if (tab) {
          window.dispatchEvent(new CustomEvent('apex:navigate', { detail: tab }));
        }
      } catch {
        // allow normal link
      }
    }
  };

  return (
    <div className={`w-full px-4 sm:px-6 ${className}`}>
      <div className="space-y-3">
        {activeUnits.map((unit) => {
          const dims = getFormatDimensions(unit.format);
          const resolvedClient = (unit.adClientId || adManagerConfig.googleAdSensePublisherId || '').trim();
          const resolvedSlot = (unit.adSlotId || '').trim();
          const isValidAdSense =
            (unit.network === 'google_adsense' || unit.network === 'google_ads_tag') &&
            adManagerConfig.googleAdsEnabled &&
            /^ca-pub-\d{10,20}$/i.test(resolvedClient) &&
            /^\d{4,20}$/.test(resolvedSlot);

          const hasThirdPartyHtml =
            !isValidAdSense &&
            Boolean(unit.htmlOrScriptCode && unit.htmlOrScriptCode.trim().length > 0);

          const safeHref = sanitizeDisplayUrl(unit.ctaUrl, '/?tab=promotions');
          const safeImg = unit.fallbackImageUrl ? sanitizeDisplayUrl(unit.fallbackImageUrl, '') : '';

          const sandboxSrcDoc = hasThirdPartyHtml
            ? `<!doctype html><html><head><meta charset="utf-8" /><style>html,body{margin:0;padding:0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:transparent;font-family:system-ui,sans-serif;}</style></head><body>${unit.htmlOrScriptCode}</body></html>`
            : '';

          return (
            <div
              key={unit.id}
              className={`mx-auto ${dims.maxWidthClass} rounded-2xl border p-2.5 sm:p-3 transition-colors ${surfaceClass}`}
            >
              {adManagerConfig.showAdLabel !== false && (
                <div className="flex items-center justify-between px-1 pb-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  <span>Sponsored · {unit.network.replace(/_/g, ' ')}</span>
                  <span className="truncate max-w-[180px]">{placement}</span>
                </div>
              )}

              {isValidAdSense ? (
                <div className="w-full overflow-hidden rounded-xl">
                  <GoogleAdSenseIns clientId={resolvedClient} slotId={resolvedSlot} format={unit.format} />
                </div>
              ) : hasThirdPartyHtml ? (
                <iframe
                  sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                  srcDoc={sandboxSrcDoc}
                  title={unit.name}
                  className="w-full border-0 rounded-xl overflow-hidden bg-transparent"
                  style={{ height: `${dims.heightPx}px` }}
                />
              ) : (
                <a
                  href={safeHref}
                  target={safeHref.startsWith('http') ? '_blank' : undefined}
                  rel={safeHref.startsWith('http') ? 'noopener noreferrer sponsored' : undefined}
                  onClick={(e) => handleInternalOrExternalClick(unit, e)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl p-3 transition ${
                    isBlue
                      ? 'bg-blue-50/70 hover:bg-blue-100/70'
                      : isLight
                      ? 'bg-slate-50 hover:bg-slate-100'
                      : 'bg-zinc-900/70 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {safeImg && (
                      <img
                        src={safeImg}
                        alt={unit.fallbackHeadline || unit.name}
                        className="w-16 h-11 rounded-lg object-cover shrink-0 border border-zinc-700/40"
                      />
                    )}
                    <div className="min-w-0">
                      <span className={`font-heading font-bold text-xs sm:text-sm block truncate ${isLight || isBlue ? 'text-slate-900' : 'text-white'}`}>
                        {unit.fallbackHeadline || unit.name}
                      </span>
                      <span className={`text-[11px] flex items-center gap-1 ${isLight || isBlue ? 'text-slate-500' : 'text-zinc-400'}`}>
                        <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                        <span className="truncate">Apex Tesla Partner Placement</span>
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                      isBlue
                        ? 'bg-blue-600 text-white'
                        : 'bg-red-600 text-white'
                    }`}
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
