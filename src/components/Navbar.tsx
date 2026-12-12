import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { isTabEnabled } from '../lib/featureVisibility';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import {
  Zap,
  Wallet,
  ShoppingBag,
  User,
  Shield,
  Menu,
  X,
  Plus,
  LogOut,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Gift,
  Wrench,
  Palette,
  Car,
  TrendingUp,
  Users,
  Share2,
  Bell,
  MessageCircle,
  Tag,
  Truck,
  ArrowDownLeft,
  Activity,
  CreditCard,
  Globe,
  Sun,
  Moon,
  Megaphone,
  Volume2,
  VolumeX,
  Newspaper,
  Handshake,
  FileDown,
  Store,
  ShieldCheck,
  Info,
  Phone,
  ListChecks,
  HelpCircle,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { MARKETPLACE_CATEGORIES, type MarketplaceCategoryKey } from '../data/marketplaceCatalog';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenDeposit: () => void;
  onOpenWithdraw?: () => void;
  onOpenAuth: () => void;
  onOpenCart: () => void;
  onOpenTracking?: () => void;
}

type HeaderDropdownKind = 'marketplace' | 'fleet' | 'markets' | 'rewards' | 'contact';

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenDeposit,
  onOpenWithdraw,
  onOpenAuth,
  onOpenCart,
  onOpenTracking,
}) => {
  const {
    currentUser,
    logout,
    balances,
    cart,
    adminNotifications,
    tslaQuote,
    featureToggles,
    navigationMenus,
    sitePages,
    siteSettings,
    seoSettings,
    socialLinks,
    currencies,
    selectedCurrencyCode,
    selectedCurrency,
    setSelectedCurrencyCode,
    formatCurrency,
    soundEnabled,
    toggleSoundEnabled,
  } = useApp();
  const { currentLanguageOption, setLanguage, languages, t } = useLanguage();
  const { theme, setTheme, isLight, isBlue } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [openHeaderDropdown, setOpenHeaderDropdown] = useState<{
    kind: HeaderDropdownKind;
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const [mobileExpandedGroup, setMobileExpandedGroup] = useState<HeaderDropdownKind | null>('marketplace');
  const mobileBarRef = useRef<HTMLDivElement>(null);

  const [canSlideMobileBarLeft, setCanSlideMobileBarLeft] = useState(false);
  const [canSlideMobileBarRight, setCanSlideMobileBarRight] = useState(true);

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const unreadNotificationsCount = adminNotifications.filter((n) => {
    const isRead = Boolean(n.isRead || (currentUser && n.readBy?.includes(currentUser.id)));
    const isTargeted = n.targetType === 'all' || (currentUser && n.targetUserId === currentUser.id);
    return !isRead && isTargeted;
  }).length;

  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    Activity,
    Car,
    Tag,
    Wrench,
    Palette,
    TrendingUp,
    ListChecks,
    Gift,
    Users,
    Share2,
    Megaphone,
    Newspaper,
    Handshake,
    ShoppingBag,
    Store,
    HelpCircle,
    Info,
    Phone,
    ShieldCheck,
    BookOpen,
    Sparkles,
  };

  // Canonical grouped route sets so zero tabs ever duplicate across header groups or flat links
  const FLEET_GROUP_TABS = new Set(['vehicles', 'services', 'wraps', 'rentals']);
  const MARKETS_GROUP_TABS = new Set(['stocks', 'investment']);
  const REWARDS_GROUP_TABS = new Set(['quests', 'promotions', 'coupons', 'referrals', 'banners']);
  const CONTACT_GROUP_TABS = new Set(['contact', 'about', 'partners', 'certificates', 'social', 'warranty-policy']);
  const STANDALONE_HEADER_TABS = new Set(['home', 'shop', 'marketplace', 'ev-art', 'ebooks', 'blog', 'faq', 'admin', 'dashboard', 'tracking', 'sitemap', 'rss']);

  // Index Admin-configured header/dropdown menus by targetTab so visibility & labels stay admin-controlled
  const headerNavMetaByTab = new Map<string, (typeof navigationMenus)[number]>();
  navigationMenus
    .filter((m) => m.location === 'navbar' || m.location === 'dropdown')
    .sort((a, b) => a.order - b.order)
    .forEach((m) => {
      if (!headerNavMetaByTab.has(m.targetTab)) {
        headerNavMetaByTab.set(m.targetTab, m);
      }
    });

  const isRouteVisible = (tab: string): boolean => {
    if (!isTabEnabled(tab, featureToggles)) return false;
    const configured = headerNavMetaByTab.get(tab);
    if (configured && configured.isVisible === false) return false;
    return true;
  };

  // Organized Dropdown Group Items
  const fleetDropdownItems = [
    {
      id: 'vehicles',
      label: headerNavMetaByTab.get('vehicles')?.label || 'Buy Tesla Showroom',
      subtitle: '2026 Cybertruck, Model S Plaid, Roadster & Model 3/Y',
      Icon: Car,
      badge: headerNavMetaByTab.get('vehicles')?.badge,
    },
    {
      id: 'services',
      label: headerNavMetaByTab.get('services')?.label || 'Service & Mobile Ranger',
      subtitle: 'HV battery diagnostics, brakes & doorstep dispatch',
      Icon: Wrench,
    },
    {
      id: 'wraps',
      label: headerNavMetaByTab.get('wraps')?.label || 'Custom Wrap Studio',
      subtitle: 'Cleanroom 3M 2080 vinyl wraps, Stealth PPF & aero',
      Icon: Palette,
    },
    {
      id: 'rentals',
      label: headerNavMetaByTab.get('rentals')?.label || 'Exotic Rental Fleet',
      subtitle: 'Daily & weekly Cyberbeast, Plaid & Roadster hire',
      Icon: Zap,
    },
  ].filter((item) => isRouteVisible(item.id));

  const marketsDropdownItems = [
    {
      id: 'stocks',
      label: headerNavMetaByTab.get('stocks')?.label || 'TSLA Stocks & Fast ROI',
      subtitle: 'Spot NASDAQ: TSLA & 7–30 day accelerated ROI plans',
      Icon: Activity,
      badge: `$${tslaQuote.price.toFixed(1)}`,
    },
    {
      id: 'investment',
      label: headerNavMetaByTab.get('investment')?.label || 'Fleet & Supercharger Staking',
      subtitle: '14.8%–22.6% APY autonomous Robotaxi & V4 nodes',
      Icon: TrendingUp,
    },
  ].filter((item) => isRouteVisible(item.id));

  const rewardsDropdownItems = [
    {
      id: 'quests',
      label: headerNavMetaByTab.get('quests')?.label || 'Quest Center & Free Spins',
      subtitle: 'Complete verified onboarding, app & streak tasks',
      Icon: ListChecks,
      badge: headerNavMetaByTab.get('quests')?.badge || 'FREE SPINS',
    },
    {
      id: 'promotions',
      label: headerNavMetaByTab.get('promotions')?.label || 'Spin & Win + Scratch Cards',
      subtitle: 'Provably fair Tesla wheel & $50,000 scratch jackpots',
      Icon: Gift,
    },
    {
      id: 'coupons',
      label: headerNavMetaByTab.get('coupons')?.label || 'Coupons & Vouchers',
      subtitle: 'Checkout discounts, free shipping & bonus spins',
      Icon: Tag,
      badge: headerNavMetaByTab.get('coupons')?.badge,
    },
    {
      id: 'referrals',
      label: headerNavMetaByTab.get('referrals')?.label || 'Refer & Earn ($25–$200)',
      subtitle: 'Tiered referral vault rewards & extra wheel spins',
      Icon: Users,
    },
    {
      id: 'banners',
      label: headerNavMetaByTab.get('banners')?.label || '3D Promo Banners & Videos',
      subtitle: 'Shareable 4K ambassador banners & spotlight reels',
      Icon: Megaphone,
    },
  ].filter((item) => isRouteVisible(item.id));

  const contactDropdownItems = [
    {
      id: 'contact',
      label: headerNavMetaByTab.get('contact')?.label || 'Contact & Concierge',
      subtitle: 'Direct support, service hours & HQ hubs',
      Icon: Phone,
    },
    {
      id: 'about',
      label: headerNavMetaByTab.get('about')?.label || 'About Us',
      subtitle: 'Engineering bays, proof of reserves & custody',
      Icon: Info,
    },
    {
      id: 'partners',
      label: headerNavMetaByTab.get('partners')?.label || 'Strategic Partners',
      subtitle: 'OEM, Megawatt energy & fleet alliances',
      Icon: Handshake,
    },
    {
      id: 'certificates',
      label: 'Operating Licenses & Certificates',
      subtitle: 'EV dealer permits, business filings & HV safety credentials',
      Icon: ShieldCheck,
    },
    {
      id: 'social',
      label: headerNavMetaByTab.get('social')?.label || 'Social Channels',
      subtitle: 'X, YouTube, Instagram, Telegram & VIP updates',
      Icon: Share2,
    },
  ].filter((item) => isRouteVisible(item.id));

  // Custom CMS pages explicitly assigned to navbar (never duplicating built-in grouped routes)
  const isAlreadyGroupedOrBuiltin = (slug: string) =>
    FLEET_GROUP_TABS.has(slug) ||
    MARKETS_GROUP_TABS.has(slug) ||
    REWARDS_GROUP_TABS.has(slug) ||
    CONTACT_GROUP_TABS.has(slug) ||
    STANDALONE_HEADER_TABS.has(slug);

  const seenCustomSlugs = new Set<string>();
  const customNavbarPages = [
    ...sitePages
      .filter(
        (p) =>
          !p.isSystem &&
          (p.isPublished ?? p.published) &&
          (p.displayLocation === 'navbar' || p.displayLocation === 'both') &&
          !isAlreadyGroupedOrBuiltin(p.slug) &&
          isTabEnabled(p.slug, featureToggles)
      )
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        id: p.slug,
        label: p.title,
        icon: undefined as React.ComponentType<{ className?: string }> | undefined,
      })),
    ...navigationMenus
      .filter(
        (m) =>
          (m.location === 'navbar' || m.location === 'dropdown') &&
          m.isVisible &&
          !isAlreadyGroupedOrBuiltin(m.targetTab) &&
          isTabEnabled(m.targetTab, featureToggles)
      )
      .sort((a, b) => a.order - b.order)
      .map((m) => ({
        id: m.targetTab,
        label: m.label,
        icon: m.iconName ? iconMap[m.iconName] : undefined,
      })),
  ].filter((item) => {
    if (seenCustomSlugs.has(item.id)) return false;
    seenCustomSlugs.add(item.id);
    return true;
  });

  // Top-level organized header items (8 clean non-overlapping categories + any custom CMS pages)
  type TopNavItem = {
    id: string;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    dropdownKind?: HeaderDropdownKind;
    badge?: string;
    highlight?: boolean;
  };

  const navLinks: TopNavItem[] = [
    ...(isRouteVisible('home')
      ? [{ id: 'home', label: t('nav.home', 'Home') }]
      : []),
    ...(isRouteVisible('shop')
      ? [
          {
            id: 'shop',
            label: 'Marketplace',
            icon: Store,
            dropdownKind: 'marketplace' as const,
            highlight: true,
          },
        ]
      : []),
    ...(isRouteVisible('ev-art')
      ? [
          {
            id: 'ev-art',
            label: headerNavMetaByTab.get('ev-art')?.label || 'EV Art & NFTs',
            icon: Sparkles,
          },
        ]
      : []),
    ...(isRouteVisible('ebooks')
      ? [
          {
            id: 'ebooks',
            label: headerNavMetaByTab.get('ebooks')?.label || 'eBooks',
            icon: BookOpen,
          },
        ]
      : []),
    ...(fleetDropdownItems.length > 0
      ? [
          {
            id: 'vehicles',
            label: 'Vehicles & Service',
            icon: Car,
            dropdownKind: 'fleet' as const,
          },
        ]
      : []),
    ...(marketsDropdownItems.length > 0
      ? [
          {
            id: 'stocks',
            label: 'Markets & Yield',
            icon: TrendingUp,
            dropdownKind: 'markets' as const,
            badge: isRouteVisible('stocks') ? `$${tslaQuote.price.toFixed(1)}` : undefined,
          },
        ]
      : []),
    ...(rewardsDropdownItems.length > 0
      ? [
          {
            id: 'quests',
            label: 'Rewards & Quests',
            icon: Gift,
            dropdownKind: 'rewards' as const,
          },
        ]
      : []),
    ...(isRouteVisible('blog')
      ? [
          {
            id: 'blog',
            label: headerNavMetaByTab.get('blog')?.label || 'News & Blog',
            icon: Newspaper,
          },
        ]
      : []),
    ...(isRouteVisible('faq')
      ? [
          {
            id: 'faq',
            label: headerNavMetaByTab.get('faq')?.label || 'FAQ',
            icon: HelpCircle,
          },
        ]
      : []),
    ...customNavbarPages.map((p) => ({
      id: p.id,
      label: p.label,
      icon: p.icon,
    })),
    ...(contactDropdownItems.length > 0
      ? [
          {
            id: 'contact',
            label: 'Contact',
            icon: Phone,
            dropdownKind: 'contact' as const,
          },
        ]
      : []),
  ];

  // Mobile-only CMS links not already present in any header group
  const deduplicatedMobileOnlyLinks = navigationMenus
    .filter((m) => m.location === 'mobile_only' && m.isVisible)
    .filter((m) => isTabEnabled(m.targetTab, featureToggles))
    .filter((m) => !isAlreadyGroupedOrBuiltin(m.targetTab) && !seenCustomSlugs.has(m.targetTab))
    .sort((a, b) => a.order - b.order);

  const marketplaceCategoryIcons: Record<MarketplaceCategoryKey, React.ComponentType<{ className?: string }>> = {
    all: Store,
    digital: FileDown,
    ev_art: Sparkles,
    ebooks: BookOpen,
    hardware: ShoppingBag,
    vehicles: Car,
    services: Wrench,
    wraps: Palette,
    rentals: Car,
    yield: TrendingUp,
  };

  const whatsappChannel = socialLinks.find((s) => s.platform === 'whatsapp' && s.enabled);
  const whatsappUrl =
    whatsappChannel?.url ||
    'https://wa.me/18005552739?text=Hi%20Apex%20Tesla%20Hub!%20I%20am%20inquiring%20about%20vehicle%20service%20or%20fleet%20investments.';

  const brandParts = siteSettings.siteName.includes('//')
    ? siteSettings.siteName.split('//').map((s) => s.trim())
    : [siteSettings.siteName, ''];

  const handleNavClick = (id: string) => {
    setOpenHeaderDropdown(null);
    if (currentUser?.role === 'admin' && id !== 'admin') {
      setActiveTab('admin');
      setMobileMenuOpen(false);
      return;
    }
    if (id === 'dashboard' && !currentUser) {
      onOpenAuth();
      setMobileMenuOpen(false);
      return;
    }
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const handleMarketplaceCategorySelect = (cat: MarketplaceCategoryKey) => {
    setOpenHeaderDropdown(null);
    setMobileMenuOpen(false);
    if (currentUser?.role === 'admin') {
      setActiveTab('admin');
      return;
    }
    setActiveTab('shop');
    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('tab', 'shop');
      if (cat === 'all') nextUrl.searchParams.delete('cat');
      else nextUrl.searchParams.set('cat', cat);
      nextUrl.searchParams.delete('dp');
      window.history.replaceState({}, '', nextUrl.toString());
      window.dispatchEvent(new CustomEvent('apex:shop-category', { detail: { category: cat } }));
    }
  };

  const toggleHeaderDropdown = (kind: HeaderDropdownKind, buttonEl: HTMLButtonElement) => {
    if (openHeaderDropdown?.kind === kind) {
      setOpenHeaderDropdown(null);
      return;
    }
    const rect = buttonEl.getBoundingClientRect();
    const desiredWidth = kind === 'marketplace' || kind === 'rewards' ? 320 : 300;
    const clampedLeft =
      typeof window !== 'undefined'
        ? Math.max(12, Math.min(rect.left, window.innerWidth - desiredWidth - 12))
        : rect.left;
    setOpenHeaderDropdown({
      kind,
      left: clampedLeft,
      top: rect.bottom + 8,
      width: desiredWidth,
    });
  };

  const isGroupActive = (kind?: HeaderDropdownKind, linkId?: string): boolean => {
    if (kind === 'marketplace') return activeTab === 'shop' || activeTab === 'marketplace';
    if (kind === 'fleet') return FLEET_GROUP_TABS.has(activeTab);
    if (kind === 'markets') return MARKETS_GROUP_TABS.has(activeTab);
    if (kind === 'rewards') return REWARDS_GROUP_TABS.has(activeTab);
    if (kind === 'contact') return CONTACT_GROUP_TABS.has(activeTab);
    return activeTab === linkId;
  };

  const updateSlideButtons = useCallback(() => {
    const mob = mobileBarRef.current;
    if (mob) {
      setCanSlideMobileBarLeft(mob.scrollLeft > 4);
      setCanSlideMobileBarRight(mob.scrollLeft + mob.clientWidth < mob.scrollWidth - 4);
    }
  }, []);

  useEffect(() => {
    updateSlideButtons();
    window.addEventListener('resize', updateSlideButtons);
    return () => window.removeEventListener('resize', updateSlideButtons);
  }, [updateSlideButtons, navLinks.length]);

  useEffect(() => {
    if (!openHeaderDropdown) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-header-dropdown-menu]') || target.closest('[data-header-dropdown-trigger]')) {
        return;
      }
      setOpenHeaderDropdown(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenHeaderDropdown(null);
    };
    const onResize = () => setOpenHeaderDropdown(null);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [openHeaderDropdown]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const slideContainer = (ref: React.RefObject<HTMLElement | null>, direction: 'left' | 'right', step = 240) => {
    if (!ref.current) return;
    ref.current.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const centerNavButtonHorizontally = (btn: HTMLButtonElement) => {
    const parent = btn.parentElement;
    if (!parent) return;
    const pRect = parent.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const targetLeft = parent.scrollLeft + (bRect.left - pRect.left) - (pRect.width / 2 - bRect.width / 2);
    parent.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  };

  // Strict Admin View Isolation: When logged in as Admin, show dedicated Executive Admin Top Bar ONLY (zero customer links/menus)
  if (currentUser?.role === 'admin') {
    return (
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleNavClick('admin')}
            className="flex items-center gap-2.5 text-left shrink-0 min-w-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-red-600 p-0.5 shadow-lg overflow-hidden shrink-0">
              <img
                src={sanitizeDisplayUrl(seoSettings?.logoUrl, '/logo.jpg')}
                alt={siteSettings.siteName}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.jpg';
                }}
                className="w-full h-full rounded-[10px] object-cover bg-zinc-950"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-heading font-black text-sm sm:text-lg tracking-tight text-white truncate">
                  {brandParts[0]}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold uppercase shrink-0">
                  Admin Console
                </span>
              </div>
              <span className="text-[10px] tracking-wider text-zinc-400 uppercase font-mono hidden sm:block truncate">
                Isolated Operations Gateway • Customer Pages Locked
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 font-mono">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span className="truncate max-w-[160px]">{currentUser.email}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                logout();
                onOpenAuth();
              }}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
              title="Log out Admin and sign into a Customer account to browse user pages"
            >
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Switch to User</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="px-3 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-red-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/85 backdrop-blur-xl border-b border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 xl:h-20 flex items-center justify-between gap-3 xl:gap-4">
        {/* Brand Logo */}
        <button
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2 sm:gap-3 text-left group shrink-0 min-w-0 max-w-[62vw] sm:max-w-none"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-red-800 p-0.5 shadow-lg shadow-red-900/40 group-hover:scale-105 transition overflow-hidden shrink-0">
            <img
              src={sanitizeDisplayUrl(seoSettings?.logoUrl, '/logo.jpg')}
              alt={siteSettings.siteName}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/logo.jpg';
              }}
              className="w-full h-full rounded-[10px] object-cover bg-zinc-950"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="font-heading font-black text-base sm:text-xl tracking-tight text-white group-hover:text-red-400 transition truncate">
                {brandParts[0]}
              </span>
              {brandParts[1] && (
                <>
                  <span className="font-mono text-[10px] sm:text-xs text-red-500 font-extrabold tracking-widest shrink-0">//</span>
                  <span className="font-heading font-extrabold text-base sm:text-xl tracking-wider text-zinc-300 truncate">
                    {brandParts[1]}
                  </span>
                </>
              )}
            </div>
            <span className="text-[9px] sm:text-[10px] tracking-widest text-zinc-400 uppercase font-semibold hidden xs:block -mt-0.5 truncate">
              {siteSettings.siteTagline}
            </span>
          </div>
        </button>

        {/* Organized Desktop Navigation (Clean Dropdown Categories + Zero Duplicates) */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-1"
        >
          {navLinks.map((link) => {
            const hasDropdown = Boolean(link.dropdownKind);
            const active = isGroupActive(link.dropdownKind, link.id);
            const dropdownOpenForThis = Boolean(
              link.dropdownKind && openHeaderDropdown?.kind === link.dropdownKind
            );

            return (
              <button
                key={link.id}
                type="button"
                data-header-dropdown-trigger={link.dropdownKind || undefined}
                aria-expanded={hasDropdown ? dropdownOpenForThis : undefined}
                aria-haspopup={hasDropdown ? 'menu' : undefined}
                onClick={(e) => {
                  if (link.dropdownKind) {
                    toggleHeaderDropdown(link.dropdownKind, e.currentTarget);
                    return;
                  }
                  handleNavClick(link.id);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer ${
                  active || dropdownOpenForThis
                    ? 'text-white bg-red-600/20 border border-red-500/40'
                    : link.highlight
                    ? 'text-amber-300 hover:text-amber-200 hover:bg-amber-500/10'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-900'
                }`}
              >
                {link.icon && (
                  <link.icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-red-400' : link.highlight ? 'text-amber-400' : 'text-zinc-400'
                    }`}
                  />
                )}
                <span>{link.label}</span>
                {link.badge && (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 tabular-nums">
                    {link.badge}
                  </span>
                )}
                {hasDropdown && (
                  <ChevronDown
                    className={`w-3.5 h-3.5 opacity-75 transition-transform ${
                      dropdownOpenForThis ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Utilities */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Quick Balance & Deposit/Withdraw buttons — strictly authenticated members only */}
          {currentUser ? (
            <div className="hidden sm:flex items-center bg-zinc-900/90 border border-zinc-800 rounded-xl p-1 pl-3 shadow-inner">
              <div className="mr-2 text-right">
                <span className="text-[10px] text-zinc-400 block -mb-0.5">
                  {t('nav.vaultBalance', 'Vault Balance')} ({selectedCurrency.code})
                </span>
                <span className="font-mono font-bold text-xs text-emerald-400 tabular-nums">
                  {formatCurrency(balances.usd)}
                </span>
              </div>
              <button
                onClick={onOpenDeposit}
                className="p-1.5 px-2.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm transition"
                title="Deposit Crypto / USD"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('nav.deposit', 'Deposit')}</span>
              </button>
              {onOpenWithdraw && (
                <button
                  onClick={onOpenWithdraw}
                  className="p-1.5 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-xs font-bold flex items-center gap-1 shadow-sm transition ml-1 border border-zinc-700"
                  title="Withdraw Crypto / Bank Wire"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5 text-red-400" />
                  <span>{t('nav.withdraw', 'Withdraw')}</span>
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold shadow-lg shadow-red-950/40 transition cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In / Register</span>
            </button>
          )}

          {/* WhatsApp VIP Concierge Quick Link */}
          {whatsappChannel && (
            <a
              href={sanitizeDisplayUrl(whatsappUrl, '#')}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 hover:border-emerald-500/60 text-emerald-300 hover:text-emerald-200 text-xs font-semibold transition"
              title="Chat with WhatsApp VIP Concierge"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px]">WhatsApp</span>
            </a>
          )}

          {/* Member / Guest Menu Dropdown */}
          <div className="relative">
            {currentUser ? (
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="relative flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition"
                aria-label="User account and settings menu"
              >
                <img
                  src={sanitizeDisplayUrl(currentUser.avatar, '/logo.jpg')}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/logo.jpg';
                  }}
                  className="w-7 h-7 rounded-lg object-cover border border-red-500/40"
                />
                <span className="hidden lg:inline text-xs font-medium text-white max-w-[100px] truncate">
                  {currentUser.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                {(totalCartCount > 0 || unreadNotificationsCount > 0) && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {totalCartCount + unreadNotificationsCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-200 text-xs font-semibold shadow-sm transition"
                aria-label="Account, cart, and preferences menu"
              >
                <User className="w-3.5 h-3.5 text-red-500" />
                <span>Menu</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                {(totalCartCount > 0 || unreadNotificationsCount > 0) && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {totalCartCount + unreadNotificationsCount}
                  </span>
                )}
              </button>
            )}

            {userDropdownOpen && (
              <>
                {/* Backdrop dismiss */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserDropdownOpen(false)}
                />

                <div
                  className="absolute right-0 mt-2 w-72 sm:w-80 max-h-[82vh] overflow-y-auto rounded-2xl bg-zinc-950/98 backdrop-blur-2xl border border-zinc-800 shadow-2xl py-2 z-50 text-zinc-200 animate-in fade-in slide-in-from-top-2"
                >
                  {/* User Profile Header or Guest Sign-in */}
                  {currentUser ? (
                    <div className="px-4 py-2.5 border-b border-zinc-800 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{currentUser.name}</p>
                          <p className="text-[11px] text-zinc-400 truncate">{currentUser.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            setUserDropdownOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-red-300 hover:text-white text-[10px] font-bold flex items-center gap-1 shrink-0 transition cursor-pointer"
                          title="Log out of your account"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Log Out</span>
                        </button>
                      </div>
                      <span className="inline-block text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30">
                        {`${currentUser.tier} Member`}
                      </span>
                    </div>
                  ) : (
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <p className="text-xs font-bold text-white mb-2">Welcome to Apex Tesla Hub</p>
                      <button
                        onClick={() => {
                          onOpenAuth();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white text-xs font-bold shadow-lg shadow-red-950/40 flex items-center justify-center gap-1.5 transition"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>Sign In / Register</span>
                      </button>
                    </div>
                  )}

                  {/* Account Tools & Preferences Menu (Zero Page Category Duplication with Top Nav Bar) */}
                  {currentUser && (
                    <div className="px-2 py-1.5 border-b border-zinc-800 space-y-1">
                      <button
                        onClick={() => {
                          onOpenCart();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center justify-between text-zinc-200 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <ShoppingBag className="w-4 h-4 text-red-500" />
                          <span className="font-medium">Shopping Cart</span>
                        </div>
                        {totalCartCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tabular-nums">
                            {totalCartCount} items
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-500">0 items</span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          handleNavClick('dashboard');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center justify-between text-zinc-200 transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <Bell className="w-4 h-4 text-amber-400" />
                          <span className="font-medium">Notifications &amp; Alerts</span>
                        </div>
                        {unreadNotificationsCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tabular-nums">
                            {unreadNotificationsCount} new
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-500">All read</span>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Member Wallet & Tracking Actions */}
                  {currentUser && (
                    <div className="px-2 py-1.5 border-b border-zinc-800 space-y-0.5">
                      <button
                        onClick={() => {
                          handleNavClick('dashboard');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center justify-between text-zinc-200 hover:text-white transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <LayoutDashboard className="w-4 h-4 text-red-500" />
                          <span>User Dashboard &amp; Apps</span>
                        </div>
                      </button>

                      {onOpenTracking && (
                        <button
                          onClick={() => {
                            onOpenTracking();
                            setUserDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center gap-2.5 text-zinc-300 hover:text-white transition"
                        >
                          <Truck className="w-4 h-4 text-cyan-400" />
                          <span>Track Vehicle &amp; Orders</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          onOpenDeposit();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center gap-2.5 text-zinc-300 hover:text-white transition"
                      >
                        <Wallet className="w-4 h-4 text-emerald-400" />
                        <span>Crypto Deposit &amp; Wallet</span>
                      </button>

                      {onOpenWithdraw && (
                        <button
                          onClick={() => {
                            onOpenWithdraw();
                            setUserDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs hover:bg-zinc-900 flex items-center gap-2.5 text-zinc-300 hover:text-white transition"
                        >
                          <CreditCard className="w-4 h-4 text-amber-400" />
                          <span>Request Payout / Withdrawal</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Preferences: Theme Toggle & Language Selector */}
                  <div className="px-3 py-2.5 border-b border-zinc-800 space-y-2">
                    {/* Theme Switcher Selector (Dark / Light / Blue & White) */}
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-300 mb-1.5">
                        <div className="flex items-center gap-2">
                          {isBlue ? (
                            <Palette className="w-4 h-4 text-blue-500" />
                          ) : isLight ? (
                            <Sun className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Moon className="w-4 h-4 text-indigo-400" />
                          )}
                          <span className="font-medium">Color Theme</span>
                        </div>
                        <span className="text-[10px] text-zinc-500 uppercase font-mono">
                          {theme === 'blue' ? 'Blue & White' : theme === 'light' ? 'Light' : 'Dark'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'dark', label: 'Dark', Icon: Moon },
                            { id: 'light', label: 'Light', Icon: Sun },
                            { id: 'blue', label: 'Blue', Icon: Palette },
                          ] as const
                        ).map(({ id, label, Icon }) => {
                          const active = theme === id;
                          return (
                            <button
                              key={`desk-theme-${id}`}
                              type="button"
                              onClick={() => setTheme(id)}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                                active
                                  ? id === 'blue'
                                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                    : isBlue
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'bg-red-600/30 border-red-500 text-white'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* UI Sound Feedback Toggle */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-zinc-300">
                        {soundEnabled ? (
                          <Volume2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-zinc-500" />
                        )}
                        <span className="font-medium">Sound Effects</span>
                      </div>
                      <button
                        type="button"
                        onClick={toggleSoundEnabled}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
                        <span className="text-[10px] text-zinc-500">Toggle</span>
                      </button>
                    </div>

                    {/* Language Switcher Selector */}
                    <div>
                      <div className="flex items-center gap-2 text-xs text-zinc-300 mb-1.5">
                        <Globe className="w-4 h-4 text-cyan-400" />
                        <span className="font-medium">Language</span>
                        <span className="text-[10px] text-zinc-500 uppercase">({currentLanguageOption.code})</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {languages.map((lang) => {
                          const isSelected = lang.code === currentLanguageOption.code;
                          return (
                            <button
                              key={lang.code}
                              onClick={() => {
                                setLanguage(lang.code);
                              }}
                              className={`py-1 px-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 border transition ${
                                isSelected
                                  ? 'bg-red-600/30 border-red-500 text-white'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                              }`}
                              title={lang.name}
                            >
                              <span>{lang.flag}</span>
                              <span className="uppercase text-[10px] font-mono">{lang.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* Currency Switcher (Site Settings) */}
                    <div className="pt-2 border-t border-zinc-800/80">
                      <div className="flex items-center justify-between text-xs text-zinc-300 mb-1.5">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-emerald-400" />
                          <span className="font-medium">Display Currency</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-mono">
                          {selectedCurrency.code} (×{selectedCurrency.multiplier})
                        </span>
                      </div>
                      <select
                        value={selectedCurrencyCode ?? 'USD'}
                        onChange={(e) => setSelectedCurrencyCode(e.target.value)}
                        aria-label="Select local display currency"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-mono focus:outline-none focus:border-red-500 cursor-pointer"
                      >
                        {currencies
                          .filter((c) => c.isActive)
                          .map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} ({c.symbol.trim()}) — {c.name} (×{c.multiplier})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Sign Out or VIP Link */}
                  {currentUser ? (
                    <div className="px-2 pt-1.5 pb-1">
                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full px-3 py-2.5 text-left text-xs font-bold rounded-xl bg-red-950/30 hover:bg-red-950/60 border border-red-500/30 text-red-300 hover:text-white flex items-center justify-between transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <LogOut className="w-4 h-4 text-red-400" />
                          <span>Log Out</span>
                        </span>
                        <span className="text-[10px] font-mono text-red-400/80">End Session</span>
                      </button>
                    </div>
                  ) : (
                    <div className="px-3 pt-2 text-[11px] text-zinc-500 text-center">
                      Need help? <a href={sanitizeDisplayUrl(whatsappUrl, '#')} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Chat VIP WhatsApp</a>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Mobile menu drawer trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-fullscreen-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Slidable Pages Strip (Always Accessible Under Header) */}
      <div className="xl:hidden border-t border-zinc-900 bg-zinc-950/90 px-2 sm:px-4 py-1.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => slideContainer(mobileBarRef, 'left', 200)}
          disabled={!canSlideMobileBarLeft}
          aria-label="Slide pages left"
          className={`p-1 rounded-lg border shrink-0 transition cursor-pointer ${
            canSlideMobileBarLeft
              ? 'bg-zinc-900 border-zinc-700 text-zinc-200'
              : 'bg-zinc-950 border-zinc-800/60 text-zinc-600 opacity-45 cursor-default'
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <div
          ref={mobileBarRef}
          onScroll={updateSlideButtons}
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navLinks.map((link) => {
            const hasDropdown = Boolean(link.dropdownKind);
            const active = isGroupActive(link.dropdownKind, link.id);
            return (
              <button
                key={`mob-rail-${link.id}`}
                type="button"
                data-header-dropdown-trigger={link.dropdownKind || undefined}
                onClick={(e) => {
                  centerNavButtonHorizontally(e.currentTarget);
                  if (link.dropdownKind) {
                    toggleHeaderDropdown(link.dropdownKind, e.currentTarget);
                    return;
                  }
                  handleNavClick(link.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? 'text-white bg-red-600/25 border-red-500/50'
                    : link.highlight
                    ? 'text-amber-300 border-amber-500/25 bg-zinc-900/70'
                    : 'text-zinc-300 border-zinc-800 bg-zinc-900/60 hover:text-white'
                }`}
              >
                {link.icon && <link.icon className="w-3 h-3 shrink-0" />}
                <span>{link.label}</span>
                {hasDropdown && <ChevronDown className="w-3 h-3 opacity-80" />}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => slideContainer(mobileBarRef, 'right', 200)}
          disabled={!canSlideMobileBarRight}
          aria-label="Slide pages right"
          className={`p-1 rounded-lg border shrink-0 transition cursor-pointer ${
            canSlideMobileBarRight
              ? 'bg-zinc-900 border-zinc-700 text-zinc-200'
              : 'bg-zinc-950 border-zinc-800/60 text-zinc-600 opacity-45 cursor-default'
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Full-Screen Animated Slide-In Mobile Drawer */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <div
                id="mobile-fullscreen-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation drawer"
                className="xl:hidden fixed inset-0 z-[90] flex justify-end"
              >
                {/* Smooth Backdrop Blur Overlay */}
                <motion.div
                  key="mobile-drawer-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-hidden="true"
                  className="fixed inset-0 bg-black/70 backdrop-blur-lg"
                />

                {/* Full-Screen Slide-In Surface */}
                <motion.aside
                  key="mobile-drawer-panel"
                  initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.96 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.96 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.3,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`relative z-10 w-full h-[100dvh] flex flex-col overflow-hidden ${
                    isLight
                      ? 'bg-white/95 text-slate-900 backdrop-blur-2xl'
                      : 'bg-zinc-950/95 text-zinc-100 backdrop-blur-2xl'
                  }`}
                >
                  {/* Sticky Drawer Top Header with Prominent Close Button */}
                  <div
                    className={`px-4 sm:px-6 h-20 flex items-center justify-between gap-3 border-b shrink-0 ${
                      isLight ? 'border-slate-200 bg-white/90' : 'border-zinc-800/80 bg-zinc-950/90'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNavClick('home')}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-red-800 p-0.5 overflow-hidden shrink-0">
                        <img
                          src={sanitizeDisplayUrl(seoSettings?.logoUrl, '/logo.jpg')}
                          alt={siteSettings.siteName}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/logo.jpg';
                          }}
                          className="w-full h-full rounded-[10px] object-cover bg-zinc-950"
                        />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`font-heading font-extrabold text-base tracking-tight block truncate ${
                            isLight ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {brandParts[0]}
                          {brandParts[1] ? ` ${brandParts[1]}` : ''}
                        </span>
                        <span className="text-[11px] text-zinc-400 block truncate">
                          {currentUser ? currentUser.name : 'Navigation & Preferences'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close navigation drawer"
                      className={`min-h-[44px] px-3.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold transition cursor-pointer shrink-0 ${
                        isLight
                          ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-900'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-100'
                      }`}
                    >
                      <X className="w-5 h-5" />
                      <span>Close</span>
                    </button>
                  </div>

                  {/* Scrollable Drawer Body */}
                  <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
                    {/* Account & Vault Quick Section */}
                    {currentUser ? (
                      <div
                        className={`p-4 rounded-2xl border space-y-3 ${
                          isLight
                            ? 'bg-slate-50 border-slate-200'
                            : 'bg-zinc-900/80 border-zinc-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={sanitizeDisplayUrl(currentUser.avatar, '/logo.jpg')}
                              alt={currentUser.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/logo.jpg';
                              }}
                              className="w-10 h-10 rounded-xl object-cover border border-red-500/40 shrink-0"
                            />
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-bold truncate ${
                                  isLight ? 'text-slate-900' : 'text-white'
                                }`}
                              >
                                {currentUser.name}
                              </p>
                              <p className="text-xs text-zinc-400 truncate">
                                {currentUser.tier} Member · {selectedCurrency.code} Vault
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[11px] text-zinc-400 block">Available</span>
                            <span className="font-mono font-bold text-base text-emerald-400 tabular-nums">
                              {formatCurrency(balances.usd)}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenDeposit();
                              setMobileMenuOpen(false);
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Deposit</span>
                          </button>
                          {onOpenWithdraw && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenWithdraw();
                                setMobileMenuOpen(false);
                              }}
                              className={`min-h-[44px] px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                                isLight
                                  ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                  : 'bg-zinc-800 border-zinc-700 text-zinc-100 hover:bg-zinc-700'
                              }`}
                            >
                              <ArrowDownLeft className="w-4 h-4 text-red-400" />
                              <span>Withdraw</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenCart();
                              setMobileMenuOpen(false);
                            }}
                            className={`min-h-[44px] px-3 rounded-xl border font-semibold text-xs flex items-center justify-between transition cursor-pointer ${
                              isLight
                                ? 'bg-white border-slate-200 text-slate-800'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-200'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <ShoppingBag className="w-4 h-4 text-red-500" />
                              <span>Cart</span>
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums text-red-400">
                              {totalCartCount}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNavClick('dashboard')}
                            className={`min-h-[44px] px-3 rounded-xl border font-semibold text-xs flex items-center justify-between transition cursor-pointer ${
                              isLight
                                ? 'bg-white border-slate-200 text-slate-800'
                                : 'bg-zinc-950/70 border-zinc-800 text-zinc-200'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Bell className="w-4 h-4 text-amber-400" />
                              <span>Alerts</span>
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums text-amber-400">
                              {unreadNotificationsCount}
                            </span>
                          </button>

                          {onOpenTracking && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenTracking();
                                setMobileMenuOpen(false);
                              }}
                              className={`col-span-2 sm:col-span-1 min-h-[44px] px-3 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                                isLight
                                  ? 'bg-cyan-50 border-cyan-200 text-cyan-800'
                                  : 'bg-cyan-950/35 border-cyan-500/30 text-cyan-300'
                              }`}
                            >
                              <Truck className="w-4 h-4 text-cyan-400" />
                              <span>Track Orders</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isLight
                            ? 'bg-slate-50 border-slate-200'
                            : 'bg-zinc-900/80 border-zinc-800'
                        }`}
                      >
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              isLight ? 'text-slate-900' : 'text-white'
                            }`}
                          >
                            Apex Tesla Hub Account
                          </p>
                          <p className="text-xs text-zinc-400">
                            Sign in to manage service bays, rentals, and fleet yields.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAuth();
                            setMobileMenuOpen(false);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                        >
                          <User className="w-4 h-4" />
                          <span>Sign In / Register</span>
                        </button>
                      </div>
                    )}

                    {/* Primary Destinations Directory (Organized & Zero Duplicate Links) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-zinc-400">
                          Explore Platform
                        </span>
                        <span className="text-xs text-zinc-500 tabular-nums">
                          {navLinks.length} sections
                        </span>
                      </div>

                      {/* Standalone Quick Destinations (Home, News & Blog, FAQ, Custom Pages) */}
                      <nav aria-label="Primary quick links" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {navLinks
                          .filter((l) => !l.dropdownKind)
                          .map((link) => {
                            const active = activeTab === link.id;
                            return (
                              <button
                                key={`fs-nav-${link.id}`}
                                type="button"
                                onClick={() => handleNavClick(link.id)}
                                className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left border flex items-center justify-between gap-3 transition cursor-pointer ${
                                  active
                                    ? 'bg-red-600/20 border-red-500/60 text-white'
                                    : isLight
                                    ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                                    : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800 text-zinc-200'
                                }`}
                              >
                                <span className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                      active
                                        ? 'bg-red-600 text-white'
                                        : isLight
                                        ? 'bg-white border border-slate-200 text-red-600'
                                        : 'bg-zinc-950 border border-zinc-800 text-red-400'
                                    }`}
                                  >
                                    {link.icon ? <link.icon className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                                  </span>
                                  <span className="font-heading font-semibold text-sm truncate">
                                    {link.label}
                                  </span>
                                </span>
                                <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                              </button>
                            );
                          })}

                        {deduplicatedMobileOnlyLinks.map((m) => {
                          const MobIcon = (m.iconName && iconMap[m.iconName]) || Megaphone;
                          const active = activeTab === m.targetTab;
                          return (
                            <button
                              key={`fs-mob-${m.id}`}
                              type="button"
                              onClick={() => handleNavClick(m.targetTab)}
                              className={`min-h-[48px] px-3.5 py-2.5 rounded-xl text-left border flex items-center justify-between gap-3 transition cursor-pointer ${
                                active
                                  ? 'bg-red-600/20 border-red-500/60 text-white'
                                  : isLight
                                  ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                                  : 'bg-zinc-900/60 hover:bg-zinc-900 border-zinc-800 text-zinc-200'
                              }`}
                            >
                              <span className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                    isLight
                                      ? 'bg-white border border-slate-200 text-amber-600'
                                      : 'bg-zinc-950 border border-zinc-800 text-amber-400'
                                  }`}
                                >
                                  <MobIcon className="w-4 h-4" />
                                </span>
                                <span className="font-heading font-semibold text-sm truncate">
                                  {m.label}
                                </span>
                              </span>
                              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                            </button>
                          );
                        })}
                      </nav>

                      {/* Marketplace & Storefront Accordion */}
                      {isRouteVisible('shop') && (
                        <div
                          className={`rounded-2xl border overflow-hidden ${
                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/60 border-zinc-800'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setMobileExpandedGroup((prev) =>
                                prev === 'marketplace' ? null : 'marketplace'
                              )
                            }
                            aria-expanded={mobileExpandedGroup === 'marketplace'}
                            className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                          >
                            <span className="flex items-center gap-3">
                              <span className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
                                <Store className="w-4 h-4" />
                              </span>
                              <span>
                                <span
                                  className={`font-heading font-bold text-sm block ${
                                    isLight ? 'text-slate-900' : 'text-white'
                                  }`}
                                >
                                  Marketplace &amp; Storefront
                                </span>
                                <span className="text-[11px] text-zinc-400 block">
                                  Digital Kits, Hardware, Vehicles, Services &amp; Yield
                                </span>
                              </span>
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-zinc-400 transition-transform ${
                                mobileExpandedGroup === 'marketplace' ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {mobileExpandedGroup === 'marketplace' && (
                            <div
                              className={`px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5 border-t ${
                                isLight ? 'border-slate-200' : 'border-zinc-800/80'
                              }`}
                            >
                              {MARKETPLACE_CATEGORIES.map((cat) => {
                                const CatIcon = marketplaceCategoryIcons[cat.key] || Store;
                                return (
                                  <button
                                    key={`mob-mkt-${cat.key}`}
                                    type="button"
                                    onClick={() => handleMarketplaceCategorySelect(cat.key)}
                                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                                      isLight
                                        ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                                        : 'bg-zinc-950/70 hover:bg-zinc-900 border-zinc-800 text-zinc-200'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <CatIcon className="w-4 h-4 text-red-500 shrink-0" />
                                      <span className="text-xs font-semibold truncate">{cat.label}</span>
                                    </span>
                                    <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Grouped Mobile Category Accordions (Vehicles & Service, Markets & Yield, Rewards & Quests, Contact) */}
                      {(
                        [
                          {
                            kind: 'fleet' as const,
                            title: 'Vehicles & Service',
                            subtitle: 'Buy Tesla, Service Bays, Wraps & Exotic Rentals',
                            Icon: Car,
                            items: fleetDropdownItems,
                          },
                          {
                            kind: 'markets' as const,
                            title: 'Markets & Yield',
                            subtitle: `TSLA Stocks ($${tslaQuote.price.toFixed(1)}) & Fleet Staking`,
                            Icon: TrendingUp,
                            items: marketsDropdownItems,
                          },
                          {
                            kind: 'rewards' as const,
                            title: 'Rewards & Quests',
                            subtitle: 'Quest Center, Spin & Win, Coupons & Referrals',
                            Icon: Gift,
                            items: rewardsDropdownItems,
                          },
                          {
                            kind: 'contact' as const,
                            title: 'Contact, About & Licenses',
                            subtitle: 'Concierge, About Us, Partners, Licenses & Social',
                            Icon: Phone,
                            items: contactDropdownItems,
                          },
                        ] as const
                      )
                        .filter((grp) => grp.items.length > 0)
                        .map((grp) => {
                          const expanded = mobileExpandedGroup === grp.kind;
                          return (
                            <div
                              key={`mob-grp-${grp.kind}`}
                              className={`rounded-2xl border overflow-hidden ${
                                isLight
                                  ? 'bg-slate-50 border-slate-200'
                                  : 'bg-zinc-900/60 border-zinc-800'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setMobileExpandedGroup((prev) =>
                                    prev === grp.kind ? null : grp.kind
                                  )
                                }
                                aria-expanded={expanded}
                                className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                              >
                                <span className="flex items-center gap-3">
                                  <span
                                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                                      isLight
                                        ? 'bg-white border-slate-200 text-red-600'
                                        : 'bg-zinc-950 border-zinc-800 text-red-400'
                                    }`}
                                  >
                                    <grp.Icon className="w-4 h-4" />
                                  </span>
                                  <span>
                                    <span
                                      className={`font-heading font-bold text-sm block ${
                                        isLight ? 'text-slate-900' : 'text-white'
                                      }`}
                                    >
                                      {grp.title}
                                    </span>
                                    <span className="text-[11px] text-zinc-400 block">
                                      {grp.subtitle}
                                    </span>
                                  </span>
                                </span>
                                <ChevronDown
                                  className={`w-4 h-4 text-zinc-400 transition-transform ${
                                    expanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              {expanded && (
                                <div
                                  className={`px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5 border-t ${
                                    isLight ? 'border-slate-200' : 'border-zinc-800/80'
                                  }`}
                                >
                                  {grp.items.map((item) => {
                                    const active = activeTab === item.id;
                                    return (
                                      <button
                                        key={`mob-item-${grp.kind}-${item.id}`}
                                        type="button"
                                        onClick={() => handleNavClick(item.id)}
                                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                                          active
                                            ? 'bg-red-600/20 border-red-500/60 text-white'
                                            : isLight
                                            ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                                            : 'bg-zinc-950/70 hover:bg-zinc-900 border-zinc-800 text-zinc-200'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2.5 min-w-0">
                                          <item.Icon className="w-4 h-4 text-red-400 shrink-0" />
                                          <span className="text-xs font-semibold truncate">
                                            {item.label}
                                          </span>
                                        </span>
                                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>

                    {/* Display Preferences shortcut (single canonical Preferences menu lives in the top-right Account/Settings dropdown) */}
                    <div
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900/70 border-zinc-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold block text-zinc-300">
                          Language, Theme &amp; Currency
                        </span>
                        <span className="text-[11px] text-zinc-500 block truncate">
                          {currentLanguageOption.flag} {currentLanguageOption.code.toUpperCase()} • {theme.toUpperCase()} • {selectedCurrency.code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setUserDropdownOpen(true);
                        }}
                        className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Customize
                      </button>
                    </div>
                  </div>

                  {/* Sticky Thumb-Zone Drawer Footer */}
                  <div
                    className={`px-4 sm:px-6 py-4 border-t shrink-0 flex flex-wrap items-center justify-between gap-2.5 ${
                      isLight ? 'border-slate-200 bg-white/95' : 'border-zinc-800/80 bg-zinc-950/95'
                    }`}
                  >
                    <a
                      href={sanitizeDisplayUrl(whatsappUrl, '#')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 font-semibold text-xs flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                      <span>WhatsApp VIP</span>
                    </a>

                    <div className="flex items-center gap-2 ml-auto">
                      {currentUser ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleNavClick('dashboard')}
                            className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                          >
                            Dashboard
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              logout();
                              setMobileMenuOpen(false);
                            }}
                            className="min-h-[44px] px-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAuth();
                            setMobileMenuOpen(false);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                        >
                          Sign In / Register
                        </button>
                      )}
                    </div>
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Non-Clipped Desktop & Quick-Strip Header Portal Dropdowns (Marketplace & Contact) */}
      {typeof document !== 'undefined' &&
        openHeaderDropdown &&
        createPortal(
          <div
            data-header-dropdown-menu={openHeaderDropdown.kind}
            role="menu"
            style={{
              position: 'fixed',
              top: `${openHeaderDropdown.top}px`,
              left: `${openHeaderDropdown.left}px`,
              width: `${openHeaderDropdown.width}px`,
            }}
            className={`z-[95] rounded-2xl border shadow-2xl overflow-hidden backdrop-blur-2xl ${
              isBlue
                ? 'bg-white/98 border-blue-200 text-slate-900'
                : isLight
                ? 'bg-white/98 border-slate-200 text-slate-900'
                : 'bg-zinc-950/98 border-zinc-800 text-zinc-100'
            }`}
          >
            {openHeaderDropdown.kind === 'marketplace' ? (
              <div className="p-2">
                <div
                  className={`px-3 py-2 mb-1 flex items-center justify-between border-b ${
                    isLight ? 'border-slate-200' : 'border-zinc-800/80'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold tracking-tight">Marketplace &amp; Storefront</p>
                    <p className="text-[11px] text-zinc-400">
                      All paid digital kits, parts, vehicles &amp; services
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarketplaceCategorySelect('all')}
                    className="text-[11px] font-semibold text-red-500 hover:text-red-400 cursor-pointer shrink-0"
                  >
                    Open All
                  </button>
                </div>
                <div className="space-y-1 max-h-[65vh] overflow-y-auto">
                  {MARKETPLACE_CATEGORIES.map((cat) => {
                    const CatIcon = marketplaceCategoryIcons[cat.key] || Store;
                    return (
                      <button
                        key={`hdr-mkt-${cat.key}`}
                        type="button"
                        role="menuitem"
                        onClick={() => handleMarketplaceCategorySelect(cat.key)}
                        className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                          isLight
                            ? 'hover:bg-slate-100 text-slate-900'
                            : 'hover:bg-zinc-900 text-zinc-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              cat.key === 'all'
                                ? 'bg-red-600 text-white'
                                : isLight
                                ? 'bg-slate-100 text-red-600'
                                : 'bg-zinc-900 border border-zinc-800 text-red-400'
                            }`}
                          >
                            <CatIcon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-semibold block truncate">{cat.label}</span>
                            <span className="text-[11px] text-zinc-400 block truncate">
                              {cat.description}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const dropdownMeta: Record<
                  Exclude<HeaderDropdownKind, 'marketplace'>,
                  {
                    title: string;
                    subtitle: string;
                    items: Array<{
                      id: string;
                      label: string;
                      subtitle: string;
                      Icon: React.ComponentType<{ className?: string }>;
                      badge?: string;
                    }>;
                  }
                > = {
                  fleet: {
                    title: 'Vehicles & Service',
                    subtitle: 'Factory EV sales, service bays, wraps & exotic rentals',
                    items: fleetDropdownItems,
                  },
                  markets: {
                    title: 'Markets & Yield',
                    subtitle: 'TSLA Spot & Fast-ROI shares plus autonomous fleet staking',
                    items: marketsDropdownItems,
                  },
                  rewards: {
                    title: 'Rewards & Quests',
                    subtitle: 'Complete quest steps, spin the wheel, claim coupons & refer',
                    items: rewardsDropdownItems,
                  },
                  contact: {
                    title: 'Contact, Company & Trust',
                    subtitle: 'Support, company credentials, partners & social channels',
                    items: contactDropdownItems,
                  },
                };
                const currentGroup =
                  dropdownMeta[openHeaderDropdown.kind as Exclude<HeaderDropdownKind, 'marketplace'>];
                if (!currentGroup) return null;
                return (
                  <div className="p-2">
                    <div
                      className={`px-3 py-2 mb-1 border-b ${
                        isLight ? 'border-slate-200' : 'border-zinc-800/80'
                      }`}
                    >
                      <p className="text-xs font-bold tracking-tight">{currentGroup.title}</p>
                      <p className="text-[11px] text-zinc-400">{currentGroup.subtitle}</p>
                    </div>
                    <div className="space-y-1 max-h-[65vh] overflow-y-auto">
                      {currentGroup.items.map((item) => {
                        const isItemActive = activeTab === item.id;
                        return (
                          <button
                            key={`hdr-${openHeaderDropdown.kind}-${item.id}`}
                            type="button"
                            role="menuitem"
                            onClick={() => handleNavClick(item.id)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                              isItemActive
                                ? 'bg-red-600/15 border border-red-500/30 text-white'
                                : isLight
                                ? 'hover:bg-slate-100 text-slate-900'
                                : 'hover:bg-zinc-900 text-zinc-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isItemActive
                                    ? 'bg-red-600 text-white'
                                    : isLight
                                    ? 'bg-slate-100 text-red-600'
                                    : 'bg-zinc-900 border border-zinc-800 text-red-400'
                                }`}
                              >
                                <item.Icon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold block truncate">
                                    {item.label}
                                  </span>
                                  {item.badge && (
                                    <span className="text-[10px] font-mono font-bold text-emerald-400 shrink-0">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-zinc-400 block truncate">
                                  {item.subtitle}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()
            )}
          </div>,
          document.body
        )}
    </header>
  );
};
