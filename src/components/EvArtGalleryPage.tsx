import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Layers,
  Maximize2,
  Lock,
  Unlock,
  FileDown,
  Search,
  X,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Tag,
  Eye,
  Cpu,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { EvArtConceptItem } from '../types';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { ShareEarnBar } from './ShareEarnBar';

interface EvArtGalleryPageProps {
  onOpenAuth?: () => void;
  onOpenDeposit?: () => void;
  onNavigate?: (tab: string) => void;
}

export const EvArtGalleryPage: React.FC<EvArtGalleryPageProps> = ({
  onOpenAuth,
  onOpenDeposit,
  onNavigate,
}) => {
  const {
    evArtCatalog,
    digitalProducts,
    digitalPurchases,
    currentUser,
    balances,
    formatCurrency,
    purchaseDigitalProducts,
    downloadDigitalProductFile,
    featureToggles,
    showToast,
  } = useApp();
  const { isLight, isBlue } = useTheme();

  const [filterKind, setFilterKind] = useState<'all' | 'ev_concept' | 'nft'>('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dossierItem, setDossierItem] = useState<EvArtConceptItem | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<EvArtConceptItem | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [lightboxSlides, setLightboxSlides] = useState<LightboxImageItem[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxEnabled = featureToggles.enableImageLightbox !== false;

  const activeCatalog = useMemo(
    () => (evArtCatalog || []).filter((item) => item && item.isActive !== false),
    [evArtCatalog]
  );

  const ownedDigitalIds = useMemo(() => {
    const ids = new Set<string>();
    digitalPurchases.forEach((p) => {
      if (p.status === 'paid') ids.add(p.productId);
    });
    digitalProducts.forEach((p) => {
      if (p.hasAccess) ids.add(p.id);
    });
    return ids;
  }, [digitalPurchases, digitalProducts]);

  const counts = useMemo(() => {
    const evCount = activeCatalog.filter((x) => x.kind === 'ev_concept').length;
    const nftCount = activeCatalog.filter((x) => x.kind === 'nft').length;
    return { total: activeCatalog.length, evCount, nftCount };
  }, [activeCatalog]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeCatalog.filter((item) => {
      if (filterKind !== 'all' && item.kind !== filterKind) return false;
      if (featuredOnly && !item.isFeatured) return false;
      if (!q) return true;
      const hay = [
        item.title,
        item.subtitle,
        item.innovationTheme,
        item.description,
        item.editionNumber || '',
        item.rarity || '',
        ...(item.specs || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeCatalog, filterKind, featuredOnly, searchQuery]);

  const openAuthGate = (message: string) => {
    showToast(message, 'info');
    if (onOpenAuth) onOpenAuth();
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:require-auth'));
    }
  };

  const openPlatesLightbox = (item: EvArtConceptItem, startIndex = 0) => {
    if (!lightboxEnabled) return;
    const plates =
      item.plates && item.plates.length > 0
        ? item.plates
        : [
            {
              id: `${item.id}-plate-1`,
              plateNumber: 1,
              title: item.title,
              cameraAngle: 'Hero Render',
              lightingNote: item.innovationTheme,
              imageUrl: item.coverImageUrl,
            },
          ];

    setLightboxSlides(
      plates.map((plate, idx) => ({
        url: sanitizeDisplayUrl(plate.imageUrl, `/ev-art/${item.id}-plate-${idx + 1}.svg`),
        title: plate.title || `${item.title} — Plate ${idx + 1}`,
        subtitle: `${plate.cameraAngle} · ${plate.lightingNote}`,
        badge:
          item.kind === 'nft'
            ? `NFT ${item.rarity || '1/1'} · Plate ${idx + 1}/${plates.length}`
            : `EV Concept · Plate ${idx + 1}/${plates.length}`,
      }))
    );
    setLightboxIndex(startIndex);
  };

  const isOwned = (item: EvArtConceptItem) =>
    Boolean(item.linkedDigitalProductId && ownedDigitalIds.has(item.linkedDigitalProductId));

  const handleUnlockOrDownload = async (item: EvArtConceptItem) => {
    if (!currentUser) {
      openAuthGate('Sign in or register to unlock and download 6-plate Collector PDFs.');
      return;
    }
    const productId = item.linkedDigitalProductId;
    if (!productId) {
      showToast('This artwork is linked for viewing only.', 'info');
      return;
    }
    if (ownedDigitalIds.has(productId)) {
      setDownloadingId(item.id);
      try {
        await downloadDigitalProductFile(productId, `${item.slug || item.id}-6-plate-compendium`);
      } finally {
        setDownloadingId(null);
      }
      return;
    }
    setCouponCode('');
    setCheckoutItem(item);
  };

  const handleConfirmPurchase = async () => {
    if (!checkoutItem) return;
    if (!currentUser) {
      openAuthGate('Please sign in first.');
      return;
    }
    if (balances.usd < checkoutItem.priceUsd && !couponCode.trim()) {
      showToast(
        `Insufficient wallet balance (${formatCurrency(balances.usd)}). Deposit funds to unlock "${checkoutItem.title}".`,
        'error'
      );
      if (onOpenDeposit) onOpenDeposit();
      return;
    }
    setIsPurchasing(true);
    try {
      const res = await purchaseDigitalProducts(
        [checkoutItem.linkedDigitalProductId],
        couponCode.trim() || undefined
      );
      if (res.success) {
        const bought = checkoutItem;
        setCheckoutItem(null);
        setCouponCode('');
        setDossierItem(bought);
      } else if (res.message.toLowerCase().includes('insufficient') && onOpenDeposit) {
        onOpenDeposit();
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <div className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Studio Gallery Hero Header */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 ${
          isLight || isBlue
            ? 'bg-white border-slate-200 shadow-lg'
            : 'bg-gradient-to-br from-zinc-950 via-zinc-900/80 to-black border-zinc-800 shadow-2xl'
        }`}
      >
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apex Design Atelier · 8K Collector Editions</span>
            </span>
            <span className="text-zinc-500">•</span>
            <span className="text-amber-400">6 Plates Per Concept · Compiled Pay-Gated PDFs</span>
          </div>
          <h1
            className={`font-heading font-black text-3xl sm:text-5xl tracking-tight ${
              isLight || isBlue ? 'text-slate-900' : 'text-white'
            }`}
          >
            EV INNOVATION ART &amp; 1/1 NFT GALLERY
          </h1>
          <p className={`text-sm leading-relaxed ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'}`}>
            Explore 10 ultra-high-definition electric vehicle architectural concepts (coastal hypercars, brutalist shooting-brakes, hubless volcanic expeditions, solar pavilions &amp; more) alongside 10 unique collector NFT artworks. Every release includes 6 high-resolution visual plates in our Lightbox and a downloadable Collector PDF Compendium in the Storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onNavigate && (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('apex:shop-category', { detail: { category: 'ev_art' } })
                  );
                }
                onNavigate('shop');
              }}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-2 cursor-pointer transition"
            >
              <FileDown className="w-4 h-4 text-cyan-400" />
              <span>View in Digital Store</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all' as const, label: `All Collections (${counts.total})` },
            { key: 'ev_concept' as const, label: `EV Innovation Art (${counts.evCount})` },
            { key: 'nft' as const, label: `NFT Art Editions (${counts.nftCount})` },
          ].map((tab) => {
            const active = filterKind === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterKind(tab.key)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? isBlue
                      ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                      : 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950/40'
                    : isLight || isBlue
                    ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setFeaturedOnly((p) => !p)}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              featuredOnly
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : isLight || isBlue
                ? 'bg-white border-slate-200 text-slate-600'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            Featured Only
          </button>
        </div>

        <div className="relative w-full lg:w-80 shrink-0">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Coastal Cruiser, Solar, NFT..."
            className={`w-full pl-10 pr-9 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-cyan-500 ${
              isLight || isBlue
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear art search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Gallery Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-12 text-center space-y-3">
          <Layers className="w-9 h-9 text-zinc-600 mx-auto" />
          <h3 className="font-heading font-bold text-lg text-white">No art concepts match your filter</h3>
          <p className="text-xs text-zinc-400">Clear your search query or switch between EV Art &amp; NFT Editions.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterKind('all');
              setFeaturedOnly(false);
            }}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            Reset Gallery Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const owned = isOwned(item);
            const plates = item.plates || [];
            const heroUrl = sanitizeDisplayUrl(
              item.coverImageUrl || plates[0]?.imageUrl,
              '/img-cybertruck-awd.jpg'
            );
            const isNft = item.kind === 'nft';

            return (
              <article
                key={item.id}
                className={`group rounded-3xl border overflow-hidden flex flex-col justify-between transition-all ${
                  isLight || isBlue
                    ? 'bg-white border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-xl'
                    : 'bg-zinc-950 border-zinc-800 hover:border-cyan-500/45 shadow-2xl'
                }`}
              >
                <div>
                  {/* Primary Hero Artwork Frame — Zero Pill Clutter */}
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={heroUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== `${window.location.origin}/img-cybertruck-awd.jpg`) {
                          e.currentTarget.src = '/img-cybertruck-awd.jpg';
                        }
                      }}
                      onClick={() => openPlatesLightbox(item, 0)}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500 cursor-zoom-in"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => openPlatesLightbox(item, 0)}
                      aria-label={`Inspect all ${plates.length || 6} plates of ${item.title} in lightbox`}
                      className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-xl bg-black/80 hover:bg-cyan-600 border border-zinc-700 text-white text-[11px] font-mono font-bold flex items-center gap-1.5 backdrop-blur-md cursor-pointer transition"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>{plates.length || 6} Plates</span>
                    </button>
                  </div>

                  {/* Interactive 6-Plate Strip */}
                  <div
                    className={`px-3 py-2.5 border-b grid grid-cols-6 gap-1.5 ${
                      isLight || isBlue ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/50 border-zinc-900'
                    }`}
                  >
                    {plates.slice(0, 6).map((plate, pIdx) => (
                      <button
                        key={plate.id || `${item.id}-p-${pIdx}`}
                        type="button"
                        onClick={() => openPlatesLightbox(item, pIdx)}
                        title={`${plate.title} — ${plate.cameraAngle}`}
                        aria-label={`Open plate ${pIdx + 1} of ${item.title}`}
                        className="relative aspect-[4/3] rounded-md overflow-hidden border border-zinc-800 hover:border-cyan-400 transition cursor-pointer bg-black"
                      >
                        <img
                          src={sanitizeDisplayUrl(plate.imageUrl, '/img-cybertruck-awd.jpg')}
                          alt={plate.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover hover:scale-110 transition duration-300"
                        />
                      </button>
                    ))}
                  </div>

                  {/* Clean Metadata & Spec Content */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span
                        className={`font-bold truncate ${
                          isNft ? 'text-purple-400' : 'text-cyan-400'
                        }`}
                      >
                        {isNft
                          ? `NFT 1/1 · ${item.rarity || 'Collector'} · ${item.tokenStandard || 'ERC-721'}`
                          : `EV ART · ${item.resolutionLabel || '8K UHD · 6 Plates'}`}
                      </span>
                      <span className="text-zinc-500 shrink-0 tabular-nums">
                        {item.editionNumber || 'Ed. 01'}
                      </span>
                    </div>

                    <h2
                      className={`font-heading font-black text-lg leading-snug ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </h2>

                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      {item.innovationTheme}
                    </p>

                    <p
                      className={`text-xs leading-relaxed line-clamp-2 ${
                        isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'
                      }`}
                    >
                      {item.description}
                    </p>

                    {item.specs && item.specs.length > 0 && (
                      <p className="text-[11px] text-zinc-400 font-mono truncate pt-1">
                        {item.specs.slice(0, 3).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pricing & Pay-Gated PDF Download Footer */}
                <div
                  className={`px-5 py-4 border-t space-y-3 ${
                    isLight || isBlue
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-zinc-900 bg-zinc-900/35'
                  }`}
                >
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        6-Plate Compiled PDF Pack
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`font-heading font-black text-2xl tabular-nums ${
                            isLight || isBlue ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {formatCurrency(item.priceUsd)}
                        </span>
                        {item.originalPriceUsd && item.originalPriceUsd > item.priceUsd && (
                          <span className="text-xs text-zinc-500 line-through tabular-nums">
                            {formatCurrency(item.originalPriceUsd)}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-mono font-bold flex items-center gap-1 ${
                        owned ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {owned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{owned ? 'Unlocked' : 'Pay-Gated PDF'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDossierItem(item)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        isLight || isBlue
                          ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      <span>6-Plate Dossier</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingId === item.id}
                      onClick={() => void handleUnlockOrDownload(item)}
                      className={`py-2.5 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                        owned
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : isBlue
                          ? 'bg-blue-600 hover:bg-blue-700'
                          : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500'
                      }`}
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>
                        {downloadingId === item.id
                          ? 'Preparing PDF...'
                          : owned
                          ? 'Download PDF'
                          : 'Unlock PDF'}
                      </span>
                    </button>
                  </div>

                  <ShareEarnBar
                    compact
                    tab="ev-art"
                    itemId={item.id}
                    itemType="ev_art"
                    itemTitle={item.title}
                    slug={item.slug}
                    summary={item.subtitle}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 6-Plate Full Collector Dossier Modal */}
      {dossierItem && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => setDossierItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase text-cyan-400">
                  {dossierItem.kind === 'nft'
                    ? `NFT Collector Dossier · ${dossierItem.tokenStandard || 'ERC-721'} · ${dossierItem.rarity || '1/1'}`
                    : `EV Innovation Art Compendium · ${dossierItem.resolutionLabel || '8K UHD'}`}
                </p>
                <h2 className="font-heading font-black text-lg sm:text-xl text-white truncate">
                  {dossierItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDossierItem(null)}
                aria-label="Close dossier modal"
                className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <p className="text-sm text-zinc-300 leading-relaxed">{dossierItem.description}</p>

              {/* Specs & Provenance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(dossierItem.specs || []).slice(0, 4).map((sp, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-200 flex items-center gap-2"
                  >
                    <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{sp}</span>
                  </div>
                ))}
              </div>

              {dossierItem.provenanceHash && (
                <div className="px-4 py-3 rounded-2xl bg-purple-950/30 border border-purple-500/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-purple-300 font-bold">On-Chain Provenance Hash:</span>
                  <span className="text-zinc-300 break-all">{dossierItem.provenanceHash}</span>
                </div>
              )}

              {/* All 6 Gallery Plates with Lightbox Click */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-sm text-white">
                    Complete 6-Plate Visual Portfolio (Click any plate for Lightbox Zoom)
                  </h3>
                  <button
                    type="button"
                    onClick={() => openPlatesLightbox(dossierItem, 0)}
                    className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Launch Slideshow Lightbox</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(dossierItem.plates || []).slice(0, 6).map((plate, idx) => (
                    <div
                      key={plate.id || idx}
                      onClick={() => openPlatesLightbox(dossierItem, idx)}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden hover:border-cyan-500/50 transition cursor-zoom-in"
                    >
                      <div className="aspect-[4/3] bg-black overflow-hidden">
                        <img
                          src={sanitizeDisplayUrl(plate.imageUrl, '/img-cybertruck-awd.jpg')}
                          alt={plate.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover hover:scale-105 transition duration-300"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <p className="text-xs font-bold text-white truncate">{plate.title}</p>
                        <p className="text-[11px] font-mono text-cyan-400 truncate">{plate.cameraAngle}</p>
                        <p className="text-[11px] text-zinc-400 line-clamp-2">{plate.lightingNote}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <ShareEarnBar
                tab="ev-art"
                itemId={dossierItem.id}
                itemType="ev_art"
                itemTitle={dossierItem.title}
                slug={dossierItem.slug}
                summary={dossierItem.subtitle}
              />
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/90 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">
                  Compiled 6-Plate PDF Compendium
                </span>
                <span className="font-heading font-black text-2xl text-white tabular-nums">
                  {formatCurrency(dossierItem.priceUsd)}
                </span>
              </div>

              <button
                type="button"
                disabled={downloadingId === dossierItem.id}
                onClick={() => void handleUnlockOrDownload(dossierItem)}
                className={`px-5 py-3 rounded-xl text-white font-bold text-xs flex items-center gap-2 cursor-pointer ${
                  isOwned(dossierItem)
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500'
                }`}
              >
                <FileDown className="w-4 h-4" />
                <span>
                  {isOwned(dossierItem)
                    ? 'Download Compiled 6-Plate PDF Now'
                    : `Purchase & Unlock PDF (${formatCurrency(dossierItem.priceUsd)})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pay-Gated Checkout Modal */}
      {checkoutItem && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setCheckoutItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-zinc-950 border border-zinc-800 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase text-cyan-400">
                  Instant Collector PDF Checkout
                </p>
                <h3 className="font-heading font-black text-lg text-white">{checkoutItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Included Plates:</span>
                <span className="font-mono font-bold text-white">6 High-Res Plates in PDF</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Your USD Vault Balance:</span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(balances.usd)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                <span className="font-bold text-white">Total Price:</span>
                <span className="font-heading font-black text-xl text-white tabular-nums">
                  {formatCurrency(checkoutItem.priceUsd)}
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5 mb-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                <span>Promo Coupon Code (Optional)</span>
              </label>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Enter voucher or coupon code..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Unlocks immediately in your Dashboard Downloads Vault &amp; triggers PDF delivery.</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {balances.usd < checkoutItem.priceUsd && onOpenDeposit ? (
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutItem(null);
                    onOpenDeposit();
                  }}
                  className="col-span-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Wallet className="w-4 h-4" />
                  <span>Deposit Funds to Wallet</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCheckoutItem(null)}
                    className="py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isPurchasing}
                    onClick={() => void handleConfirmPurchase()}
                    className="py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isPurchasing ? 'Unlocking...' : 'Confirm & Unlock PDF'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Plate Lightbox Viewer */}
      <ImageLightbox
        isOpen={lightboxEnabled && lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        initialIndex={lightboxIndex ?? 0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={featureToggles.enableLightboxThumbnails !== false}
        images={lightboxSlides}
      />
    </div>
  );
};
