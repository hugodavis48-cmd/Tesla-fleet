/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';

import { Navbar } from './components/Navbar';
import { LiveWinningTicker } from './components/LiveWinningTicker';
import { Hero } from './components/Hero';
import { ServiceScheduler } from './components/ServiceScheduler';
import { CustomStudio } from './components/CustomStudio';
import { RentalFleet } from './components/RentalFleet';
import { InvestmentHub } from './components/InvestmentHub';
import { PromotionsHub } from './components/PromotionsHub';
import { QuestCenterPage } from './components/QuestCenterPage';
import { ProductShop } from './components/ProductShop';
import { Dashboard } from './components/Dashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginPage } from './components/AdminLoginPage';
import { AboutSection } from './components/AboutSection';
import { FaqSection } from './components/FaqSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { GeminiChatbot } from './components/GeminiChatbot';
import { DepositModal } from './components/DepositModal';
import { AuthModal } from './components/AuthModal';
import { CartModal } from './components/CartModal';
import { ReferralHub } from './components/ReferralHub';
import { SocialConnect } from './components/SocialConnect';
import { TeslaCarSales } from './components/TeslaCarSales';
import { CouponsHub } from './components/CouponsHub';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { WithdrawModal } from './components/WithdrawModal';
import { TeslaStockHub } from './components/TeslaStockHub';
import { MarketplaceHomepageSlider } from './components/MarketplaceHomepageSlider';
import { PromoBannersPage } from './components/PromoBannersPage';
import { CustomPageView } from './components/CustomPageView';
import { SitemapRssPage } from './components/SitemapRssPage';
import { CertificatesPage } from './components/CertificatesPage';
import { WinActivationPolicyModal } from './components/WinActivationPolicyModal';
import { BlogNewsHub } from './components/BlogNewsHub';
import { AdSlotBanner } from './components/AdSlotBanner';
import { WelcomeSpinPromoPopup } from './components/WelcomeSpinPromoPopup';
import { PartnersShowcase } from './components/PartnersShowcase';
import { PartnersPage } from './components/PartnersPage';
import { EvArtGalleryPage } from './components/EvArtGalleryPage';
import { EbooksPage } from './components/EbooksPage';
import { AppDownloadPromoPopup } from './components/AppDownloadPromoPopup';
import { EmailVerificationMiniPopup } from './components/EmailVerificationMiniPopup';
import { StockQuickTradeModal } from './components/StockQuickTradeModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DisclaimerPage } from './components/DisclaimerPage';
import { CookiePolicyPage } from './components/CookiePolicyPage';
import { GamesPage } from './components/GamesPage';
import { isTabEnabled, TAB_DISPLAY_LABELS } from './lib/featureVisibility';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Lock, Home } from 'lucide-react';

const KNOWN_ROUTE_TABS = new Set([
  'home',
  'stocks',
  'vehicles',
  'services',
  'wraps',
  'rentals',
  'investment',
  'partners',
  'promotions',
  'quests',
  'coupons',
  'tracking',
  'referrals',
  'banners',
  'shop',
  'marketplace',
  'ev-art',
  'ebooks',
  'dashboard',
  'admin',
  'social',
  'about',
  'certificates',
  'blog',
  'faq',
  'contact',
  'disclaimer',
  'cookie-policy',
  'games',
  'sitemap',
  'rss',
]);

const resolveTabFromLocation = (): string => {
  if (typeof window === 'undefined') return 'home';
  const cleanPath = window.location.pathname.replace(/\/+$/, '');
  const hashClean = window.location.hash.replace(/^#\/?/, '').trim();
  if (cleanPath === '/admin' || hashClean === 'admin') return 'admin';

  const params = new URLSearchParams(window.location.search);
  const queryTab = params.get('tab')?.trim();
  if (queryTab) return queryTab;

  const pathSlug = cleanPath.replace(/^\/+/, '');
  if (pathSlug && KNOWN_ROUTE_TABS.has(pathSlug)) return pathSlug;
  if (hashClean && KNOWN_ROUTE_TABS.has(hashClean)) return hashClean;
  return 'home';
};

const MainAppContent: React.FC = () => {
  const {
    currentUser,
    userRole,
    toastMessage,
    sitePages,
    siteSettings,
    featureToggles,
    showToast,
    trackVisitorAction,
    setActiveRouteTab,
    requireVerifiedBenefitsForAction,
  } = useApp();
  const { isLight, isBlue } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const isAdminSession = currentUser?.role === 'admin';

  const [activeTab, setActiveTabState] = useState<string>(() => resolveTabFromLocation());
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalInitialMode, setAuthModalInitialMode] = useState<'login' | 'register'>('login');
  const [isCartModalOpen, setIsCartModalOpen] = useState(false);
  const [isOrderTrackingOpen, setIsOrderTrackingOpen] = useState(false);
  const [trackingInitialQuery, setTrackingInitialQuery] = useState('');
  const [chatbotPrompt, setChatbotPrompt] = useState<string | null>(null);

  React.useEffect(() => {
    setActiveRouteTab(activeTab);
  }, [activeTab, setActiveRouteTab]);

  // Strict Admin Isolation: While logged in as Admin, keep storefront/customer pages inaccessible until logged out / switched
  React.useEffect(() => {
    if (isAdminSession && activeTab !== 'admin') {
      setActiveTabState('admin');
      if (typeof window !== 'undefined' && window.location.pathname !== '/admin') {
        window.history.replaceState({ tab: 'admin' }, '', '/admin');
      }
    }
  }, [isAdminSession, activeTab]);

  React.useEffect(() => {
    trackVisitorAction('Session Initialized', activeTab, 'Loaded Aptfleet portal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setActiveTab = React.useCallback((tab: string) => {
    if (isAdminSession && tab !== 'admin') {
      showToast('Customer pages are locked while logged in as Admin. Log out or switch to a Customer account to visit user pages.', 'info');
      setActiveTabState('admin');
      return;
    }
    if (tab !== 'home' && tab !== 'admin' && !isTabEnabled(tab, featureToggles)) {
      showToast(`${TAB_DISPLAY_LABELS[tab] || tab} is currently disabled by administrator.`, 'info');
      return;
    }
    if (tab === 'dashboard' && !currentUser) {
      setIsAuthModalOpen(true);
      showToast('Please sign in or register to access your User Dashboard.', 'error');
      trackVisitorAction('Auth Gate Prompted', 'dashboard', 'Guest attempted to access User Dashboard');
      return;
    }
    if (tab === 'tracking') {
      if (!currentUser) {
        setIsAuthModalOpen(true);
        showToast('Please sign in or register to track orders.', 'error');
        return;
      }
      if (!requireVerifiedBenefitsForAction('Order & Delivery Tracking')) {
        return;
      }
      setIsOrderTrackingOpen(true);
      return;
    }
    setActiveTabState(tab);
    trackVisitorAction(`Viewed /${tab}`, tab, `Navigated to ${tab} section`);
    if (typeof window !== 'undefined') {
      const currentParams = new URLSearchParams(window.location.search);
      const refCode = currentParams.get('ref');
      const postSlug = tab === 'blog' ? currentParams.get('post') : null;
      const nextParams = new URLSearchParams();
      if (refCode) nextParams.set('ref', refCode);

      let targetUrl = '/';
      if (tab === 'admin') {
        targetUrl = '/admin';
      } else if (tab !== 'home') {
        nextParams.set('tab', tab);
        if (postSlug) nextParams.set('post', postSlug);
        targetUrl = `/?${nextParams.toString()}`;
      } else if (refCode) {
        targetUrl = `/?${nextParams.toString()}`;
      }

      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== targetUrl) {
        window.history.pushState({ tab }, '', targetUrl);
      }
    }
  }, [currentUser, featureToggles, isAdminSession, requireVerifiedBenefitsForAction, showToast, trackVisitorAction]);

  const openDepositModalGated = React.useCallback(() => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      showToast('Please sign in or register to make a deposit.', 'error');
      return;
    }
    setIsDepositModalOpen(true);
  }, [currentUser, showToast]);

  const openWithdrawModalGated = React.useCallback(() => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      showToast('Please sign in or register to request a withdrawal.', 'error');
      return;
    }
    if (!requireVerifiedBenefitsForAction('Withdrawal Requests')) {
      return;
    }
    setIsWithdrawModalOpen(true);
  }, [currentUser, requireVerifiedBenefitsForAction, showToast]);

  const openTrackingModalGated = React.useCallback((trackNo?: string) => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      showToast('Please sign in or register to track orders.', 'error');
      return;
    }
    if (!requireVerifiedBenefitsForAction('Order & Delivery Tracking')) {
      return;
    }
    if (trackNo) setTrackingInitialQuery(trackNo);
    setIsOrderTrackingOpen(true);
  }, [currentUser, requireVerifiedBenefitsForAction, showToast]);

  React.useEffect(() => {
    const onPopState = () => {
      setActiveTabState(resolveTabFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenAiDiagnostics = (query?: string) => {
    setChatbotPrompt(query || 'Please run a telemetry diagnostics scan on my Tesla high-voltage battery and drive unit.');
  };

  React.useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        setActiveTab(custom.detail);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('apex:navigate', handler);
    return () => window.removeEventListener('apex:navigate', handler);
  }, [setActiveTab]);

  React.useEffect(() => {
    const onRequireAuth = () => {
      setIsAuthModalOpen(true);
    };
    window.addEventListener('apex:require-auth', onRequireAuth);
    return () => window.removeEventListener('apex:require-auth', onRequireAuth);
  }, []);

  const BUILTIN_TABS = new Set([
    'home',
    'stocks',
    'vehicles',
    'services',
    'wraps',
    'rentals',
    'investment',
    'partners',
    'promotions',
    'quests',
    'coupons',
    'tracking',
    'referrals',
    'banners',
    'shop',
    'marketplace',
    'ev-art',
    'ebooks',
    'dashboard',
    'admin',
    'social',
    'about',
    'certificates',
    'blog',
    'faq',
    'contact',
    'disclaimer',
    'cookie-policy',
    'games',
    'sitemap',
    'rss',
  ]);

  const matchedCustomPage = !BUILTIN_TABS.has(activeTab)
    ? sitePages.find((p) => p.slug === activeTab && (p.isPublished ?? p.published))
    : undefined;

  const activeRouteDisabled =
    activeTab !== 'home' && activeTab !== 'admin' && !isTabEnabled(activeTab, featureToggles);

  return (
    <div
      className={`min-h-screen w-full max-w-[100vw] overflow-x-clip flex flex-col transition-colors duration-200 ${
        isBlue
          ? 'bg-[#f4f8ff] text-slate-900 selection:bg-blue-600 selection:text-white'
          : isLight
          ? 'bg-slate-50 text-slate-900 selection:bg-red-600 selection:text-white'
          : 'bg-[#07090e] text-slate-100 selection:bg-red-600 selection:text-white'
      }`}
    >
      {/* Proof-of-fair Live Winning Ticker Bar (hidden during isolated Admin sessions) */}
      {!isAdminSession && featureToggles.enableLiveTickerBar !== false && (
        <LiveWinningTicker
          onNavigateToCoupons={() => {
            setActiveTab('coupons');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToTracking={() => openTrackingModalGated()}
          onNavigateToInvestment={() => {
            setActiveTab('investment');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToStocks={() => {
            setActiveTab('stocks');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateToPromotions={() => {
            setActiveTab('promotions');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Main Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenDeposit={openDepositModalGated}
        onOpenWithdraw={openWithdrawModalGated}
        onOpenAuth={() => {
          setAuthModalInitialMode('login');
          setIsAuthModalOpen(true);
        }}
        onOpenCart={() => {
          if (!currentUser) {
            setIsAuthModalOpen(true);
            showToast('Please sign in or register to view your cart.', 'error');
            return;
          }
          setIsCartModalOpen(true);
        }}
        onOpenTracking={() => openTrackingModalGated()}
      />

        {/* Tab routing container */}
      <main className="flex-1 w-full min-w-0">
        {isAdminSession ? (
          <AdminDashboard />
        ) : (
          <>
        {siteSettings.maintenanceMode && userRole !== 'admin' && (
          <div className="bg-amber-500/15 border-b border-amber-500/40 text-amber-300 px-4 py-2.5 text-xs text-center flex items-center justify-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>Scheduled system upgrade window active — existing investments & telemetry remain protected.</span>
          </div>
        )}

        {/* Global Header Ad Slot (Admin Controlled) */}
        {activeTab !== 'admin' && (
          <AdSlotBanner placement="header" currentTab={activeTab} className="pt-4 pb-1" />
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeRouteDisabled ? `paused-${activeTab}` : activeTab}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.994 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.996 }}
            transition={{
              duration: prefersReducedMotion ? 0.08 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full"
          >
            {activeRouteDisabled ? (
              <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
                <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                  <Lock className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h1 className="font-heading text-2xl font-black">
                    {TAB_DISPLAY_LABELS[activeTab] || 'Section'} is Temporarily Paused
                  </h1>
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                    This module has been toggled off in the Administrator Feature &amp; Page Controls. Check back soon or explore active sections from Home.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('home')}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-bold text-xs shadow-lg transition ${
                    isBlue ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-500'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span>Return Home</span>
                </button>
              </div>
            ) : (
              <>
        {activeTab === 'home' && (
          <div className="space-y-12">
            <Hero
              onNavigate={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenDeposit={openDepositModalGated}
            />

            {/* Marketplace Storefront Interactive Slider (Up to 30 Paid Products, Digital Vault, Vehicles, Services & Yield) */}
            {featureToggles.enableShowcaseDeck !== false && (
              <MarketplaceHomepageSlider
                onNavigate={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenDeposit={openDepositModalGated}
                onOpenCart={() => setIsCartModalOpen(true)}
                onOpenAuth={() => {
                  setAuthModalInitialMode('login');
                  setIsAuthModalOpen(true);
                }}
              />
            )}

            {/* Strategic Crypto, Mobility & Financial Partners Slider */}
            {featureToggles.enablePartnersPage !== false && (
              <PartnersShowcase
                onOpenPartnersPage={() => {
                  setActiveTab('partners');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            <AdSlotBanner placement="home" currentTab="home" />

            {/* Promotions Hub: Provably Fair Spin Wheel & Scratch Cards */}
            {featureToggles.enableHomePromotionsSection !== false &&
              featureToggles.enablePromotionsPage !== false && (
                <PromotionsHub onOpenDeposit={openDepositModalGated} />
              )}
          </div>
        )}

        {/* Dedicated Tesla Live Stocks, Fast ROI & Spot Hub */}
        {activeTab === 'stocks' && (
          <TeslaStockHub
            onOpenDeposit={openDepositModalGated}
            onNavigateToDashboard={() => {
              setActiveTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}


        {activeTab === 'vehicles' && (
          <>
            <AdSlotBanner placement="vehicles" currentTab="vehicles" className="pt-4" />
            <TeslaCarSales
              onOpenDeposit={openDepositModalGated}
              onOpenAuth={() => {
                setAuthModalInitialMode('login');
                setIsAuthModalOpen(true);
              }}
              onNavigateToDashboard={() => {
                setActiveTab('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}

        {activeTab === 'services' && (
          <ServiceScheduler
            onOpenDeposit={openDepositModalGated}
            onOpenAiDiagnostics={handleOpenAiDiagnostics}
            onNavigateToDashboard={() => {
              setActiveTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'wraps' && (
          <CustomStudio
            onNavigateToServices={() => setActiveTab('services')}
            onOpenDeposit={openDepositModalGated}
          />
        )}

        {activeTab === 'rentals' && (
          <RentalFleet
            onOpenDeposit={openDepositModalGated}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
          />
        )}

        {activeTab === 'investment' && (
          <>
            <AdSlotBanner placement="investments" currentTab="investment" className="pt-4" />
            <InvestmentHub
              onOpenDeposit={openDepositModalGated}
              onNavigateToDashboard={() => setActiveTab('dashboard')}
            />
          </>
        )}

        {activeTab === 'promotions' && (
          <>
            <AdSlotBanner placement="promotions" currentTab="promotions" className="pt-4" />
            <PromotionsHub onOpenDeposit={openDepositModalGated} isStandalonePage />
          </>
        )}

        {activeTab === 'quests' && (
          <QuestCenterPage
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={() => {
              setAuthModalInitialMode('register');
              setIsAuthModalOpen(true);
            }}
          />
        )}

        {activeTab === 'coupons' && (
          <CouponsHub
            onOpenCart={() => setIsCartModalOpen(true)}
            onNavigateToVehicles={() => {
              setActiveTab('vehicles');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToPromotions={() => {
              setActiveTab('promotions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToServices={() => {
              setActiveTab('services');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'tracking' && (
          <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-black tracking-tight">
                Live Order &amp; Shipment Tracking
              </h1>
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Inspect real-time dispatch checkpoints, carrier telemetry, and VIN custody updates for your active orders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openTrackingModalGated()}
              className="px-6 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm shadow-xl transition"
            >
              Open Live Order Tracking Portal
            </button>
          </div>
        )}

        {activeTab === 'referrals' && (
          <ReferralHub
            onOpenDeposit={openDepositModalGated}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onNavigateToBanners={() => {
              setActiveTab('banners');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'banners' && (
          <PromoBannersPage
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {(activeTab === 'shop' || activeTab === 'marketplace') && (
          <ProductShop
            onOpenCart={() => setIsCartModalOpen(true)}
            onOpenDeposit={openDepositModalGated}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'ev-art' && (
          <EvArtGalleryPage
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onOpenDeposit={openDepositModalGated}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'ebooks' && (
          <EbooksPage
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onOpenDeposit={openDepositModalGated}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'partners' && <PartnersPage />}

        {activeTab === 'dashboard' && (
          <Dashboard
            onOpenDeposit={openDepositModalGated}
            onOpenWithdraw={openWithdrawModalGated}
            onNavigateToServices={() => setActiveTab('services')}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onOpenTracking={(trackNo) => openTrackingModalGated(trackNo)}
          />
        )}

        {activeTab === 'admin' && (
          currentUser?.role === 'admin' ? (
            <AdminDashboard />
          ) : (
            <AdminLoginPage onReturnHome={() => setActiveTab('home')} />
          )
        )}
        {activeTab === 'social' && <SocialConnect />}

        {activeTab === 'about' && (
          <AboutSection
            onNavigateToCertificates={() => {
              setActiveTab('certificates');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {activeTab === 'certificates' && (
          <CertificatesPage
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {activeTab === 'blog' && <BlogNewsHub />}
        {activeTab === 'faq' && <FaqSection />}
        {activeTab === 'contact' && <ContactSection />}
        {activeTab === 'disclaimer' && (
          <DisclaimerPage
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={() => {
              setAuthModalInitialMode('register');
              setIsAuthModalOpen(true);
            }}
          />
        )}
        {activeTab === 'cookie-policy' && (
          <CookiePolicyPage
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {activeTab === 'games' && (
          <GamesPage
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={(mode) => {
              setAuthModalInitialMode(mode === 'signup' ? 'register' : 'login');
              setIsAuthModalOpen(true);
            }}
          />
        )}
        {activeTab === 'sitemap' && (
          <SitemapRssPage
            initialMode="sitemap"
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {activeTab === 'rss' && (
          <SitemapRssPage
            initialMode="rss"
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {matchedCustomPage && (
          <CustomPageView
            page={matchedCustomPage}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {!BUILTIN_TABS.has(activeTab) && !matchedCustomPage && (
          <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto text-red-400">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="font-heading text-2xl sm:text-3xl font-black">
                Page Not Found
              </h1>
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                The requested section is unavailable or has moved. Return to the main hub to explore active services and fleet markets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-bold text-xs shadow-lg transition ${
                isBlue ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-500'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </button>
          </div>
        )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
          </>
        )}
      </main>

      {/* Global Footer Ad Slot (Admin Controlled — hidden in Admin isolation) */}
      {!isAdminSession && activeTab !== 'admin' && (
        <AdSlotBanner placement="footer" currentTab={activeTab} className="pt-2 pb-6" />
      )}

      {/* Footer (renders null for Admin sessions) */}
      <Footer
        onNavigate={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenDeposit={openDepositModalGated}
      />

      {/* Non-Admin Interactive Overlays, Popups & Customer Modals */}
      {!isAdminSession && (
        <>
          {featureToggles.enableAiChatbot !== false && (
            <GeminiChatbot
              initialPrompt={chatbotPrompt}
              onClearInitialPrompt={() => setChatbotPrompt(null)}
            />
          )}

          <WelcomeSpinPromoPopup
            activeTab={activeTab}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenRegister={() => {
              setAuthModalInitialMode('register');
              setIsAuthModalOpen(true);
            }}
          />

          <AppDownloadPromoPopup
            onNavigateToDashboardApps={() => {
              setActiveTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={() => {
              setAuthModalInitialMode('register');
              setIsAuthModalOpen(true);
            }}
          />

          <EmailVerificationMiniPopup />

          <DepositModal
            isOpen={isDepositModalOpen}
            onClose={() => setIsDepositModalOpen(false)}
          />

          <WithdrawModal
            isOpen={isWithdrawModalOpen}
            onClose={() => setIsWithdrawModalOpen(false)}
            onOpenDeposit={() => {
              setIsWithdrawModalOpen(false);
              setIsDepositModalOpen(true);
            }}
          />

          <AuthModal
            isOpen={isAuthModalOpen}
            initialMode={authModalInitialMode}
            onClose={() => setIsAuthModalOpen(false)}
            onNavigateToAdmin={() => {
              setIsAuthModalOpen(false);
              setActiveTab('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

          <CartModal
            isOpen={isCartModalOpen}
            onClose={() => setIsCartModalOpen(false)}
            onOpenDeposit={openDepositModalGated}
          />

          <OrderTrackingModal
            isOpen={isOrderTrackingOpen}
            initialTrackingQuery={trackingInitialQuery}
            onClose={() => {
              setIsOrderTrackingOpen(false);
              setTrackingInitialQuery('');
            }}
          />

          <WinActivationPolicyModal onOpenDeposit={openDepositModalGated} />
          <StockQuickTradeModal />
        </>
      )}

      {/* Global Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-24 right-4 z-50 max-w-sm p-4 rounded-2xl border shadow-2xl backdrop-blur-md text-xs flex items-start gap-3 animate-in slide-in-from-top-4 duration-300 ${
            isBlue
              ? 'bg-white/95 border-blue-300 text-slate-900 shadow-blue-900/10'
              : isLight
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-zinc-950/95 border-red-500/40 text-white'
          }`}
        >
          {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />}
          {toastMessage.type === 'info' && <Info className={`w-5 h-5 shrink-0 mt-0.5 ${isBlue ? 'text-blue-600' : 'text-cyan-400'}`} />}
          <p className="leading-snug">{toastMessage.text}</p>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ErrorBoundary>
          <AppProvider>
            <MainAppContent />
          </AppProvider>
        </ErrorBoundary>
      </LanguageProvider>
    </ThemeProvider>
  );
}

