import React, { useMemo, useState } from 'react';
import { Award, ExternalLink, ShieldCheck, Star, TrendingUp, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PartnerBrand } from '../types';
import { PartnerLogoMark } from './PartnersShowcase';

export const PartnersPage: React.FC = () => {
  const { partnersCatalog } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const activePartners = useMemo(
    () => partnersCatalog.filter((p) => p.isActive !== false && p.enabled !== false),
    [partnersCatalog]
  );

  const normalizeCategoryGroup = (cat: string) => {
    if (cat.includes('Crypto')) return 'Crypto & Settlement';
    if (cat.includes('Social')) return 'Social & Media';
    if (cat.includes('EV') || cat.includes('Electric')) return 'EV & Fleet Tech';
    if (cat.includes('Financ')) return 'Institutional Finance';
    return cat;
  };

  const filteredPartners = useMemo(() => {
    if (selectedCategory === 'All') return activePartners;
    return activePartners.filter((p) => normalizeCategoryGroup(p.category) === selectedCategory);
  }, [activePartners, selectedCategory]);

  const getPortfolioUsd = (p: PartnerBrand) =>
    Number(p.portfolioAllocationUsd ?? p.portfolioInvestmentUsd ?? p.portfolioInvestedUsd ?? 0);

  const totalPortfolio = activePartners.reduce((sum, p) => sum + getPortfolioUsd(p), 0);
  const avgRating =
    activePartners.length > 0
      ? activePartners.reduce((sum, p) => sum + (Number(p.rating ?? p.ratingStars) || 5), 0) / activePartners.length
      : 5.0;

  const categories = ['All', 'Crypto & Settlement', 'Social & Media', 'EV & Fleet Tech', 'Institutional Finance'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 border border-zinc-800 p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Award className="w-4 h-4" /> Strategic Liquidity, EV &amp; Media Alliance
            </span>
            <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
              Apex Tesla Hub Global Partners
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Verified blockchain networks, social amplification platforms, EV hardware innovators, and institutional asset managers holding active liquidity portfolios and co-signed settlement channels with Apex Tesla Hub.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
              <Users className="w-5 h-5 text-red-400 mx-auto mb-1" />
              <p className="text-xl font-heading font-extrabold text-white">{activePartners.length}</p>
              <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Verified Partners</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
              <TrendingUp className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <p className="text-xl font-heading font-extrabold text-emerald-400 font-mono">
                ${(totalPortfolio / 1_000_000).toFixed(1)}M
              </p>
              <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Partner Portfolios</p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400 mx-auto mb-1" />
              <p className="text-xl font-heading font-extrabold text-amber-300 font-mono">
                {avgRating.toFixed(2)}★
              </p>
              <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Partner Rating</p>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950/40'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Partner Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredPartners.map((partner: PartnerBrand) => {
          const rating = Number(partner.rating ?? partner.ratingStars ?? 5);
          const since = partner.partnershipSince || partner.partnerSince || '2024';
          const attribution =
            partner.reviewerAttribution ||
            [partner.reviewerName, partner.reviewerRole || partner.reviewerTitle].filter(Boolean).join(', ') ||
            'Executive Partner Desk';
          const recommendation =
            partner.recommendationNote ||
            partner.reviewHeadline ||
            'Verified partner endorsement & institutional alignment';
          const portfolioUsd = getPortfolioUsd(partner);
          return (
            <article
              key={partner.id}
              className="rounded-3xl bg-zinc-900/75 border border-zinc-800 hover:border-zinc-700 p-6 space-y-5 transition shadow-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <PartnerLogoMark partner={partner} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-heading font-bold text-white">{partner.name}</h2>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                        Since {since}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{partner.tagline || partner.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 shrink-0">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-zinc-700'
                      }`}
                    />
                  ))}
                  <span className="text-xs font-bold text-amber-300 ml-1">{rating.toFixed(1)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Partner Bio &amp; Operational Synergy
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{partner.bio}</p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/90 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Official Partner Review &amp; Recommendation
                  </span>
                  <span className="text-zinc-500 font-mono">{partner.category}</span>
                </div>
                <p className="text-xs text-zinc-200 italic leading-relaxed">
                  &ldquo;{partner.reviewQuote}&rdquo;
                </p>
                <p className="text-[11px] text-zinc-400 font-mono">
                  — {attribution}
                </p>
                <p className="text-[11px] text-amber-300/90 pt-1">
                  <strong>Recommendation:</strong> {recommendation}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                    Verified Portfolio / Liquidity Commitment
                  </p>
                  <p className="text-lg font-heading font-extrabold text-emerald-400 font-mono">
                    ${portfolioUsd.toLocaleString()} USD{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      ({partner.portfolioLabel || 'Active Custody & Fleet Allocation'})
                    </span>
                  </p>
                </div>
                {partner.websiteUrl && (
                  <a
                    href={partner.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 flex items-center gap-1.5"
                  >
                    <span>Visit Network</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
