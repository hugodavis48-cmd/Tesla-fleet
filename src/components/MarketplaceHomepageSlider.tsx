import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Maximize2,
  Pause,
  Play,
  Star,
  Store,
  Lock,
  Unlock,
  ShoppingBag,
  Wrench,
  Car,
  Palette,
  TrendingUp,
  FileDown,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { ImageLightbox, LightboxImageItem } from './ImageLightbox';
import {
  PAID_SERVICE_ITEMS,
  PAID_WRAP_ITEMS,
  type MarketplaceCategoryKey,
} from '../data/marketplaceCatalog';
import { PRODUCTS_CATALOG, RENTAL_FLEET } from '../data/mockData';

interface MarketplaceHomepageSliderProps {
  onNavigate: (tab: string) => void;
  onOpenDeposit: () => void;
  onOpenCart?: () => void;
  onOpenAuth?: () => void;
}

interface UnifiedSliderProduct {
  id: string;
  categoryKey: Exclude<MarketplaceCategoryKey, 'all'>;
  categoryLabel: string;
  formatOrMeta: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  rawPriceUsd: number;
  rating: number;
  metricRight: string;
  image: string;
  fallbackImage: string;
  ctaLabel: string;
  isOwned?: boolean;
  onAction: () => void;
}

const SLIDER_TABS: Array<{ key: MarketplaceCategoryKey; label: string }> = [
  { key: 'all', label: 'All Featured (30)' },
  { key: 'ev_art', label: 'EV Art & NFTs' },
  { key: 'ebooks', label: 'eBooks ($12–$85)' },
  { key: 'digital', label: 'Digital Downloads' },
  { key: 'hardware', label: 'Hardware & Parts' },
  { key: 'vehicles', label: 'Tesla Vehicles' },
  { key: 'services', label: 'Certified Services' },
  { key: 'wraps', label: 'Wraps & PPF' },
  { key: 'rentals', label: 'Fleet Rentals' },
  { key: 'yield', label: 'TSLA & Yield Plans' },
];

export const MarketplaceHomepageSlider: React.FC<MarketplaceHomepageSliderProps> = ({
  onNavigate,
  onOpenCart,
  onOpenAuth,
}) => {
  const {
    digitalProducts,
    digitalPurchases,
    evArtCatalog,
    ebooksCatalog,
    productsList,
    teslaCarListings,
    featuredStockPlans,
    investmentPools,
    currentUser,
    addToCart,
    formatCurrency,
    showToast,
    featureToggles,
  } = useApp();
  const { isLight, isBlue } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [selectedCat, setSelectedCat] = useState<MarketplaceCategoryKey>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [cardsPerView, setCardsPerView] = useState<number>(3);
  const [lightboxItem, setLightboxItem] = useState<LightboxImageItem | null>(null);
  const touchStartX = useRef<number | null>(null);

  const openStorefrontCategory = useCallback(
    (cat: MarketplaceCategoryKey, extraDpSlug?: string) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('apex:shop-category', {
            detail: { category: cat, dp: extraDpSlug },
          })
        );
      }
      onNavigate('shop');
    },
    [onNavigate]
  );

  // Responsive viewport cards-per-slide (1 mobile, 2 tablet, 3 desktop)
  useEffect(() => {
    const updatePerView = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth < 640) setCardsPerView(1);
      else if (window.innerWidth < 1024) setCardsPerView(2);
      else setCardsPerView(3);
    };
    updatePerView();
    window.addEventListener('resize', updatePerView);
    return () => window.removeEventListener('resize', updatePerView);
  }, []);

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

  // Build unified catalog items across ALL 7 charged categories (capped cleanly up to 30 products)
  const allStorefrontItems = useMemo<UnifiedSliderProduct[]>(() => {
    const digitalItems: UnifiedSliderProduct[] = digitalProducts
      .filter((d) => d && d.isActive !== false)
      .map((d) => {
        const owned = ownedDigitalIds.has(d.id);
        return {
          id: `slider-${d.id}`,
          categoryKey: 'digital',
          categoryLabel: 'Digital Vault',
          formatOrMeta: `${d.format} · ${d.version}`,
          title: d.title,
          subtitle: d.subtitle,
          priceLabel: formatCurrency(d.priceUsd),
          rawPriceUsd: d.priceUsd,
          rating: d.rating || 4.9,
          metricRight: owned ? 'Unlocked in Vault' : `${d.salesCount || 120} downloads`,
          image: d.previewImageUrl,
          fallbackImage: `/digital-products/${d.id}.svg`,
          ctaLabel: owned ? 'Download File' : 'Unlock Download',
          isOwned: owned,
          onAction: () => openStorefrontCategory('digital', d.id),
        };
      });

    const hwCatalog = (productsList.length > 0 ? productsList : PRODUCTS_CATALOG).filter(
      (p) => p.inStock !== false
    );
    const hardwareItems: UnifiedSliderProduct[] = hwCatalog.map((p) => ({
      id: `slider-hw-${p.id}`,
      categoryKey: 'hardware',
      categoryLabel: 'Hardware & Upgrades',
      formatOrMeta: `${p.category} · OEM Fit`,
      title: p.name,
      subtitle: p.description,
      priceLabel: formatCurrency(p.priceUsd),
      rawPriceUsd: p.priceUsd,
      rating: p.rating || 4.9,
      metricRight: `${p.reviewsCount || 45} reviews`,
      image: p.image,
      fallbackImage: '/img-ev-hardware.jpg',
      ctaLabel: 'Add to Cart',
      onAction: () => {
        if (!currentUser) {
          showToast('Sign in or register to purchase Tesla hardware.', 'info');
          if (onOpenAuth) onOpenAuth();
          else window.dispatchEvent(new CustomEvent('apex:require-auth'));
          return;
        }
        addToCart(p);
        if (onOpenCart) onOpenCart();
      },
    }));

    const vehicleItems: UnifiedSliderProduct[] = teslaCarListings
      .filter((c) => c.inStock)
      .map((c) => ({
        id: `slider-car-${c.id}`,
        categoryKey: 'vehicles',
        categoryLabel: 'Direct Vehicle Sales',
        formatOrMeta: `${c.year} · ${c.rangeMiles} mi`,
        title: `${c.year} ${c.model} ${c.trim}`,
        subtitle: `${c.horsepower} HP · 0–60 mph in ${c.zeroToSixty} · ${c.autopilotType}`,
        priceLabel: formatCurrency(c.salePriceUsd),
        rawPriceUsd: c.salePriceUsd,
        rating: 5.0,
        metricRight: `${c.stockCount} in stock`,
        image: c.image,
        fallbackImage: '/promo-cyberbeast.jpg',
        ctaLabel: 'Inspect Vehicle',
        onAction: () => onNavigate('vehicles'),
      }));

    const serviceItems: UnifiedSliderProduct[] = PAID_SERVICE_ITEMS.map((s) => ({
      id: `slider-svc-${s.id}`,
      categoryKey: 'services',
      categoryLabel: 'Certified Service',
      formatOrMeta: `Bay / Mobile · ${s.duration}`,
      title: s.name,
      subtitle: s.description,
      priceLabel: formatCurrency(s.priceUsd),
      rawPriceUsd: s.priceUsd,
      rating: 4.9,
      metricRight: s.duration,
      image: s.image,
      fallbackImage: '/img-supercharger-node.jpg',
      ctaLabel: 'Book Service Bay',
      onAction: () => onNavigate('services'),
    }));

    const wrapItems: UnifiedSliderProduct[] = PAID_WRAP_ITEMS.map((w) => ({
      id: `slider-wrap-${w.id}`,
      categoryKey: 'wraps',
      categoryLabel: 'Wraps & PPF Studio',
      formatOrMeta: `5-Yr Warranty · ${w.duration}`,
      title: w.name,
      subtitle: w.description,
      priceLabel: formatCurrency(w.priceUsd),
      rawPriceUsd: w.priceUsd,
      rating: 4.9,
      metricRight: w.duration,
      image: w.image,
      fallbackImage: '/promo-plaid.jpg',
      ctaLabel: 'Configure Wrap',
      onAction: () => onNavigate('wraps'),
    }));

    const rentalItems: UnifiedSliderProduct[] = RENTAL_FLEET.filter((r) => r.isAvailable).map((r) => ({
      id: `slider-rent-${r.id}`,
      categoryKey: 'rentals',
      categoryLabel: 'Fleet Rentals',
      formatOrMeta: `${r.horsepower} HP · FSD Included`,
      title: `Rent ${r.year} ${r.model} — ${r.trim}`,
      subtitle: `${r.location} · 0–60 mph in ${r.zeroToSixty} · Supercharging Included`,
      priceLabel: `${formatCurrency(r.dailyRateUsd)}/day`,
      rawPriceUsd: r.dailyRateUsd,
      rating: 4.9,
      metricRight: `${formatCurrency(r.weeklyRateUsd)}/wk`,
      image: r.image,
      fallbackImage: '/promo-plaid.jpg',
      ctaLabel: 'Reserve Fleet',
      onAction: () => onNavigate('rentals'),
    }));

    const yieldItems: UnifiedSliderProduct[] = [
      ...featuredStockPlans
        .filter((s) => s.isActive !== false)
        .map((s) => ({
          id: `slider-stk-${s.id}`,
          categoryKey: 'yield' as const,
          categoryLabel: 'TSLA Fast-ROI',
          formatOrMeta: `${s.ticker} · ${s.durationDays}-Day Cycle`,
          title: s.title,
          subtitle: s.description,
          priceLabel: `From ${formatCurrency(s.minInvestmentUsd)}`,
          rawPriceUsd: s.minInvestmentUsd,
          rating: 4.9,
          metricRight: `${s.apy}% APY`,
          image:
            s.ticker.includes('GRID')
              ? '/img-supercharger-node.jpg'
              : s.ticker.includes('OPTM')
              ? '/digital-products/cat-fleet.jpg'
              : s.ticker.includes('PLD')
              ? '/promo-cyberbeast.jpg'
              : '/promo-robotaxi.jpg',
          fallbackImage: '/promo-robotaxi.jpg',
          ctaLabel: 'View Yield Plan',
          onAction: () => onNavigate('stocks'),
        })),
      ...investmentPools.map((pool) => ({
        id: `slider-pool-${pool.id}`,
        categoryKey: 'yield' as const,
        categoryLabel: 'Fleet Staking Pool',
        formatOrMeta: `${pool.lockPeriodDays}-Day Lock · ${pool.riskLevel}`,
        title: pool.title,
        subtitle: pool.description,
        priceLabel: `Min ${formatCurrency(pool.minInvestmentUsd)}`,
        rawPriceUsd: pool.minInvestmentUsd,
        rating: 4.9,
        metricRight: `${pool.apy}% APY`,
        image: pool.image,
        fallbackImage: '/img-supercharger-node.jpg',
        ctaLabel: 'Open Staking Pool',
        onAction: () => onNavigate('investment'),
      })),
    ];

    const evArtItems: UnifiedSliderProduct[] = (evArtCatalog || [])
      .filter((a) => a && a.isActive !== false)
      .map((a) => {
        const owned = Boolean(a.linkedDigitalProductId && ownedDigitalIds.has(a.linkedDigitalProductId));
        return {
          id: `slider-art-${a.id}`,
          categoryKey: 'ev_art',
          categoryLabel: a.kind === 'nft' ? '1/1 NFT Collector Art' : 'EV Innovation Art (6 Plates)',
          formatOrMeta: `${a.plates?.length || 6} Plates · PDF`,
          title: a.title,
          subtitle: a.subtitle,
          priceLabel: formatCurrency(a.priceUsd),
          rawPriceUsd: a.priceUsd,
          rating: 5.0,
          metricRight: a.editionNumber || '8K Collector PDF',
          image: a.coverImageUrl,
          fallbackImage: `/ev-art/${a.id}-plate-1.svg`,
          ctaLabel: owned ? 'Download 6-Plate PDF' : 'Inspect 6 Plates',
          isOwned: owned,
          onAction: () => onNavigate('ev-art'),
        };
      });

    const ebookItems: UnifiedSliderProduct[] = (ebooksCatalog || [])
      .filter((b) => b && b.isActive !== false)
      .map((b) => {
        const owned = Boolean(b.linkedDigitalProductId && ownedDigitalIds.has(b.linkedDigitalProductId));
        return {
          id: `slider-ebook-${b.id}`,
          categoryKey: 'ebooks',
          categoryLabel: `${b.topic} eBook PDF`,
          formatOrMeta: `${b.pagesCount}p · ${b.readingTimeLabel}`,
          title: b.title,
          subtitle: b.subtitle,
          priceLabel: formatCurrency(b.priceUsd),
          rawPriceUsd: b.priceUsd,
          rating: b.rating || 4.9,
          metricRight: `By ${b.author}`,
          image: b.coverImageUrl,
          fallbackImage: `/ebooks/${b.id}.svg`,
          ctaLabel: owned ? 'Download PDF' : 'Preview & Buy',
          isOwned: owned,
          onAction: () => onNavigate('ebooks'),
        };
      });

    if (selectedCat !== 'all') {
      const map: Record<Exclude<MarketplaceCategoryKey, 'all'>, UnifiedSliderProduct[]> = {
        digital: digitalItems,
        ev_art: evArtItems,
        ebooks: ebookItems,
        hardware: hardwareItems,
        vehicles: vehicleItems,
        services: serviceItems,
        wraps: wrapItems,
        rentals: rentalItems,
        yield: yieldItems,
      };
      return map[selectedCat].slice(0, 30);
    }

    // Interleave balanced up to 30 products ensuring ZERO repeated primary image URLs
    const seenImgs = new Set<string>();
    const interleaved: UnifiedSliderProduct[] = [];
    const pools = [
      evArtItems.slice(0, 8),
      ebookItems.slice(0, 8),
      digitalItems.slice(0, 8),
      vehicleItems,
      hardwareItems,
      serviceItems,
      wrapItems,
      rentalItems,
      yieldItems,
    ];

    let pass = 0;
    while (interleaved.length < 30 && pass < 20) {
      let pushedThisPass = false;
      for (const list of pools) {
        if (interleaved.length >= 30) break;
        const candidate = list[pass];
        if (!candidate) continue;
        if (!seenImgs.has(candidate.image)) {
          seenImgs.add(candidate.image);
          interleaved.push(candidate);
          pushedThisPass = true;
        }
      }
      if (!pushedThisPass) break;
      pass++;
    }

    // Top up up to 30 with additional unique digital products (dp-01..dp-30 each have unique SVGs)
    for (const d of digitalItems) {
      if (interleaved.length >= 30) break;
      if (!interleaved.some((x) => x.id === d.id)) {
        const altImage = d.image.endsWith('.jpg') ? d.fallbackImage : d.image;
        if (!seenImgs.has(altImage)) {
          seenImgs.add(altImage);
          interleaved.push({ ...d, image: altImage });
        }
      }
    }

    return interleaved.slice(0, 30);
  }, [
    digitalProducts,
    ownedDigitalIds,
    evArtCatalog,
    ebooksCatalog,
    productsList,
    teslaCarListings,
    featuredStockPlans,
    investmentPools,
    selectedCat,
    formatCurrency,
    openStorefrontCategory,
    currentUser,
    addToCart,
    onOpenCart,
    onOpenAuth,
    showToast,
    onNavigate,
  ]);

  const maxIndex = Math.max(0, allStorefrontItems.length - cardsPerView);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex, selectedCat]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [maxIndex]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [maxIndex]);

  useEffect(() => {
    if (!isAutoPlaying || maxIndex <= 0 || lightboxItem) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5200);
    return () => clearInterval(timer);
  }, [isAutoPlaying, maxIndex, lightboxItem]);

  const visibleItems = useMemo(() => {
    if (allStorefrontItems.length <= cardsPerView) return allStorefrontItems;
    const slice = allStorefrontItems.slice(currentIndex, currentIndex + cardsPerView);
    if (slice.length < cardsPerView) {
      return [...slice, ...allStorefrontItems.slice(0, cardsPerView - slice.length)];
    }
    return slice;
  }, [allStorefrontItems, currentIndex, cardsPerView]);

  const getCategoryIcon = (cat: UnifiedSliderProduct['categoryKey']) => {
    switch (cat) {
      case 'digital':
        return FileDown;
      case 'ev_art':
        return Sparkles;
      case 'ebooks':
        return BookOpen;
      case 'hardware':
        return ShoppingBag;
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

  return (
    <section
      aria-label="Apex Marketplace Storefront Showcase"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') handleNext();
        else if (e.key === 'ArrowLeft') handlePrev();
      }}
      className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 focus:outline-none"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        if (Math.abs(deltaX) > 48) {
          if (deltaX < 0) handleNext();
          else handlePrev();
        }
        touchStartX.current = null;
      }}
    >
      {/* Storefront Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold text-red-500">
            <Store className="w-3.5 h-3.5" />
            <span>Apex Marketplace &amp; Storefront · Up to 30 Live Products &amp; Services</span>
          </div>
          <h2
            className={`font-heading font-black text-2xl sm:text-4xl tracking-tight ${
              isLight || isBlue ? 'text-slate-900' : 'text-white'
            }`}
          >
            MARKETPLACE STOREFRONT SHOWCASE
          </h2>
          <p className={`text-sm max-w-2xl ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'}`}>
            Explore paid digital downloads, OEM forged hardware, direct Tesla inventory, certified service bays, cleanroom wraps, exotic rentals &amp; yield plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openStorefrontCategory(selectedCat)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg transition cursor-pointer ${
              isBlue
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/40'
            }`}
          >
            <span>Explore Full Marketplace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Filter Track (Interactive Buttons Allowed) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-full">
          {SLIDER_TABS.map((tab) => {
            const active = selectedCat === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSelectedCat(tab.key);
                  setCurrentIndex(0);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                  active
                    ? isBlue
                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                      : 'bg-red-600 border-red-500 text-white shadow-sm'
                    : isLight || isBlue
                    ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Slide Controls & Counter */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span
            className={`text-xs font-mono font-bold tabular-nums px-2 ${
              isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'
            }`}
          >
            {String(currentIndex + 1).padStart(2, '0')} / {String(allStorefrontItems.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => setIsAutoPlaying((p) => !p)}
            aria-label={isAutoPlaying ? 'Pause storefront slider' : 'Play storefront slider'}
            className={`p-2 rounded-xl border transition cursor-pointer ${
              isLight || isBlue
                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
            }`}
          >
            {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous storefront slide"
            className={`p-2 rounded-xl border transition cursor-pointer ${
              isLight || isBlue
                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:text-white hover:border-red-500/50'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next storefront slide"
            className={`p-2 rounded-xl border transition cursor-pointer ${
              isLight || isBlue
                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:text-white hover:border-red-500/50'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Multi-Card Animated Slider Viewport */}
      <motion.div
        key={`${selectedCat}-${currentIndex}`}
        initial={prefersReducedMotion ? { opacity: 0.9 } : { opacity: 0.85, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {visibleItems.map((item) => {
          const CatIcon = getCategoryIcon(item.categoryKey);
          return (
            <article
              key={item.id}
              className={`group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                isLight || isBlue
                  ? 'bg-white border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-md'
                  : 'bg-zinc-950 border-zinc-800 hover:border-red-500/50 shadow-xl'
              }`}
            >
              <div>
                {/* Crisp 4:3 Media Stage — Zero pill clutter on image */}
                <div className="relative aspect-[4/3] bg-black overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.src !== `${window.location.origin}${item.fallbackImage}`) {
                        e.currentTarget.src = item.fallbackImage;
                      }
                    }}
                    onClick={() => {
                      if (featureToggles.enableImageLightbox !== false) {
                        setLightboxItem({
                          url: item.image,
                          title: item.title,
                          subtitle: `${item.categoryLabel} · ${item.formatOrMeta} · ${item.priceLabel}`,
                          badge: item.categoryLabel,
                        });
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500 cursor-zoom-in"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxItem({
                        url: item.image,
                        title: item.title,
                        subtitle: `${item.categoryLabel} · ${item.formatOrMeta} · ${item.priceLabel}`,
                        badge: item.categoryLabel,
                      })
                    }
                    aria-label={`Inspect ${item.title} full screen`}
                    className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/75 hover:bg-red-600 border border-zinc-700 text-white backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Clean Metadata Line (Zero Pill Sandwiches) */}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span
                      className={`font-bold flex items-center gap-1.5 truncate ${
                        isBlue ? 'text-blue-600' : 'text-red-400'
                      }`}
                    >
                      <CatIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.categoryLabel}</span>
                    </span>
                    <span className="flex items-center gap-1 text-amber-400 font-bold shrink-0 tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{item.rating.toFixed(1)}</span>
                    </span>
                  </div>

                  <p className="text-[11px] font-mono text-zinc-500 truncate">
                    {item.formatOrMeta} · {item.metricRight}
                  </p>

                  <h3
                    className={`font-heading font-bold text-base leading-snug line-clamp-2 ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p
                    className={`text-xs leading-relaxed line-clamp-2 ${
                      isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </div>

              {/* Price & Primary CTA Row */}
              <div
                className={`px-5 py-4 border-t flex items-center justify-between gap-3 ${
                  isLight || isBlue ? 'border-slate-100 bg-slate-50/70' : 'border-zinc-900 bg-zinc-900/40'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Direct Price</span>
                  <span
                    className={`font-heading font-black text-lg sm:text-xl tabular-nums ${
                      isLight || isBlue ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {item.priceLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={item.onAction}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                    item.isOwned
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : isBlue
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-red-600 hover:bg-red-500 text-white'
                  }`}
                >
                  {item.categoryKey === 'digital' &&
                    (item.isOwned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />)}
                  <span>{item.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </motion.div>

      {/* Progress Indicator Dots */}
      {allStorefrontItems.length > cardsPerView && (
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex-1 h-1 rounded-full bg-zinc-800/70 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${isBlue ? 'bg-blue-600' : 'bg-red-600'}`}
              style={{
                width: `${Math.min(100, ((currentIndex + cardsPerView) / allStorefrontItems.length) * 100)}%`,
              }}
            />
          </div>
          <div className="flex items-center gap-1 overflow-x-auto max-w-[240px] [scrollbar-width:none]">
            {Array.from({ length: Math.min(10, Math.ceil(allStorefrontItems.length / cardsPerView)) }, (_, i) => {
              const targetIdx = Math.min(maxIndex, i * cardsPerView);
              const isCurrent = Math.abs(currentIndex - targetIdx) < cardsPerView;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCurrentIndex(targetIdx)}
                  aria-label={`Jump to slide group ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? `w-5 ${isBlue ? 'bg-blue-600' : 'bg-red-500'}`
                      : 'w-1.5 bg-zinc-700 hover:bg-zinc-500'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      <ImageLightbox
        isOpen={Boolean(lightboxItem)}
        onClose={() => setLightboxItem(null)}
        initialIndex={0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={false}
        images={lightboxItem ? [lightboxItem] : []}
      />
    </section>
  );
};
