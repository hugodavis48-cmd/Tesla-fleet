import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Star, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PartnerBrand } from '../types';

export const PartnerLogoMark: React.FC<{ partner: PartnerBrand; size?: 'sm' | 'lg' }> = ({
  partner,
  size = 'sm',
}) => {
  const dim = size === 'lg' ? 'w-12 h-12 text-lg' : 'w-10 h-10 text-sm';
  const symbol =
    partner.logoSymbol ||
    partner.shortCode ||
    (partner.logoType === 'bitcoin'
      ? '₿'
      : partner.logoType === 'usdt'
      ? '₮'
      : partner.logoType === 'tron'
      ? 'TRX'
      : partner.logoType === 'xrp'
      ? 'XRP'
      : partner.logoType === 'x'
      ? '𝕏'
      : partner.logoType === 'tiktok'
      ? 'TT'
      : partner.name.slice(0, 3).toUpperCase());
  return (
    <div
      className={`${dim} rounded-2xl flex items-center justify-center font-heading font-black text-white shadow-inner shrink-0 border border-white/15`}
      style={{
        background: `linear-gradient(135deg, ${partner.accentColor || '#ef4444'} 0%, #09090b 120%)`,
      }}
    >
      {symbol}
    </div>
  );
};

interface PartnersShowcaseProps {
  onOpenPartnersPage: () => void;
}

export const PartnersShowcase: React.FC<PartnersShowcaseProps> = ({ onOpenPartnersPage }) => {
  const { partnersCatalog, featureToggles } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const visiblePartners = partnersCatalog.filter(
    (p) =>
      p.isActive !== false &&
      p.enabled !== false &&
      (p.featuredOnHome ?? p.isFeatured ?? true)
  );

  useEffect(() => {
    if (paused || visiblePartners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % visiblePartners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, visiblePartners.length]);

  if (featureToggles.enablePartnersPage === false || visiblePartners.length === 0) {
    return null;
  }

  const getPortfolioUsd = (p: PartnerBrand) =>
    Number(p.portfolioAllocationUsd ?? p.portfolioInvestmentUsd ?? p.portfolioInvestedUsd ?? 0);

  const totalPortfolioM = visiblePartners.reduce((s, p) => s + getPortfolioUsd(p), 0);
  const activePartner = visiblePartners[activeIndex % visiblePartners.length];

  return (
    <section
      className="py-12 px-4 sm:px-6 max-w-7xl mx-auto"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 border border-zinc-800/90 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="apex-3d-stage space-y-1.5">
            <div className="apex-3d-badge inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold uppercase tracking-widest text-amber-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Global Ecosystem &amp; Liquidity Partners</span>
            </div>
            <h2 className="apex-3d-text-kinetic block text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight">
              Backed by Crypto Networks, Media Giants &amp; EV Leaders
            </h2>
            <p className="apex-3d-sub text-xs sm:text-sm text-zinc-400 max-w-2xl">
              Over <span className="text-emerald-400 font-bold font-mono">${(totalPortfolioM / 1_000_000).toFixed(1)}M+</span> in institutional liquidity, custody infrastructure, and media velocity partnered across Apex Tesla Hub.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveIndex((idx) => (idx - 1 + visiblePartners.length) % visiblePartners.length)
              }
              className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
              aria-label="Previous partner slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((idx) => (idx + 1) % visiblePartners.length)}
              className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
              aria-label="Next partner slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPartnersPage}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition"
            >
              <span>All Partners &amp; Reviews</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Continuous Brand Logo Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {visiblePartners.map((partner, idx) => {
            const selected = idx === activeIndex % visiblePartners.length;
            return (
              <button
                key={partner.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                  selected
                    ? 'bg-zinc-900 border-red-500/60 shadow-lg shadow-red-950/30'
                    : 'bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <PartnerLogoMark partner={partner} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{partner.name}</p>
                  <p className="text-[10px] text-zinc-400 font-mono truncate">{partner.category}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Spotlight Active Partner Card */}
        {activePartner && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 p-5 rounded-2xl bg-zinc-950/90 border border-zinc-800/90">
            <div className="lg:col-span-2 space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <PartnerLogoMark partner={activePartner} size="lg" />
                <div>
                  <h3 className="text-lg font-heading font-bold text-white">
                    {activePartner.name}
                  </h3>
                  <p className="text-xs text-zinc-400">{activePartner.tagline || activePartner.category}</p>
                </div>
                <div className="ml-auto flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-xl">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.round(activePartner.rating ?? activePartner.ratingStars ?? 5)
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-zinc-600'
                      }`}
                    />
                  ))}
                  <span className="text-xs font-bold text-amber-300 ml-1">
                    {Number(activePartner.rating ?? activePartner.ratingStars ?? 5).toFixed(1)}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                &ldquo;{activePartner.reviewQuote}&rdquo;
              </p>
              <p className="text-[11px] text-zinc-500 font-mono">
                — {activePartner.reviewerAttribution || [activePartner.reviewerName, activePartner.reviewerRole || activePartner.reviewerTitle].filter(Boolean).join(', ')}
                {activePartner.recommendationNote || activePartner.reviewHeadline
                  ? ` · ${activePartner.recommendationNote || activePartner.reviewHeadline}`
                  : ''}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">
                  Active Portfolio &amp; Allocation with Apex
                </p>
                <p className="text-2xl font-heading font-extrabold text-emerald-400 font-mono mt-1 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>${getPortfolioUsd(activePartner).toLocaleString()}</span>
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  {activePartner.portfolioLabel || `${activePartner.category} Allocation`}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPartnersPage}
                className="w-full py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Inspect Partner Profile</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
