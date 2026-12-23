import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { PRODUCTS_CATALOG, RENTAL_FLEET } from '../data/mockData';
import {
  MARKETPLACE_CATEGORIES,
  PAID_SERVICE_ITEMS,
  PAID_WRAP_ITEMS,
  type MarketplaceCategoryKey,
} from '../data/marketplaceCatalog';
import type { ProductItem } from '../types';
import { ReviewComponent } from './ReviewComponent';
import { DigitalProductsMarketplace } from './DigitalProductsMarketplace';
import {
  ShoppingBag,
  Star,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
  X,
  Maximize2,
  FileDown,
  Cpu,
  Car,
  Wrench,
  Palette,
  TrendingUp,
  Search,
  Lock,
  Unlock,
  Store,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { ImageLightbox } from './ImageLightbox';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { ShareEarnBar } from './ShareEarnBar';

interface ProductShopProps {
  onOpenCart: () => void;
  onOpenDeposit: () => void;
  onOpenAuth?: () => void;
  onNavigate?: (tab: string) => void;
}

export const ProductShop: React.FC<ProductShopProps> = ({
  onOpenCart,
  onOpenDeposit,
  onOpenAuth,
  onNavigate,
}) => {
  const {
    addToCart,
    showToast,
    reviews,
    productsList,
    teslaCarListings,
    featuredStockPlans,
    investmentPools,
    currentUser,
    formatCurrency,
    selectedCurrencyCode,
    featureToggles,
    digitalProducts,
    digitalPurchases,
    evArtCatalog,
    ebooksCatalog,
    openStockTradeModal,
  } = useApp();
  const { isLight, isBlue } = useTheme();

  const productLightboxEnabled =
    featureToggles.enableImageLightbox !== false && featureToggles.enableProductLightbox !== false;

  const [activeCategory, setActiveCategory] = useState<MarketplaceCategoryKey>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const cat = (p.get('cat') || p.get('view') || '').toLowerCase();
      if (cat === 'digital' || p.get('dp')) return 'digital';
      if (cat === 'ev_art' || cat === 'ev-art') return 'ev_art';
      if (cat === 'ebooks') return 'ebooks';
      if (cat === 'hardware') return 'hardware';
      if (cat === 'vehicles') return 'vehicles';
      if (cat === 'services') return 'services';
      if (cat === 'wraps') return 'wraps';
      if (cat === 'rentals') return 'rentals';
      if (cat === 'yield' || cat === 'stocks') return 'yield';
    }
    return 'all';
  });

  const [hardwareSubCat, setHardwareSubCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [reviewingProduct, setReviewingProduct] = useState<ProductItem | null>(null);
  const [lightboxSlides, setLightboxSlides] = useState<
    Array<{ url: string; title?: string; subtitle?: string; badge?: string }>
  >([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const p = new URLSearchParams(window.location.search);
      const cat = (p.get('cat') || p.get('view') || '').toLowerCase();
      if (p.get('dp') || cat === 'digital') setActiveCategory('digital');
      else if (cat === 'ev_art' || cat === 'ev-art') setActiveCategory('ev_art');
      else if (cat === 'ebooks') setActiveCategory('ebooks');
      else if (cat === 'hardware') setActiveCategory('hardware');
      else if (cat === 'vehicles') setActiveCategory('vehicles');
      else if (cat === 'services') setActiveCategory('services');
      else if (cat === 'wraps') setActiveCategory('wraps');
      else if (cat === 'rentals') setActiveCategory('rentals');
      else if (cat === 'yield' || cat === 'stocks') setActiveCategory('yield');
    };
    syncFromUrl();

    const onShopCatEvent = (e: Event) => {
      const custom = e as CustomEvent<{ category?: MarketplaceCategoryKey; dp?: string }>;
      if (custom.detail?.category) {
        setActiveCategory(custom.detail.category);
      }
      if (custom.detail?.dp && typeof window !== 'undefined') {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('tab', 'shop');
        nextUrl.searchParams.set('cat', 'digital');
        nextUrl.searchParams.set('dp', custom.detail.dp);
        window.history.replaceState({}, '', nextUrl.toString());
      }
    };
    window.addEventListener('apex:shop-category', onShopCatEvent);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('apex:shop-category', onShopCatEvent);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  const selectCategory = (cat: MarketplaceCategoryKey) => {
    setActiveCategory(cat);
    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('tab', 'shop');
      if (cat === 'all') nextUrl.searchParams.delete('cat');
      else nextUrl.searchParams.set('cat', cat);
      window.history.replaceState({}, '', nextUrl.toString());
    }
  };

  const hardwareCatalog = productsList.length > 0 ? productsList : PRODUCTS_CATALOG;
  const activeDigitalList = useMemo(
    () => digitalProducts.filter((p) => p && p.isActive !== false),
    [digitalProducts]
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

  const hardwareSubCategories = [
    'All',
    'Vehicle Sales',
    'Wraps & Film',
    'Wheels & Performance',
    'Interior & Yoke',
    'Aero & Carbon',
    'Charging & Tech',
  ];

  const qLower = searchQuery.trim().toLowerCase();

  const filteredHardware = useMemo(() => {
    return hardwareCatalog.filter((p) => {
      if (hardwareSubCat !== 'All' && p.category !== hardwareSubCat) return false;
      if (!qLower) return true;
      return `${p.name} ${p.category} ${p.description} ${p.compatibility || ''}`
        .toLowerCase()
        .includes(qLower);
    });
  }, [hardwareCatalog, hardwareSubCat, qLower]);

  const filteredVehicles = useMemo(
    () =>
      teslaCarListings.filter((c) =>
        !qLower
          ? true
          : `${c.year} ${c.model} ${c.trim} ${c.description}`.toLowerCase().includes(qLower)
      ),
    [teslaCarListings, qLower]
  );

  const filteredServices = useMemo(
    () =>
      PAID_SERVICE_ITEMS.filter((s) =>
        !qLower ? true : `${s.name} ${s.description} ${s.compatibility}`.toLowerCase().includes(qLower)
      ),
    [qLower]
  );

  const filteredWraps = useMemo(
    () =>
      PAID_WRAP_ITEMS.filter((w) =>
        !qLower ? true : `${w.name} ${w.description}`.toLowerCase().includes(qLower)
      ),
    [qLower]
  );

  const filteredRentals = useMemo(
    () =>
      RENTAL_FLEET.filter((r) =>
        !qLower
          ? true
          : `${r.year} ${r.model} ${r.trim} ${r.location}`.toLowerCase().includes(qLower)
      ),
    [qLower]
  );

  const filteredYieldPlans = useMemo(() => {
    const stocks = featuredStockPlans
      .filter((s) => s.isActive !== false)
      .filter((s) => (!qLower ? true : `${s.title} ${s.ticker} ${s.description}`.toLowerCase().includes(qLower)));
    const pools = investmentPools.filter((p) =>
      !qLower ? true : `${p.title} ${p.category} ${p.description}`.toLowerCase().includes(qLower)
    );
    return { stocks, pools };
  }, [featuredStockPlans, investmentPools, qLower]);

  const activeEvArt = useMemo(
    () =>
      (evArtCatalog || [])
        .filter((a) => a && a.isActive !== false)
        .filter((a) =>
          !qLower
            ? true
            : `${a.title} ${a.subtitle} ${a.innovationTheme} ${a.description}`.toLowerCase().includes(qLower)
        ),
    [evArtCatalog, qLower]
  );

  const activeEbooks = useMemo(
    () =>
      (ebooksCatalog || [])
        .filter((b) => b && b.isActive !== false)
        .filter((b) =>
          !qLower
            ? true
            : `${b.title} ${b.subtitle} ${b.topic} ${b.author} ${b.description}`
                .toLowerCase()
                .includes(qLower)
        ),
    [ebooksCatalog, qLower]
  );

  const promptAuth = (action: string) => {
    showToast(`Please sign in or register to ${action}.`, 'error');
    if (onOpenAuth) {
      onOpenAuth();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:require-auth'));
    }
  };

  const handleAddToCart = (product: ProductItem) => {
    if (!currentUser) {
      promptAuth('add products to your cart');
      return;
    }
    addToCart(product);
  };

  const handleInstantBuy = (product: ProductItem) => {
    if (!currentUser) {
      promptAuth('purchase Tesla hardware and accessories');
      return;
    }
    addToCart(product);
    onOpenCart();
  };

  const navigateOrDispatch = (tab: string) => {
    if (onNavigate) {
      onNavigate(tab);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:navigate', { detail: tab }));
    }
  };

  const openSingleLightbox = (url: string, title: string, subtitle: string, badge: string) => {
    if (!productLightboxEnabled) return;
    setLightboxSlides([{ url, title, subtitle, badge }]);
    setLightboxIndex(0);
  };

  const activeEvArtCount = (evArtCatalog || []).filter((a) => a && a.isActive !== false).length;
  const activeEbooksCount = (ebooksCatalog || []).filter((b) => b && b.isActive !== false).length;

  const categoryCounts: Record<MarketplaceCategoryKey, number> = {
    all:
      activeDigitalList.length +
      hardwareCatalog.length +
      teslaCarListings.length +
      PAID_SERVICE_ITEMS.length +
      PAID_WRAP_ITEMS.length +
      RENTAL_FLEET.length +
      featuredStockPlans.filter((s) => s.isActive !== false).length +
      investmentPools.length,
    digital: activeDigitalList.length,
    ev_art: activeEvArtCount,
    ebooks: activeEbooksCount,
    hardware: hardwareCatalog.length,
    vehicles: teslaCarListings.length,
    services: PAID_SERVICE_ITEMS.length,
    wraps: PAID_WRAP_ITEMS.length,
    rentals: RENTAL_FLEET.length,
    yield:
      featuredStockPlans.filter((s) => s.isActive !== false).length + investmentPools.length,
  };

  const activeCategoryMeta =
    MARKETPLACE_CATEGORIES.find((c) => c.key === activeCategory) || MARKETPLACE_CATEGORIES[0];

  const getCatIcon = (key: MarketplaceCategoryKey) => {
    switch (key) {
      case 'all':
        return Store;
      case 'digital':
        return FileDown;
      case 'ev_art':
        return Sparkles;
      case 'ebooks':
        return BookOpen;
      case 'hardware':
        return Cpu;
      case 'vehicles':
        return Car;
      case 'services':
        return Wrench;
      case 'wraps':
        return Palette;
      case 'rentals':
        return Car;
      case 'yield':
        return TrendingUp;
    }
  };

  const renderHardwareGrid = (items: ProductItem[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((product) => {
        const productReviews = reviews.filter((r) => r.targetId === product.id);
        const dynamicRating =
          productReviews.length > 0
            ? (productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length).toFixed(1)
            : (product.rating || 4.9).toFixed(1);
        const dynamicCount =
          productReviews.length > 0 ? productReviews.length : product.reviewsCount || 12;

        return (
          <div
            key={product.id}
            className={`group rounded-3xl border overflow-hidden shadow-xl transition-all flex flex-col justify-between ${
              isLight || isBlue
                ? 'bg-white border-slate-200 hover:border-blue-400'
                : 'bg-zinc-950 border-zinc-800 hover:border-red-500/50'
            }`}
          >
            <div>
              <div className="relative aspect-[4/3] overflow-hidden bg-black">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== `${window.location.origin}/img-ev-hardware.jpg`) {
                      e.currentTarget.src = '/img-ev-hardware.jpg';
                    }
                  }}
                  onClick={() =>
                    openSingleLightbox(
                      product.image,
                      product.name,
                      `${product.category} · ${formatCurrency(product.priceUsd)}`,
                      product.category
                    )
                  }
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500 cursor-zoom-in"
                />
                <button
                  type="button"
                  onClick={() =>
                    openSingleLightbox(
                      product.image,
                      product.name,
                      `${product.category} · ${formatCurrency(product.priceUsd)}`,
                      product.category
                    )
                  }
                  className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/75 hover:bg-red-600 border border-zinc-700 text-white backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                  aria-label={`Inspect ${product.name} photo`}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-red-400 font-bold truncate">{product.category}</span>
                  <button
                    type="button"
                    onClick={() => setReviewingProduct(product)}
                    className="flex items-center gap-1 text-amber-400 font-bold hover:underline cursor-pointer shrink-0"
                  >
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span>{dynamicRating}</span>
                    <span className="text-zinc-500 font-normal">({dynamicCount})</span>
                  </button>
                </div>

                <h3
                  className={`font-heading font-bold text-base ${
                    isLight || isBlue ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {product.name}
                </h3>

                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                  {product.description}
                </p>

                <p className="text-[11px] font-mono text-zinc-500 truncate">
                  Fitment: {product.compatibility || 'All Tesla Models'}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 pt-0 border-t border-zinc-900/60 mt-2 space-y-3">
              <div className="flex items-center justify-between pt-3">
                <div>
                  <span className="text-[10px] text-zinc-500 block uppercase font-mono">
                    Price ({selectedCurrencyCode})
                  </span>
                  <span
                    className={`font-heading font-black text-2xl tabular-nums ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {formatCurrency(product.priceUsd)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReviewingProduct(product)}
                    className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Reviews</span>
                  </button>
                  <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>In Stock</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddToCart(product)}
                  className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Add to Cart</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleInstantBuy(product)}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Buy Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="pt-2 border-t border-zinc-900/50">
                <ShareEarnBar
                  compact
                  tab="shop"
                  itemId={product.id}
                  itemType="product"
                  itemTitle={product.name}
                  summary={`${product.category} · ${formatCurrency(product.priceUsd)}`}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div id="shop" className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Unified Marketplace Storefront Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-zinc-800 pb-6">
        <div className="space-y-2">
          <div className="text-xs font-mono text-red-500 uppercase tracking-wider font-bold">
            Apex Unified Storefront · Digital Vault, Hardware, Vehicles, Services &amp; Yield
          </div>
          <h1
            className={`font-heading font-black text-3xl sm:text-5xl tracking-tight ${
              isLight || isBlue ? 'text-slate-900' : 'text-white'
            }`}
          >
            MARKETPLACE &amp; STOREFRONT
          </h1>
          <p className={`text-sm max-w-2xl ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'}`}>
            {activeCategoryMeta.description}
          </p>
        </div>

        {/* Unified Storefront Search Input */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery ?? ''}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, vehicles, services..."
              className={`w-full pl-10 pr-9 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-red-500 ${
                isLight || isBlue
                  ? 'bg-white border-slate-300 text-slate-900'
                  : 'bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                aria-label="Clear storefront search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Switcher Tabs Covering ALL Paid Categories */}
      <div className="flex flex-wrap gap-2">
        {MARKETPLACE_CATEGORIES.map((cat) => {
          const Icon = getCatIcon(cat.key);
          const active = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => selectCategory(cat.key)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
                active
                  ? isBlue
                    ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                    : 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950/35'
                  : isLight || isBlue
                  ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  : 'bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{cat.label}</span>
              <span
                className={`text-[10px] font-mono tabular-nums ${
                  active ? 'text-white/80' : 'text-zinc-500'
                }`}
              >
                ({categoryCounts[cat.key]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Views */}
      {activeCategory === 'digital' && (
        <DigitalProductsMarketplace onOpenAuth={onOpenAuth} onOpenDeposit={onOpenDeposit} />
      )}

      {(activeCategory === 'all' || activeCategory === 'ev_art') && activeEvArt.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                EV Innovation Art &amp; 1/1 NFT Collector Editions (6 Plates Each · Paid PDFs)
              </h2>
              <p className="text-xs text-zinc-400">
                10 signature EV hypercar architectural series &amp; 10 unique 1/1 NFTs compiled with all 6 gallery plates into downloadable Collector PDFs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('ev-art')}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Open Full 6-Plate Lightbox Gallery ({activeEvArt.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(activeCategory === 'all' ? activeEvArt.slice(0, 6) : activeEvArt).map((art) => {
              const owned = Boolean(
                art.linkedDigitalProductId && ownedDigitalIds.has(art.linkedDigitalProductId)
              );
              const plates = art.plates || [];
              return (
                <div
                  key={art.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                    isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-black overflow-hidden">
                      <img
                        src={sanitizeDisplayUrl(art.coverImageUrl, `/ev-art/${art.id}-plate-1.svg`)}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        onClick={() => {
                          if (!productLightboxEnabled) return;
                          setLightboxSlides(
                            (plates.length > 0 ? plates : [{ title: art.title, cameraAngle: 'Hero Render', lightingNote: art.innovationTheme, imageUrl: art.coverImageUrl }]).map((pl, idx) => ({
                              url: sanitizeDisplayUrl(pl.imageUrl, `/ev-art/${art.id}-plate-${idx + 1}.svg`),
                              title: pl.title,
                              subtitle: `${pl.cameraAngle} · ${pl.lightingNote}`,
                              badge: `Plate ${idx + 1}/6`,
                            }))
                          );
                          setLightboxIndex(0);
                        }}
                        className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <p className="text-[11px] font-mono text-cyan-400 font-bold">
                        {art.kind === 'nft' ? `NFT 1/1 · ${art.rarity || 'Collector'}` : 'EV Innovation Art'} · {plates.length || 6} Plates PDF
                      </p>
                      <h3
                        className={`font-heading font-bold text-base ${
                          isLight || isBlue ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {art.title}
                      </h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">{art.subtitle}</p>
                    </div>
                  </div>
                  <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                    <span
                      className={`font-heading font-black text-xl tabular-nums ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {formatCurrency(art.priceUsd)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (art.linkedDigitalProductId && typeof window !== 'undefined') {
                          window.dispatchEvent(
                            new CustomEvent('apex:shop-category', {
                              detail: { category: 'digital', dp: art.linkedDigitalProductId },
                            })
                          );
                        }
                        selectCategory('digital');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        owned ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                      }`}
                    >
                      {owned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{owned ? 'Download 6-Plate PDF' : 'Unlock PDF Pack'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(activeCategory === 'all' || activeCategory === 'ebooks') && activeEbooks.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Success, Financial &amp; Motivation PDF eBooks ($12 – $85)
              </h2>
              <p className="text-xs text-zinc-400">
                Actionable wealth architecture, compounding psychology &amp; peak discipline handbooks available as instant PDF downloads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('ebooks')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Open Full eBooks Library ({activeEbooks.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(activeCategory === 'all' ? activeEbooks.slice(0, 6) : activeEbooks).map((book) => {
              const owned = Boolean(
                book.linkedDigitalProductId && ownedDigitalIds.has(book.linkedDigitalProductId)
              );
              return (
                <div
                  key={book.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                    isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-black overflow-hidden">
                      <img
                        src={sanitizeDisplayUrl(book.coverImageUrl, `/ebooks/${book.id}.svg`)}
                        alt={book.title}
                        referrerPolicy="no-referrer"
                        onClick={() =>
                          openSingleLightbox(
                            sanitizeDisplayUrl(book.coverImageUrl, `/ebooks/${book.id}.svg`),
                            book.title,
                            `${book.topic} · By ${book.author} · ${book.pagesCount}p · ${formatCurrency(book.priceUsd)}`,
                            `${book.topic} eBook`
                          )
                        }
                        className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <p className="text-[11px] font-mono text-amber-400 font-bold">
                        {book.topic} eBook · {book.pagesCount}p · By {book.author}
                      </p>
                      <h3
                        className={`font-heading font-bold text-base ${
                          isLight || isBlue ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {book.title}
                      </h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">{book.subtitle}</p>
                    </div>
                  </div>
                  <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                    <span
                      className={`font-heading font-black text-xl tabular-nums ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {formatCurrency(book.priceUsd)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (book.linkedDigitalProductId && typeof window !== 'undefined') {
                          window.dispatchEvent(
                            new CustomEvent('apex:shop-category', {
                              detail: { category: 'digital', dp: book.linkedDigitalProductId },
                            })
                          );
                        }
                        selectCategory('digital');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        owned ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                      }`}
                    >
                      {owned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{owned ? 'Download PDF' : 'Buy PDF'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeCategory === 'hardware' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {hardwareSubCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setHardwareSubCat(sub)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  hardwareSubCat === sub
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
          {renderHardwareGrid(filteredHardware)}
        </div>
      )}

      {(activeCategory === 'all' || activeCategory === 'vehicles') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Direct Tesla Vehicle Sales Inventory
              </h2>
              <p className="text-xs text-zinc-400">
                Factory-inspected inventory with 7-Day Money-Back Guarantee &amp; nationwide enclosed dispatch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('vehicles')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Full Showroom</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(activeCategory === 'all' ? filteredVehicles.slice(0, 6) : filteredVehicles).map(
              (car) => (
                <div
                  key={car.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                    isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-black overflow-hidden">
                      <img
                        src={car.image}
                        alt={`${car.year} ${car.model}`}
                        referrerPolicy="no-referrer"
                        onClick={() =>
                          openSingleLightbox(
                            car.image,
                            `${car.year} ${car.model} ${car.trim}`,
                            `${car.horsepower} HP · ${car.rangeMiles} mi · ${formatCurrency(car.salePriceUsd)}`,
                            'Direct Inventory'
                          )
                        }
                        className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                      />
                    </div>
                    <div className="p-5 space-y-2">
                      <p className="text-[11px] font-mono text-red-400">
                        {car.year} {car.model} · {car.horsepower} HP · {car.zeroToSixty} 0–60
                      </p>
                      <h3
                        className={`font-heading font-bold text-base ${
                          isLight || isBlue ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {car.trim}
                      </h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">{car.description}</p>
                    </div>
                  </div>
                  <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                    <span
                      className={`font-heading font-black text-xl tabular-nums ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {formatCurrency(car.salePriceUsd)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigateOrDispatch('vehicles')}
                      className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Order Vehicle</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      )}

      {activeCategory === 'all' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Digital Downloadable Products Vault (30 Releases)
              </h2>
              <p className="text-xs text-zinc-400">
                High-demand engineering PDFs, CAN DBC dictionaries, PPF plotters &amp; financial kits — unlocked inside Dashboard after purchase.
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectCategory('digital')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Browse All 30</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeDigitalList
              .filter((d) =>
                !qLower
                  ? true
                  : `${d.title} ${d.subtitle} ${d.category} ${d.format}`.toLowerCase().includes(qLower)
              )
              .slice(0, 6)
              .map((dp) => {
                const owned = ownedDigitalIds.has(dp.id);
                return (
                  <div
                    key={dp.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                      isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[4/3] bg-black overflow-hidden">
                        <img
                          src={dp.previewImageUrl}
                          alt={dp.title}
                          onClick={() =>
                            openSingleLightbox(
                              dp.previewImageUrl,
                              dp.title,
                              `${dp.category} · ${dp.format} · ${formatCurrency(dp.priceUsd)}`,
                              dp.format
                            )
                          }
                          className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <p className="text-[11px] font-mono text-cyan-400 font-bold">
                          {dp.category} · {dp.format} · {dp.version}
                        </p>
                        <h3
                          className={`font-heading font-bold text-base line-clamp-2 ${
                            isLight || isBlue ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {dp.title}
                        </h3>
                        <p className="text-xs text-zinc-400 line-clamp-2">{dp.subtitle}</p>
                      </div>
                    </div>
                    <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                      <span
                        className={`font-heading font-black text-xl tabular-nums ${
                          isLight || isBlue ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {formatCurrency(dp.priceUsd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined') {
                            window.dispatchEvent(
                              new CustomEvent('apex:shop-category', {
                                detail: { category: 'digital', dp: dp.id },
                              })
                            );
                          }
                          selectCategory('digital');
                        }}
                        className={`px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          owned ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                        }`}
                      >
                        {owned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        <span>{owned ? 'Download' : 'Unlock File'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {activeCategory === 'all' && filteredHardware.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Hardware, Forged Rims &amp; Performance Accessories
              </h2>
              <p className="text-xs text-zinc-400">
                OEM-grade yokes, carbon aero, monoblock wheels &amp; level-2 charging units.
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectCategory('hardware')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>All Hardware ({filteredHardware.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {renderHardwareGrid(filteredHardware.slice(0, 6))}
        </section>
      )}

      {(activeCategory === 'all' || activeCategory === 'services') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Certified Tesla Services &amp; Mobile Ranger Bays
              </h2>
              <p className="text-xs text-zinc-400">
                Fixed transparent pricing for HV battery scans, drive unit rebuilds &amp; track alignments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('services')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Open Scheduler</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredServices.map((svc) => (
              <div
                key={svc.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                  isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={svc.image}
                      alt={svc.name}
                      onClick={() =>
                        openSingleLightbox(
                          svc.image,
                          svc.name,
                          `${svc.duration} · ${formatCurrency(svc.priceUsd)}`,
                          svc.categoryLabel
                        )
                      }
                      className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-[11px] font-mono text-emerald-400 font-bold">
                      {svc.categoryLabel} · {svc.duration}
                    </p>
                    <h3
                      className={`font-heading font-bold text-base ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {svc.name}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2">{svc.description}</p>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                  <span
                    className={`font-heading font-black text-xl tabular-nums ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {formatCurrency(svc.priceUsd)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateOrDispatch('services')}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Book Bay</span>
                  </button>
                </div>
                <div className="px-5 pb-4">
                  <ShareEarnBar
                    compact
                    tab="services"
                    itemId={svc.id}
                    itemType="service"
                    itemTitle={svc.name}
                    summary={`${svc.categoryLabel} · ${formatCurrency(svc.priceUsd)}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(activeCategory === 'all' || activeCategory === 'wraps') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Cleanroom 3M Wraps &amp; Paint Protection Film Studio
              </h2>
              <p className="text-xs text-zinc-400">
                Full-body cast wraps and self-healing stealth PPF with 5-year craftsmanship coverage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('wraps')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Customize Finish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredWraps.map((wrap) => (
              <div
                key={wrap.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                  isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={wrap.image}
                      alt={wrap.name}
                      referrerPolicy="no-referrer"
                      onClick={() =>
                        openSingleLightbox(
                          wrap.image,
                          wrap.name,
                          `${wrap.duration} · ${formatCurrency(wrap.priceUsd)}`,
                          'Cleanroom Wrap Studio'
                        )
                      }
                      className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-[11px] font-mono text-purple-400 font-bold">
                      {wrap.categoryLabel} · {wrap.duration}
                    </p>
                    <h3
                      className={`font-heading font-bold text-base ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {wrap.name}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2">{wrap.description}</p>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                  <span
                    className={`font-heading font-black text-xl tabular-nums ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {formatCurrency(wrap.priceUsd)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateOrDispatch('wraps')}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Customize</span>
                  </button>
                </div>
                <div className="px-5 pb-4">
                  <ShareEarnBar
                    compact
                    tab="wraps"
                    itemId={wrap.id}
                    itemType="wrap"
                    itemTitle={wrap.name}
                    summary={`${wrap.categoryLabel} · ${formatCurrency(wrap.priceUsd)}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(activeCategory === 'all' || activeCategory === 'rentals') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                Exotic Performance Rental Fleet
              </h2>
              <p className="text-xs text-zinc-400">
                Daily &amp; weekly rentals across Cyberbeast, Roadster Founders &amp; Plaid Hubs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateOrDispatch('rentals')}
              className="text-xs font-bold text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Reserve Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredRentals.map((r) => (
              <div
                key={r.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${
                  isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={r.image}
                      alt={`${r.model} ${r.trim}`}
                      referrerPolicy="no-referrer"
                      onClick={() =>
                        openSingleLightbox(
                          r.image,
                          `${r.year} ${r.model} ${r.trim}`,
                          `${formatCurrency(r.dailyRateUsd)}/day · ${r.horsepower} HP`,
                          'Rental Fleet'
                        )
                      }
                      className="w-full h-full object-cover cursor-zoom-in hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-[11px] font-mono text-cyan-400 font-bold">
                      {r.horsepower} HP · {r.zeroToSixty} 0–60 · {r.rangeMiles} mi
                    </p>
                    <h3
                      className={`font-heading font-bold text-base ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {r.year} {r.model} — {r.trim}
                    </h3>
                    <p className="text-xs text-zinc-400 truncate">{r.location}</p>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-900 flex items-center justify-between gap-2">
                  <div>
                    <span
                      className={`font-heading font-black text-xl tabular-nums ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {formatCurrency(r.dailyRateUsd)}
                    </span>
                    <span className="text-xs text-zinc-500"> /day</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateOrDispatch('rentals')}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Book Rental</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(activeCategory === 'all' || activeCategory === 'yield') && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className={`font-heading font-black text-xl sm:text-2xl ${
                  isLight || isBlue ? 'text-slate-900' : 'text-white'
                }`}
              >
                APTF Official &amp; TSLA Fast-ROI Stock &amp; Fleet Staking Plans
              </h2>
              <p className="text-xs text-zinc-400">
                Institutional EV infrastructure yield pools &amp; official APTF equity packages settled daily in USD/USDT.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openStockTradeModal('APTF', 'spot')}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
              >
                Buy / Sell APTF Spot
              </button>
              <button
                type="button"
                onClick={() => navigateOrDispatch('investment')}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
              >
                <span>Explore Pools</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredYieldPlans.stocks.map((s) => (
              <div
                key={s.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${
                  isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-400 font-bold">{s.ticker} · {s.durationDays}D</span>
                    <span className="text-amber-400 font-bold">{s.apy}% APY</span>
                  </div>
                  <h3
                    className={`font-heading font-bold text-base ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {s.title}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">{s.description}</p>
                </div>
                <div className="space-y-2 pt-3 border-t border-zinc-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-zinc-400">
                      Min {formatCurrency(s.minInvestmentUsd)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openStockTradeModal(
                          s.symbolGroup === 'APTF' || s.isOfficialAppStock || s.ticker?.includes('APTF')
                            ? 'APTF'
                            : 'TSLA',
                          'plans'
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Subscribe Plan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <ShareEarnBar
                    compact
                    tab="stocks"
                    itemId={s.id}
                    itemType="stock_plan"
                    itemTitle={s.title}
                    summary={`${s.ticker} · ${s.apy}% APY · ${s.durationDays}D Lock`}
                  />
                </div>
              </div>
            ))}
            {filteredYieldPlans.pools.map((pool) => (
              <div
                key={pool.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${
                  isLight || isBlue ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-cyan-400 font-bold">{pool.lockPeriodDays}D Lock · {pool.riskLevel}</span>
                    <span className="text-emerald-400 font-bold">{pool.apy}% APY</span>
                  </div>
                  <h3
                    className={`font-heading font-bold text-base ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {pool.title}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">{pool.description}</p>
                </div>
                <div className="pt-3 border-t border-zinc-900 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-zinc-400">
                    Min {formatCurrency(pool.minInvestmentUsd)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateOrDispatch('investment')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Stake Pool</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Store-Wide Verified Reviews Section */}
      {activeCategory !== 'digital' && (
        <ReviewComponent
          targetType="product"
          selectableTargets={hardwareCatalog.map((p) => ({ id: p.id, name: p.name }))}
          onOpenAuth={onOpenAuth}
        />
      )}

      {/* Per-Product Review Modal */}
      {reviewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">
                  Verified Product Ratings &amp; Reviews
                </span>
                <h3 className="font-heading font-black text-base sm:text-lg text-white truncate">
                  {reviewingProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewingProduct(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto">
              <ReviewComponent
                targetType="product"
                targetId={reviewingProduct.id}
                targetName={reviewingProduct.name}
                onOpenAuth={onOpenAuth}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      <ImageLightbox
        isOpen={productLightboxEnabled && lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        initialIndex={lightboxIndex ?? 0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={featureToggles.enableLightboxThumbnails !== false}
        images={lightboxSlides}
      />
    </div>
  );
};
