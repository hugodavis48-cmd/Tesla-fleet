import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  Lock,
  Unlock,
  FileDown,
  Maximize2,
  Share2,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  X,
  ArrowRight,
  Layers,
  Tag,
  Wallet,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIGITAL_PRODUCT_CATEGORIES } from '../data/digitalProducts';
import type { DigitalProduct } from '../types';
import { ReviewComponent } from './ReviewComponent';
import { ImageLightbox } from './ImageLightbox';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

interface DigitalProductsMarketplaceProps {
  onOpenAuth?: () => void;
  onOpenDeposit?: () => void;
}

export const DigitalProductsMarketplace: React.FC<DigitalProductsMarketplaceProps> = ({
  onOpenAuth,
  onOpenDeposit,
}) => {
  const {
    digitalProducts,
    digitalPurchases,
    currentUser,
    balances,
    reviews,
    formatCurrency,
    selectedCurrencyCode,
    purchaseDigitalProducts,
    downloadDigitalProductFile,
    shareDigitalProduct,
    showToast,
    featureToggles,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'featured' | 'bestseller' | 'rating' | 'price_asc' | 'price_desc'>('featured');
  const [activeProduct, setActiveProduct] = useState<DigitalProduct | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [lightboxSlides, setLightboxSlides] = useState<
    Array<{ url: string; title?: string; subtitle?: string; badge?: string }>
  >([]);
  const [lightboxOpenIndex, setLightboxOpenIndex] = useState<number | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<DigitalProduct | null>(null);
  const [couponCode, setCouponCode] = useState<string>('');
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const ownedProductIds = useMemo(() => {
    const ids = new Set<string>();
    digitalPurchases.forEach((p) => {
      if (p.status === 'paid') ids.add(p.productId);
    });
    digitalProducts.forEach((p) => {
      if (p.hasAccess) ids.add(p.id);
    });
    return ids;
  }, [digitalPurchases, digitalProducts]);

  // Deep-link support: ?dp=dp-01 or ?dp=slug and live apex:shop-category selection
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncDpFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const dp = params.get('dp');
      if (dp && digitalProducts.length > 0) {
        const match = digitalProducts.find((p) => p.id === dp || p.slug === dp);
        if (match) {
          setActiveProduct(match);
          setActiveSlideIndex(0);
        }
      }
    };
    syncDpFromUrl();

    const onShopCategory = (e: Event) => {
      const custom = e as CustomEvent<{ category?: string; dp?: string }>;
      if (custom.detail?.dp && digitalProducts.length > 0) {
        const match = digitalProducts.find(
          (p) => p.id === custom.detail.dp || p.slug === custom.detail.dp
        );
        if (match) {
          setActiveProduct(match);
          setActiveSlideIndex(0);
        }
      }
    };
    window.addEventListener('apex:shop-category', onShopCategory);
    window.addEventListener('popstate', syncDpFromUrl);
    return () => {
      window.removeEventListener('apex:shop-category', onShopCategory);
      window.removeEventListener('popstate', syncDpFromUrl);
    };
  }, [digitalProducts]);

  const activeCatalog = useMemo(
    () => digitalProducts.filter((p) => p && p.isActive !== false),
    [digitalProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeCatalog.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      const hay = [
        p.title,
        p.subtitle,
        p.category,
        p.format,
        p.compatibility,
        p.description,
        ...(p.searchTags || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'bestseller') return (b.salesCount || 0) - (a.salesCount || 0);
      if (sortBy === 'rating') return (b.rating || 4.8) - (a.rating || 4.8);
      if (sortBy === 'price_asc') return a.priceUsd - b.priceUsd;
      if (sortBy === 'price_desc') return b.priceUsd - a.priceUsd;
      // featured first, then sales
      const fa = a.isFeatured ? 1 : 0;
      const fb = b.isFeatured ? 1 : 0;
      if (fb !== fa) return fb - fa;
      return (b.salesCount || 0) - (a.salesCount || 0);
    });
  }, [activeCatalog, selectedCategory, searchQuery, sortBy]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    const activeTags = new Set((activeProduct.searchTags || []).map((t) => t.toLowerCase()));
    return activeCatalog
      .filter((p) => p.id !== activeProduct.id)
      .map((p) => {
        let score = p.category === activeProduct.category ? 10 : 0;
        (p.searchTags || []).forEach((t) => {
          if (activeTags.has(t.toLowerCase())) score += 3;
        });
        score += (p.salesCount || 0) * 0.001;
        return { p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.p);
  }, [activeProduct, activeCatalog]);

  const getProductRatingSummary = (prod: DigitalProduct) => {
    const itemReviews = reviews.filter((r) => r.targetId === prod.id && r.rating >= 3);
    if (itemReviews.length === 0) {
      return {
        avg: Number((prod.rating || 4.8).toFixed(1)),
        count: prod.reviewsCount || 12,
      };
    }
    const sum = itemReviews.reduce((s, r) => s + r.rating, 0);
    return {
      avg: Number((sum / itemReviews.length).toFixed(1)),
      count: itemReviews.length,
    };
  };

  const openAuthGate = (msg: string) => {
    showToast(msg, 'info');
    if (onOpenAuth) {
      onOpenAuth();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:require-auth'));
    }
  };

  const openLightboxForProduct = (prod: DigitalProduct, startIdx = 0) => {
    if (featureToggles.enableImageLightbox === false) return;
    const rawSlides =
      prod.galleryImages && prod.galleryImages.length > 0
        ? prod.galleryImages
        : [prod.previewImageUrl];
    setLightboxSlides(
      rawSlides.map((url, idx) => ({
        url,
        title: idx === 0 ? prod.title : `${prod.title} — Technical Blueprint`,
        subtitle: `${prod.category} · ${prod.format} · ${formatCurrency(prod.priceUsd)}`,
        badge: prod.format,
      }))
    );
    setLightboxOpenIndex(startIdx);
  };

  const handleOpenBuyCheckout = (prod: DigitalProduct) => {
    if (!currentUser) {
      openAuthGate('Sign in or create an account to purchase & unlock digital downloads.');
      return;
    }
    if (ownedProductIds.has(prod.id)) {
      setActiveProduct(prod);
      setActiveSlideIndex(0);
      return;
    }
    setCouponCode('');
    setCheckoutProduct(prod);
  };

  const handleConfirmPurchase = async () => {
    if (!checkoutProduct) return;
    if (!currentUser) {
      openAuthGate('Please sign in first.');
      return;
    }
    if (balances.usd < checkoutProduct.priceUsd && !couponCode.trim()) {
      showToast(
        `Insufficient wallet balance (${formatCurrency(balances.usd)}). Deposit funds to unlock "${checkoutProduct.title}".`,
        'error'
      );
      if (onOpenDeposit) onOpenDeposit();
      return;
    }
    setIsPurchasing(true);
    try {
      const res = await purchaseDigitalProducts([checkoutProduct.id], couponCode.trim() || undefined);
      if (res.success) {
        const bought = checkoutProduct;
        setCheckoutProduct(null);
        setCouponCode('');
        setActiveProduct({ ...bought, hasAccess: true });
      } else if (
        res.message.toLowerCase().includes('insufficient') &&
        onOpenDeposit
      ) {
        onOpenDeposit();
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleDownloadNow = async (prod: DigitalProduct) => {
    if (!currentUser) {
      openAuthGate('Sign in and purchase this item to access downloads.');
      return;
    }
    if (!ownedProductIds.has(prod.id)) {
      handleOpenBuyCheckout(prod);
      return;
    }
    setDownloadingId(prod.id);
    try {
      await downloadDigitalProductFile(prod.id, prod.slug || prod.title);
    } finally {
      setDownloadingId(null);
    }
  };

  const buildDigitalShareHref = (prod: DigitalProduct, platform: 'x' | 'wa' | 'tg' | 'fb') => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://apex-tesla.io';
    const shareUrl = `${origin}/?tab=shop&dp=${encodeURIComponent(prod.slug || prod.id)}`;
    const text = encodeURIComponent(`${prod.title} (${prod.format}) on Apex Tesla Digital Vault`);
    const urlEnc = encodeURIComponent(shareUrl);
    if (platform === 'x') return `https://twitter.com/intent/tweet?text=${text}&url=${urlEnc}`;
    if (platform === 'wa') return `https://api.whatsapp.com/send?text=${encodeURIComponent(`${prod.title} — ${shareUrl}`)}`;
    if (platform === 'tg') return `https://t.me/share/url?url=${urlEnc}&text=${text}`;
    return `https://www.facebook.com/sharer/sharer.php?u=${urlEnc}`;
  };

  const handleCopyShareLink = (prod: DigitalProduct) => {
    void shareDigitalProduct(prod.id);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://apex-tesla.io';
    const shareUrl = `${origin}/?tab=shop&dp=${encodeURIComponent(prod.slug || prod.id)}`;
    navigator.clipboard?.writeText(`${prod.title} — ${shareUrl}`);
    setCopiedId(prod.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === prod.id ? null : prev)), 1800);
    showToast(`Share link copied for "${prod.title}"!`, 'success');
  };

  const navigateToDashboardVault = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'dashboard' }));
    }
  };

  return (
    <div className="space-y-8">
      {/* Control Strip: Search, Sort, & Categories */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery ?? ''}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 30+ guides, DBC CAN tools, PPF vectors, fleet & TSLA tax kits..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs font-mono text-zinc-400">
              Showing <span className="text-white font-bold">{filteredProducts.length}</span> of{' '}
              {activeCatalog.length} releases
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-semibold text-zinc-200 focus:outline-none focus:border-red-500 cursor-pointer"
            >
              <option value="featured">Sort: Featured & Popular</option>
              <option value="bestseller">Sort: Most Downloaded</option>
              <option value="rating">Sort: Top Rated (3–5 ★)</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-red-600 text-white'
                : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            All Digital ({activeCatalog.length})
          </button>
          {DIGITAL_PRODUCT_CATEGORIES.map((cat) => {
            const count = activeCatalog.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Pay-Gate Security Strip */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-zinc-300">
          <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Pay-Gated Dashboard Vault:</strong> Download links, files &amp; license keys are withheld until checkout is confirmed on your signed-in account.
          </span>
        </div>
        {currentUser && ownedProductIds.size > 0 && (
          <button
            type="button"
            onClick={navigateToDashboardVault}
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>Open My Vault ({ownedProductIds.size})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Catalog Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-12 text-center space-y-3">
          <Search className="w-8 h-8 text-zinc-600 mx-auto" />
          <h3 className="font-heading font-bold text-lg text-white">No digital products match your search</h3>
          <p className="text-xs text-zinc-400">Clear your filter or browse all 30 EV technical guides &amp; tools.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const isOwned = ownedProductIds.has(product.id);
            const ratingMeta = getProductRatingSummary(product);
            const coverSrc = sanitizeDisplayUrl(product.previewImageUrl, `/digital-products/${product.id}.svg`);

            return (
              <article
                key={product.id}
                className="group rounded-3xl border border-zinc-800/90 bg-zinc-950 overflow-hidden hover:border-zinc-700 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* 4:3 Product Artwork with Lightbox trigger */}
                  <div className="relative aspect-[4/3] bg-zinc-900 overflow-hidden border-b border-zinc-800/80">
                    <img
                      src={coverSrc}
                      alt={product.title}
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith('/img-ev-hardware.jpg')) {
                          e.currentTarget.src = '/img-ev-hardware.jpg';
                        }
                      }}
                      onClick={() => openLightboxForProduct(product, 0)}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500 cursor-zoom-in"
                    />
                    {isOwned ? (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-600/90 text-white text-[10px] font-mono font-bold flex items-center gap-1 shadow">
                        <Unlock className="w-3 h-3" />
                        UNLOCKED
                      </span>
                    ) : product.isFeatured ? (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/80 border border-zinc-700 text-zinc-200 text-[10px] font-mono font-bold">
                        BEST SELLER
                      </span>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => openLightboxForProduct(product, 0)}
                      aria-label={`Zoom ${product.title} preview`}
                      className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/80 hover:bg-red-600 border border-zinc-700 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
                      <span className="truncate">
                        {product.format} · {product.fileSizeLabel} · {product.version}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProduct(product);
                          setActiveSlideIndex(0);
                        }}
                        className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold shrink-0 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{ratingMeta.avg}</span>
                        <span className="text-zinc-500 font-normal">({ratingMeta.count})</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveProduct(product);
                        setActiveSlideIndex(0);
                      }}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h3 className="font-heading font-bold text-base text-white group-hover:text-red-400 transition line-clamp-2">
                        {product.title}
                      </h3>
                    </button>

                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      {product.subtitle}
                    </p>

                    <div className="text-[11px] font-mono text-zinc-500 truncate pt-0.5">
                      {product.category} · {product.compatibility}
                    </div>
                  </div>
                </div>

                {/* Footer Pricing & Actions */}
                <div className="p-5 pt-3 border-t border-zinc-900 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-heading font-black text-2xl text-white tabular-nums">
                        {formatCurrency(product.priceUsd)}
                      </span>
                      {product.originalPriceUsd && product.originalPriceUsd > product.priceUsd && (
                        <span className="text-xs text-zinc-500 line-through tabular-nums">
                          {formatCurrency(product.originalPriceUsd)}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500">
                      {(product.salesCount || 0).toLocaleString()} unlocks
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProduct(product);
                        setActiveSlideIndex(0);
                      }}
                      className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold transition cursor-pointer"
                    >
                      Specs &amp; Reviews
                    </button>

                    {isOwned ? (
                      <button
                        type="button"
                        disabled={downloadingId === product.id}
                        onClick={() => void handleDownloadNow(product)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>{downloadingId === product.id ? 'Preparing...' : 'Download'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenBuyCheckout(product)}
                        className="py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock Now</span>
                      </button>
                    )}
                  </div>

                  {/* Clean Social Share Row */}
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-900/90 text-[10px] text-zinc-400">
                    <span className="font-mono">
                      Share ({product.sharesCount || 0})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={buildDigitalShareHref(product, 'x')}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void shareDigitalProduct(product.id)}
                        className="px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold"
                        title="Share on X"
                      >
                        𝕏
                      </a>
                      <a
                        href={buildDigitalShareHref(product, 'wa')}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void shareDigitalProduct(product.id)}
                        className="px-1.5 py-0.5 rounded bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30 font-bold"
                        title="Share on WhatsApp"
                      >
                        WA
                      </a>
                      <a
                        href={buildDigitalShareHref(product, 'tg')}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void shareDigitalProduct(product.id)}
                        className="px-1.5 py-0.5 rounded bg-sky-600/20 text-sky-300 hover:bg-sky-600/30 font-bold"
                        title="Share on Telegram"
                      >
                        TG
                      </a>
                      <a
                        href={buildDigitalShareHref(product, 'fb')}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => void shareDigitalProduct(product.id)}
                        className="px-1.5 py-0.5 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 font-bold"
                        title="Share on Facebook"
                      >
                        FB
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(product)}
                        className="p-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                        title="Copy Share Link"
                      >
                        {copiedId === product.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Share2 className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Digital Product Detail Modal: Lightbox Gallery, Related Products, 3-5 Star Reviews */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Modal Header */}
            <div className="sticky top-0 z-20 px-5 sm:px-7 py-4 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-zinc-400 truncate">
                  {activeProduct.category} · {activeProduct.format} · {activeProduct.version}
                </div>
                <h3 className="font-heading font-black text-base sm:text-xl text-white truncate">
                  {activeProduct.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Close product details"
                className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-8">
              {/* Contiguous 2-Column PDP Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* Left: Interactive Gallery & Lightbox Trigger */}
                <div className="lg:col-span-6 space-y-3">
                  {(() => {
                    const slides =
                      activeProduct.galleryImages && activeProduct.galleryImages.length > 0
                        ? activeProduct.galleryImages
                        : [activeProduct.previewImageUrl];
                    const currentSlide = sanitizeDisplayUrl(
                      slides[activeSlideIndex] || slides[0],
                      `/digital-products/${activeProduct.id}.svg`
                    );
                    return (
                      <>
                        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-zinc-800 bg-black group">
                          <img
                            src={currentSlide}
                            alt={activeProduct.title}
                            onClick={() => openLightboxForProduct(activeProduct, activeSlideIndex)}
                            className="w-full h-full object-cover cursor-zoom-in"
                          />
                          <button
                            type="button"
                            onClick={() => openLightboxForProduct(activeProduct, activeSlideIndex)}
                            className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-red-600 border border-zinc-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>Inspect Fullscreen</span>
                          </button>
                        </div>

                        {slides.length > 1 && (
                          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                            {slides.map((sUrl, idx) => (
                              <button
                                key={`${sUrl}-${idx}`}
                                type="button"
                                onClick={() => setActiveSlideIndex(idx)}
                                className={`w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                                  activeSlideIndex === idx
                                    ? 'border-red-500'
                                    : 'border-zinc-800 opacity-65 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={sanitizeDisplayUrl(sUrl, activeProduct.previewImageUrl)}
                                  alt={`Slide ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* Share Action Box */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-red-400" />
                      Share this digital kit ({activeProduct.sharesCount || 0} shares)
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(['x', 'wa', 'tg', 'fb'] as const).map((plat) => (
                        <a
                          key={plat}
                          href={buildDigitalShareHref(activeProduct, plat)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void shareDigitalProduct(activeProduct.id)}
                          className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 uppercase"
                        >
                          {plat}
                        </a>
                      ))}
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(activeProduct)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 uppercase cursor-pointer"
                      >
                        {copiedId === activeProduct.id ? 'Copied' : 'Copy Link'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Contiguous Purchase & Pay-Gate Module */}
                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <p className="text-sm text-zinc-300 leading-relaxed">{activeProduct.description}</p>
                  </div>

                  {/* Specs Table */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
                      <span className="text-[10px] font-mono text-zinc-500 block uppercase">Format &amp; Size</span>
                      <span className="font-bold text-white">{activeProduct.format} · {activeProduct.fileSizeLabel}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
                      <span className="text-[10px] font-mono text-zinc-500 block uppercase">Release Version</span>
                      <span className="font-bold text-white">{activeProduct.version}</span>
                    </div>
                    <div className="col-span-2 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800">
                      <span className="text-[10px] font-mono text-zinc-500 block uppercase">Compatibility</span>
                      <span className="font-semibold text-zinc-200">{activeProduct.compatibility}</span>
                    </div>
                  </div>

                  {/* What's Included */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
                      Package Deliverables &amp; Highlights
                    </h4>
                    <ul className="space-y-1.5 text-xs text-zinc-300">
                      {activeProduct.whatsIncluded.map((fileLabel, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="font-mono">{fileLabel}</span>
                        </li>
                      ))}
                      {activeProduct.highlights.slice(0, 3).map((hl, i) => (
                        <li key={`hl-${i}`} className="flex items-start gap-2 text-zinc-400">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Pricing & Checkout Box */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 block uppercase">
                          Instant Vault Price ({selectedCurrencyCode})
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-heading font-black text-3xl text-white tabular-nums">
                            {formatCurrency(activeProduct.priceUsd)}
                          </span>
                          {activeProduct.originalPriceUsd && (
                            <span className="text-sm text-zinc-500 line-through tabular-nums">
                              {formatCurrency(activeProduct.originalPriceUsd)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-mono text-emerald-400 font-bold block">
                          {ownedProductIds.has(activeProduct.id) ? 'VAULT UNLOCKED' : 'PAY-GATED RELEASE'}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {(activeProduct.salesCount || 0).toLocaleString()} verified buyers
                        </span>
                      </div>
                    </div>

                    {ownedProductIds.has(activeProduct.id) ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => void handleDownloadNow(activeProduct)}
                          disabled={downloadingId === activeProduct.id}
                          className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <FileDown className="w-4 h-4" />
                          <span>{downloadingId === activeProduct.id ? 'Preparing File...' : 'Download File Now'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProduct(null);
                            navigateToDashboardVault();
                          }}
                          className="py-3 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4 text-emerald-400" />
                          <span>Manage in Dashboard Vault</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenBuyCheckout(activeProduct)}
                        className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Purchase &amp; Unlock in Dashboard Vault ({formatCurrency(activeProduct.priceUsd)})</span>
                      </button>
                    )}

                    <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        Download files &amp; license keys are accessible only inside your signed-in User Dashboard after payment verification.
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Related Products Row */}
              {relatedProducts.length > 0 && (
                <div className="pt-6 border-t border-zinc-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-red-400" />
                      Related Digital Releases
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {relatedProducts.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => {
                          setActiveProduct(rel);
                          setActiveSlideIndex(0);
                        }}
                        className="text-left rounded-2xl border border-zinc-800 hover:border-red-500/60 bg-zinc-900/50 p-3 flex items-center gap-3 transition cursor-pointer"
                      >
                        <img
                          src={sanitizeDisplayUrl(rel.previewImageUrl, `/digital-products/${rel.id}.svg`)}
                          alt={rel.title}
                          className="w-16 h-12 rounded-xl object-cover border border-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-mono text-zinc-500 truncate">{rel.format}</div>
                          <div className="text-xs font-bold text-white truncate">{rel.title}</div>
                          <div className="text-xs font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">
                            {formatCurrency(rel.priceUsd)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3-5 Star Customer Ratings & Verified Reviews */}
              <div className="pt-4 border-t border-zinc-800">
                <ReviewComponent
                  targetType="product"
                  targetId={activeProduct.id}
                  targetName={activeProduct.title}
                  onOpenAuth={onOpenAuth}
                  minRating={3}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay-Gated Checkout Confirmation Modal */}
      {checkoutProduct && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => !isPurchasing && setCheckoutProduct(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                  Pay-Gated Vault Checkout
                </span>
                <h3 className="font-heading font-black text-lg text-white mt-0.5">
                  Confirm Digital Unlock
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !isPurchasing && setCheckoutProduct(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
              <img
                src={sanitizeDisplayUrl(checkoutProduct.previewImageUrl, `/digital-products/${checkoutProduct.id}.svg`)}
                alt={checkoutProduct.title}
                className="w-16 h-12 rounded-xl object-cover border border-zinc-700 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{checkoutProduct.title}</div>
                <div className="text-[11px] font-mono text-zinc-400">
                  {checkoutProduct.format} · {checkoutProduct.fileSizeLabel}
                </div>
              </div>
              <div className="font-heading font-black text-lg text-white tabular-nums">
                {formatCurrency(checkoutProduct.priceUsd)}
              </div>
            </div>

            {/* Optional Coupon */}
            <div>
              <label className="text-[11px] font-mono text-zinc-400 mb-1 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                Promo / Coupon Code (Optional)
              </label>
              <input
                type="text"
                value={couponCode ?? ''}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="e.g. APEXVIP or TESLA10"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Wallet Summary */}
            <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-400 flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-emerald-400" />
                Your USD Vault Balance:
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  balances.usd >= checkoutProduct.priceUsd ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatCurrency(balances.usd)}
              </span>
            </div>

            {balances.usd < checkoutProduct.priceUsd && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between gap-2">
                <span>Balance is below item price. Top up to complete payment.</span>
                {onOpenDeposit && (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutProduct(null);
                      onOpenDeposit();
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold shrink-0 cursor-pointer"
                  >
                    Deposit
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isPurchasing}
                onClick={() => setCheckoutProduct(null)}
                className="py-2.5 px-4 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPurchasing}
                onClick={() => void handleConfirmPurchase()}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{isPurchasing ? 'Verifying Payment...' : 'Pay & Unlock Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Store-Wide Digital 3-5 Star Reviews */}
      <ReviewComponent
        targetType="product"
        selectableTargets={activeCatalog.slice(0, 15).map((p) => ({ id: p.id, name: p.title }))}
        onOpenAuth={onOpenAuth}
        minRating={3}
      />

      {/* Image Lightbox */}
      <ImageLightbox
        isOpen={featureToggles.enableImageLightbox !== false && lightboxOpenIndex !== null}
        onClose={() => setLightboxOpenIndex(null)}
        initialIndex={lightboxOpenIndex ?? 0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={featureToggles.enableLightboxThumbnails !== false}
        images={lightboxSlides}
      />
    </div>
  );
};
