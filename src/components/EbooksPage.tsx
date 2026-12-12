import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  FileDown,
  Lock,
  Unlock,
  Search,
  Star,
  X,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Tag,
  Maximize2,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import type { EbookItem } from '../types';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';
import { ReviewComponent } from './ReviewComponent';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { ShareEarnBar } from './ShareEarnBar';

interface EbooksPageProps {
  onOpenAuth?: () => void;
  onOpenDeposit?: () => void;
  onNavigate?: (tab: string) => void;
}

export const EbooksPage: React.FC<EbooksPageProps> = ({
  onOpenAuth,
  onOpenDeposit,
  onNavigate,
}) => {
  const {
    ebooksCatalog,
    digitalProducts,
    digitalPurchases,
    currentUser,
    balances,
    reviews,
    formatCurrency,
    purchaseDigitalProducts,
    downloadDigitalProductFile,
    featureToggles,
    showToast,
  } = useApp();
  const { isLight, isBlue } = useTheme();

  const [topicFilter, setTopicFilter] = useState<'All' | 'Success' | 'Financial' | 'Motivation'>('All');
  const [priceBand, setPriceBand] = useState<'all' | 'under_30' | '30_60' | '60_85'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewBook, setPreviewBook] = useState<EbookItem | null>(null);
  const [checkoutBook, setCheckoutBook] = useState<EbookItem | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [lightboxSlides, setLightboxSlides] = useState<LightboxImageItem[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const lightboxEnabled = featureToggles.enableImageLightbox !== false;

  const activeBooks = useMemo(
    () => (ebooksCatalog || []).filter((b) => b && b.isActive !== false),
    [ebooksCatalog]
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

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeBooks.filter((book) => {
      if (topicFilter !== 'All' && book.topic !== topicFilter) return false;
      if (priceBand === 'under_30' && book.priceUsd >= 30) return false;
      if (priceBand === '30_60' && (book.priceUsd < 30 || book.priceUsd > 60)) return false;
      if (priceBand === '60_85' && book.priceUsd <= 60) return false;
      if (!q) return true;
      const hay = [
        book.title,
        book.subtitle,
        book.author,
        book.topic,
        book.description,
        ...(book.chapters || []),
        ...(book.keyTakeaways || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeBooks, topicFilter, priceBand, searchQuery]);

  const openAuthGate = (msg: string) => {
    showToast(msg, 'info');
    if (onOpenAuth) onOpenAuth();
    else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('apex:require-auth'));
    }
  };

  const isOwned = (book: EbookItem) =>
    Boolean(book.linkedDigitalProductId && ownedDigitalIds.has(book.linkedDigitalProductId));

  const getBookRating = (book: EbookItem) => {
    const targetId = book.linkedDigitalProductId || book.id;
    const itemReviews = reviews.filter((r) => r.targetId === targetId);
    if (itemReviews.length === 0) {
      return {
        avg: Number((book.rating || 4.9).toFixed(1)),
        count: book.reviewsCount || 24,
      };
    }
    const sum = itemReviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      avg: Number((sum / itemReviews.length).toFixed(1)),
      count: itemReviews.length,
    };
  };

  const handleUnlockOrDownload = async (book: EbookItem) => {
    if (!currentUser) {
      openAuthGate('Sign in or register to purchase and download PDF eBooks.');
      return;
    }
    const pid = book.linkedDigitalProductId;
    if (!pid) {
      showToast('eBook checkout product is not linked yet.', 'error');
      return;
    }
    if (ownedDigitalIds.has(pid)) {
      setDownloadingId(book.id);
      try {
        await downloadDigitalProductFile(pid, `${book.slug || book.id}-ebook`);
      } finally {
        setDownloadingId(null);
      }
      return;
    }
    setCouponCode('');
    setCheckoutBook(book);
  };

  const handleConfirmPurchase = async () => {
    if (!checkoutBook) return;
    if (!currentUser) {
      openAuthGate('Please sign in first.');
      return;
    }
    if (balances.usd < checkoutBook.priceUsd && !couponCode.trim()) {
      showToast(
        `Insufficient wallet balance (${formatCurrency(balances.usd)}). Deposit funds to unlock "${checkoutBook.title}".`,
        'error'
      );
      if (onOpenDeposit) onOpenDeposit();
      return;
    }
    setIsPurchasing(true);
    try {
      const res = await purchaseDigitalProducts(
        [checkoutBook.linkedDigitalProductId],
        couponCode.trim() || undefined
      );
      if (res.success) {
        const bought = checkoutBook;
        setCheckoutBook(null);
        setCouponCode('');
        setPreviewBook(bought);
      } else if (res.message.toLowerCase().includes('insufficient') && onOpenDeposit) {
        onOpenDeposit();
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const openCoverLightbox = (book: EbookItem) => {
    if (!lightboxEnabled) return;
    setLightboxSlides([
      {
        url: sanitizeDisplayUrl(book.coverImageUrl, `/ebooks/${book.id}.svg`),
        title: book.title,
        subtitle: `${book.topic} · By ${book.author} · ${book.pagesCount} Pages · ${formatCurrency(book.priceUsd)}`,
        badge: `${book.topic} eBook PDF`,
      },
    ]);
    setLightboxOpen(true);
  };

  return (
    <div className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Executive Library Header */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 ${
          isLight || isBlue
            ? 'bg-white border-slate-200 shadow-lg'
            : 'bg-gradient-to-br from-zinc-950 via-zinc-900/80 to-black border-zinc-800 shadow-2xl'
        }`}
      >
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Apex Executive Press · Success, Finance &amp; Peak Motivation</span>
            </span>
            <span className="text-zinc-500">•</span>
            <span className="text-emerald-400">Instant PDF Editions ($12 – $85)</span>
          </div>
          <h1
            className={`font-heading font-black text-3xl sm:text-5xl tracking-tight ${
              isLight || isBlue ? 'text-slate-900' : 'text-white'
            }`}
          >
            SUCCESS, FINANCIAL &amp; MOTIVATION EBOOKS
          </h1>
          <p className={`text-sm leading-relaxed ${isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'}`}>
            Curated executive playbooks covering wealth architecture, asymmetric capital compounding, founder discipline, and peak mindset mastery. Preview chapter syllabi and download pay-gated PDF editions straight to your vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onNavigate && (
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('apex:shop-category', { detail: { category: 'ebooks' } })
                  );
                }
                onNavigate('shop');
              }}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-2 cursor-pointer transition"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Open in Marketplace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Success', 'Financial', 'Motivation'] as const).map((topic) => {
            const count =
              topic === 'All'
                ? activeBooks.length
                : activeBooks.filter((b) => b.topic === topic).length;
            const active = topicFilter === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setTopicFilter(topic)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? isBlue
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-950/35'
                    : isLight || isBlue
                    ? 'bg-white border-slate-200 text-slate-700'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                }`}
              >
                {topic} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value as any)}
            aria-label="Filter eBooks by price range"
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer focus:outline-none focus:border-amber-500 ${
              isLight || isBlue
                ? 'bg-white border-slate-300 text-slate-800'
                : 'bg-zinc-950 border-zinc-800 text-zinc-200'
            }`}
          >
            <option value="all">All Prices ($12 – $85)</option>
            <option value="under_30">Accessible ($12 – $29)</option>
            <option value="30_60">Core Mastery ($30 – $60)</option>
            <option value="60_85">Executive Vault ($61 – $85)</option>
          </select>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, authors, wealth..."
              className={`w-full pl-10 pr-8 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-amber-500 ${
                isLight || isBlue
                  ? 'bg-white border-slate-300 text-slate-900'
                  : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-12 text-center space-y-3">
          <BookOpen className="w-9 h-9 text-zinc-600 mx-auto" />
          <h3 className="font-heading font-bold text-lg text-white">No eBooks match your criteria</h3>
          <p className="text-xs text-zinc-400">Try resetting your topic or price range filter.</p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('All');
              setPriceBand('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
          >
            Reset Library Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => {
            const owned = isOwned(book);
            const ratingMeta = getBookRating(book);
            const coverSrc = sanitizeDisplayUrl(book.coverImageUrl, `/ebooks/${book.id}.svg`);

            return (
              <article
                key={book.id}
                className={`group rounded-3xl border overflow-hidden flex flex-col justify-between transition-all ${
                  isLight || isBlue
                    ? 'bg-white border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-xl'
                    : 'bg-zinc-950 border-zinc-800 hover:border-amber-500/45 shadow-2xl'
                }`}
              >
                <div>
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={coverSrc}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== `${window.location.origin}/ebooks/${book.id}.svg`) {
                          e.currentTarget.src = `/ebooks/${book.id}.svg`;
                        }
                      }}
                      onClick={() => openCoverLightbox(book)}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500 cursor-zoom-in"
                    />
                    <button
                      type="button"
                      onClick={() => openCoverLightbox(book)}
                      aria-label={`Inspect cover for ${book.title}`}
                      className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/80 hover:bg-amber-500 hover:text-black border border-zinc-700 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold text-amber-400">
                        {book.topic} · PDF · {book.pagesCount}p
                      </span>
                      <span className="flex items-center gap-1 text-amber-400 font-bold tabular-nums">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{ratingMeta.avg}</span>
                        <span className="text-zinc-500 font-normal">({ratingMeta.count})</span>
                      </span>
                    </div>

                    <h2
                      className={`font-heading font-black text-lg leading-snug ${
                        isLight || isBlue ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {book.title}
                    </h2>

                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      By {book.author} · {book.readingTimeLabel}
                    </p>

                    <p
                      className={`text-xs leading-relaxed line-clamp-2 ${
                        isLight || isBlue ? 'text-slate-600' : 'text-zinc-400'
                      }`}
                    >
                      {book.description}
                    </p>
                  </div>
                </div>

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
                        Edition Price
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`font-heading font-black text-2xl tabular-nums ${
                            isLight || isBlue ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {formatCurrency(book.priceUsd)}
                        </span>
                        {book.originalPriceUsd && book.originalPriceUsd > book.priceUsd && (
                          <span className="text-xs text-zinc-500 line-through tabular-nums">
                            {formatCurrency(book.originalPriceUsd)}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-mono font-bold flex items-center gap-1 ${
                        owned ? 'text-emerald-400' : 'text-zinc-400'
                      }`}
                    >
                      {owned ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{owned ? 'Owned in Vault' : 'PDF Instant Unlock'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewBook(book)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        isLight || isBlue
                          ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                      <span>Chapters Preview</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingId === book.id}
                      onClick={() => void handleUnlockOrDownload(book)}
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
                        {downloadingId === book.id
                          ? 'Preparing...'
                          : owned
                          ? 'Download PDF'
                          : 'Buy PDF'}
                      </span>
                    </button>
                  </div>

                  <ShareEarnBar
                    compact
                    tab="ebooks"
                    itemId={book.id}
                    itemType="ebook"
                    itemTitle={book.title}
                    slug={book.slug}
                    summary={book.subtitle}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* eBook Chapter Syllabus & Reviews Modal */}
      {previewBook && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => setPreviewBook(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-bold uppercase text-amber-400">
                  {previewBook.topic} Executive PDF · {previewBook.pagesCount} Pages · By {previewBook.author}
                </p>
                <h2 className="font-heading font-black text-lg sm:text-xl text-white truncate">
                  {previewBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBook(null)}
                className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-5 aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-zinc-800">
                  <img
                    src={sanitizeDisplayUrl(previewBook.coverImageUrl, `/ebooks/${previewBook.id}.svg`)}
                    alt={previewBook.title}
                    className="w-full h-full object-cover cursor-zoom-in"
                    onClick={() => openCoverLightbox(previewBook)}
                  />
                </div>
                <div className="md:col-span-7 space-y-3">
                  <p className="text-xs font-mono text-amber-300">{previewBook.subtitle}</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{previewBook.description}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      {previewBook.readingTimeLabel}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                      {previewBook.pagesCount} Illustrated Pages
                    </span>
                  </div>
                </div>
              </div>

              {/* Chapters */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2.5">
                  <h3 className="font-heading font-bold text-sm text-white">Chapter Syllabus</h3>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {(previewBook.chapters || []).map((ch, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-amber-400 font-bold shrink-0">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{ch}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2.5">
                  <h3 className="font-heading font-bold text-sm text-white">Key Actionable Frameworks</h3>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {(previewBook.keyTakeaways || []).map((tk, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{tk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <ShareEarnBar
                tab="ebooks"
                itemId={previewBook.id}
                itemType="ebook"
                itemTitle={previewBook.title}
                slug={previewBook.slug}
                summary={previewBook.subtitle}
              />

              <ReviewComponent
                targetType="product"
                targetId={previewBook.linkedDigitalProductId || previewBook.id}
                targetName={previewBook.title}
                onOpenAuth={onOpenAuth}
                compact
              />
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/90 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">
                  PDF Digital Edition
                </span>
                <span className="font-heading font-black text-2xl text-white tabular-nums">
                  {formatCurrency(previewBook.priceUsd)}
                </span>
              </div>

              <button
                type="button"
                disabled={downloadingId === previewBook.id}
                onClick={() => void handleUnlockOrDownload(previewBook)}
                className={`px-5 py-3 rounded-xl text-white font-bold text-xs flex items-center gap-2 cursor-pointer ${
                  isOwned(previewBook)
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500'
                }`}
              >
                <FileDown className="w-4 h-4" />
                <span>
                  {isOwned(previewBook)
                    ? 'Download Full PDF eBook'
                    : `Purchase & Unlock PDF (${formatCurrency(previewBook.priceUsd)})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutBook && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setCheckoutBook(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-zinc-950 border border-zinc-800 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase text-amber-400">
                  Instant eBook PDF Checkout
                </p>
                <h3 className="font-heading font-black text-lg text-white">{checkoutBook.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutBook(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Format &amp; Length:</span>
                <span className="font-mono font-bold text-white">
                  DRM-Free PDF · {checkoutBook.pagesCount} Pages
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Your USD Vault Balance:</span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">
                  {formatCurrency(balances.usd)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                <span className="font-bold text-white">Edition Price:</span>
                <span className="font-heading font-black text-xl text-white tabular-nums">
                  {formatCurrency(checkoutBook.priceUsd)}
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
                placeholder="Enter coupon code..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Stored permanently in your Dashboard Vault for unlimited downloads.</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {balances.usd < checkoutBook.priceUsd && onOpenDeposit ? (
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutBook(null);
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
                    onClick={() => setCheckoutBook(null)}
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
                    <span>{isPurchasing ? 'Unlocking...' : 'Confirm & Unlock eBook'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      <ImageLightbox
        isOpen={lightboxEnabled && lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        initialIndex={0}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={false}
        images={lightboxSlides}
      />
    </div>
  );
};
