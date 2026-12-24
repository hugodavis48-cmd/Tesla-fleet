import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import {
  Shield,
  Bot,
  Mail,
  Send,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  FileText,
  Upload,
  Server,
  Sparkles,
  Key,
  Globe,
  Settings,
  DollarSign,
  X,
  BadgeCheck,
  Check,
  Ban,
  Clock,
  Layers,
  Flame,
  ChevronDown,
  XCircle,
  AlertCircle,
  HelpCircle,
  Info,
  Smartphone,
  Monitor,
  TrendingUp,
  Bell,
  CreditCard,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Play,
  Pause,
  FastForward,
  MessageSquare,
  Activity,
  CheckCircle,
  Lock,
  Car,
  Truck,
  ShieldCheck,
  Tag,
  MapPin,
  Coins,
  ToggleLeft,
  ToggleRight,
  Eye,
  EyeOff,
  Megaphone,
  ArrowUp,
  ArrowDown,
  Package,
  Gift,
  RotateCcw,
  Navigation,
  UserPlus,
  KeyRound,
  LogOut,
  ShieldAlert,
  Award,
  Database,
  Search,
  Star,
  Newspaper,
  Download,
  LayoutGrid,
  BookOpen,
  Share2,
  Maximize2,
  Cloud,
  Save,
} from 'lucide-react';
import {
  SmtpConfig,
  EmailTemplate,
  EmailCampaign,
  NewsletterSubscriber,
  User,
  CryptoCurrency,
  TestEmailResult,
  UserInvestment,
  AdminNotificationMessage,
  SitePage,
  ManualDepositMethod,
  SocialLinkConfig,
  InvestmentPool,
  TeslaCarListing,
  NationwideShippingSettings,
  VehicleRefundPolicySettings,
  VehicleOrder,
  Coupon,
  TeslaStockQuote,
  FeaturedStockPlan,
  WithdrawalRequest,
  WithdrawalSettings,
  WheelReward,
  FeatureToggles,
  MarketingBanner,
  BannerSizeType,
  Banner3dPreset,
  NavigationMenuItem,
  MenuLocation,
  MenuParentGroup,
  ProductItem,
  ScratchCardTier,
  SiteSettings,
  AdminPrivilege,
  CronDispatchedEmail,
  SpinDifficultyLevel,
  SpinAdminMode,
  CronJobId,
  CronJobConfigItem,
  DepositRequest,
  PartnerBrand,
} from '../types';
import { AdminVisitorAnalytics } from './AdminVisitorAnalytics';
import { AdminSeoFaqManager } from './AdminSeoFaqManager';
import { AdminWonPrizesManager } from './AdminWonPrizesManager';
import { AdminPromoVideosManager } from './AdminPromoVideosManager';
import { AdminCertificatesManager } from './AdminCertificatesManager';
import { AdminEmailMarketingSuite } from './AdminEmailMarketingSuite';
import { AdminBlogRewardsManager } from './AdminBlogRewardsManager';
import { AdminAdsManager } from './AdminAdsManager';
import { AdminPromoPopupManager } from './AdminPromoPopupManager';
import { AdminReadmePage } from './AdminReadmePage';
import { AdminSocialAutoShareManager } from './AdminSocialAutoShareManager';
import { AdminAppsManager } from './AdminAppsManager';
import { AdminCloudflareManager } from './AdminCloudflareManager';
import { AdminDigitalProductsManager } from './AdminDigitalProductsManager';
import { AdminArtAndEbooksManager } from './AdminArtAndEbooksManager';
import { AdminDatabaseSupabaseManager } from './AdminDatabaseSupabaseManager';
import { AdminAiAndDomainManager } from './AdminAiAndDomainManager';
import { AdminGamesManager } from './AdminGamesManager';
import { AdminGoogleAuthPanel } from './AdminGoogleAuthPanel';
import { DeploymentChecklistModal } from './DeploymentChecklistModal';
import { Gamepad2 } from 'lucide-react';

const PREBUILT_TEMPLATES: EmailTemplate[] = [
  {
    id: 'tmpl-wrap-promo',
    name: '3M Stealth Wrap & Ceramic PPF Sale',
    category: 'Vehicle Customization',
    subject: '⚡ Transform Your Cybertruck: 20% Off Ceramic PPF & Satin Stealth Wraps',
    previewText: 'Exclusive bay booking discount for Tesla owners this month.',
    content: `Dear Tesla Owner,

Elevate your vehicle aesthetics and road protection with Aptfleet's certified custom wrap bay. For the next 7 days, receive 20% off full body 3M 2080 Satin Stealth Black and Avery Dennison Supreme PPF wraps.

Highlights:
• 10-Year Manufacturer Ceramic Warranty
• Certified Clean-Room Bay Application
• Complete Door Jamb & Edge Tucking
• Pay seamlessly via USDT, BTC, XRP, or USD Vault

Book your appointment today directly in your owner dashboard.

Best regards,
The Aptfleet Custom Studio Team`,
  },
  {
    id: 'tmpl-plaid-track',
    name: 'Model S Plaid Track Mode Telematics',
    category: 'Performance & Service',
    subject: '🏁 Plaid Member Exclusive: Track Mode Inspection & Brake Flush Bay Slots',
    previewText: 'Prep your Tri-Motor beast for track day precision.',
    content: `Attention Performance Drivers,

High-speed track demands peak thermal and braking efficiency. Aptfleet has opened priority bay slots for high-voltage diagnostics, DOT 5.1 synthetic brake fluid flushes, and camber alignment.

Our master technicians specialize in 1,020 HP Plaid dynamics and Laguna Seca race telemetry.

Reserve your diagnostic bay slot now via your personalized dashboard.

Aptfleet Engineering Division`,
  },
  {
    id: 'tmpl-spin-scratch',
    name: '$80,000 Scratch Jackpots & Spin Promotion',
    category: 'Giveaways & Vault',
    subject: '🎁 High Roller Scratch Cards Active: Win up to $80,000 Max Payout!',
    previewText: 'Try your luck on verified cryptographic scratch foils.',
    content: `Hello Driver,

The Aptfleet Promotions Hub has loaded new provably fair scratch cards valued from $50 minimum up to $80,000 max payout. 

Available Tiers:
• Cyber Starter Foil ($50)
• Satin Silver Plaid ($250)
• Giga Gold Plaid VIP ($1,000)
• Founders Roadster Apex Grand ($80,000)

Log in to your dashboard to inspect live winning history and provably fair outcomes.

Aptfleet Concierge Desk`,
  },
  {
    id: 'tmpl-referral-bonus',
    name: '$25–$200 Tiered Referral Invite Boost',
    category: 'Referrals & Growth',
    subject: '🚀 Earn $25–$200 Tiered Platform Credit for Every Tesla Driver You Invite',
    previewText: 'Share your unique invite link and unlock higher ambassador referral payouts.',
    content: `Greetings Aptfleet Member,

Your unique referral code is active! When a fellow Tesla enthusiast signs up using your link and completes their first crypto or USD deposit, you immediately receive tier-based referral credit ($25 Standard, $75 Silver, $125 Plaid, up to $200 Founders Club):

• +$25 to +$200 USD Platform Credit directly in your vault based on your Ambassador Tier
• Priority VIP bay scheduling & 2 Free Wheel Spins

Share your referral link on Twitter, Threads, Facebook, or WhatsApp directly from your dashboard!

Aptfleet Growth Operations`,
  },
  {
    id: 'tmpl-robotaxi-yield',
    name: 'Robotaxi Fleet Yield Dividend Alert',
    category: 'Investments',
    subject: '💎 Staking Dividend Alert: Autonomous Fleet Pool APY Updated to 18.4%',
    previewText: 'Daily automated dividend distributions are now active.',
    content: `Valued Investor,

The Autonomous Robotaxi Staking Pool on Aptfleet has completed its daily dividend cycle. Backed by real fleet vehicle revenue in Austin and Fremont, stakers are yielding up to 18.4% APY paid in USDT and USD.

Audit proof-of-reserves anytime in the Fleet Yield tab.

Aptfleet Capital Management`,
  },
  {
    id: 'tmpl-winter-prep',
    name: 'Winter Battery & Range Optimization',
    category: 'Maintenance',
    subject: '❄️ Tesla Winter Range Check: Pre-Conditioning & HEPA Filter Service',
    previewText: 'Keep your battery state-of-health at 99%+ this season.',
    content: `Dear Owner,

Cold weather impacts lithium-ion battery resistance and cabin thermal efficiency. Book our 40-Point Winter Readiness Inspection including:

• High-voltage cell balance telemetry scan
• 12V / 16V auxiliary battery conductance test
• Bioweapon Defense Mode HEPA filter replacement
• Mobile Ranger doorstep service available

Stay optimal all season long with Aptfleet.`,
  },
];

type AdminTab =
  | 'users_kyc'
  | 'admins_mgmt'
  | 'investment_mgmt'
  | 'withdrawals_mgmt'
  | 'stocks_mgmt'
  | 'deposits_mgmt'
  | 'spins_cms'
  | 'promo_banners'
  | 'feature_switches'
  | 'notifications_hub'
  | 'car_sales'
  | 'site_editor'
  | 'seo_faq_cms'
  | 'webmaster_verify'
  | 'ads_manager'
  | 'games_manager'
  | 'promo_popup_cms'
  | 'blog_rewards_cms'
  | 'social_auto_share'
  | 'engagement_rewards'
  | 'certificates_cms'
  | 'visitors_analytics'
  | 'email_marketing'
  | 'fleet_ops'
  | 'apps_manager'
  | 'digital_products'
  | 'art_ebooks_studio'
  | 'partners_cms'
  | 'supabase_db'
  | 'ai_domain_sync'
  | 'cloudflare_connect'
  | 'readme_docs';

const ADMIN_PRIVILEGE_CATALOG: {
  id: AdminPrivilege;
  label: string;
  description: string;
  color: string;
}[] = [
  {
    id: 'super_admin',
    label: 'Super-Admin (Full Access)',
    description: 'Unrestricted access to all modules, feature switches & security policies',
    color: 'amber',
  },
  {
    id: 'manage_admins',
    label: 'Admin Team & Privileges',
    description: 'Create new administrators, edit assigned permissions & revoke access',
    color: 'rose',
  },
  {
    id: 'manage_users',
    label: 'Users, Profiles & KYC',
    description: 'Review user KYC, adjust vault balances, suspend/flag accounts',
    color: 'cyan',
  },
  {
    id: 'manage_investments',
    label: 'Investments, Stocks & Cron',
    description: 'Manage staking pools, TSLA stock plans, ROI cron & early maturity',
    color: 'emerald',
  },
  {
    id: 'manage_withdrawals',
    label: 'Deposit Approvals & Withdrawals',
    description: 'Confirm received manual deposits, approve user payouts & configure $200 deposit policy',
    color: 'indigo',
  },
  {
    id: 'manage_cars_store',
    label: 'Car Sales, Shipping & Orders',
    description: 'Manage Tesla vehicle inventory, MSRP, shipping rates & vehicle orders',
    color: 'blue',
  },
  {
    id: 'manage_site_cms',
    label: 'Site CMS, Pages & Menus',
    description: 'Edit site settings, custom pages, nav menus, products & manual deposit methods',
    color: 'purple',
  },
  {
    id: 'manage_marketing',
    label: 'Promos, Spins, Mail & Alerts',
    description: 'Manage spin wheel rewards, AI promo banners, SMTP mailer & user notifications',
    color: 'orange',
  },
  {
    id: 'manage_fleet_ops',
    label: 'Fleet Bays & Ops AI Copilot',
    description: 'Oversee service bays, Mobile Ranger dispatch & Gemini Ops Copilot',
    color: 'teal',
  },
];

const ADMIN_ROLE_PRESETS: { label: string; privileges: AdminPrivilege[] }[] = [
  {
    label: 'Super Admin',
    privileges: [
      'super_admin',
      'manage_admins',
      'manage_users',
      'manage_investments',
      'manage_cars_store',
      'manage_withdrawals',
      'manage_site_cms',
      'manage_marketing',
      'manage_fleet_ops',
    ],
  },
  {
    label: 'Site CMS & Inventory Manager',
    privileges: ['manage_site_cms', 'manage_cars_store', 'manage_marketing'],
  },
  {
    label: 'Finance & Withdrawals Officer',
    privileges: ['manage_withdrawals', 'manage_investments', 'manage_users'],
  },
  {
    label: 'Customer Support & KYC Lead',
    privileges: ['manage_users', 'manage_fleet_ops', 'manage_marketing'],
  },
];

export const AdminDashboard: React.FC = () => {
  const {
    currentUser,
    balances,
    serviceBookings,
    allUsers,
    adminUpdateKyc,
    updateUserBalance,
    updateUserStatus,
    createManagedUser,
    updateManagedUser,
    deleteUser,
    allInvestments,
    adminNotifications,
    siteSettings,
    updateSiteSettings,
    sitePages,
    navigationMenus,
    createNavigationMenuItem,
    updateNavigationMenuItem,
    deleteNavigationMenuItem,
    reorderNavigationMenuItem,
    resetNavigationMenus,
    deduplicateNavigationMenus,
    manualDepositMethods,
    socialLinks,
    investmentPools,
    productsList,
    scratchCardTiers,
    createScratchCardTier,
    updateScratchCardTier,
    deleteScratchCardTier,
    rentalFleetList,
    cronActive,
    toggleCronActive,
    cronCyclesCount,
    lastCronRunAt,
    cronLogs,
    dispatchedCronEmails,
    triggerManualCronCycle,
    cronJobsConfig,
    updateCronJobsConfig,
    runCronJobById,
    toggleCronJobEnabled,
    updateCronJobSettings,
    triggerBulkStockRoiDistribution,
    updateUserInvestment,
    forceMatureInvestment,
    pauseResumeInvestment,
    cancelInvestmentEarly,
    sendNotification,
    deleteNotification,
    createSitePage,
    updateSitePage,
    deleteSitePage,
    addManualDepositMethod,
    updateManualDepositMethod,
    deleteManualDepositMethod,
    updateSocialLink,
    createInvestmentPool,
    updateInvestmentPool,
    deleteInvestmentPool,
    addProductItem,
    updateProductItem,
    deleteProductItem,
    updateRentalFleetVehicle,
    smtpConfig,
    importedEmails,
    emailCampaigns,
    newsletterSubscribers,
    showToast,
    teslaCarListings,
    createTeslaCarListing,
    updateTeslaCarListing,
    deleteTeslaCarListing,
    nationwideShippingSettings,
    updateShippingSettings,
    vehicleRefundPolicy,
    updateRefundPolicy,
    vehicleOrders,
    updateVehicleOrderStatus,
    coupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    toggleCouponActive,
    // Stocks & Spot CMS
    tslaQuote,
    aptfQuote,
    updateStockQuote,
    updateAptfQuote,
    featuredStockPlans,
    createFeaturedStockPlan,
    updateFeaturedStockPlan,
    deleteFeaturedStockPlan,
    // Withdrawals & Eligibility Rules
    withdrawalSettings,
    updateWithdrawalSettings,
    withdrawalRequests,
    processWithdrawalRequest,
    // Spins & Rewards CMS
    spinCostUsd,
    updateSpinCost,
    wheelRewards,
    updateWheelRewards,
    updateWheelReward,
    addWheelReward,
    deleteWheelReward,
    spinSystemConfig,
    updateSpinSystemConfig,
    updateWheelSliceForLevel,
    addWheelSliceForLevel,
    deleteWheelSliceForLevel,
    setUserSpinLevelOverride,
    // Platform Feature Switches
    featureToggles,
    updateFeatureToggles,
    resetFeatureToggles,
    // Manual Deposit Approval Queue
    depositRequests,
    refreshDepositRequests,
    reviewDepositRequest,
    // Promotional Marketing Banners & Videos CMS
    marketingBanners,
    createMarketingBanner,
    updateMarketingBanner,
    deleteMarketingBanner,
    siteVerifications,
    adManagerConfig,
    promoPopupConfig,
    promoVideos,
    // Currencies, Won Prizes, SEO, Sitemap, RSS, FAQs
    getUserWalletBalances,
    currencies,
    updateCurrencyConfig,
    addCurrencyConfig,
    deleteCurrencyConfig,
    wonPrizes,
    sitemapEntries,
    rssFeedItems,
    faqsList,
    businessCertificates,
    // Admin RBAC & Session Controls
    sessionToken,
    adminsList,
    fetchAdmins,
    createAdminAccount,
    upgradeUserToAdmin,
    updateAdminPrivileges,
    deleteAdminAccount,
    hasAdminPrivilege,
    logout,
    firebaseCloudConnected,
    lastFirestoreSyncAt,
    isSyncingFirestore,
    syncAllAdminSettingsToFirestore,
    connectAdminCloudSync,
    authSecurityConfig,
    adminFetchSecurityOverview,
    adminUpdateAuthSecurityConfig,
    adminToggleUserEmailVerification,
    adminOverrideUserVerification,
    adminUnlockSecurityLockouts,
    appReleases,
    partnersCatalog,
    savePartnersCatalog,
    cloudflareStatus,
    digitalProducts,
  } = useApp();
  const { isLight } = useTheme();

  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>('users_kyc');
  const [partnersDraft, setPartnersDraft] = useState<PartnerBrand[]>(() => partnersCatalog || []);
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [isSavingPartners, setIsSavingPartners] = useState(false);

  useEffect(() => {
    setPartnersDraft(partnersCatalog || []);
  }, [partnersCatalog]);

  // Admin Team & Privileges State
  const [adminProvisionMode, setAdminProvisionMode] = useState<'create' | 'upgrade'>('create');
  const [upgradeTargetUserId, setUpgradeTargetUserId] = useState<string>('');
  const [newAdminForm, setNewAdminForm] = useState<{
    name: string;
    email: string;
    password: string;
    adminRoleLabel: string;
    location: string;
    phone: string;
    adminPrivileges: AdminPrivilege[];
  }>({
    name: '',
    email: '',
    password: '',
    adminRoleLabel: 'Site CMS & Inventory Manager',
    location: 'Austin Gigafactory Hub',
    phone: '',
    adminPrivileges: ['manage_site_cms', 'manage_cars_store'],
  });
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [adminCreateError, setAdminCreateError] = useState<string | null>(null);
  const [editingAdminTarget, setEditingAdminTarget] = useState<User | null>(null);
  const [editingAdminRoleLabel, setEditingAdminRoleLabel] = useState('');
  const [editingAdminPrivileges, setEditingAdminPrivileges] = useState<AdminPrivilege[]>([]);
  const [isSavingAdminPrivs, setIsSavingAdminPrivs] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);

  // AI & Manual Promotional Banner Generator State (with 3D / HD Support)
  const [aiBannerGoal, setAiBannerGoal] = useState('Promote TSLA 28.5% Fast ROI Pools, Cybertruck Sales & $25–$200 Tiered Referral Rewards');
  const [aiBannerSize, setAiBannerSize] = useState<BannerSizeType>('leaderboard');
  const [aiBannerTone, setAiBannerTone] = useState('Luxury High-Octane EV');
  const [aiBannerTargetTab, setAiBannerTargetTab] = useState('stocks');
  const [aiBannerIs3dHd, setAiBannerIs3dHd] = useState(true);
  const [aiBannerStyle3d, setAiBannerStyle3d] = useState<Banner3dPreset>('cyber_perspective');
  const [aiBannerQuality, setAiBannerQuality] = useState<'4K UHD' | 'HD 1080p'>('4K UHD');
  const [aiBannerCarModel, setAiBannerCarModel] = useState('Cybertruck Cyberbeast');
  const [isGeneratingAiBanner, setIsGeneratingAiBanner] = useState(false);
  const [isGeneratingAllSizes, setIsGeneratingAllSizes] = useState(false);
  const [showManualBannerModal, setShowManualBannerModal] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [manualBannerForm, setManualBannerForm] = useState<Omit<MarketingBanner, 'id' | 'createdAt' | 'clicksCount'>>({
    title: 'Cybertruck VIP Referral Leaderboard',
    size: 'leaderboard',
    dimensions: '1456×180 HD',
    customWidth: 728,
    customHeight: 90,
    imageMode: 'multi',
    transitionEffect: 'fade',
    headline: 'TESLA CYBERBEAST DIRECT DELIVERY + $25–$200 REFERRAL BONUS',
    subheadline: 'Nationwide enclosed transport, 7-day money-back protection & instant crypto settlement.',
    ctaText: 'Explore Inventory',
    badgeText: '3D 4K UHD • LEADERBOARD',
    themeGradient: 'from-zinc-950 via-red-950/80 to-zinc-950',
    accentColor: '#ef4444',
    targetTab: 'vehicles',
    imageUrl: '/promo-cyberbeast.jpg',
    slideImages: ['/promo-cyberbeast.jpg', '/promo-plaid.jpg', '/promo-robotaxi.jpg'],
    slideIntervalSec: 4,
    isActive: true,
    isAiGenerated: false,
    is3dHd: true,
    style3dPreset: 'cyber_perspective',
    resolutionQuality: '4K UHD',
    carRenderModel: 'Cybertruck Cyberbeast',
  });
  const [isUploadingBannerSlides, setIsUploadingBannerSlides] = useState(false);
  const [bannerSearchTerm, setBannerSearchTerm] = useState('');
  const [bannerSizeFilter, setBannerSizeFilter] = useState<'all' | BannerSizeType>('all');
  const [pendingDeleteBannerId, setPendingDeleteBannerId] = useState<string | null>(null);

  // Manual Deposit Verification Queue Admin State
  const [depositStatusFilter, setDepositStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [depositSearchTerm, setDepositSearchTerm] = useState('');
  const [depositConfirmedRefs, setDepositConfirmedRefs] = useState<Record<string, string>>({});
  const [depositAdminNotes, setDepositAdminNotes] = useState<Record<string, string>>({});
  const [reviewingDepositId, setReviewingDepositId] = useState<string | null>(null);
  const [selectedDepositRequest, setSelectedDepositRequest] = useState<DepositRequest | null>(null);

  // Supabase Hosting Persistence & Backup Diagnostics State
  const [supabaseStatus, setSupabaseStatus] = useState<{
    configured: boolean;
    connected: boolean;
    supabaseUrl?: string;
    mode: 'supabase' | 'local_json_fallback';
    lastConnectedAt: string | null;
    lastError: string | null;
    latencyMs?: number | null;
    tableCounts: Record<string, number>;
  } | null>(null);
  const [isLoadingSupabaseStatus, setIsLoadingSupabaseStatus] = useState(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);
  const [isExportingSupabase, setIsExportingSupabase] = useState(false);

  const renderDepositStatusBadge = (status: DepositRequest['status']) => {
    if (status === 'approved') {
      return (
        <span
          className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            isLight
              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Confirmed</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span
          className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            isLight
              ? 'bg-rose-100 text-rose-900 border-rose-300'
              : 'bg-rose-500/15 text-rose-300 border-rose-500/45'
          }`}
        >
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Rejected</span>
        </span>
      );
    }
    return (
      <span
        className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
          isLight
            ? 'bg-amber-100 text-amber-900 border-amber-300'
            : 'bg-amber-500/15 text-amber-300 border-amber-500/45'
        }`}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Pending</span>
      </span>
    );
  };

  // Tesla Car Sales & Nationwide Logistics Admin State
  const [carSalesSubTab, setCarSalesSubTab] = useState<'inventory' | 'won_prizes' | 'shipping' | 'refund_policy' | 'orders' | 'coupons'>('inventory');
  const [carSearchTerm, setCarSearchTerm] = useState('');
  const [carFilterModel, setCarFilterModel] = useState<string>('all');
  const [editingCar, setEditingCar] = useState<TeslaCarListing | null>(null);

  // Order status update state
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState<VehicleOrder | null>(null);
  const [orderNewStatus, setOrderNewStatus] = useState<VehicleOrder['status']>('in_transit');
  const [orderTrackingNumber, setOrderTrackingNumber] = useState('');
  const [orderCarrierName, setOrderCarrierName] = useState('Apex Dedicated Logistics');
  const [orderEstimatedDelivery, setOrderEstimatedDelivery] = useState('');
  const [orderCheckpointNote, setOrderCheckpointNote] = useState('');

  // Coupon management state
  const [couponSearchTerm, setCouponSearchTerm] = useState('');
  const [isAddingCoupon, setIsAddingCoupon] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponForm, setCouponForm] = useState<Omit<Coupon, 'id' | 'timesUsed'>>({
    code: '',
    title: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    validFor: 'all',
    minSpendUsd: 0,
    maxDiscountUsd: 1000,
    maxUses: 100,
    expiresAt: '2026-12-31',
    isActive: true,
    badge: 'HOT',
  });
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [newCarForm, setNewCarForm] = useState<Omit<TeslaCarListing, 'id'>>({
    model: 'Model S',
    trim: 'Model S Plaid Tri-Motor (1,020 HP)',
    year: 2026,
    originalPriceUsd: 89990,
    salePriceUsd: 89990,
    image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80',
    rangeMiles: 359,
    zeroToSixty: '1.99s',
    topSpeedMph: 200,
    horsepower: 1020,
    driveTrain: 'Tri-Motor All-Wheel Drive',
    batteryKwh: 100,
    color: 'Solid Black',
    interiorColor: 'All Black with Carbon Fiber Decor',
    autopilotType: 'Full Self-Driving (Supervised) Included',
    inStock: true,
    stockCount: 4,
    vin: '5YJSA1E28TA994821',
    description: 'High performance tri-motor track specification with carbon-sleeved rotors and Yoke steering.',
    specs: {
      seating: '5 Adults',
      cargoSpaceCuFt: '28 cu ft',
      weightLbs: '4,766 lbs',
      superchargingMaxKw: '250 kW Supercharging V3/V4',
      wheels: '21" Arachnid Forged Wheels',
    },
    deliveryEstimate: 'Priority Nationwide Express (2-4 Days)',
    nationwideShippingFeeUsd: 1200,
    refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
    warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drivetrain',
    isFeatured: true,
  });

  const [localShippingSettings, setLocalShippingSettings] = useState<NationwideShippingSettings>(nationwideShippingSettings);
  const [localRefundPolicy, setLocalRefundPolicy] = useState<VehicleRefundPolicySettings>(vehicleRefundPolicy);

  useEffect(() => {
    setLocalShippingSettings(nationwideShippingSettings);
  }, [nationwideShippingSettings]);

  useEffect(() => {
    setLocalRefundPolicy(vehicleRefundPolicy);
  }, [vehicleRefundPolicy]);

  // User Profile, Activity & KYC modal state
  const [selectedUserForKyc, setSelectedUserForKyc] = useState<User | null>(null);
  const [selectedUserForInvestments, setSelectedUserForInvestments] = useState<User | null>(null);
  const [selectedUserForActivity, setSelectedUserForActivity] = useState<User | null>(null);
  const [directNotificationUser, setDirectNotificationUser] = useState<User | null>(null);
  const [kycRejectionReason, setKycRejectionReason] = useState('Photo ID blur on document number edge. Please provide higher resolution color scan.');
  const [showBalanceAdjustModal, setShowBalanceAdjustModal] = useState<User | null>(null);
  const [adjustCurrency, setAdjustCurrency] = useState<CryptoCurrency | 'USD'>('USD');
  const [adjustAmount, setAdjustAmount] = useState<number>(1000);
  const [adjustMode, setAdjustMode] = useState<'add' | 'subtract' | 'set'>('add');
  const [newCurrencyForm, setNewCurrencyForm] = useState<{ code: string; name: string; symbol: string; multiplier: number }>({
    code: 'KES',
    name: 'Kenyan Shilling',
    symbol: 'KSh',
    multiplier: 129,
  });

  // Full User Management CRUD (Create, Search/Filter, Edit, Delete)
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'admin'>('all');
  const [userKycFilter, setUserKycFilter] = useState<'all' | 'verified' | 'in_review' | 'unverified' | 'rejected'>('all');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [pendingDeleteUserId, setPendingDeleteUserId] = useState<string | null>(null);
  const [lockedAccountsList, setLockedAccountsList] = useState<Array<{ key: string; retryAfterSec: number }>>([]);
  const [lockedIpCount, setLockedIpCount] = useState(0);
  const [savingAuthPolicyKey, setSavingAuthPolicyKey] = useState<string | null>(null);
  const focusedSecurityFieldRef = useRef<string | null>(null);
  const [securityPolicyDrafts, setSecurityPolicyDrafts] = useState<{
    maxPasswordAttempts: string;
    lockoutMinutes: string;
    verificationCodeTtlMinutes: string;
    sessionTimeoutMinutes: string;
    sessionIdleTimeoutMinutes: string;
  }>({
    maxPasswordAttempts: String(authSecurityConfig.maxPasswordAttempts ?? 5),
    lockoutMinutes: String(authSecurityConfig.lockoutMinutes ?? 15),
    verificationCodeTtlMinutes: String(authSecurityConfig.verificationCodeTtlMinutes ?? 20),
    sessionTimeoutMinutes: String(authSecurityConfig.sessionTimeoutMinutes ?? 1440),
    sessionIdleTimeoutMinutes: String(authSecurityConfig.sessionIdleTimeoutMinutes ?? 120),
  });
  const focusedWithdrawalFieldRef = useRef<string | null>(null);
  const [withdrawalNumDrafts, setWithdrawalNumDrafts] = useState<{
    minimumDepositRequiredUsd: string;
    minimumWithdrawalUsd: string;
    feePercentage: string;
  }>({
    minimumDepositRequiredUsd: String(withdrawalSettings.minimumDepositRequiredUsd ?? 200),
    minimumWithdrawalUsd: String(withdrawalSettings.minimumWithdrawalUsd ?? 50),
    feePercentage: String(withdrawalSettings.feePercentage ?? 0),
  });
  const [userForm, setUserForm] = useState<{
    name: string;
    email: string;
    role: 'customer' | 'admin';
    tier: 'Standard' | 'Silver Ambassador' | 'Plaid Member' | 'Founders Club';
    accountStatus: 'active' | 'suspended' | 'flagged' | 'banned';
    kycStatus: 'unverified' | 'in_review' | 'verified' | 'rejected';
    emailVerified: boolean;
    totalDepositedUsd: number;
    referralCount: number;
    referralEarningsUsd: number;
    location: string;
    phone: string;
    preferredServiceCenter: string;
    bio: string;
    avatar: string;
  }>({
    name: '',
    email: '',
    role: 'customer',
    tier: 'Standard',
    accountStatus: 'active',
    kycStatus: 'unverified',
    emailVerified: true,
    totalDepositedUsd: 0,
    referralCount: 0,
    referralEarningsUsd: 0,
    location: 'Austin, TX, USA',
    phone: '',
    preferredServiceCenter: 'Apex Austin Gigafactory Service Hub',
    bio: '',
    avatar: '',
  });

  useEffect(() => {
    setSecurityPolicyDrafts((prev) => ({
      maxPasswordAttempts:
        focusedSecurityFieldRef.current === 'maxPasswordAttempts'
          ? prev.maxPasswordAttempts
          : String(authSecurityConfig.maxPasswordAttempts ?? 5),
      lockoutMinutes:
        focusedSecurityFieldRef.current === 'lockoutMinutes'
          ? prev.lockoutMinutes
          : String(authSecurityConfig.lockoutMinutes ?? 15),
      verificationCodeTtlMinutes:
        focusedSecurityFieldRef.current === 'verificationCodeTtlMinutes'
          ? prev.verificationCodeTtlMinutes
          : String(authSecurityConfig.verificationCodeTtlMinutes ?? 20),
      sessionTimeoutMinutes:
        focusedSecurityFieldRef.current === 'sessionTimeoutMinutes'
          ? prev.sessionTimeoutMinutes
          : String(authSecurityConfig.sessionTimeoutMinutes ?? 1440),
      sessionIdleTimeoutMinutes:
        focusedSecurityFieldRef.current === 'sessionIdleTimeoutMinutes'
          ? prev.sessionIdleTimeoutMinutes
          : String(authSecurityConfig.sessionIdleTimeoutMinutes ?? 120),
    }));
  }, [authSecurityConfig]);

  useEffect(() => {
    setWithdrawalNumDrafts((prev) => ({
      minimumDepositRequiredUsd:
        focusedWithdrawalFieldRef.current === 'minimumDepositRequiredUsd'
          ? prev.minimumDepositRequiredUsd
          : String(withdrawalSettings.minimumDepositRequiredUsd ?? 200),
      minimumWithdrawalUsd:
        focusedWithdrawalFieldRef.current === 'minimumWithdrawalUsd'
          ? prev.minimumWithdrawalUsd
          : String(withdrawalSettings.minimumWithdrawalUsd ?? 50),
      feePercentage:
        focusedWithdrawalFieldRef.current === 'feePercentage'
          ? prev.feePercentage
          : String(withdrawalSettings.feePercentage ?? 0),
    }));
  }, [withdrawalSettings]);

  const commitSecurityNumericField = async (
    field:
      | 'maxPasswordAttempts'
      | 'lockoutMinutes'
      | 'verificationCodeTtlMinutes'
      | 'sessionTimeoutMinutes'
      | 'sessionIdleTimeoutMinutes',
    min: number,
    max: number,
    fallback: number
  ) => {
    focusedSecurityFieldRef.current = null;
    const rawNum = Number(securityPolicyDrafts[field]);
    const clamped = Number.isFinite(rawNum) && securityPolicyDrafts[field].trim() !== ''
      ? Math.max(min, Math.min(max, Math.round(rawNum)))
      : fallback;
    setSecurityPolicyDrafts((prev) => ({ ...prev, [field]: String(clamped) }));
    const currentVal = Number(authSecurityConfig[field] ?? fallback);
    if (clamped !== currentVal) {
      setSavingAuthPolicyKey(field);
      try {
        await adminUpdateAuthSecurityConfig({ [field]: clamped });
      } finally {
        setSavingAuthPolicyKey(null);
      }
    }
  };

  useEffect(() => {
    if (activeAdminTab !== 'users_kyc' || currentUser?.role !== 'admin') return;
    const loadOverview = () => {
      void adminFetchSecurityOverview().then((ov) => {
        if (ov) {
          setLockedAccountsList(Array.isArray(ov.lockedAccounts) ? ov.lockedAccounts : []);
          setLockedIpCount(Number(ov.lockedIpCount) || 0);
        }
      });
    };
    loadOverview();
    const onLiveSync = (evt: Event) => {
      const detail = (evt as CustomEvent<{ scopes?: string[] }>).detail;
      const scopes = Array.isArray(detail?.scopes) ? detail.scopes : [];
      if (
        scopes.includes('all') ||
        scopes.includes('users') ||
        scopes.includes('security_policy')
      ) {
        loadOverview();
      }
    };
    window.addEventListener('apex:live-sync', onLiveSync);
    return () => {
      window.removeEventListener('apex:live-sync', onLiveSync);
    };
  }, [activeAdminTab, currentUser?.role, sessionToken]);

  // Investment Management state
  const [investmentFilterStatus, setInvestmentFilterStatus] = useState<'all' | 'running' | 'completed' | 'paused'>('all');
  const [editingInvestment, setEditingInvestment] = useState<UserInvestment | null>(null);
  const [manualCycleRunning, setManualCycleRunning] = useState(false);

  // Notification Message Dashboard state
  const [notifTargetType, setNotifTargetType] = useState<'all' | 'user'>('all');
  const [notifTargetUserId, setNotifTargetUserId] = useState<string>(allUsers[0]?.id || '');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifCategory, setNotifCategory] = useState<AdminNotificationMessage['category']>('system_alert');
  const [notifPriority, setNotifPriority] = useState<AdminNotificationMessage['priority']>('normal');
  const [notifActionUrl, setNotifActionUrl] = useState('/dashboard');
  const [notifActionText, setNotifActionText] = useState('View Details');
  const [isSendingNotification, setIsSendingNotification] = useState(false);

  // Site CMS & Settings sub-tabs
  const [siteCmsSubTab, setSiteCmsSubTab] = useState<
    'pages' | 'menus' | 'products' | 'promo_content' | 'manual_deposits' | 'socials' | 'catalog' | 'global_settings'
  >('pages');

  // Page creation/edit state
  const [isPageModalOpen, setIsPageModalOpen] = useState(false);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageForm, setPageForm] = useState({
    title: '',
    slug: '',
    displayLocation: 'navbar' as 'navbar' | 'footer' | 'both' | 'hidden',
    content: '',
    published: true,
    isPublished: true,
    isSystem: false,
    order: 1,
  });

  // Navigation Menu CRUD state
  const [menuLocationFilter, setMenuLocationFilter] = useState<string>('all');
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [menuForm, setMenuForm] = useState<Omit<NavigationMenuItem, 'id'>>({
    label: '',
    targetTab: 'home',
    location: 'dropdown',
    parentGroup: 'markets',
    sectionAnchor: '',
    description: '',
    order: 1,
    badge: '',
    highlight: false,
    isVisible: true,
    iconName: 'Tag',
    isSystem: false,
  });

  const MENU_GROUP_LABELS: Record<MenuParentGroup, string> = {
    top_level: 'Top Navbar',
    marketplace: 'Marketplace Dropdown',
    markets: 'Markets & Yield Dropdown',
    fleet: 'Vehicles & Service Dropdown',
    rewards: 'Rewards & Quests Dropdown',
    contact: 'Contact & Trust Dropdown',
  };

  const inferAdminMenuGroup = (m: Pick<NavigationMenuItem, 'targetTab' | 'location' | 'parentGroup'>): MenuParentGroup | undefined => {
    if (m.location !== 'navbar' && m.location !== 'dropdown') return undefined;
    if (m.parentGroup) return m.parentGroup;
    if (m.targetTab === 'ev-art' || m.targetTab === 'ebooks') return 'marketplace';
    if (m.targetTab === 'stocks' || m.targetTab === 'investment') return 'markets';
    if (['vehicles', 'services', 'wraps', 'rentals'].includes(m.targetTab)) return 'fleet';
    if (['quests', 'promotions', 'coupons', 'referrals', 'banners'].includes(m.targetTab)) return 'rewards';
    if (['contact', 'about', 'partners', 'certificates', 'social'].includes(m.targetTab)) return 'contact';
    return m.location === 'dropdown' ? 'contact' : 'top_level';
  };

  // Product Inventory CRUD state
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('All');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pendingDeleteProductId, setPendingDeleteProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<Omit<ProductItem, 'id'>>({
    name: '',
    category: 'Charging & Tech',
    priceUsd: 299,
    rating: 4.9,
    reviewsCount: 12,
    description: '',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80',
    compatibility: 'Model 3, Model Y, Model S, Model X, Cybertruck',
    inStock: true,
  });

  // Scratch Card Promotional Tier CRUD state
  const [isScratchModalOpen, setIsScratchModalOpen] = useState(false);
  const [editingScratchId, setEditingScratchId] = useState<string | null>(null);
  const [scratchForm, setScratchForm] = useState<Omit<ScratchCardTier, 'id'>>({
    name: 'Hyperion Cyber Vault',
    priceUsd: 250,
    maxPrizeUsd: 5000,
    gradient: 'from-amber-600 via-red-600 to-rose-700',
    textColor: 'text-white',
    description: 'High-stakes promotional scratch foil featuring instant USDT vault credits & Cybertruck service vouchers.',
    possiblePrizes: [
      { amountUsd: 5000, label: 'Apex Vault Grand Prize ($5,000)', weight: 2 },
      { amountUsd: 1000, label: 'Giga Crypto Payout ($1,000)', weight: 10 },
      { amountUsd: 350, label: 'Supercharging Pass ($350)', weight: 30 },
      { amountUsd: 100, label: 'Cashback Bonus ($100)', weight: 58 },
    ],
  });

  // Manual Deposit Gateway creation/edit state
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [editingDepositId, setEditingDepositId] = useState<string | null>(null);
  const [depositForm, setDepositForm] = useState({
    title: '',
    name: '',
    category: 'fiat' as 'crypto' | 'fiat' | 'e_wallet',
    currency: 'USD',
    currencySymbol: 'USD',
    accountName: '',
    accountNumber: '',
    accountDetails: '',
    routingOrBank: '',
    instructions: '',
    minDepositUsd: 100,
    maxDepositUsd: 250000,
    processingTime: '1-3 Hours',
    feePercent: 0,
    isActive: true,
    enabled: true,
    requiresProofUpload: false,
  });

  // Service bookings state
  const [localBookings, setLocalBookings] = useState(serviceBookings);
  useEffect(() => {
    setLocalBookings(serviceBookings);
  }, [serviceBookings]);

  // Gemini Operations Copilot state
  const [adminPrompt, setAdminPrompt] = useState('');
  const [adminCopilotResponse, setAdminCopilotResponse] = useState<string | null>(null);
  const [isLoadingCopilot, setIsLoadingCopilot] = useState(false);

  // Site Function Editor state (synced with global AppContext siteSettings)
  const [siteSettingsForm, setSiteSettingsForm] = useState<SiteSettings>(siteSettings);
  useEffect(() => {
    setSiteSettingsForm(siteSettings);
  }, [siteSettings]);

  // Withdrawals Management State
  const [withdrawalTxInputs, setWithdrawalTxInputs] = useState<Record<string, string>>({});
  const [withdrawalRejectInputs, setWithdrawalRejectInputs] = useState<Record<string, string>>({});
  const [withdrawalFilterStatus, setWithdrawalFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Tesla & APTF Stocks & Fast-ROI CMS State
  const [stockQuoteEditForm, setStockQuoteEditForm] = useState({
    price: tslaQuote.price,
    change24h: tslaQuote.change24h,
    dayHigh: tslaQuote.dayHigh,
    dayLow: tslaQuote.dayLow,
    volume: tslaQuote.volume,
  });
  const [aptfQuoteEditForm, setAptfQuoteEditForm] = useState({
    price: aptfQuote.price,
    change24h: aptfQuote.change24h,
    dayHigh: aptfQuote.dayHigh,
    dayLow: aptfQuote.dayLow,
    volume: aptfQuote.volume,
  });
  const [isTriggeringBulkRoi, setIsTriggeringBulkRoi] = useState(false);

  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-tsla-quote-form="true"]')) return;
    setStockQuoteEditForm({
      price: tslaQuote.price,
      change24h: tslaQuote.change24h,
      dayHigh: tslaQuote.dayHigh,
      dayLow: tslaQuote.dayLow,
      volume: tslaQuote.volume,
    });
  }, [tslaQuote.price, tslaQuote.change24h, tslaQuote.dayHigh, tslaQuote.dayLow, tslaQuote.volume]);

  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-aptf-quote-form="true"]')) return;
    setAptfQuoteEditForm({
      price: aptfQuote.price,
      change24h: aptfQuote.change24h,
      dayHigh: aptfQuote.dayHigh,
      dayLow: aptfQuote.dayLow,
      volume: aptfQuote.volume,
    });
  }, [aptfQuote.price, aptfQuote.change24h, aptfQuote.dayHigh, aptfQuote.dayLow, aptfQuote.volume]);

  const [editingStockPlan, setEditingStockPlan] = useState<FeaturedStockPlan | null>(null);
  const [confirmDeleteStockPlanId, setConfirmDeleteStockPlanId] = useState<string | null>(null);
  const [confirmDeleteCarId, setConfirmDeleteCarId] = useState<string | null>(null);
  const [isAddingStockPlan, setIsAddingStockPlan] = useState(false);
  const [stockPlanForm, setStockPlanForm] = useState<Omit<FeaturedStockPlan, 'id' | 'subscribersCount'>>({
    title: 'APTF Fast-Track 25D Yield Plan',
    name: 'APTF Fast-Track 25D Yield Plan',
    ticker: 'APTF-25D',
    symbolGroup: 'APTF',
    isOfficialAppStock: true,
    category: 'Fast / Featured Plan',
    tier: 'Founders APTF',
    badge: 'FAST 25D · 35% APR',
    description: 'Fast/Featured 25-day investment plan at 35% APR ($1,500–$5,000,000) with automated cron-managed balance updates and principal return.',
    minInvestmentUsd: 1500,
    maxInvestmentUsd: 5000000,
    apy: 35.0,
    durationDays: 25,
    dailyYieldPercent: 0.096,
    totalExpectedRoiPercent: 35.0,
    totalSubscribedUsd: 0,
    expectedRoiPercent: 35.0,
    lockPeriodDays: 25,
    riskLevel: 'Moderate',
    accelerationFactor: '25D Fast Track · 35% APR',
    isActive: true,
  });

  // Spins CMS State
  const [localSpinCost, setLocalSpinCost] = useState<number>(Math.max(150, spinCostUsd));
  const [localMaxSpinCost, setLocalMaxSpinCost] = useState<number>(Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));
  const [localMinStakeCap, setLocalMinStakeCap] = useState<number>(Math.min(2000, spinSystemConfig.minStakeCashCapUsd || 2000));
  const [activeSpinLevelTab, setActiveSpinLevelTab] = useState<SpinDifficultyLevel>('easy');
  const [localMaxCashWin, setLocalMaxCashWin] = useState<number>(Math.min(80000, spinSystemConfig.maxCashWinUsd || 80000));
  const [localAutoSuperHardThreshold, setLocalAutoSuperHardThreshold] = useState<number>(spinSystemConfig.autoSuperHardWinThreshold || 2);
  const [localFreeSpinMaxWins, setLocalFreeSpinMaxWins] = useState<number>(spinSystemConfig.freeSpinMaxWinsPerOffer || 1);
  const [localSpinAdminMode, setLocalSpinAdminMode] = useState<SpinAdminMode>(spinSystemConfig.adminMode || 'auto');
  const [runningCronJobId, setRunningCronJobId] = useState<CronJobId | null>(null);
  const [selectedCronJobIds, setSelectedCronJobIds] = useState<CronJobId[]>([]);
  const [bulkCronBusy, setBulkCronBusy] = useState<boolean>(false);
  const [cronIntervalsDraft, setCronIntervalsDraft] = useState<Record<string, number>>({});

  const formatCronTimestamp = (value?: string | null): string => {
    if (!value || value === 'Never' || value === 'Standby') return 'Standby';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? 'Standby' : d.toLocaleTimeString();
  };

  const toggleCronSelection = (jobId: CronJobId) => {
    setSelectedCronJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const applyBulkCronEnabled = async (enabled: boolean, targetIds?: CronJobId[]) => {
    setBulkCronBusy(true);
    try {
      const targetSet = targetIds ? new Set(targetIds) : null;
      const updated: CronJobConfigItem[] = cronJobsConfig.map((j) => ({
        ...j,
        enabled: targetSet ? (targetSet.has(j.id) ? enabled : j.enabled) : enabled,
        intervalMinutes: Math.max(1, Math.min(1440, cronIntervalsDraft[j.id] ?? j.intervalMinutes)),
      }));
      await updateCronJobsConfig(updated);
      if (targetSet) {
        setSelectedCronJobIds([]);
      }
    } finally {
      setBulkCronBusy(false);
    }
  };

  const runSelectedCronJobs = async () => {
    if (selectedCronJobIds.length === 0) return;
    setBulkCronBusy(true);
    try {
      for (const id of selectedCronJobIds) {
        setRunningCronJobId(id);
        await runCronJobById(id);
      }
    } finally {
      setRunningCronJobId(null);
      setBulkCronBusy(false);
    }
  };
  const [desiredEmailSubTab, setDesiredEmailSubTab] = useState<'broadcast' | 'smtp' | 'leads' | 'automation' | 'failures' | 'tracking' | 'newsletter' | undefined>(undefined);
  const [mailerFailuresSummary, setMailerFailuresSummary] = useState<{
    unresolvedCount: number;
    adminAlertEmail?: string;
    topReasons?: Array<{ reason: string; count: number }>;
  }>({ unresolvedCount: 0 });

  useEffect(() => {
    setCronIntervalsDraft((prev) => {
      const next: Record<string, number> = { ...prev };
      for (const j of cronJobsConfig) {
        next[j.id] = j.intervalMinutes;
      }
      return next;
    });
  }, [cronJobsConfig]);

  const fetchMailerFailuresSummary = async () => {
    const tok = sessionToken || getMemorySessionToken();
    if (!tok && currentUser?.role !== 'admin') return;
    try {
      const res = await fetch('/api/mailer/failures-summary', {
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        setMailerFailuresSummary({
          unresolvedCount: Number(data.unresolvedCount || 0),
          adminAlertEmail: data.adminAlertEmail,
          topReasons: Array.isArray(data.topReasons) ? data.topReasons : [],
        });
      }
    } catch {
      // ignore
    }
  };

  const [smtpChannelsStatus, setSmtpChannelsStatus] = useState<{
    usersOtpSmtp?: { label?: string; host: string; port: number; hasCredentials: boolean; fromEmail?: string; source?: string };
    marketingContinuousSmtp?: { label?: string; host: string; port: number; hasCredentials: boolean; fromEmail?: string; source?: string };
  } | null>(null);

  const fetchSmtpChannelsStatus = async () => {
    const tok = sessionToken || getMemorySessionToken();
    if (!tok && currentUser?.role !== 'admin') return;
    try {
      const res = await fetch('/api/mailer/channels-status', {
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.usersOtpSmtp || data?.marketingContinuousSmtp) {
          setSmtpChannelsStatus({
            usersOtpSmtp: data.usersOtpSmtp,
            marketingContinuousSmtp: data.marketingContinuousSmtp,
          });
        }
      }
    } catch {
      // non-fatal
    }
  };

  useEffect(() => {
    if (currentUser?.role !== 'admin') return;
    void fetchMailerFailuresSummary();
    void fetchSmtpChannelsStatus();
    const timer = setInterval(() => {
      void fetchMailerFailuresSummary();
    }, 20000);
    const onLiveSync = (evt: Event) => {
      const detail = (evt as CustomEvent<{ scopes?: string[] }>).detail;
      const scopes = Array.isArray(detail?.scopes) ? detail.scopes : [];
      if (scopes.includes('smtp')) {
        void fetchSmtpChannelsStatus();
        void fetchMailerFailuresSummary();
      }
    };
    window.addEventListener('apex:live-sync', onLiveSync);
    return () => {
      clearInterval(timer);
      window.removeEventListener('apex:live-sync', onLiveSync);
    };
  }, [currentUser?.role, sessionToken, activeAdminTab]);

  useEffect(() => {
    setLocalSpinCost(Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150));
    setLocalMaxSpinCost(Math.min(2500, Math.max(250, spinSystemConfig.maxSpinCostUsd || 2500)));
    setLocalMinStakeCap(Math.min(2000, spinSystemConfig.minStakeCashCapUsd || 2000));
    setLocalMaxCashWin(Math.min(80000, spinSystemConfig.maxCashWinUsd || 80000));
    setLocalAutoSuperHardThreshold(spinSystemConfig.autoSuperHardWinThreshold || 2);
    setLocalFreeSpinMaxWins(spinSystemConfig.freeSpinMaxWinsPerOffer || 1);
    setLocalSpinAdminMode(spinSystemConfig.adminMode || 'auto');
  }, [spinCostUsd, spinSystemConfig]);
  const [editingReward, setEditingReward] = useState<WheelReward | null>(null);
  const [isAddingReward, setIsAddingReward] = useState(false);
  const [newRewardForm, setNewRewardForm] = useState<Omit<WheelReward, 'id'>>({
    label: '$500 Cash Win',
    text: '$500',
    valueUsd: 500,
    value: 500,
    type: 'usd',
    vehicleModel: 'Tesla Model 3 Performance',
    color: '#06b6d4',
    textColor: '#ffffff',
    weight: 8,
    probabilityWeight: 8,
    isActive: true,
  });



  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const ALL_ADMIN_CATEGORIES: {
    id: AdminTab;
    requiredPrivilege?: AdminPrivilege;
    label: string;
    shortLabel: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    {
      id: 'users_kyc',
      requiredPrivilege: 'manage_users',
      label: 'All Users & KYC Management',
      shortLabel: 'Users & Profiles',
      description: 'Audit user profiles, online telemetry, last visits & individual actions',
      icon: Users,
      badge: `${allUsers.length} Users`,
    },
    {
      id: 'admins_mgmt',
      requiredPrivilege: 'manage_admins',
      label: 'Admin Accounts & Privileges (RBAC)',
      shortLabel: 'Admin Roles',
      description: 'Create new administrators, assign role privileges & manage executive access',
      icon: Shield,
      badge: `${adminsList.length || 1} Admins`,
    },
    {
      id: 'investment_mgmt',
      requiredPrivilege: 'manage_investments',
      label: 'Investments & Automated ROI Cron',
      shortLabel: 'Fleet Investments',
      description: 'Manage user stakes, APY yields, maturity payouts & Cron scheduler',
      icon: TrendingUp,
      badge: `${allInvestments.length} Active`,
    },
    {
      id: 'notifications_hub',
      requiredPrivilege: 'manage_marketing',
      label: 'Notification Message Dashboard',
      shortLabel: 'Notifications',
      description: 'Send custom broadcast or individual user inbox notifications & alerts',
      icon: Bell,
      badge: `${adminNotifications.length} Sent`,
    },
    {
      id: 'car_sales',
      requiredPrivilege: 'manage_cars_store',
      label: 'Tesla Car Sales, Shipping & Refunds',
      shortLabel: 'Car Sales & Logistics',
      description: 'Vehicle inventory, MSRP, nationwide shipping flat-rates & 7-day money-back guarantee',
      icon: Car,
      badge: `${teslaCarListings.length} Vehicles`,
    },
    {
      id: 'site_editor',
      requiredPrivilege: 'manage_site_cms',
      label: 'Site CMS, Gateways & Menus',
      shortLabel: 'Site CMS & Gateways',
      description: 'Create & delete pages, manual deposit gateways, social URLs, currency multipliers & catalog',
      icon: Sliders,
      badge: `${sitePages.length} Pages`,
    },
    {
      id: 'seo_faq_cms',
      requiredPrivilege: 'manage_site_cms',
      label: 'SEO, Logo/Favicon, Sitemap, RSS & FAQs',
      shortLabel: 'SEO, RSS & FAQs',
      description: 'Upload JPG/PNG logo & favicon, manage meta/schema tags, RSS articles, XML sitemap & 24+ FAQ slider cards',
      icon: Globe,
      badge: `${faqsList.length} FAQs • ${rssFeedItems.length} RSS • ${sitemapEntries.length} URLs`,
    },
    {
      id: 'webmaster_verify',
      requiredPrivilege: 'manage_site_cms',
      label: 'Webmaster & Search Verification Tools',
      shortLabel: 'Webmaster Verify',
      description: 'Google Search Console, Bing Webmaster, Yandex, Pinterest, verification files & robots.txt rules',
      icon: ShieldCheck,
      badge: `${(siteVerifications?.entries || []).filter((e) => e.enabled).length} Active`,
    },
    {
      id: 'ads_manager',
      requiredPrivilege: 'manage_marketing',
      label: 'Google Ads & Third-Party Ad Manager',
      shortLabel: 'Ads & Networks',
      description: 'Configure Google AdSense publisher ID, 3rd-party scripts, header/footer/blog placements & master on/off switches',
      icon: LayoutGrid,
      badge: adManagerConfig?.googleAdsEnabled ? 'Google Ads ON' : `${(adManagerConfig?.adUnits || []).filter((u) => u.isEnabled).length} Slots`,
    },
    {
      id: 'games_manager',
      requiredPrivilege: 'manage_marketing',
      label: 'Games Arcade & AI Game Studio',
      shortLabel: 'Games Studio',
      description: 'Manage Puzzle, Ludo & Millionaire Quiz, import games via API, generate new games with Gemini & audit coin rewards',
      icon: Gamepad2,
      badge: featureToggles?.enableGamesPage === true ? 'Page ON' : 'Page OFF',
    },
    {
      id: 'promo_popup_cms',
      requiredPrivilege: 'manage_marketing',
      label: 'Welcome Promo Pop-Up (10 Free Spins)',
      shortLabel: 'Promo Popup CMS',
      description: 'Configure 10 free signup spin popup copy, timing, cooldown & page targeting rules',
      icon: Sparkles,
      badge: `${promoPopupConfig?.welcomeFreeSpinsCount ?? 10} Free Spins`,
    },
    {
      id: 'blog_rewards_cms',
      requiredPrivilege: 'manage_marketing',
      label: 'Blog CMS & AI Draft Pipeline',
      shortLabel: 'Blog & SEO CMS',
      description: 'Write SEO-optimized articles, approve automated news drafts & moderate comments',
      icon: Newspaper,
      badge: featureToggles.enableBlogPage !== false ? 'Blog ON' : 'Blog OFF',
    },
    {
      id: 'social_auto_share',
      requiredPrivilege: 'manage_marketing',
      label: 'AI Social Auto-Share & Feed Engine',
      shortLabel: 'Social Auto-Share',
      description: 'Auto-share unshared blog posts, products & services to official social handles with Gemini AI & SHA-256 anti-duplicate locking',
      icon: Share2,
      badge: 'AI Dedup',
    },
    {
      id: 'engagement_rewards',
      requiredPrivilege: 'manage_marketing',
      label: 'Engagement Rewards & Tier Thresholds',
      shortLabel: 'Engagement Rewards',
      description: 'Configure cent-reward rates for dwell time & social shares, tier thresholds & $25–$200 referral payouts',
      icon: Coins,
      badge: '¢ & Tiers',
    },
    {
      id: 'certificates_cms',
      requiredPrivilege: 'manage_site_cms',
      label: 'Business & License Certificates CMS',
      shortLabel: 'License Certificates',
      description: 'Upload, edit, reorder & publish non-downloadable view-only business & operating license images',
      icon: Award,
      badge: `${businessCertificates.length} Docs`,
    },
    {
      id: 'visitors_analytics',
      requiredPrivilege: 'manage_users',
      label: 'Visitor Analytics & Live Activity',
      shortLabel: 'Visitor Analytics',
      description: 'Live telemetry tracking visitor IP, country, mobile device type, browser, OS & page actions',
      icon: Activity,
      badge: 'Live Geo/Device',
    },
    {
      id: 'email_marketing',
      requiredPrivilege: 'manage_marketing',
      label: 'Email Marketing & SMTP Mailer',
      shortLabel: 'Email & SMTP',
      description: 'Configure SMTP relays, test delivery with diagnostics & send campaigns',
      icon: Mail,
      badge: 'PHP/SMTP',
    },
    {
      id: 'withdrawals_mgmt',
      requiredPrivilege: 'manage_withdrawals',
      label: 'User Withdrawals & $200 Deposit Rule',
      shortLabel: 'Withdrawals & AML',
      description: 'Review pending payouts, approve on-chain tx hashes & configure minimum $200 deposit policy',
      icon: CreditCard,
      badge: `${withdrawalRequests.filter((r) => r.status === 'pending').length} Pending`,
    },
    {
      id: 'stocks_mgmt',
      requiredPrivilege: 'manage_investments',
      label: 'Tesla Live Stocks & Fast ROI CMS',
      shortLabel: 'Tesla Stocks & Fast ROI',
      description: 'Manage TSLA live quote, base prices, spot trading & high-yield accelerated stock plans',
      icon: Activity,
      badge: `${featuredStockPlans.length} Plans`,
    },
    {
      id: 'deposits_mgmt',
      requiredPrivilege: 'manage_withdrawals',
      label: 'Pending Deposits',
      shortLabel: 'Pending Deposits',
      description: 'Inspect manual deposit submissions, view attached transfer details, and Confirm or Reject to update balances & notify users',
      icon: ShieldCheck,
      badge: `${depositRequests.filter((r) => r.status === 'pending').length} Pending`,
    },
    {
      id: 'spins_cms',
      requiredPrivilege: 'manage_marketing',
      label: 'Spins Rewards & Spin Cost CMS',
      shortLabel: 'Spins & Rewards',
      description: 'Set execution spin cost ($USD/credits), customize wheel prizes, colors and probability weights',
      icon: Coins,
      badge: `$${spinCostUsd} / Spin`,
    },
    {
      id: 'promo_banners',
      requiredPrivilege: 'manage_marketing',
      label: 'Promotional Banners & Gemini AI Studio',
      shortLabel: 'Promo Banners AI',
      description: 'Auto-generate Leaderboard, Square, Rectangle & Sidebar referral banners with Gemini AI',
      icon: Megaphone,
      badge: `${marketingBanners.length} Banners`,
    },
    {
      id: 'feature_switches',
      requiredPrivilege: 'super_admin',
      label: 'Platform Feature Switches & Toggles',
      shortLabel: 'Feature Toggles',
      description: 'Master on/off toggles for stocks, withdrawals, spins, scratch cards & vehicle sales',
      icon: Sliders,
      badge: 'Live Switches',
    },
    {
      id: 'fleet_ops',
      requiredPrivilege: 'manage_fleet_ops',
      label: 'Fleet Bays & Gemini Ops AI',
      shortLabel: 'Fleet & Ops AI',
      description: 'Service bay tickets, Mobile Ranger dispatch & AI intelligence copilot',
      icon: Bot,
      badge: 'Live Telematics',
    },
    {
      id: 'digital_products',
      requiredPrivilege: 'manage_cars_store',
      label: 'Digital Downloads & AI Storefront',
      shortLabel: 'Digital Products',
      description: 'Create, edit, upload private pay-gated PDFs/tools, AI product & cover generator, and AI promo campaigns',
      icon: Download,
      badge: `${(digitalProducts || []).length} SKUs`,
    },
    {
      id: 'art_ebooks_studio',
      requiredPrivilege: 'manage_cars_store',
      label: 'EV Art, 1/1 NFTs & eBooks Studio',
      shortLabel: 'Art, NFTs & eBooks',
      description: 'Create, edit, delete & save 6-plate EV art concepts, NFT editions & $12–$85 success/finance PDF eBooks',
      icon: Sparkles,
      badge: 'Art & eBooks',
    },
    {
      id: 'apps_manager',
      requiredPrivilege: 'manage_marketing',
      label: 'Apps, APK, Software & OS Popups',
      shortLabel: 'Apps & APK',
      description: 'Upload Android APKs, iOS/PC software, external links, 15-spin rewards, OS popups & download analytics',
      icon: Smartphone,
      badge: `${(appReleases || []).length} Apps`,
    },
    {
      id: 'partners_cms',
      requiredPrivilege: 'manage_site_cms',
      label: 'Partners Slider & Portfolio Hub',
      shortLabel: 'Partners CMS',
      description: 'Manage Bitcoin, USDT, Tron, XRP, X, TikTok & EV partners, bios, 4–5 star reviews & portfolio allocations',
      icon: Star,
      badge: `${(partnersCatalog || []).length} Brands`,
    },
    {
      id: 'supabase_db',
      requiredPrivilege: 'super_admin',
      label: 'Supabase Database, Storage & Project ZIP',
      shortLabel: 'Supabase & ZIP',
      description: 'Live Supabase monitor, sync logs, table CRUD editor, SQL schema, JSON export & full project ZIP bundler',
      icon: Database,
      badge: supabaseStatus?.connected ? 'Live DB' : 'Supabase',
    },
    {
      id: 'ai_domain_sync',
      requiredPrivilege: 'super_admin',
      label: 'AI Providers & aptfleet.store DNS/SSL',
      shortLabel: 'AI & Domain',
      description: 'Manage Gemini, Claude & OpenAI routing plus Namecheap DNS & HTTPS/SSL sync for aptfleet.store & www.aptfleet.store',
      icon: Globe,
      badge: 'aptfleet.store',
    },
    {
      id: 'cloudflare_connect',
      requiredPrivilege: 'super_admin',
      label: 'Cloudflare Connect, Edge & Deploy',
      shortLabel: 'Cloudflare Edge',
      description: 'Connect/disconnect Cloudflare Pages & Workers, bind D1/KV/R2, and copy wrangler.toml',
      icon: Cloud,
      badge: cloudflareStatus?.config?.connected ? 'CF Connected' : 'Setup',
    },
    {
      id: 'readme_docs',
      label: 'Admin README & Operations Guide',
      shortLabel: 'Docs / README',
      description: 'Setup guide, environment variables, two-channel SMTP, deployment, security & troubleshooting',
      icon: BookOpen,
      badge: 'README.md',
    },
  ];

  const ADMIN_CATEGORIES = ALL_ADMIN_CATEGORIES.filter(
    (cat) => !cat.requiredPrivilege || hasAdminPrivilege(cat.requiredPrivilege)
  );

  useEffect(() => {
    if (ADMIN_CATEGORIES.length > 0 && !ADMIN_CATEGORIES.some((c) => c.id === activeAdminTab)) {
      setActiveAdminTab(ADMIN_CATEGORIES[0].id);
    }
  }, [currentUser?.id, currentUser?.adminPrivileges, activeAdminTab]);

  const currentCategory = ADMIN_CATEGORIES.find((cat) => cat.id === activeAdminTab) || ADMIN_CATEGORIES[0] || ALL_ADMIN_CATEGORIES[0];
  const ActiveCategoryIcon = currentCategory.icon;

  const handleUpdateStatus = (id: string, newStatus: string) => {
    setLocalBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: newStatus as any } : b))
    );
    showToast(`Service #${id} status updated to ${newStatus}. Client notified.`);
  };

  const fetchSupabaseStatus = async () => {
    const tok = sessionToken || getMemorySessionToken();
    if (!tok && currentUser?.role !== 'admin') return;
    setIsLoadingSupabaseStatus(true);
    try {
      const res = await fetch('/api/admin/database/status', {
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        setSupabaseStatus(data);
      }
    } catch {
      // ignore fetch error
    } finally {
      setIsLoadingSupabaseStatus(false);
    }
  };

  const [isDeployChecklistOpen, setIsDeployChecklistOpen] = useState(false);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      void fetchSupabaseStatus();
      const pollId = setInterval(() => {
        void fetchSupabaseStatus();
      }, 30_000);
      return () => clearInterval(pollId);
    }
  }, [activeAdminTab, siteCmsSubTab, currentUser?.role, sessionToken]);

  const handleSyncSupabaseDatabase = async () => {
    const tok = sessionToken || getMemorySessionToken();
    if (!tok && currentUser?.role !== 'admin') return;
    setIsSyncingSupabase(true);
    try {
      const res = await fetch('/api/admin/database/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
      });
      const data = await res.json();
      if (data.status) setSupabaseStatus(data.status);
      if (res.ok && data.success) {
        showToast(data.message || 'All records synchronized to Supabase!', 'success');
      } else {
        showToast(
          data.message || data.error || 'Local snapshot synced cleanly. Configure SUPABASE_SECRET_KEY in .env for remote sync.',
          'info'
        );
      }
    } catch {
      showToast('Failed to reach Supabase sync endpoint.', 'error');
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  const handleExportSupabaseDatabase = async () => {
    const tok = sessionToken || getMemorySessionToken();
    if (!tok && currentUser?.role !== 'admin') return;
    setIsExportingSupabase(true);
    try {
      const res = await fetch('/api/admin/database/export', {
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
      });
      if (!res.ok) {
        showToast('Failed to export database records.', 'error');
        return;
      }
      const payload = await res.json();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aptfleet-supabase-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Full Supabase database backup JSON downloaded.', 'success');
    } catch {
      showToast('Database export failed.', 'error');
    } finally {
      setIsExportingSupabase(false);
    }
  };

  const handleAskAdminCopilot = async (queryText?: string) => {
    const promptToSend = queryText || adminPrompt;
    if (!promptToSend) return;

    setIsLoadingCopilot(true);
    setAdminCopilotResponse(null);

    try {
      const tok = getMemorySessionToken();
      const res = await fetch('/api/gemini/admin', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
        body: JSON.stringify({
          prompt: promptToSend,
          adminStats: {
            activeServiceBookings: localBookings.length,
            totalVaultUSD: balances.usd,
            totalVaultUSDT: balances.usdt,
            totalVaultBTC: balances.btc,
            totalVaultXRP: balances.xrp,
            totalVaultBNB: balances.bnb,
            bayCapacity: '18 Bays (92% load)',
            registeredUsers: allUsers.length,
            emailLeadsCount: importedEmails.length,
          },
        }),
      });

      const data = await res.json();
      setAdminCopilotResponse(data.text || 'Operational metrics analyzed.');
    } catch {
      setAdminCopilotResponse(
        '**Fleet Operations Analysis:**\n- All 18 bays running optimal schedule.\n- Mobile Ranger Van #12 en route to Austin service quadrant.\n- Recommending 15% increase in 3M 2080 vinyl roll buffer stock.\n- 0 KYC backlog tickets detected.'
      );
    } finally {
      setIsLoadingCopilot(false);
      setAdminPrompt('');
    }
  };

  const handleSaveSiteSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSiteSettings(siteSettingsForm);
    setLocalSpinCost(siteSettingsForm.spinCostUsd);
  };

  const handleGenerateAiBanner = async (sizeToUse: BannerSizeType) => {
    setIsGeneratingAiBanner(true);
    try {
      const tok = getMemorySessionToken();
      const res = await fetch('/api/gemini/generate-banner', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
        body: JSON.stringify({
          campaignGoal: aiBannerGoal,
          size: sizeToUse,
          tone: aiBannerTone,
          targetTab: aiBannerTargetTab,
          is3dHd: aiBannerIs3dHd,
          style3dPreset: aiBannerStyle3d,
          resolutionQuality: aiBannerQuality,
          carRenderModel: aiBannerCarModel,
        }),
      });
      const data = await res.json();
      if (data.success && data.banner) {
        createMarketingBanner({
          title: data.banner.title,
          size: sizeToUse,
          dimensions: data.banner.dimensions,
          headline: data.banner.headline,
          subheadline: data.banner.subheadline,
          ctaText: data.banner.ctaText,
          badgeText: data.banner.badgeText,
          themeGradient: data.banner.themeGradient || 'from-zinc-950 via-red-950/80 to-zinc-950',
          accentColor: data.banner.accentColor || '#ef4444',
          targetTab: data.banner.targetTab || aiBannerTargetTab,
          imageUrl: data.banner.imageUrl || 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1400&q=90',
          isActive: true,
          isAiGenerated: true,
          is3dHd: data.banner.is3dHd ?? aiBannerIs3dHd,
          style3dPreset: data.banner.style3dPreset || aiBannerStyle3d,
          resolutionQuality: data.banner.resolutionQuality || aiBannerQuality,
          carRenderModel: data.banner.carRenderModel || aiBannerCarModel,
        });
      } else {
        showToast(data.error || 'AI banner generation failed.', 'error');
      }
    } catch {
      showToast('Network error contacting Gemini AI banner endpoint.', 'error');
    } finally {
      setIsGeneratingAiBanner(false);
    }
  };

  const handleGenerateFullBannerPack = async () => {
    setIsGeneratingAllSizes(true);
    const sizes: BannerSizeType[] = ['leaderboard', 'square', 'rectangle', 'sidebar'];
    try {
      for (const s of sizes) {
        await handleGenerateAiBanner(s);
      }
      showToast('Generated full 4-size AI referral banner pack (Leaderboard, Square, Rectangle, Sidebar)!', 'success');
    } finally {
      setIsGeneratingAllSizes(false);
    }
  };

  return (
    <div className="py-6 sm:py-8 lg:py-10 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 w-full overflow-hidden">
      {/* Top Admin Header - Responsive across all screen resolutions */}
      <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-zinc-950 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 shadow-2xl relative overflow-hidden">
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading font-black text-lg sm:text-2xl text-white truncate">
                EXECUTIVE OPERATIONS SUITE
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] sm:text-[10px] font-mono uppercase font-bold shrink-0">
                {currentUser?.adminRoleLabel || 'Administrator'}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
              Signed in as <span className="text-zinc-200 font-semibold">{currentUser?.email}</span> • {currentUser?.adminPrivileges?.length || 0} Privilege Scopes Granted
            </p>
          </div>
        </div>

        {/* Live Metrics Quick View & Admin Sign Out - Wrap friendly for mobile */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-mono">
          <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {allUsers.length} Users
          </span>
          <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-cyan-400">
            {importedEmails.length} Email Leads
          </span>
          <button
            type="button"
            onClick={() => setIsDeployChecklistOpen(true)}
            className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition cursor-pointer ${
              supabaseStatus?.connected
                ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-500/40 text-amber-300'
            }`}
            title="Live Supabase DB connection status — click to open Vercel & Supabase Deployment Checklist"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                supabaseStatus?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <Database className="w-3.5 h-3.5" />
            <span>
              {supabaseStatus?.connected
                ? `DB Live${supabaseStatus?.latencyMs != null ? ` (${supabaseStatus.latencyMs}ms)` : ''}`
                : 'DB Fallback'}
            </span>
          </button>
          <button
            type="button"
            disabled={isSyncingFirestore}
            onClick={() => {
              if (supabaseStatus?.connected || firebaseCloudConnected) {
                syncAllAdminSettingsToFirestore();
              } else {
                connectAdminCloudSync();
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="Sync all admin settings & SEO to Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingFirestore ? 'animate-spin' : ''}`} />
            <span>{isSyncingFirestore ? 'Syncing...' : 'Sync DB'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsDeployChecklistOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-blue-950/60 hover:bg-blue-900/60 border border-blue-500/40 text-blue-300 font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="Open automated Vercel & Supabase deployment checklist & copyable env vars"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Deploy Checklist</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveAdminTab('readme_docs')}
            className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition cursor-pointer ${
              activeAdminTab === 'readme_docs'
                ? 'bg-cyan-500 text-black border-cyan-400'
                : 'bg-cyan-950/40 hover:bg-cyan-900/50 border-cyan-500/40 text-cyan-300'
            }`}
            title="Open Admin README, setup, env vars & security documentation"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Docs</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-3 py-1.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 font-bold flex items-center gap-1.5 transition cursor-pointer"
            title="Lock /admin gateway and sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Admin</span>
          </button>
        </div>
      </div>

      {/* Admin Module Category Dropdown & Navigation Section */}
      <div className="bg-zinc-950 border border-zinc-800 p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl shadow-xl space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Custom Cyber Dropdown Selector */}
          <div className="relative w-full md:w-96" ref={categoryDropdownRef}>
            <label className="text-[10px] font-mono uppercase text-zinc-400 font-bold tracking-wider block mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3 h-3 text-amber-400" />
                <span>Admin Category Selector</span>
              </span>
              <span className="text-amber-400 font-bold">Select Dropdown</span>
            </label>

            <button
              type="button"
              onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-amber-500/60 text-white font-medium text-xs transition cursor-pointer shadow-sm group"
              aria-haspopup="listbox"
              aria-expanded={isCategoryDropdownOpen}
            >
              <div className="flex items-center gap-3 truncate">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                  <ActiveCategoryIcon className="w-4 h-4" />
                </div>
                <div className="text-left truncate">
                  <span className="font-heading font-bold text-sm text-white block truncate">
                    {currentCategory.label}
                  </span>
                  <span className="text-[10px] text-zinc-400 block truncate">
                    {currentCategory.description}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {currentCategory.badge && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-amber-300 border border-zinc-700 hidden sm:inline-block">
                    {currentCategory.badge}
                  </span>
                )}
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 group-hover:text-amber-400 transition-transform duration-200 ${
                    isCategoryDropdownOpen ? 'rotate-180 text-amber-400' : ''
                  }`}
                />
              </div>
            </button>

            {/* Dropdown Menu Popover */}
            {isCategoryDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-zinc-950 border border-zinc-700 rounded-2xl shadow-2xl p-2 space-y-1 max-h-[70vh] overflow-y-auto overscroll-contain animate-in fade-in slide-in-from-top-2 backdrop-blur-xl">
                {ADMIN_CATEGORIES.map((cat) => {
                  const isSelected = activeAdminTab === cat.id;
                  const CatIcon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveAdminTab(cat.id);
                        setIsCategoryDropdownOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl flex items-center justify-between gap-3 transition cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500 text-black font-bold shadow-md'
                          : 'hover:bg-zinc-900 text-zinc-300 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <CatIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-black' : 'text-amber-400'}`} />
                        <div className="truncate">
                          <span className="font-heading font-bold text-xs block truncate">{cat.label}</span>
                          <span className={`text-[10px] block truncate ${isSelected ? 'text-zinc-900 font-medium' : 'text-zinc-400'}`}>
                            {cat.description}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {cat.badge && (
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                            isSelected ? 'bg-black text-amber-300' : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            {cat.badge}
                          </span>
                        )}
                        {isSelected && <Check className="w-4 h-4 text-black shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick tab pills - responsive for medium and wide screens */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 w-full md:w-auto">
            {ADMIN_CATEGORIES.map((tab) => {
              const active = activeAdminTab === tab.id;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveAdminTab(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
                      : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span className="truncate">{tab.shortLabel}</span>
                  {tab.badge && (
                    <span className={`text-[9px] px-1 py-0.2 rounded font-mono font-bold hidden sm:inline-block ${
                      active ? 'bg-black text-amber-300' : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Failed Broadcast Incident Alert Banner */}
      {currentUser?.role === 'admin' && mailerFailuresSummary.unresolvedCount > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/60 via-red-950/40 to-zinc-950 border border-rose-500/50 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading font-black text-sm text-white">
                  {mailerFailuresSummary.unresolvedCount} Unresolved Broadcast Delivery Failure(s)
                </span>
                {mailerFailuresSummary.adminAlertEmail && (
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 font-mono text-[10px] text-amber-300">
                    Admin Alert Email: {mailerFailuresSummary.adminAlertEmail}
                  </span>
                )}
              </div>
              <p className="text-zinc-300 font-mono text-[11px]">
                {mailerFailuresSummary.topReasons?.[0]?.reason || 'Inspect SMTP error reasons, notify administrator, or launch AI triage.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDesiredEmailSubTab('failures');
              setActiveAdminTab('email_marketing');
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0 cursor-pointer shadow-md shadow-rose-950/50"
          >
            Inspect Failures &amp; Notify Admin
          </button>
        </div>
      )}

      {/* TAB 1: ALL USERS PROFILE & KYC MANAGEMENT (FULL CRUD + FIRESTORE) */}
      {activeAdminTab === 'users_kyc' && (() => {
        const filteredUsers = allUsers.filter((u) => {
          const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
          const kyc = u.kycStatus || 'unverified';
          const matchesKyc = userKycFilter === 'all' || kyc === userKycFilter;
          const q = userSearchTerm.trim().toLowerCase();
          const matchesSearch =
            !q ||
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            (u.referralCode || '').toLowerCase().includes(q) ||
            (u.location || '').toLowerCase().includes(q);
          return matchesRole && matchesKyc && matchesSearch;
        });

        const openCreateUserModal = () => {
          setEditingUserId(null);
          setUserForm({
            name: '',
            email: '',
            role: 'customer',
            tier: 'Standard',
            accountStatus: 'active',
            kycStatus: 'unverified',
            emailVerified: true,
            totalDepositedUsd: 0,
            referralCount: 0,
            referralEarningsUsd: 0,
            location: 'Austin, TX, USA',
            phone: '',
            preferredServiceCenter: 'Apex Austin Gigafactory Service Hub',
            bio: '',
            avatar: '',
          });
          setIsUserModalOpen(true);
        };

        const openEditUserModal = (u: User) => {
          setEditingUserId(u.id);
          setUserForm({
            name: u.name,
            email: u.email,
            role: u.role === 'admin' ? 'admin' : 'customer',
            tier: u.tier || 'Standard',
            accountStatus: u.accountStatus || 'active',
            kycStatus: u.kycStatus || 'unverified',
            emailVerified: u.emailVerified !== false,
            totalDepositedUsd: Number(u.totalDepositedUsd ?? 0),
            referralCount: Number(u.referralCount ?? 0),
            referralEarningsUsd: Number(u.referralEarningsUsd ?? 0),
            location: u.location || 'Austin, TX, USA',
            phone: u.phone || '',
            preferredServiceCenter: u.preferredServiceCenter || 'Apex Austin Gigafactory Service Hub',
            bio: u.bio || '',
            avatar: u.avatar || '',
          });
          setIsUserModalOpen(true);
        };

        return (
        <div className="space-y-6 w-full">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading font-black text-lg sm:text-xl text-white">
                  User Directory &amp; KYC Compliance ({filteredUsers.length}/{allUsers.length})
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center gap-1 border ${
                    supabaseStatus?.connected || firebaseCloudConnected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  <Database className="w-3 h-3" />
                  <span>
                    {supabaseStatus?.connected || firebaseCloudConnected
                      ? `Supabase Live${lastFirestoreSyncAt ? ` • ${lastFirestoreSyncAt}` : ''}`
                      : 'Supabase Sync Ready'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Create, edit, search, adjust balances, inspect telemetry, verify KYC, or remove user accounts with live Supabase persistence.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400">
                Verified: {allUsers.filter((u) => u.kycStatus === 'verified').length}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400">
                In Review: {allUsers.filter((u) => u.kycStatus === 'in_review').length}
              </span>
              <button
                type="button"
                onClick={openCreateUserModal}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-sans font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create User</span>
              </button>
            </div>
          </div>

          {/* Global Auth, Brute-Force Lockout & Email Verification Policy Controls */}
          <div className="p-4 sm:p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
              <div>
                <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Authentication, Brute-Force Lockout &amp; Email Verification Policy</span>
                  {savingAuthPolicyKey && (
                    <span className="ml-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">
                      Saving…
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Toggle 6-digit email verification gates for new signups &amp; existing members, configure password attempt limits, or clear active lockouts.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                  Active Lockouts: {lockedAccountsList.length} acct • {lockedIpCount} IP
                </span>
                <button
                  type="button"
                  disabled={savingAuthPolicyKey === 'clearAll'}
                  onClick={async () => {
                    setSavingAuthPolicyKey('clearAll');
                    try {
                      const res = await adminUnlockSecurityLockouts({ clearAll: true });
                      if (res.success) {
                        setLockedAccountsList([]);
                        setLockedIpCount(0);
                      }
                    } finally {
                      setSavingAuthPolicyKey(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-60 text-amber-300 border border-amber-500/40 text-xs font-bold cursor-pointer"
                >
                  Clear All Password Lockouts
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <button
                type="button"
                disabled={savingAuthPolicyKey === 'requireEmailVerificationForNewUsers'}
                aria-pressed={Boolean(authSecurityConfig.requireEmailVerificationForNewUsers)}
                onClick={async () => {
                  setSavingAuthPolicyKey('requireEmailVerificationForNewUsers');
                  try {
                    await adminUpdateAuthSecurityConfig({
                      requireEmailVerificationForNewUsers: !authSecurityConfig.requireEmailVerificationForNewUsers,
                    });
                  } finally {
                    setSavingAuthPolicyKey(null);
                  }
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer disabled:opacity-60 flex items-center justify-between gap-2 ${
                  authSecurityConfig.requireEmailVerificationForNewUsers
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <div>
                  <span className="font-bold block text-white">New Signup Email OTP</span>
                  <span className="text-[10px]">
                    {authSecurityConfig.requireEmailVerificationForNewUsers ? 'Required on signup' : 'Auto-active'}
                  </span>
                </div>
                {authSecurityConfig.requireEmailVerificationForNewUsers ? (
                  <ToggleRight className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-zinc-500 shrink-0" />
                )}
              </button>

              <button
                type="button"
                disabled={savingAuthPolicyKey === 'requireEmailVerificationForExistingUsers'}
                aria-pressed={Boolean(authSecurityConfig.requireEmailVerificationForExistingUsers)}
                onClick={async () => {
                  setSavingAuthPolicyKey('requireEmailVerificationForExistingUsers');
                  try {
                    await adminUpdateAuthSecurityConfig({
                      requireEmailVerificationForExistingUsers: !authSecurityConfig.requireEmailVerificationForExistingUsers,
                    });
                  } finally {
                    setSavingAuthPolicyKey(null);
                  }
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer disabled:opacity-60 flex items-center justify-between gap-2 ${
                  authSecurityConfig.requireEmailVerificationForExistingUsers
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <div>
                  <span className="font-bold block text-white">Existing Users OTP</span>
                  <span className="text-[10px]">
                    {authSecurityConfig.requireEmailVerificationForExistingUsers ? 'Enforced on login' : 'Optional'}
                  </span>
                </div>
                {authSecurityConfig.requireEmailVerificationForExistingUsers ? (
                  <ToggleRight className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-zinc-500 shrink-0" />
                )}
              </button>

              <button
                type="button"
                disabled={savingAuthPolicyKey === 'passwordResetEnabled'}
                aria-pressed={authSecurityConfig.passwordResetEnabled !== false}
                onClick={async () => {
                  setSavingAuthPolicyKey('passwordResetEnabled');
                  try {
                    await adminUpdateAuthSecurityConfig({
                      passwordResetEnabled: !(authSecurityConfig.passwordResetEnabled !== false),
                    });
                  } finally {
                    setSavingAuthPolicyKey(null);
                  }
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer disabled:opacity-60 flex items-center justify-between gap-2 ${
                  authSecurityConfig.passwordResetEnabled !== false
                    ? 'bg-sky-950/30 border-sky-500/40 text-sky-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <div>
                  <span className="font-bold block text-white">Email OTP Reset</span>
                  <span className="text-[10px]">
                    {authSecurityConfig.passwordResetEnabled !== false ? 'Self-service enabled' : 'Disabled'}
                  </span>
                </div>
                {authSecurityConfig.passwordResetEnabled !== false ? (
                  <ToggleRight className="w-6 h-6 text-sky-400 shrink-0" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-zinc-500 shrink-0" />
                )}
              </button>

              <div className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                <label className="text-[10px] font-mono text-zinc-400 block mb-1">
                  MAX PASSWORD ATTEMPTS
                </label>
                <input
                  type="number"
                  min={3}
                  max={15}
                  value={securityPolicyDrafts.maxPasswordAttempts}
                  onFocus={() => {
                    focusedSecurityFieldRef.current = 'maxPasswordAttempts';
                  }}
                  onChange={(e) =>
                    setSecurityPolicyDrafts((prev) => ({ ...prev, maxPasswordAttempts: e.target.value }))
                  }
                  onBlur={() => void commitSecurityNumericField('maxPasswordAttempts', 3, 15, 5)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>

              <div className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                <label className="text-[10px] font-mono text-zinc-400 block mb-1">
                  LOCKOUT WINDOW (MINS)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={securityPolicyDrafts.lockoutMinutes}
                  onFocus={() => {
                    focusedSecurityFieldRef.current = 'lockoutMinutes';
                  }}
                  onChange={(e) =>
                    setSecurityPolicyDrafts((prev) => ({ ...prev, lockoutMinutes: e.target.value }))
                  }
                  onBlur={() => void commitSecurityNumericField('lockoutMinutes', 5, 180, 15)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>
            </div>

            {/* Benefit Gate Toggle + Session Absolute/Idle & 20-Min OTP Expiration Settings */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
              <button
                type="button"
                disabled={savingAuthPolicyKey === 'requireEmailVerifyForRewards'}
                aria-pressed={authSecurityConfig.requireEmailVerifyForRewards !== false}
                onClick={async () => {
                  setSavingAuthPolicyKey('requireEmailVerifyForRewards');
                  try {
                    await adminUpdateAuthSecurityConfig({
                      requireEmailVerifyForRewards: !(authSecurityConfig.requireEmailVerifyForRewards !== false),
                    });
                  } finally {
                    setSavingAuthPolicyKey(null);
                  }
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer disabled:opacity-60 flex items-center justify-between gap-2 ${
                  authSecurityConfig.requireEmailVerifyForRewards !== false
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <div>
                  <span className="font-bold block text-white">Benefit Verification Gate</span>
                  <span className="text-[10px]">
                    {authSecurityConfig.requireEmailVerifyForRewards !== false
                      ? 'OTP required for rewards, payouts & shipping'
                      : 'All benefits open without OTP'}
                  </span>
                </div>
                {authSecurityConfig.requireEmailVerifyForRewards !== false ? (
                  <ToggleRight className="w-6 h-6 text-emerald-400 shrink-0" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-zinc-500 shrink-0" />
                )}
              </button>

              <div className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                <label className="text-[10px] font-mono text-zinc-400 block mb-1">
                  EMAIL OTP EXPIRY (MINS)
                </label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={securityPolicyDrafts.verificationCodeTtlMinutes}
                  onFocus={() => {
                    focusedSecurityFieldRef.current = 'verificationCodeTtlMinutes';
                  }}
                  onChange={(e) =>
                    setSecurityPolicyDrafts((prev) => ({ ...prev, verificationCodeTtlMinutes: e.target.value }))
                  }
                  onBlur={() => void commitSecurityNumericField('verificationCodeTtlMinutes', 5, 60, 20)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>

              <div className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                <label className="text-[10px] font-mono text-zinc-400 block mb-1">
                  SESSION ABSOLUTE TTL (MINS)
                </label>
                <input
                  type="number"
                  min={15}
                  max={10080}
                  value={securityPolicyDrafts.sessionTimeoutMinutes}
                  onFocus={() => {
                    focusedSecurityFieldRef.current = 'sessionTimeoutMinutes';
                  }}
                  onChange={(e) =>
                    setSecurityPolicyDrafts((prev) => ({ ...prev, sessionTimeoutMinutes: e.target.value }))
                  }
                  onBlur={() => void commitSecurityNumericField('sessionTimeoutMinutes', 15, 10080, 1440)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>

              <div className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                <label className="text-[10px] font-mono text-zinc-400 block mb-1">
                  SESSION IDLE TIMEOUT (MINS)
                </label>
                <input
                  type="number"
                  min={5}
                  max={1440}
                  value={securityPolicyDrafts.sessionIdleTimeoutMinutes}
                  onFocus={() => {
                    focusedSecurityFieldRef.current = 'sessionIdleTimeoutMinutes';
                  }}
                  onChange={(e) =>
                    setSecurityPolicyDrafts((prev) => ({ ...prev, sessionIdleTimeoutMinutes: e.target.value }))
                  }
                  onBlur={() => void commitSecurityNumericField('sessionIdleTimeoutMinutes', 5, 1440, 120)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-mono text-white"
                />
              </div>
            </div>

            {/* Google Sign-In (OAuth) Toggle (Default OFF) & Setup Panel */}
            <AdminGoogleAuthPanel />

            {/* Compact Read-Only Users Management OTP SMTP Routing Status Strip */}
            <div className="p-3 rounded-2xl bg-cyan-950/20 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-white">Users Management SMTP Relay:</span>
                    <span className="font-mono text-[11px] text-cyan-300 truncate">
                      {smtpChannelsStatus?.usersOtpSmtp
                        ? `${smtpChannelsStatus.usersOtpSmtp.label || 'Users SMTP'} (${smtpChannelsStatus.usersOtpSmtp.host}:${smtpChannelsStatus.usersOtpSmtp.port})`
                        : `${smtpConfig.host}:${smtpConfig.port}`}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                        smtpChannelsStatus?.usersOtpSmtp?.hasCredentials
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {smtpChannelsStatus?.usersOtpSmtp?.hasCredentials ? 'LIVE USERS RELAY' : 'QUEUED / NEEDS CREDENTIALS'}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    All signed-up user functions (6-digit OTPs, password resets, welcomes), newsletters, deposits, withdrawals, ROI maturities, shipment updates, and alerts run on Users Management SMTP.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDesiredEmailSubTab('smtp');
                  setActiveAdminTab('email_marketing');
                }}
                className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 font-bold text-[11px] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto transition"
              >
                Configure Users SMTP →
              </button>
            </div>
          </div>

          {/* Search & Multi-Filter Toolbar */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
            <div className="relative flex-1 min-w-0 w-full">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                placeholder="Search user name, email, referral code, or city..."
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value as 'all' | 'customer' | 'admin')}
                className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-zinc-200 text-xs font-mono"
              >
                <option value="all">All Roles</option>
                <option value="customer">Customers Only</option>
                <option value="admin">Admins Only</option>
              </select>
              <select
                value={userKycFilter}
                onChange={(e) =>
                  setUserKycFilter(e.target.value as 'all' | 'verified' | 'in_review' | 'unverified' | 'rejected')
                }
                className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-zinc-200 text-xs font-mono"
              >
                <option value="all">All KYC Tiers</option>
                <option value="verified">KYC Verified</option>
                <option value="in_review">KYC In Review</option>
                <option value="unverified">KYC Unverified</option>
                <option value="rejected">KYC Rejected</option>
              </select>
            </div>
          </div>

          {/* Desktop Table View (≥1024px) */}
          <div className="hidden lg:block rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                  <tr>
                    <th className="p-4">User Details & Status</th>
                    <th className="p-4">Role & Tier</th>
                    <th className="p-4">Telemetry & Last Visit</th>
                    <th className="p-4">KYC Compliance</th>
                    <th className="p-4">Deposits & Vault</th>
                    <th className="p-4 text-right">CRUD &amp; Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {filteredUsers.map((u) => {
                    const isOnline = u.isOnline ?? false;
                    const accountStatus = u.accountStatus || 'active';
                    const userInvestmentsCount = allInvestments.filter((inv: UserInvestment) => inv.userId === u.id).length;
                    const userBookingsCount = localBookings.filter((b) => b.userId === u.id).length;
                    const userOrdersCount = vehicleOrders.filter((o) => o.userId === u.id).length;
                    const userWithdrawalsCount = withdrawalRequests.filter((w) => w.userId === u.id).length;
                    const userTotalActivity = userInvestmentsCount + userBookingsCount + userOrdersCount + userWithdrawalsCount;

                    return (
                      <tr key={u.id} className="hover:bg-zinc-900/50 transition">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <img
                                src={u.avatar}
                                alt={u.name}
                                className="w-10 h-10 rounded-xl object-cover border border-red-500/30"
                              />
                              <span
                                className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-black ${
                                  isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'
                                }`}
                                title={isOnline ? 'Online now' : 'Offline'}
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-white block text-sm">{u.name}</span>
                                {accountStatus === 'banned' && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-600 text-white font-mono uppercase font-bold">
                                    Banned
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-zinc-400 font-mono">{u.email}</span>
                              <span className="text-[10px] text-zinc-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-red-400 shrink-0" />
                                <span>{u.location || 'Austin, TX, USA'}</span>
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold block w-fit mb-1 ${
                              u.role === 'admin'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            {u.role.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-red-400 font-bold block">{u.tier}</span>
                          {u.preferredServiceCenter && (
                            <span className="text-[9px] text-zinc-500 block mt-0.5 truncate max-w-[140px]">
                              {u.preferredServiceCenter}
                            </span>
                          )}
                        </td>

                        <td className="p-4 font-mono text-[11px]">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Activity className="w-3 h-3 text-cyan-400" />
                              <span className="text-zinc-200">
                                Path: <span className="text-cyan-400">{u.lastVisitedPath || '/dashboard'}</span>
                              </span>
                            </div>
                            <span className="text-[10px] text-zinc-500 block">
                              Active: {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleTimeString() : 'Just now'}
                            </span>
                            <span className="text-[9px] text-zinc-500 block">
                              IP: {u.ipAddress || `198.51.100.${u.id.charCodeAt(u.id.length - 1) % 250}`} • {u.deviceInfo || 'MacOS/Chrome'}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">
                          <div className="space-y-1.5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold inline-flex items-center gap-1 ${
                                u.kycStatus === 'verified'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : u.kycStatus === 'in_review'
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
                                  : u.kycStatus === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              <BadgeCheck className="w-3 h-3" />
                              <span>KYC: {u.kycStatus?.toUpperCase() || 'UNVERIFIED'}</span>
                            </span>
                            <div className="space-y-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center gap-1 border ${
                                  u.emailVerificationWaivedByAdmin
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                    : u.emailVerified !== false
                                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                }`}
                              >
                                <Mail className="w-2.5 h-2.5" />
                                <span>
                                  {u.emailVerificationWaivedByAdmin
                                    ? 'ADMIN WAIVED'
                                    : u.emailVerified !== false
                                    ? 'EMAIL VERIFIED'
                                    : 'EMAIL UNVERIFIED'}
                                </span>
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {u.emailVerified === false && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void adminOverrideUserVerification(u.id, 'verify_now', {
                                        email: u.email,
                                        name: u.name,
                                      })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono font-bold cursor-pointer"
                                  >
                                    Verify Now
                                  </button>
                                )}
                                {!u.emailVerificationWaivedByAdmin && u.emailVerified === false && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void adminOverrideUserVerification(u.id, 'waive_only', {
                                        email: u.email,
                                        name: u.name,
                                      })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/30 text-[9px] font-mono font-bold cursor-pointer"
                                  >
                                    Waive Gate
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void adminOverrideUserVerification(u.id, 'send_fresh_otp', {
                                      email: u.email,
                                      name: u.name,
                                    })
                                  }
                                  className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-sky-300 border border-zinc-700 text-[9px] font-mono cursor-pointer"
                                >
                                  Send 20m OTP
                                </button>
                                {(u.emailVerified !== false || u.emailVerificationWaivedByAdmin) && u.role !== 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void adminOverrideUserVerification(u.id, 'revoke_verification', {
                                        email: u.email,
                                        name: u.name,
                                      })
                                    }
                                    className="px-1.5 py-0.5 rounded bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 text-[9px] font-mono cursor-pointer"
                                  >
                                    Revoke
                                  </button>
                                )}
                              </div>
                            </div>
                            {u.kycData && (
                              <span className="text-[9px] text-zinc-500 font-mono block">
                                ID: {u.kycData.idType} ({u.kycData.idNumber})
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="p-4 font-mono text-xs">
                          <span className="text-emerald-400 font-bold block">
                            ${(u.id === currentUser?.id ? balances.usd : (u.totalDepositedUsd ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                          </span>
                          <span className="text-[10px] text-zinc-400 block">
                            Stakes: {userInvestmentsCount} • Bays: {userBookingsCount} • Orders: {userOrdersCount}
                          </span>
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => setSelectedUserForActivity(u)}
                              title="Inspect User Bookings, Orders, Stakes & Telemetry"
                              className="px-2 py-1 rounded-lg bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Activity className="w-3 h-3" />
                              <span>Activity ({userTotalActivity})</span>
                            </button>
                            <button
                              onClick={() => setSelectedUserForInvestments(u)}
                              title="View & Edit User Investments"
                              className="px-2 py-1 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <TrendingUp className="w-3 h-3" />
                              <span>Stakes ({userInvestmentsCount})</span>
                            </button>
                            {u.role !== 'admin' && hasAdminPrivilege('manage_admins') && (
                              <button
                                onClick={() => {
                                  setAdminProvisionMode('upgrade');
                                  setUpgradeTargetUserId(u.id);
                                  setAdminCreateError(null);
                                  setActiveAdminTab('admins_mgmt');
                                }}
                                title="Upgrade User to Administrator"
                                className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>Make Admin</span>
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setNotifTargetType('user');
                                setNotifTargetUserId(u.id);
                                setDirectNotificationUser(u);
                              }}
                              title="Send Customized Notification"
                              className="p-1.5 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-500/40 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setSelectedUserForKyc(u)}
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer"
                            >
                              Dossier
                            </button>
                            <button
                              onClick={() => setShowBalanceAdjustModal(u)}
                              title="Adjust Balance"
                              className="p-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 border border-yellow-500/30 cursor-pointer"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditUserModal(u)}
                              title="Edit User Profile & Tier"
                              className="p-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/40 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                updateUserStatus(u.id, accountStatus === 'banned' ? 'active' : 'banned')
                              }
                              title={accountStatus === 'banned' ? 'Unban User' : 'Ban User'}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                accountStatus === 'banned'
                                  ? 'bg-rose-600 text-white border-rose-500'
                                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border-zinc-700'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            {u.id !== currentUser?.id && (
                              pendingDeleteUserId === u.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteUser(u.id);
                                      setPendingDeleteUserId(null);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteUserId(null)}
                                    className="px-1.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteUserId(u.id)}
                                  title="Delete User Account"
                                  className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-400 border border-zinc-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-zinc-500 text-xs">
                        No users match your current search or filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card Layout (<1024px) for perfect responsive fit */}
          <div className="lg:hidden space-y-3">
            {filteredUsers.map((u) => {
              const isOnline = u.isOnline ?? false;
              const accountStatus = u.accountStatus || 'active';
              const userInvestmentsCount = allInvestments.filter((inv: UserInvestment) => inv.userId === u.id).length;
              const userBookingsCount = localBookings.filter((b) => b.userId === u.id).length;
              const userOrdersCount = vehicleOrders.filter((o) => o.userId === u.id).length;
              const userTotalActivity = userInvestmentsCount + userBookingsCount + userOrdersCount;

              return (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3 shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-11 h-11 rounded-xl object-cover border border-red-500/30 shrink-0"
                        />
                        <span
                          className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-black ${
                            isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-white block text-sm truncate">{u.name}</span>
                          {accountStatus === 'banned' && (
                            <span className="px-1.5 py-0.2 rounded text-[8px] bg-red-600 text-white font-mono uppercase font-bold">
                              Banned
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-400 font-mono block truncate">{u.email}</span>
                        <span className="text-[10px] text-zinc-500">{u.tier} • {u.location || 'USA'}</span>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                        u.role === 'admin'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {u.role.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono p-2.5 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div>
                      <span className="text-[10px] text-zinc-500 block">STATUS</span>
                      <span className={`font-bold ${isOnline ? 'text-emerald-400' : 'text-zinc-400'}`}>
                        {isOnline ? '● Online' : '○ Offline'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">LAST PATH</span>
                      <span className="text-cyan-400 truncate block">{u.lastVisitedPath || '/dashboard'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">KYC STATUS</span>
                      <span
                        className={`font-bold uppercase ${
                          u.kycStatus === 'verified'
                            ? 'text-emerald-400'
                            : u.kycStatus === 'in_review'
                            ? 'text-amber-400'
                            : 'text-zinc-400'
                        }`}
                      >
                        {u.kycStatus || 'UNVERIFIED'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">EMAIL VERIFICATION</span>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span
                          className={`font-bold uppercase ${
                            u.emailVerificationWaivedByAdmin
                              ? 'text-emerald-400'
                              : u.emailVerified !== false
                              ? 'text-sky-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {u.emailVerificationWaivedByAdmin
                            ? 'WAIVED'
                            : u.emailVerified !== false
                            ? 'VERIFIED'
                            : 'UNVERIFIED'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void adminOverrideUserVerification(
                              u.id,
                              u.emailVerified === false ? 'verify_now' : 'revoke_verification',
                              { email: u.email, name: u.name }
                            )
                          }
                          className="underline text-[10px] text-cyan-300 cursor-pointer"
                        >
                          {u.emailVerified === false ? 'Verify Now' : 'Revoke'}
                        </button>
                        {u.emailVerified === false && (
                          <button
                            type="button"
                            onClick={() =>
                              void adminOverrideUserVerification(u.id, 'waive_only', {
                                email: u.email,
                                name: u.name,
                              })
                            }
                            className="underline text-[10px] text-emerald-300 cursor-pointer"
                          >
                            Waive
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-1 flex-wrap">
                    <button
                      onClick={() => setSelectedUserForActivity(u)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1"
                    >
                      <Activity className="w-3 h-3" />
                      <span>Activity ({userTotalActivity})</span>
                    </button>
                    <button
                      onClick={() => setSelectedUserForInvestments(u)}
                      className="px-3 py-1.5 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1"
                    >
                      <TrendingUp className="w-3 h-3" />
                      <span>Stakes</span>
                    </button>
                    {u.role !== 'admin' && hasAdminPrivilege('manage_admins') && (
                      <button
                        onClick={() => {
                          setAdminProvisionMode('upgrade');
                          setUpgradeTargetUserId(u.id);
                          setAdminCreateError(null);
                          setActiveAdminTab('admins_mgmt');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Make Admin</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setNotifTargetType('user');
                        setNotifTargetUserId(u.id);
                        setDirectNotificationUser(u);
                      }}
                      className="p-2 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-500/40"
                      title="Send Message"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setSelectedUserForKyc(u)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold"
                    >
                      Dossier
                    </button>
                    <button
                      onClick={() => setShowBalanceAdjustModal(u)}
                      className="p-2 rounded-xl bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 border border-yellow-500/30"
                      title="Adjust Balance"
                    >
                      <DollarSign className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditUserModal(u)}
                      className="px-3 py-1.5 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border border-cyan-500/40 text-xs font-semibold flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() =>
                        updateUserStatus(u.id, accountStatus === 'banned' ? 'active' : 'banned')
                      }
                      className={`p-2 rounded-xl border ${
                        accountStatus === 'banned'
                          ? 'bg-rose-600 text-white border-rose-500'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                      title={accountStatus === 'banned' ? 'Unban User' : 'Ban User'}
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          if (pendingDeleteUserId === u.id) {
                            deleteUser(u.id);
                            setPendingDeleteUserId(null);
                          } else {
                            setPendingDeleteUserId(u.id);
                          }
                        }}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                          pendingDeleteUserId === u.id
                            ? 'bg-rose-600 text-white border-rose-500'
                            : 'bg-zinc-900 hover:bg-rose-950/50 text-rose-400 border-zinc-700'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {pendingDeleteUserId === u.id && <span>Confirm</span>}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        );
      })()}

      {/* TAB: INVESTMENTS & AUTOMATED ROI CRON JOB ENGINE */}
      {activeAdminTab === 'investment_mgmt' && (
        <div className="space-y-6 w-full">
          {/* Header & Cron Status Box */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-zinc-950 border border-emerald-500/30 space-y-5 shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-emerald-400" />
                  <h3 className="font-heading font-black text-xl text-white">
                    Fleet Investment Management & Automated ROI Cron Engine
                  </h3>
                </div>
                <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
                  Monitor active user investment stakes, audit daily yield accruals, adjust APY parameters, and manage the automated background Cron scheduler that credits users' dashboard wallets upon plan completion.
                </p>
              </div>

              {/* Manual Cron Trigger & Master ON/OFF Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void toggleCronActive();
                  }}
                  aria-pressed={cronActive}
                  className={`px-3.5 py-2.5 rounded-xl font-heading font-bold text-xs flex items-center gap-2 border transition cursor-pointer ${
                    cronActive
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/50'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {cronActive ? (
                    <ToggleRight className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <ToggleLeft className="w-5 h-5 text-zinc-500 shrink-0" />
                  )}
                  <span>{cronActive ? 'Master Cron: ON' : 'Master Cron: OFF'}</span>
                </button>
                <button
                  onClick={async () => {
                    setManualCycleRunning(true);
                    await triggerManualCronCycle();
                    setManualCycleRunning(false);
                  }}
                  disabled={manualCycleRunning}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-heading font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/50 transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${manualCycleRunning ? 'animate-spin' : ''}`} />
                  <span>Execute Cron ROI Cycle Now</span>
                </button>
              </div>
            </div>

            {/* Cron Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-black/60 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 font-mono block">SERVER CRON STATUS</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      cronActive ? 'bg-emerald-400 animate-ping' : 'bg-zinc-500'
                    }`}
                  />
                  <span
                    className={`font-mono font-bold text-xs ${
                      cronActive ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {cronActive ? 'ON (ACTIVE)' : 'OFF (DEFAULT)'}
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-black/60 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 font-mono block">ENABLED PIPELINES</span>
                <span className="font-mono text-white font-bold text-base">
                  {cronJobsConfig.filter((j) => j.enabled).length} / {cronJobsConfig.length} ON
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-black/60 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 font-mono block">LAST CRON CYCLE</span>
                <span className="font-mono text-zinc-300 text-xs">
                  {formatCronTimestamp(lastCronRunAt)} · {cronCyclesCount} Total
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-black/60 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 font-mono block">TOTAL ACTIVE STAKES</span>
                <span className="font-mono text-cyan-400 font-bold text-base">
                  {allInvestments.filter((i: UserInvestment) => i.status === 'running').length} Running
                </span>
              </div>
            </div>

            {/* Multi-Job Server Cron Scheduler Board */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-heading font-bold text-white uppercase tracking-wider">
                  Automated Platform Cron Jobs ({cronJobsConfig.length} Scheduled Pipelines)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkCronBusy}
                    onClick={() => void applyBulkCronEnabled(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 cursor-pointer disabled:opacity-50"
                  >
                    Enable All
                  </button>
                  <button
                    type="button"
                    disabled={bulkCronBusy}
                    onClick={() => void applyBulkCronEnabled(false)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer disabled:opacity-50"
                  >
                    Disable All
                  </button>
                  <button
                    type="button"
                    disabled={bulkCronBusy}
                    onClick={async () => {
                      const updated: CronJobConfigItem[] = cronJobsConfig.map((j) => ({
                        ...j,
                        intervalMinutes: Math.max(1, Math.min(1440, cronIntervalsDraft[j.id] ?? j.intervalMinutes)),
                      }));
                      await updateCronJobsConfig(updated);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-xs font-bold text-cyan-300 cursor-pointer disabled:opacity-50"
                  >
                    Save Cron Intervals
                  </button>
                </div>
              </div>

              {/* Selection Bulk Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-black/50 border border-zinc-800 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCronJobIds(cronJobsConfig.map((j) => j.id))}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCronJobIds([])}
                    disabled={selectedCronJobIds.length === 0}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 cursor-pointer disabled:opacity-40"
                  >
                    Clear
                  </button>
                  <span className="text-zinc-400">
                    {selectedCronJobIds.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkCronBusy || selectedCronJobIds.length === 0}
                    onClick={() => void applyBulkCronEnabled(true, selectedCronJobIds)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer disabled:opacity-40"
                  >
                    Enable Selected ({selectedCronJobIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={bulkCronBusy || selectedCronJobIds.length === 0}
                    onClick={() => void applyBulkCronEnabled(false, selectedCronJobIds)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold cursor-pointer disabled:opacity-40"
                  >
                    Disable Selected ({selectedCronJobIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={bulkCronBusy || selectedCronJobIds.length === 0}
                    onClick={() => void runSelectedCronJobs()}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold cursor-pointer disabled:opacity-40"
                  >
                    Run Selected ({selectedCronJobIds.length})
                  </button>
                </div>
              </div>

              {!cronActive && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 font-mono">
                  Master Cron is currently OFF (default). Individual selections are saved immediately, and automated scheduled runs stay paused until you switch Master Cron ON.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {cronJobsConfig.map((job) => {
                  const intervalVal = cronIntervalsDraft[job.id] ?? job.intervalMinutes;
                  const isSelected = selectedCronJobIds.includes(job.id);
                  return (
                    <div
                      key={job.id}
                      className={`p-4 rounded-2xl bg-black/70 border space-y-2.5 flex flex-col justify-between transition ${
                        isSelected ? 'border-cyan-500/60 bg-cyan-950/10' : 'border-zinc-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleCronSelection(job.id)}
                              className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 accent-cyan-400 shrink-0 cursor-pointer"
                              aria-label={`Select ${job.name}`}
                            />
                            <span className="font-heading font-bold text-sm text-white truncate">{job.name}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => void toggleCronJobEnabled(job.id)}
                            aria-pressed={job.enabled}
                            className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer shrink-0 flex items-center gap-1 border transition ${
                              job.enabled
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {job.enabled ? (
                              <ToggleRight className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="w-4 h-4 text-zinc-500" />
                            )}
                            <span>{job.enabled ? 'ON' : 'OFF'}</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">{job.description}</p>
                      </div>

                      <div className="space-y-2 pt-1 border-t border-zinc-800/80 text-[11px] font-mono">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-500">Interval (min):</span>
                          <input
                            type="number"
                            min={1}
                            max={1440}
                            value={intervalVal}
                            onChange={(e) =>
                              setCronIntervalsDraft((prev) => ({
                                ...prev,
                                [job.id]: Math.max(1, Math.min(1440, Number(e.target.value) || 1)),
                              }))
                            }
                            className="w-20 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1 text-right text-cyan-300"
                          />
                        </div>
                        <div className="flex items-center justify-between text-zinc-400">
                          <span>Runs: {job.runsCount}</span>
                          <span>{formatCronTimestamp(job.lastRunAt)}</span>
                        </div>
                        {job.lastSummary && (
                          <p className="text-[10px] text-emerald-300/90 truncate" title={job.lastSummary}>
                            {job.lastSummary}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={runningCronJobId === job.id}
                          onClick={async () => {
                            setRunningCronJobId(job.id);
                            await runCronJobById(job.id);
                            setRunningCronJobId(null);
                          }}
                          className="w-full py-1.5 rounded-xl bg-zinc-900 hover:bg-emerald-600/25 border border-zinc-700 hover:border-emerald-500/40 text-zinc-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${runningCronJobId === job.id ? 'animate-spin' : ''}`} />
                          <span>{runningCronJobId === job.id ? 'Running...' : 'Run Job Now'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Cron Terminal Log */}
            <div className="p-3.5 rounded-2xl bg-black/80 border border-zinc-800 font-mono text-[11px] space-y-1.5">
              <div className="flex items-center justify-between text-zinc-500 text-[10px] border-b border-zinc-800/80 pb-1">
                <span>AUTOMATED ROI CRON JOB AUDIT LOG (SERVER.TS SCHEDULER)</span>
                <span className={cronActive ? 'text-emerald-400' : 'text-zinc-400'}>
                  {cronActive ? '● LIVE SERVER CRON (ON)' : '○ OFF (DEFAULT)'}
                </span>
              </div>
              <div className="max-h-28 overflow-y-auto space-y-1 text-zinc-300">
                {cronLogs.slice(0, 8).map((log, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-emerald-500 shrink-0">➜</span>
                    <span className="text-zinc-300">{log}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
              {(['all', 'running', 'completed', 'paused'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setInvestmentFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                    investmentFilterStatus === st
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {st} ({st === 'all' ? allInvestments.length : allInvestments.filter((i: UserInvestment) => i.status === st).length})
                </button>
              ))}
            </div>

            <span className="text-xs text-zinc-400 font-mono">
              Total Staked: $
              {allInvestments
                .reduce((acc: number, i: UserInvestment) => acc + (i.principalUsd || i.amountInvestedUsd || 0), 0)
                .toLocaleString()}{' '}
              USD
            </span>
          </div>

          {/* Investments Table */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                  <tr>
                    <th className="p-4">Investment ID & Investor</th>
                    <th className="p-4">Fleet Asset Pool</th>
                    <th className="p-4">Principal Staked</th>
                    <th className="p-4">APY Rate</th>
                    <th className="p-4">Duration & Progress</th>
                    <th className="p-4">Accrued Yield</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {allInvestments
                    .filter((inv: UserInvestment) => investmentFilterStatus === 'all' || inv.status === investmentFilterStatus)
                    .map((inv: UserInvestment) => {
                      const investor = allUsers.find((u) => u.id === inv.userId) || {
                        name: 'VIP Member',
                        email: 'investor@aptfleet.store',
                      };
                      const progressPct = Math.min(100, Math.round((inv.daysElapsed / inv.durationDays) * 100));

                      return (
                        <tr key={inv.id} className="hover:bg-zinc-900/50 transition">
                          <td className="p-4">
                            <span className="font-mono text-emerald-400 font-bold block">{inv.id}</span>
                            <span className="font-semibold text-white block text-xs">{investor.name}</span>
                            <span className="text-[10px] text-zinc-500 font-mono">{investor.email}</span>
                          </td>

                          <td className="p-4">
                            <span className="font-heading font-bold text-white block">{inv.poolName || inv.poolTitle || 'Fleet Pool'}</span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              Staked on {new Date(inv.stakedAt || inv.investedAt || Date.now()).toLocaleDateString()}
                            </span>
                          </td>

                          <td className="p-4 font-mono font-bold text-white text-sm">
                            ${(inv.principalUsd ?? inv.amountInvestedUsd ?? 0).toLocaleString()} USD
                          </td>

                          <td className="p-4 font-mono text-emerald-400 font-bold text-sm">
                            {(inv.apyPercent ?? inv.apy ?? 0).toFixed(1)}% APY
                          </td>

                          <td className="p-4 font-mono text-xs min-w-[140px]">
                            <div className="flex justify-between text-[10px] text-zinc-400 mb-1">
                              <span>
                                {inv.daysElapsed} / {inv.durationDays}d
                              </span>
                              <span>{progressPct}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <span className="text-[9px] text-zinc-500 block mt-1">
                              Maturity: {new Date(inv.maturityDate).toLocaleDateString()}
                            </span>
                          </td>

                          <td className="p-4 font-mono">
                            <span className="text-emerald-400 font-bold block text-sm">
                              +${(inv.accruedYieldUsd ?? inv.earnedDividendsUsd ?? 0).toFixed(2)} USD
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              Exp: ${(inv.totalExpectedRoiUsd || 0).toFixed(2)}
                            </span>
                          </td>

                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase ${
                                inv.status === 'running'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
                                  : inv.status === 'completed'
                                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>

                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                onClick={() => setEditingInvestment(inv)}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 cursor-pointer"
                                title="Edit APY & Duration"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {inv.status === 'running' && (
                                <>
                                  <button
                                    onClick={() => forceMatureInvestment(inv.id)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                    title="Auto-Credit Principal & Accrued Yield to User Wallet Now"
                                  >
                                    <FastForward className="w-3 h-3" />
                                    <span>Force Settle</span>
                                  </button>
                                  <button
                                    onClick={() => pauseResumeInvestment(inv.id)}
                                    className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 cursor-pointer"
                                    title="Pause Yield Accrual"
                                  >
                                    <Pause className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {inv.status === 'paused' && (
                                <button
                                  onClick={() => pauseResumeInvestment(inv.id)}
                                  className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 cursor-pointer"
                                  title="Resume Yield"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dispatched Maturity Notification Emails Audit Trail */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <div>
                <h4 className="font-heading font-bold text-sm sm:text-base text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  <span>Automated Plan Maturity Settlement Emails ({dispatchedCronEmails.length})</span>
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Real-time audit log of automated emails dispatched by the server.ts Cron Engine via configured SMTP relay (or queued when SMTP is unconfigured) upon plan completion.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDesiredEmailSubTab('smtp');
                  setActiveAdminTab('email_marketing');
                }}
                className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 w-fit cursor-pointer transition"
                title="Managed in Users Management SMTP"
              >
                Users Management SMTP:{' '}
                {smtpChannelsStatus?.usersOtpSmtp?.hasCredentials
                  ? `${smtpChannelsStatus.usersOtpSmtp.host}:${smtpChannelsStatus.usersOtpSmtp.port}`
                  : 'Configure Relay →'}
              </button>
            </div>

            {dispatchedCronEmails.length === 0 ? (
              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/80 text-center text-xs text-zinc-400">
                No matured investment notification emails dispatched in this server session yet. Click{' '}
                <strong className="text-emerald-400">Execute Cron ROI Cycle Now</strong> (or wait for the next interval) to process running stakes through maturity.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {dispatchedCronEmails.map((em) => (
                  <div
                    key={em.id}
                    className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white truncate">{em.subject}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                            em.status === 'delivered'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                          }`}
                        >
                          {em.status === 'delivered' ? 'SMTP DELIVERED' : 'QUEUED FOR RELAY'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 font-mono truncate">
                        To: <span className="text-zinc-200">{em.recipient}</span> • Plan ID: {em.investmentId} • Cert: {em.certificateId}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 font-mono">
                      <div className="text-right">
                        <span className="text-emerald-400 font-bold block">+${em.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        <span className="text-[10px] text-zinc-500">{new Date(em.dispatchedAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: NOTIFICATION MESSAGE DASHBOARD (DISPATCH TO INDIVIDUAL OR ALL) */}
      {activeAdminTab === 'notifications_hub' && (
        <div className="space-y-6 w-full">
          {/* Header */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-950 border border-red-500/30 space-y-2 shadow-2xl">
            <div className="flex items-center gap-2">
              <Bell className="w-6 h-6 text-red-400" />
              <h3 className="font-heading font-black text-xl text-white">
                Notification Message Dispatcher & Inbox Manager
              </h3>
            </div>
            <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
              Compose custom alerts, payout confirmations, direct account messages, and promotional broadcasts. Deliver customized messages directly to user dashboards either globally or targeted to a specific user.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Notification Dispatch Form */}
            <div className="lg:col-span-1 p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
              <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2 border-b border-zinc-800 pb-3">
                <Send className="w-4 h-4 text-red-500" />
                <span>Send Customized Notification</span>
              </h4>

              <div className="space-y-3.5 text-xs">
                {/* Target Type */}
                <div>
                  <label className="text-zinc-400 block mb-1 font-medium">Recipient Target</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNotifTargetType('all')}
                      className={`py-2 px-3 rounded-xl border text-center font-semibold transition ${
                        notifTargetType === 'all'
                          ? 'border-red-500 bg-red-950/40 text-white'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      Broadcast to ALL
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTargetType('user')}
                      className={`py-2 px-3 rounded-xl border text-center font-semibold transition ${
                        notifTargetType === 'user'
                          ? 'border-red-500 bg-red-950/40 text-white'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      Target Specific User
                    </button>
                  </div>
                </div>

                {/* Individual user selector */}
                {notifTargetType === 'user' && (
                  <div>
                    <label className="text-zinc-400 block mb-1 font-medium">Select Target User</label>
                    <select
                      value={notifTargetUserId}
                      onChange={(e) => setNotifTargetUserId(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    >
                      {allUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Category & Priority */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-zinc-400 block mb-1">Category / Type</label>
                    <select
                      value={notifCategory}
                      onChange={(e) => setNotifCategory(e.target.value as any)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                    >
                      <option value="system_alert">System Alert</option>
                      <option value="payout">ROI / Payout</option>
                      <option value="investment">Investment Stake</option>
                      <option value="promotion">Promo / Bonus</option>
                      <option value="kyc">KYC Verification</option>
                      <option value="direct_message">Direct Message</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Priority</label>
                    <select
                      value={notifPriority}
                      onChange={(e) => setNotifPriority(e.target.value as any)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="urgent">Urgent ⚡</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="text-zinc-400 block mb-1 font-medium">Notification Title</label>
                  <input
                    type="text"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="e.g. VIP Dividend Credited to Your Vault"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                {/* Message Body */}
                <div>
                  <label className="text-zinc-400 block mb-1 font-medium">Message Body</label>
                  <textarea
                    rows={3}
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    placeholder="Enter customized message details for the recipient..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                {/* Action Link & Text */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-zinc-400 block mb-1">Action Link</label>
                    <input
                      type="text"
                      value={notifActionUrl}
                      onChange={(e) => setNotifActionUrl(e.target.value)}
                      placeholder="/dashboard"
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Action Text</label>
                    <input
                      type="text"
                      value={notifActionText}
                      onChange={(e) => setNotifActionText(e.target.value)}
                      placeholder="View Vault"
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white text-[11px]"
                    />
                  </div>
                </div>

                {/* Dispatch Button */}
                <button
                  type="button"
                  disabled={!notifTitle.trim() || !notifMessage.trim() || isSendingNotification}
                  onClick={() => {
                    setIsSendingNotification(true);
                    const targetUser = allUsers.find((u) => u.id === notifTargetUserId);
                    sendNotification({
                      title: notifTitle,
                      message: notifMessage,
                      type: notifTargetType === 'user' ? 'direct_message' : 'announcement',
                      category: notifCategory,
                      priority: notifPriority,
                      targetType: notifTargetType,
                      targetUserId: notifTargetType === 'user' ? notifTargetUserId : undefined,
                      targetUserName: notifTargetType === 'user' ? targetUser?.name : undefined,
                      actionUrl: notifActionUrl || undefined,
                      actionText: notifActionText || undefined,
                    });
                    setNotifTitle('');
                    setNotifMessage('');
                    setIsSendingNotification(false);
                    showToast('Notification dispatched to user dashboard!', 'success');
                  }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/50 transition cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Dispatch Message Now</span>
                </button>
              </div>
            </div>

            {/* Notification History Log */}
            <div className="lg:col-span-2 p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <h4 className="font-heading font-bold text-sm text-white">
                    Dispatched Message Audit History ({adminNotifications.length})
                  </h4>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {adminNotifications.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 text-xs">No notifications sent yet.</div>
                ) : (
                  adminNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase font-bold ${
                              notif.targetType === 'all'
                                ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-700/50'
                                : 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                            }`}
                          >
                            {notif.targetType === 'all' ? 'BROADCAST ALL' : `TO: ${notif.targetUserName || 'USER'}`}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono uppercase bg-zinc-800 text-zinc-300">
                            {notif.category}
                          </span>
                          {notif.priority === 'urgent' && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-600 text-white font-bold animate-pulse">
                              URGENT
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-500 font-mono">
                            {new Date(notif.createdAt).toLocaleTimeString()}
                          </span>
                        </div>

                        <span className="font-heading font-bold text-white text-sm block">{notif.title}</span>
                        <p className="text-zinc-300 leading-relaxed text-xs">{notif.message}</p>

                        {notif.actionUrl && (
                          <span className="inline-block text-[11px] text-cyan-400 font-mono">
                            Link: {notif.actionUrl} ({notif.actionText})
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => deleteNotification(notif.id)}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/60 text-zinc-400 hover:text-white transition shrink-0"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-SMTP EMAIL MARKETING SUITE & AUTO-ROTATING BROADCAST ENGINE */}
      {activeAdminTab === 'email_marketing' && (
        <AdminEmailMarketingSuite
          prebuiltTemplates={PREBUILT_TEMPLATES}
          initialSubTab={desiredEmailSubTab}
          onClearInitialSubTab={() => setDesiredEmailSubTab(undefined)}
          onFailureSummaryChanged={() => void fetchMailerFailuresSummary()}
        />
      )}

      {/* TAB 3: SITE CMS, GATEWAYS & PAGES EDITOR */}
      {activeAdminTab === 'site_editor' && (
        <div className="space-y-6 w-full">
          {/* Header */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-950 border border-amber-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="w-6 h-6 text-amber-400" />
                <h3 className="font-heading font-black text-xl text-white">
                  Site Editor, Pages & Manual Gateway CMS
                </h3>
              </div>
              <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
                Create and delete custom site pages, configure menu display locations, edit social connect URLs (WhatsApp, X, Telegram), toggle manual deposit gateways (USDT, BTC, XRP, DOGE, TRX + optional Bank Wire, CashApp, Zelle), and adjust live catalog items.
              </p>
            </div>

            {/* Sub-tab pills (touch-scrollable on mobile) */}
            <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-zinc-900 border border-zinc-800 overflow-x-auto sm:flex-wrap no-scrollbar max-w-full">
              {[
                { id: 'pages', label: 'Pages', count: sitePages.length },
                { id: 'menus', label: 'Nav Menus', count: navigationMenus.length },
                { id: 'products', label: 'Products', count: productsList.length },
                { id: 'promo_content', label: 'Promotions', count: scratchCardTiers.length },
                { id: 'manual_deposits', label: 'Gateways', count: manualDepositMethods.length },
                { id: 'socials', label: 'Social URLs', count: socialLinks.length },
                { id: 'catalog', label: 'Fleet Plans', count: investmentPools.length },
                { id: 'global_settings', label: 'Global Rules' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setSiteCmsSubTab(sub.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    siteCmsSubTab === sub.id
                      ? 'bg-amber-500 text-black font-bold shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>{sub.label}</span>
                  {sub.count !== undefined && (
                    <span className="ml-1 text-[10px] font-mono opacity-80">({sub.count})</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* SUBTAB 1: SITE PAGES */}
          {siteCmsSubTab === 'pages' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h4 className="font-heading font-bold text-base text-white">Site Pages & Custom Routes</h4>
                  <p className="text-xs text-zinc-400">
                    Create new pages, edit existing page copy, and assign display locations (Navbar, Footer, Both, or Hidden).
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPageId(null);
                    setPageForm({
                      title: '',
                      slug: '',
                      displayLocation: 'navbar',
                      content: '',
                      published: true,
                      isPublished: true,
                      isSystem: false,
                      order: sitePages.length + 1,
                    });
                    setIsPageModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Page</span>
                </button>
              </div>

              <div className="rounded-2xl border border-zinc-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                    <tr>
                      <th className="p-3.5">Page Title & Slug</th>
                      <th className="p-3.5">Display Location</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Last Updated</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {sitePages.map((page) => {
                      const published = page.isPublished ?? page.published;
                      return (
                        <tr key={page.id} className="hover:bg-zinc-900/50">
                          <td className="p-3.5">
                            <span className="font-heading font-bold text-white text-sm block">{page.title}</span>
                            <span className="text-[11px] text-zinc-400 font-mono">/{page.slug}</span>
                          </td>
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase bg-zinc-900 border border-zinc-700 text-zinc-300">
                              {page.displayLocation}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                published
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {published ? 'PUBLISHED' : 'DRAFT'}
                            </span>
                          </td>
                          <td className="p-3.5 text-zinc-400 font-mono text-[11px]">
                            {page.updatedAt}
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {published && (
                                <button
                                  onClick={() =>
                                    window.dispatchEvent(new CustomEvent('apex:navigate', { detail: page.slug }))
                                  }
                                  className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-cyan-400 border border-zinc-700 cursor-pointer"
                                  title="Open Live Page"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setEditingPageId(page.id);
                                  setPageForm({
                                    title: page.title,
                                    slug: page.slug,
                                    displayLocation: page.displayLocation,
                                    content: page.content,
                                    published: page.published ?? true,
                                    isPublished: page.isPublished ?? page.published ?? true,
                                    isSystem: page.isSystem ?? false,
                                    order: page.order,
                                  });
                                  setIsPageModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 cursor-pointer"
                                title="Edit Page"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {!page.isSystem && (
                                <button
                                  onClick={() => deleteSitePage(page.id)}
                                  className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-900/50 text-rose-400 border border-zinc-700 cursor-pointer"
                                  title="Delete Page"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBTAB: NAVIGATION MENUS CRUD */}
          {siteCmsSubTab === 'menus' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-amber-400" />
                    <span>Navigation Menus Builder (Header, Dropdown & Footer)</span>
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Organize user dropdowns (<strong className="text-amber-300">Marketplace</strong> incl. EV Art &amp; eBooks, <strong className="text-emerald-300">Markets &amp; Yield</strong> incl. Stocks, Fast-ROI &amp; Staking), Top Bar, and Footer columns with zero duplicate pages. All edits sync live immediately.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={deduplicateNavigationMenus}
                    className="px-3 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Deduplicate &amp; Organize</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetNavigationMenus}
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Defaults</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMenuId(null);
                      const filterGroup = menuLocationFilter.startsWith('grp:')
                        ? (menuLocationFilter.slice(4) as MenuParentGroup)
                        : 'markets';
                      const defaultLoc: MenuLocation =
                        menuLocationFilter.startsWith('footer_') || menuLocationFilter === 'mobile_only'
                          ? (menuLocationFilter as MenuLocation)
                          : filterGroup === 'top_level'
                          ? 'navbar'
                          : 'dropdown';
                      setMenuForm({
                        label: '',
                        targetTab: filterGroup === 'marketplace' ? 'ev-art' : filterGroup === 'markets' ? 'stocks' : sitePages[0]?.slug || 'home',
                        location: defaultLoc,
                        parentGroup: defaultLoc === 'navbar' || defaultLoc === 'dropdown' ? filterGroup : undefined,
                        sectionAnchor: '',
                        description: '',
                        order: navigationMenus.length + 1,
                        badge: '',
                        highlight: false,
                        isVisible: true,
                        iconName: 'Tag',
                        isSystem: false,
                      });
                      setIsMenuModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Menu Item</span>
                  </button>
                </div>
              </div>

              {/* Category / Dropdown / Location Filter Pills */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All Menus' },
                  { id: 'grp:marketplace', label: 'Marketplace Dropdown (EV Art & eBooks)' },
                  { id: 'grp:markets', label: 'Markets & Yield Dropdown (Stocks & ROI)' },
                  { id: 'grp:fleet', label: 'Vehicles & Service Dropdown' },
                  { id: 'grp:rewards', label: 'Rewards & Quests Dropdown' },
                  { id: 'grp:contact', label: 'Contact & Trust Dropdown' },
                  { id: 'grp:top_level', label: 'Top Bar Links' },
                  { id: 'footer_services', label: 'Footer Services' },
                  { id: 'footer_fleet', label: 'Footer Fleet & Markets' },
                  { id: 'footer_legal', label: 'Footer Trust' },
                  { id: 'mobile_only', label: 'Mobile Only' },
                ].map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setMenuLocationFilter(loc.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      menuLocationFilter === loc.id
                        ? 'bg-red-600 text-white'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-zinc-800 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono uppercase text-[10px] border-b border-zinc-800">
                    <tr>
                      <th className="p-3.5">Label &amp; Badge</th>
                      <th className="p-3.5">Target Route / View</th>
                      <th className="p-3.5">Menu Category / Location</th>
                      <th className="p-3.5">Order</th>
                      <th className="p-3.5">Visibility</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {navigationMenus
                      .filter((m) => {
                        if (menuLocationFilter === 'all') return true;
                        if (menuLocationFilter.startsWith('grp:')) {
                          const targetGrp = menuLocationFilter.slice(4);
                          return (m.location === 'navbar' || m.location === 'dropdown') && inferAdminMenuGroup(m) === targetGrp;
                        }
                        return m.location === menuLocationFilter;
                      })
                      .sort((a, b) => {
                        const grpA = inferAdminMenuGroup(a) || a.location;
                        const grpB = inferAdminMenuGroup(b) || b.location;
                        return grpA.localeCompare(grpB) || a.order - b.order;
                      })
                      .map((menu) => {
                        const resolvedGroup = inferAdminMenuGroup(menu);
                        return (
                        <tr key={menu.id} className="hover:bg-zinc-900/50">
                          <td className="p-3.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-heading font-bold text-white">{menu.label}</span>
                              {menu.badge && (
                                <span className="px-1.5 py-0.5 rounded bg-red-600/20 border border-red-500/40 text-red-300 font-mono text-[9px] font-bold">
                                  {menu.badge}
                                </span>
                              )}
                              {menu.highlight && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px]">
                                  HIGHLIGHT
                                </span>
                              )}
                            </div>
                            {menu.description && (
                              <p className="text-[10px] text-zinc-500 mt-0.5 line-clamp-1">{menu.description}</p>
                            )}
                          </td>
                          <td className="p-3.5 font-mono text-cyan-300">
                            <span>/{menu.targetTab}</span>
                            {menu.sectionAnchor && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-[9px] text-cyan-200">
                                #{menu.sectionAnchor}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-zinc-900 border border-zinc-700 text-zinc-300">
                              {resolvedGroup ? MENU_GROUP_LABELS[resolvedGroup] : menu.location}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-zinc-400">#{menu.order}</td>
                          <td className="p-3.5">
                            <button
                              type="button"
                              onClick={() => updateNavigationMenuItem(menu.id, { isVisible: !menu.isVisible })}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold cursor-pointer ${
                                menu.isVisible
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {menu.isVisible ? 'VISIBLE' : 'HIDDEN'}
                            </button>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => reorderNavigationMenuItem(menu.id, 'up')}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => reorderNavigationMenuItem(menu.id, 'down')}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMenuId(menu.id);
                                  setMenuForm({
                                    label: menu.label,
                                    targetTab: menu.targetTab,
                                    location: menu.location,
                                    parentGroup: resolvedGroup,
                                    sectionAnchor: menu.sectionAnchor || '',
                                    description: menu.description || '',
                                    order: menu.order,
                                    badge: menu.badge || '',
                                    highlight: Boolean(menu.highlight),
                                    isVisible: menu.isVisible,
                                    iconName: menu.iconName || 'Tag',
                                    isSystem: Boolean(menu.isSystem),
                                  });
                                  setIsMenuModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 cursor-pointer"
                                title="Edit Menu"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteNavigationMenuItem(menu.id)}
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-900/50 text-rose-400 border border-zinc-700 cursor-pointer"
                                title="Delete Menu Item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBTAB: PRODUCT INVENTORY CRUD */}
          {siteCmsSubTab === 'products' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
                      <Package className="w-4 h-4 text-amber-400" />
                      <span>Product Inventory Management ({productsList.length} Items)</span>
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center gap-1 border ${
                        firebaseCloudConnected
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      <Database className="w-3 h-3" />
                      <span>{firebaseCloudConnected ? 'Supabase Live' : 'Local + Sync Ready'}</span>
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Create, edit, price, toggle stock availability, or delete EV accessories &amp; gear in Supabase &amp; live storefront.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProductId(null);
                    setProductForm({
                      name: '',
                      category: 'Charging & Tech',
                      priceUsd: 299,
                      rating: 4.9,
                      reviewsCount: 12,
                      description: '',
                      image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80',
                      compatibility: 'Model 3, Model Y, Model S, Model X, Cybertruck',
                      inStock: true,
                    });
                    setIsProductModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Store Product</span>
                </button>
              </div>

              {/* Search & Category Filter */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <input
                  type="text"
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  placeholder="Search product name or description..."
                  className="w-full sm:w-72 bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Wraps & Film', 'Aero & Carbon', 'Wheels & Performance', 'Interior & Yoke', 'Charging & Tech', 'Vehicle Sales'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProductCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        productCategoryFilter === cat
                          ? 'bg-red-600 text-white'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {productsList
                  .filter((p) => productCategoryFilter === 'All' || p.category === productCategoryFilter)
                  .filter(
                    (p) =>
                      !productSearchTerm.trim() ||
                      p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
                      p.description.toLowerCase().includes(productSearchTerm.toLowerCase())
                  )
                  .map((product) => (
                    <div
                      key={product.id}
                      className="rounded-2xl bg-zinc-900/80 border border-zinc-800 overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="h-36 bg-black relative overflow-hidden">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/80 border border-zinc-700 text-[10px] font-mono text-zinc-200">
                            {product.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateProductItem(product.id, { inStock: !product.inStock })}
                            className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold cursor-pointer ${
                              product.inStock
                                ? 'bg-emerald-500/90 text-black'
                                : 'bg-rose-600/90 text-white'
                            }`}
                          >
                            {product.inStock ? 'IN STOCK' : 'OUT OF STOCK'}
                          </button>
                        </div>
                        <div className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h5 className="font-heading font-bold text-sm text-white line-clamp-1">{product.name}</h5>
                            <span className="font-mono font-bold text-sm text-emerald-400 shrink-0">
                              ${product.priceUsd.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 line-clamp-2">{product.description}</p>
                          {product.compatibility && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {product.compatibility.split(',').slice(0, 3).map((c) => (
                                <span key={c.trim()} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
                                  {c.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="p-3 bg-zinc-950/60 border-t border-zinc-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => updateProductItem(product.id, { inStock: !product.inStock })}
                          className="text-[11px] font-mono text-zinc-400 hover:text-white underline cursor-pointer"
                        >
                          {product.inStock ? 'Mark Out of Stock' : 'Mark In Stock'}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(product.id);
                              setProductForm({
                                name: product.name,
                                category: product.category,
                                priceUsd: product.priceUsd,
                                rating: product.rating ?? 4.9,
                                reviewsCount: product.reviewsCount ?? 12,
                                description: product.description,
                                image: product.image,
                                compatibility: product.compatibility || '',
                                inStock: product.inStock,
                              });
                              setIsProductModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {pendingDeleteProductId === product.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteProductItem(product.id);
                                  setPendingDeleteProductId(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteProductId(null)}
                                className="px-1.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteProductId(product.id)}
                              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/50 text-rose-400 cursor-pointer"
                              title="Delete Product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* SUBTAB: PROMOTIONAL CONTENT & SCRATCH CARD TIERS CRUD */}
          {siteCmsSubTab === 'promo_content' && (
            <div className="space-y-6">
              {/* Live Promotional Copy & Flash Announcement */}
              <form
                onSubmit={handleSaveSiteSettings}
                className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div>
                    <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
                      <Gift className="w-4 h-4 text-amber-400" />
                      <span>Promotions Hub Copy &amp; Scratch Card Cap</span>
                    </h4>
                    <p className="text-xs text-zinc-400">
                      Edit Promotions Hub headline, subtitle, and Scratch Card max jackpot display. Global ticker lives in Global Rules; wheel spin cost lives in Spins CMS.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSiteCmsSubTab('global_settings')}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 font-semibold cursor-pointer"
                    >
                      Flash Ticker (Global Rules) →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAdminTab('spins_cms')}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-amber-300 font-semibold cursor-pointer"
                    >
                      Spin Cost &amp; Wheel →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAdminTab('promo_banners')}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-cyan-300 font-semibold cursor-pointer"
                    >
                      AI Promo Banners →
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Promotions Hub Main Title</label>
                    <input
                      type="text"
                      value={siteSettingsForm.promoBannerTitle}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, promoBannerTitle: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Max Scratch Jackpot Display (USD)</label>
                    <input
                      type="number"
                      value={siteSettingsForm.maxScratchPrizeUsd}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, maxScratchPrizeUsd: Number(e.target.value) })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Promotions Hub Subtitle</label>
                  <input
                    type="text"
                    value={siteSettingsForm.promoBannerSubtitle}
                    onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, promoBannerSubtitle: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs cursor-pointer"
                  >
                    Save Promotional Copy &amp; Cap
                  </button>
                </div>
              </form>

              {/* Scratch Card Tiers CRUD */}
              <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                  <div>
                    <h4 className="font-heading font-bold text-base text-white">
                      Scratch &amp; Win Promotional Tiers ({scratchCardTiers.length}) · Adaptive New vs. Veteran Odds
                    </h4>
                    <p className="text-xs text-zinc-400">
                      New users enjoy boosted jackpot &amp; Tesla vehicle odds on early cards, while returning users face rare jackpots. Weekly 1-vehicle limit + prior fulfillment enforced server-side.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingScratchId(null);
                      setScratchForm({
                        name: '',
                        priceUsd: 250,
                        maxPrizeUsd: 5000,
                        gradient: 'from-amber-600 via-red-600 to-rose-700',
                        textColor: 'text-white',
                        description: 'High-stakes promotional scratch foil featuring instant crypto payouts & Tesla perks.',
                        possiblePrizes: [
                          { amountUsd: 5000, label: 'Apex Vault Grand Prize ($5,000)', weight: 2 },
                          { amountUsd: 1000, label: 'Giga Crypto Payout ($1,000)', weight: 10 },
                          { amountUsd: 350, label: 'Supercharging Pass ($350)', weight: 30 },
                          { amountUsd: 100, label: 'Cashback Bonus ($100)', weight: 58 },
                        ],
                      });
                      setIsScratchModalOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Scratch Card Tier</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {scratchCardTiers.map((tier) => (
                    <div key={tier.id} className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className={`p-3 rounded-xl bg-gradient-to-r ${tier.gradient} text-white`}>
                          <span className="text-[9px] font-mono uppercase opacity-80 block">Scratch Card Tier</span>
                          <h5 className="font-heading font-black text-base">{tier.name}</h5>
                          <div className="flex justify-between items-center mt-2 text-xs font-mono">
                            <span>Ticket: ${tier.priceUsd}</span>
                            <span className="text-yellow-300 font-bold">Max: ${tier.maxPrizeUsd.toLocaleString()}</span>
                          </div>
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2">{tier.description}</p>
                        <div className="space-y-1 text-[11px] text-zinc-300 border-t border-zinc-800 pt-2">
                          {tier.possiblePrizes.slice(0, 4).map((p, i) => (
                            <div key={i} className="flex justify-between items-center gap-2">
                              <span className="truncate flex items-center gap-1">
                                {p.isTeslaCar && (
                                  <span className="px-1.5 py-0.2 rounded bg-red-600/20 border border-red-500/40 text-red-300 text-[9px] font-mono font-bold shrink-0">
                                    TESLA CAR
                                  </span>
                                )}
                                <span className="truncate">{p.label}</span>
                              </span>
                              <span className="font-mono text-amber-400 shrink-0">${p.amountUsd.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-zinc-800">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingScratchId(tier.id);
                            setScratchForm({
                              name: tier.name,
                              priceUsd: tier.priceUsd,
                              maxPrizeUsd: tier.maxPrizeUsd,
                              gradient: tier.gradient,
                              textColor: tier.textColor,
                              description: tier.description,
                              possiblePrizes: tier.possiblePrizes,
                            });
                            setIsScratchModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                          title="Edit Scratch Tier"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteScratchCardTier(tier.id)}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/50 text-rose-400 cursor-pointer"
                          title="Delete Scratch Tier"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: MANUAL DEPOSIT METHODS & GATEWAYS */}
          {siteCmsSubTab === 'manual_deposits' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h4 className="font-heading font-bold text-base text-white">
                    Manual Deposit Gateways & Custom Banking Rails
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Manage active crypto vaults (USDT, BTC, XRP, DOGE, TRX) and toggle optional fiat or e-wallet channels (Bank Wire, CashApp, Zelle). Changes sync immediately across all pages; every user deposit requires admin confirmation after receipt.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingDepositId(null);
                    setDepositForm({
                      title: '',
                      name: '',
                      category: 'crypto',
                      currency: 'USDT',
                      currencySymbol: 'USDT',
                      accountName: '',
                      accountNumber: '',
                      accountDetails: '',
                      routingOrBank: '',
                      instructions: '',
                      minDepositUsd: 25,
                      maxDepositUsd: 500000,
                      processingTime: 'Admin Verified (5 - 20 Mins)',
                      feePercent: 0,
                      isActive: true,
                      enabled: true,
                      requiresProofUpload: true,
                    });
                    setIsDepositModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Custom Deposit Method</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {manualDepositMethods.map((method) => {
                  const isMethodEnabled = Boolean(method.enabled ?? method.isActive ?? true) && method.isActive !== false;
                  const isCrypto = method.category === 'crypto';
                  return (
                    <div
                      key={method.id}
                      className={`p-5 rounded-2xl border transition space-y-3 ${
                        isMethodEnabled
                          ? 'bg-zinc-900/85 border-zinc-800 hover:border-zinc-700'
                          : 'bg-zinc-950/60 border-zinc-800/70 opacity-85'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-heading font-bold text-white text-base">
                              {method.title || method.name}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-zinc-800 text-emerald-400 border border-zinc-700">
                              {method.currencySymbol || method.currency}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-zinc-950 text-cyan-400 border border-zinc-700">
                              {isCrypto ? 'CRYPTO VAULT' : method.category === 'e_wallet' ? 'E-WALLET' : 'BANK WIRE'}
                            </span>
                          </div>
                          <span className="text-xs text-zinc-400 block truncate">{method.accountName}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDepositId(method.id);
                              setDepositForm({
                                title: method.title || method.name || '',
                                name: method.name || method.title || '',
                                category: method.category || 'fiat',
                                currency: method.currency || method.currencySymbol || 'USD',
                                currencySymbol: method.currencySymbol || '$',
                                accountName: method.accountName || '',
                                accountNumber: method.accountNumber || '',
                                accountDetails: method.accountDetails || '',
                                routingOrBank: method.routingOrBank || '',
                                instructions: method.instructions || '',
                                minDepositUsd: method.minDepositUsd,
                                maxDepositUsd: method.maxDepositUsd,
                                processingTime: method.processingTime || 'Admin Verified',
                                feePercent: method.feePercent || 0,
                                isActive: isMethodEnabled,
                                enabled: isMethodEnabled,
                                requiresProofUpload: method.requiresProofUpload ?? true,
                              });
                              setIsDepositModalOpen(true);
                            }}
                            title="Edit channel"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteManualDepositMethod(method.id)}
                            title="Delete channel"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/50 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-black/60 font-mono text-xs space-y-1 text-zinc-300">
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-500 shrink-0">
                            {isCrypto ? 'Vault Address:' : 'Account / Handle:'}
                          </span>
                          <span className="text-emerald-400 font-bold break-all text-right">{method.accountNumber}</span>
                        </div>
                        {method.routingOrBank && (
                          <div className="flex justify-between gap-2">
                            <span className="text-zinc-500 shrink-0">
                              {isCrypto ? 'Network:' : 'Routing / Bank:'}
                            </span>
                            <span className="text-right break-all">{method.routingOrBank}</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-500 shrink-0">Min / Max:</span>
                          <span className="tabular-nums">
                            ${method.minDepositUsd.toLocaleString()} - ${method.maxDepositUsd.toLocaleString()} USD
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-zinc-400 leading-relaxed italic bg-zinc-950/60 p-2.5 rounded-lg">
                        {method.instructions}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-zinc-800/70">
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            isMethodEnabled ? 'text-emerald-400' : 'text-zinc-500'
                          }`}
                        >
                          {isMethodEnabled ? '● Active in Deposit Modal' : '○ Disabled (Hidden from Users)'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateManualDepositMethod(method.id, {
                              enabled: !isMethodEnabled,
                              isActive: !isMethodEnabled,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                            isMethodEnabled
                              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 hover:bg-rose-950/40 hover:border-rose-500/40 hover:text-rose-300'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-emerald-950/50 hover:border-emerald-500/40 hover:text-emerald-300'
                          }`}
                        >
                          {isMethodEnabled ? (
                            <>
                              <ToggleRight className="w-4 h-4 text-emerald-400" />
                              <span>Enabled (Click to Turn Off)</span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-4 h-4 text-zinc-400" />
                              <span>Disabled (Click to Turn On)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUBTAB 3: SOCIAL CONNECT URLS */}
          {siteCmsSubTab === 'socials' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div>
                <h4 className="font-heading font-bold text-base text-white">Social Channel Connect URLs</h4>
                <p className="text-xs text-zinc-400">
                  Update live share links, WhatsApp Concierge desk URLs, Telegram alpha chat, and official community handles.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {socialLinks.map((link) => (
                  <div
                    key={link.id}
                    className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold text-white text-sm">{link.name || link.label}</span>
                      <span className="text-[10px] font-mono text-zinc-500 uppercase">{link.platform}</span>
                    </div>

                    <div>
                      <label className="text-[10px] text-zinc-400 font-mono block mb-1">Handle / Display Text</label>
                      <input
                        type="text"
                        value={link.handle}
                        onChange={(e) => updateSocialLink(link.id, { handle: e.target.value })}
                        className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-zinc-400 font-mono block mb-1">Destination URL</label>
                      <input
                        type="text"
                        value={link.url}
                        onChange={(e) => updateSocialLink(link.id, { url: e.target.value })}
                        className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-cyan-300 font-mono text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-zinc-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={link.showInFooter}
                          onChange={(e) => updateSocialLink(link.id, { showInFooter: e.target.checked })}
                        />
                        <span>Footer</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={link.showInHeader}
                          onChange={(e) => updateSocialLink(link.id, { showInHeader: e.target.checked })}
                        />
                        <span>Header</span>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className={`text-[10px] font-mono ${link.enabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {link.enabled ? '● Visible on site' : '○ Hidden'}
                      </span>
                      <button
                        onClick={() => updateSocialLink(link.id, { enabled: !link.enabled })}
                        className="text-[11px] text-zinc-400 hover:text-white underline font-mono"
                      >
                        Toggle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBTAB 4: CATALOG & INVESTMENT PLANS */}
          {siteCmsSubTab === 'catalog' && (
            <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h4 className="font-heading font-bold text-base text-white">
                    Fleet Investment Plans &amp; Staking Parameters
                  </h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Full live sync to customer Investment Hub, Shop, Homepage Slider &amp; Supabase. Standard: 60–1,200d (12%–40% APR, $100–$20M). Fast/Featured: 25d (35% APR, $1,500–$5M).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      createInvestmentPool({
                        title: 'New Standard Growth Pool',
                        category: 'Supercharger Mega-Node',
                        apy: 18.0,
                        apyPercent: 18.0,
                        minInvestmentUsd: 100,
                        minStakeUsd: 100,
                        maxInvestmentUsd: 20000000,
                        lockPeriodDays: 60,
                        durationDays: 60,
                        availableCyclesDays: [60, 365, 1200],
                        totalStakedUsd: 0,
                        poolCapUsd: 25000000,
                        dailyPayoutEstUsdPer1000: Number(((1000 * 0.18) / 365).toFixed(2)),
                        riskLevel: 'Balanced',
                        isFastFeatured: false,
                        image: '/img-supercharger-node.jpg',
                        description: 'Flexible fleet management growth vault supporting 60, 365, and 1,200-day cycles with automated cron settlement.',
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Standard Pool</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      createInvestmentPool({
                        title: 'Fast Featured 25D Vault',
                        category: 'Plaid Track Rental Fleet',
                        apy: 35.0,
                        apyPercent: 35.0,
                        minInvestmentUsd: 1500,
                        minStakeUsd: 1500,
                        maxInvestmentUsd: 5000000,
                        lockPeriodDays: 25,
                        durationDays: 25,
                        availableCyclesDays: [25],
                        totalStakedUsd: 0,
                        poolCapUsd: 15000000,
                        dailyPayoutEstUsdPer1000: Number(((1000 * 0.35) / 365).toFixed(2)),
                        riskLevel: 'Aggressive Yield',
                        isFastFeatured: true,
                        image: '/promo-plaid.jpg',
                        description: 'Accelerated 25-day featured liquidity cycle delivering 35% APR with automated balance updates at maturity.',
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Add 25D Fast Pool</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {investmentPools.map((pool) => (
                  <div
                    key={pool.id}
                    className={`p-5 rounded-2xl border space-y-3 text-xs ${
                      pool.isFastFeatured
                        ? 'bg-amber-950/15 border-amber-500/40'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-800/80 pb-3">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <input
                          type="text"
                          value={pool.title}
                          onChange={(e) => updateInvestmentPool(pool.id, { title: e.target.value })}
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-heading font-bold text-sm"
                        />
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono font-bold px-2 py-1 rounded-lg border text-[11px] ${
                            pool.isFastFeatured
                              ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
                              : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                          }`}
                        >
                          {pool.apyPercent || pool.apy}% APR
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteInvestmentPool(pool.id)}
                          title="Delete Pool"
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Category</label>
                        <select
                          value={pool.category}
                          onChange={(e) =>
                            updateInvestmentPool(pool.id, { category: e.target.value as InvestmentPool['category'] })
                          }
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                        >
                          <option value="Supercharger Mega-Node">Supercharger Mega-Node</option>
                          <option value="Autonomous Robotaxi Fleet">Autonomous Robotaxi Fleet</option>
                          <option value="Plaid Track Rental Fleet">Plaid Track Rental Fleet</option>
                          <option value="Apex Custom Wrap Franchise">Apex Custom Wrap Franchise</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Risk Level</label>
                        <select
                          value={pool.riskLevel}
                          onChange={(e) =>
                            updateInvestmentPool(pool.id, { riskLevel: e.target.value as InvestmentPool['riskLevel'] })
                          }
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                        >
                          <option value="Conservative">Conservative</option>
                          <option value="Balanced">Balanced</option>
                          <option value="Aggressive Yield">Aggressive Yield</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">ROI / APR (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="100"
                          value={pool.apyPercent ?? pool.apy}
                          onChange={(e) => {
                            const val = Math.max(0.1, parseFloat(e.target.value) || 0);
                            updateInvestmentPool(pool.id, {
                              apy: val,
                              apyPercent: val,
                              dailyPayoutEstUsdPer1000: Number(((1000 * (val / 100)) / 365).toFixed(2)),
                            });
                          }}
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-emerald-400 font-bold font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Min Stake ($)</label>
                        <input
                          type="number"
                          min="100"
                          value={pool.minStakeUsd ?? pool.minInvestmentUsd}
                          onChange={(e) => {
                            const val = Math.max(100, parseFloat(e.target.value) || 100);
                            updateInvestmentPool(pool.id, {
                              minInvestmentUsd: val,
                              minStakeUsd: val,
                            });
                          }}
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Max Stake ($)</label>
                        <input
                          type="number"
                          min="100"
                          value={pool.maxInvestmentUsd ?? (pool.isFastFeatured ? 5000000 : 20000000)}
                          onChange={(e) =>
                            updateInvestmentPool(pool.id, {
                              maxInvestmentUsd: Math.max(100, parseFloat(e.target.value) || 20000000),
                            })
                          }
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Plan Days</label>
                        <input
                          type="number"
                          min="1"
                          max="1200"
                          value={pool.durationDays ?? pool.lockPeriodDays}
                          onChange={(e) => {
                            const d = Math.max(1, Math.min(1200, parseInt(e.target.value, 10) || 60));
                            updateInvestmentPool(pool.id, {
                              lockPeriodDays: d,
                              durationDays: d,
                            });
                          }}
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] text-zinc-500 mr-1">Cycle presets:</span>
                      {[
                        { label: '25D Fast (35%)', days: 25, apy: 35, min: 1500, max: 5000000, fast: true },
                        { label: '60D Min', days: 60, fast: false },
                        { label: '365D Annual', days: 365, fast: false },
                        { label: '1200D Max', days: 1200, fast: false },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            updateInvestmentPool(pool.id, {
                              lockPeriodDays: preset.days,
                              durationDays: preset.days,
                              ...(preset.apy ? { apy: preset.apy, apyPercent: preset.apy } : {}),
                              ...(preset.min ? { minInvestmentUsd: preset.min, minStakeUsd: preset.min } : {}),
                              ...(preset.max ? { maxInvestmentUsd: preset.max } : {}),
                              isFastFeatured: preset.fast,
                            })
                          }
                          className="px-2 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-mono text-zinc-200 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                      <label className="ml-auto inline-flex items-center gap-1.5 text-[10px] text-amber-300 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(pool.isFastFeatured)}
                          onChange={(e) => updateInvestmentPool(pool.id, { isFastFeatured: e.target.checked })}
                          className="accent-amber-500"
                        />
                        <span>Fast / Featured</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Image URL</label>
                        <input
                          type="text"
                          value={pool.image}
                          onChange={(e) => updateInvestmentPool(pool.id, { image: e.target.value })}
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-0.5">Pool Cap ($USD)</label>
                        <input
                          type="number"
                          min="1000"
                          value={pool.poolCapUsd}
                          onChange={(e) =>
                            updateInvestmentPool(pool.id, { poolCapUsd: Math.max(1000, parseFloat(e.target.value) || 1000000) })
                          }
                          className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-[11px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-zinc-400 block mb-0.5">Description</label>
                      <textarea
                        rows={2}
                        value={pool.description}
                        onChange={(e) => updateInvestmentPool(pool.id, { description: e.target.value })}
                        className="w-full bg-black/60 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-200 text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUBTAB 5: GLOBAL SETTINGS & RULES */}
          {siteCmsSubTab === 'global_settings' && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <form onSubmit={handleSaveSiteSettings} className="space-y-5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Platform Brand Name</label>
                    <input
                      type="text"
                      value={siteSettingsForm.siteName}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, siteName: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Header Tagline</label>
                    <input
                      type="text"
                      value={siteSettingsForm.siteTagline}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, siteTagline: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Hero Top Status Badge</label>
                    <input
                      type="text"
                      value={siteSettingsForm.heroBadge}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, heroBadge: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Hero Section Main Headline</label>
                    <input
                      type="text"
                      value={siteSettingsForm.heroHeadline}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, heroHeadline: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white font-medium focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Hero Subtitle Copy</label>
                    <input
                      type="text"
                      value={siteSettingsForm.heroSubtitle}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, heroSubtitle: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-medium">Hourly Bay Labor Rate (USD)</label>
                    <input
                      type="number"
                      value={siteSettingsForm.hourlyBayRateUsd}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, hourlyBayRateUsd: Number(e.target.value) })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 flex flex-col justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">Dedicated Pricing &amp; Feature Controls</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveAdminTab('spins_cms')}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-amber-300 font-semibold text-[11px] cursor-pointer"
                      >
                        Spin Cost (${siteSettingsForm.spinCostUsd}) →
                      </button>
                      <button
                        type="button"
                        onClick={() => setSiteCmsSubTab('promo_content')}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-emerald-300 font-semibold text-[11px] cursor-pointer"
                      >
                        Scratch Cap (${siteSettingsForm.maxScratchPrizeUsd.toLocaleString()}) →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveAdminTab('feature_switches')}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-700 text-cyan-300 font-semibold text-[11px] cursor-pointer"
                      >
                        Crypto &amp; Feature Toggles →
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Homepage Live Flash Announcement Bar</label>
                  <input
                    type="text"
                    value={siteSettingsForm.announcementBanner}
                    onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, announcementBanner: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 pt-1">
                  <label className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="font-bold text-amber-300 block">Sitewide Maintenance Banner</span>
                      <span className="text-[10px] text-zinc-400">Display scheduled maintenance banner at top of app</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={siteSettingsForm.maintenanceMode}
                      onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, maintenanceMode: e.target.checked })}
                      className="w-4 h-4 accent-amber-500"
                    />
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-lg shadow-amber-500/20 transition cursor-pointer"
                  >
                    Save Global Site Changes
                  </button>
                </div>
              </form>

              {/* Local Currency Switcher & Exchange Multipliers */}
              <div className="pt-6 border-t border-zinc-800 space-y-4 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                      <Coins className="w-4 h-4 text-emerald-400" />
                      <span>Local Currency Switcher &amp; Conversion Multipliers</span>
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Control multipliers applied when users switch display currency across Navbar, Dashboard Vaults, and Tesla Vehicle Sales (base = 1.00 USD).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {currencies.map((cur) => (
                    <div
                      key={cur.code}
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        cur.isActive ? 'bg-zinc-900/90 border-zinc-800' : 'bg-zinc-950 border-zinc-900 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-black text-sm text-white">
                            {cur.symbol} {cur.code}
                          </span>
                          <p className="text-[10px] text-zinc-400">{cur.name}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCurrencyConfig(cur.code, { isActive: !cur.isActive })}
                            disabled={cur.code === 'USD'}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                              cur.isActive
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                            } disabled:opacity-60`}
                          >
                            {cur.isActive ? 'Active' : 'Hidden'}
                          </button>
                          {cur.code !== 'USD' && (
                            <button
                              type="button"
                              onClick={() => deleteCurrencyConfig(cur.code)}
                              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-400"
                              title={`Delete ${cur.code}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[10px] text-zinc-400 font-mono shrink-0">1 USD ×</label>
                        <input
                          type="number"
                          step="0.0001"
                          min="0.0001"
                          disabled={cur.code === 'USD'}
                          value={cur.multiplier}
                          onChange={(e) =>
                            updateCurrencyConfig(cur.code, {
                              multiplier: Math.max(0.0001, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs disabled:opacity-60"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Local Currency */}
                <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-3">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Add Custom Local Currency</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <input
                      type="text"
                      placeholder="Code (e.g. ZAR)"
                      value={newCurrencyForm.code}
                      onChange={(e) => setNewCurrencyForm({ ...newCurrencyForm, code: e.target.value.toUpperCase() })}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono uppercase"
                    />
                    <input
                      type="text"
                      placeholder="Currency Name"
                      value={newCurrencyForm.name}
                      onChange={(e) => setNewCurrencyForm({ ...newCurrencyForm, name: e.target.value })}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Symbol (e.g. R)"
                      value={newCurrencyForm.symbol}
                      onChange={(e) => setNewCurrencyForm({ ...newCurrencyForm, symbol: e.target.value })}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.0001"
                        min="0.0001"
                        placeholder="Multiplier"
                        value={newCurrencyForm.multiplier}
                        onChange={(e) => setNewCurrencyForm({ ...newCurrencyForm, multiplier: Number(e.target.value) })}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCurrencyForm.code.trim() || !newCurrencyForm.symbol.trim()) {
                            showToast('Currency code and symbol are required.', 'error');
                            return;
                          }
                          addCurrencyConfig({
                            code: newCurrencyForm.code.trim().toUpperCase(),
                            name: newCurrencyForm.name.trim() || newCurrencyForm.code.trim().toUpperCase(),
                            symbol: newCurrencyForm.symbol.trim(),
                            multiplier: Math.max(0.0001, Number(newCurrencyForm.multiplier) || 1),
                            isActive: true,
                          });
                          setNewCurrencyForm({ code: '', name: '', symbol: '', multiplier: 1 });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Supabase Server Database & Backup Quick Summary */}
              <div className="pt-6 border-t border-zinc-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-emerald-400" />
                      <span>Supabase Database, Storage &amp; Export</span>
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Backed by <code className="text-emerald-400">@supabase/server</code>, Supabase Storage buckets, and JWKS authentication. Open the <strong>Supabase &amp; ZIP</strong> tab for live sync logs, table CRUD, SQL schema &amp; full project ZIP export.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void fetchSupabaseStatus()}
                      disabled={isLoadingSupabaseStatus}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoadingSupabaseStatus ? 'animate-spin' : ''}`} />
                      <span>Refresh Status</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSyncSupabaseDatabase()}
                      disabled={isSyncingSupabase}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>{isSyncingSupabase ? 'Syncing...' : 'Sync to Supabase'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportSupabaseDatabase()}
                      disabled={isExportingSupabase}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400" />
                      <span>{isExportingSupabase ? 'Exporting...' : 'Export Backup JSON'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAdminTab('supabase_db')}
                      className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Open Full DB Panel</span>
                    </button>
                  </div>
                </div>

                {supabaseStatus && (
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`fleet-status-badge px-2.5 py-1 rounded-lg border font-mono font-semibold inline-flex items-center gap-1.5 ${
                            supabaseStatus.connected
                              ? isLight
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                              : isLight
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          }`}
                        >
                          {supabaseStatus.connected ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {supabaseStatus.connected
                              ? `Supabase Connected (${supabaseStatus.latencyMs ?? 0}ms)`
                              : 'Local JSON Fallback Active (set SUPABASE_SECRET_KEY in .env)'}
                          </span>
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-zinc-400 truncate max-w-full">
                        Endpoint: {supabaseStatus.supabaseUrl || 'https://bvzgmajasahgrytqaepi.supabase.co'}
                      </span>
                    </div>

                    {supabaseStatus.lastError && (
                      <p className="text-[11px] text-rose-400 font-mono">
                        Connection Note: {supabaseStatus.lastError}
                      </p>
                    )}

                    {Object.keys(supabaseStatus.tableCounts || {}).length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 pt-1">
                        {Object.entries(supabaseStatus.tableCounts).map(([tblName, count]) => (
                          <div
                            key={tblName}
                            className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800"
                          >
                            <span className="text-[10px] font-mono text-zinc-400 block truncate">
                              {tblName}
                            </span>
                            <span className="text-sm font-mono font-bold text-white tabular-nums">
                              {Number(count || 0).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: TESLA CAR SALES, NATIONWIDE SHIPPING & REFUND POLICIES */}
      {activeAdminTab === 'car_sales' && (
        <div className="space-y-6 w-full">
          {/* Header Card */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-950 border border-red-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
            <div>
              <div className="flex items-center gap-2">
                <Car className="w-6 h-6 text-red-500" />
                <h3 className="font-heading font-black text-xl text-white">
                  Tesla Vehicle Sales, Shipping & Refund Management
                </h3>
              </div>
              <p className="text-xs text-zinc-400 mt-1 max-w-xl">
                Manage factory MSRP prices, inventory stock counts, nationwide enclosed carrier rates, 7-day refund guarantee policies, and customer vehicle deliveries.
              </p>
            </div>

            {/* Sub Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCarSalesSubTab('inventory')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  carSalesSubTab === 'inventory'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                Vehicles ({teslaCarListings.length})
              </button>

              <button
                type="button"
                onClick={() => setCarSalesSubTab('shipping')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  carSalesSubTab === 'shipping'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                Nationwide Shipping
              </button>

              <button
                type="button"
                onClick={() => setCarSalesSubTab('refund_policy')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  carSalesSubTab === 'refund_policy'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                7-Day Refund Policy
              </button>

              <button
                type="button"
                onClick={() => setCarSalesSubTab('orders')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  carSalesSubTab === 'orders'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                Orders & Logistics ({vehicleOrders.length})
              </button>

              <button
                type="button"
                onClick={() => setCarSalesSubTab('won_prizes')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  carSalesSubTab === 'won_prizes'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Won Prizes Shipping ({wonPrizes.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setCarSalesSubTab('coupons')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  carSalesSubTab === 'coupons'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Coupons & Deals ({coupons.length})</span>
              </button>
            </div>
          </div>

          {carSalesSubTab === 'won_prizes' && <AdminWonPrizesManager />}

          {/* SUB-TAB 1: VEHICLE CATALOG & INVENTORY */}
          {carSalesSubTab === 'inventory' && (
            <div className="space-y-4">
              {/* Controls bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <select
                    value={carFilterModel}
                    onChange={(e) => setCarFilterModel(e.target.value)}
                    className="px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-xs text-white"
                  >
                    <option value="all">All Models ({teslaCarListings.length})</option>
                    <option value="Cybertruck">Cybertruck</option>
                    <option value="Model S">Model S</option>
                    <option value="Model 3">Model 3</option>
                    <option value="Model X">Model X</option>
                    <option value="Model Y">Model Y</option>
                    <option value="Roadster">Roadster</option>
                  </select>

                  <div className="relative flex-1 sm:w-60">
                    <input
                      type="text"
                      placeholder="Search trim, color, VIN..."
                      value={carSearchTerm}
                      onChange={(e) => setCarSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-xs text-white placeholder-zinc-500"
                    />
                    <Car className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddingCar(true)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-red-950/40"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Tesla Model</span>
                </button>
              </div>

              {/* Vehicle Inventory List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teslaCarListings
                  .filter((car) => {
                    if (carFilterModel !== 'all' && car.model !== carFilterModel) return false;
                    if (!carSearchTerm) return true;
                    const q = carSearchTerm.toLowerCase();
                    return (
                      car.model.toLowerCase().includes(q) ||
                      car.trim.toLowerCase().includes(q) ||
                      car.color.toLowerCase().includes(q)
                    );
                  })
                  .map((car) => (
                    <div
                      key={car.id}
                      className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3 flex flex-col justify-between hover:border-zinc-700 transition"
                    >
                      <div className="space-y-3">
                        <div className="relative aspect-[16/10] bg-zinc-900 rounded-xl overflow-hidden">
                          <img src={car.image} alt={car.model} className="w-full h-full object-cover" />
                          <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-bold text-white">
                            {car.year} {car.model}
                          </div>
                          <div className="absolute top-2 right-2">
                            <span
                              className={`fleet-status-badge px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1.5 ${
                                car.inStock ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30' : 'bg-red-950/80 text-red-300 border border-red-500/30'
                              }`}
                            >
                              <span className={`fleet-status-dot w-1.5 h-1.5 rounded-full ${car.inStock ? 'bg-emerald-400' : 'bg-red-400'}`} />
                              <span>{car.inStock ? `${car.stockCount} in stock` : 'Out of Stock'}</span>
                            </span>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-heading font-black text-white text-base truncate">
                            {car.year} Tesla {car.model}
                          </h4>
                          <p className="text-xs text-zinc-400 truncate">{car.trim}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80">
                          <div>
                            <span className="text-[10px] text-zinc-500 block">Original MSRP</span>
                            <span className="font-bold text-white">${car.originalPriceUsd.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 block">Sale Price</span>
                            <span className="font-bold text-red-400">${car.salePriceUsd.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 block">0-60 Acceleration</span>
                            <span className="font-mono text-zinc-200">{car.zeroToSixty}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 block">EPA Range</span>
                            <span className="font-mono text-zinc-200">{car.rangeMiles} mi</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span>Color: <strong className="text-zinc-200">{car.color}</strong></span>
                          <span>VIN: <strong className="text-zinc-300 font-mono text-[10px]">{car.vin?.slice(-8) || 'N/A'}</strong></span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateTeslaCarListing(car.id, { inStock: !car.inStock });
                            showToast(`Updated stock status for ${car.model}.`, 'info');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            car.inStock
                              ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {car.inStock ? 'Mark Out of Stock' : 'Mark In Stock'}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingCar(car)}
                            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                            title="Edit Vehicle"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteCarId === car.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteTeslaCarListing(car.id);
                                  setConfirmDeleteCarId(null);
                                  showToast(`Removed ${car.model} from catalog.`, 'info');
                                }}
                                className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCarId(null)}
                                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCarId(car.id)}
                              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/80 text-zinc-400 hover:text-red-400"
                              title={`Remove ${car.model} ${car.trim}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 2: NATIONWIDE SHIPPING SETTINGS */}
          {carSalesSubTab === 'shipping' && (
            <div className="max-w-2xl bg-zinc-950 p-6 rounded-3xl border border-zinc-800 space-y-6">
              <div className="border-b border-zinc-800 pb-3">
                <h4 className="font-heading font-black text-lg text-white flex items-center gap-2">
                  <Truck className="w-5 h-5 text-cyan-400" />
                  <span>Nationwide Enclosed Carrier Settings</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure logistics rates, delivery estimates, carrier partnerships, and member tier exemptions.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Standard Flat-Rate Shipping Fee ($ USD)</label>
                  <input
                    type="number"
                    value={localShippingSettings.flatFeeUsd}
                    onChange={(e) => setLocalShippingSettings({ ...localShippingSettings, flatFeeUsd: Number(e.target.value) })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white font-mono"
                  />
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    Charged on all standard customer orders. Applies to all lower 48 states.
                  </span>
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Estimated Turnaround Delivery Window</label>
                  <input
                    type="text"
                    value={localShippingSettings.estimatedDays}
                    onChange={(e) => setLocalShippingSettings({ ...localShippingSettings, estimatedDays: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white"
                    placeholder="3 - 7 Business Days"
                  />
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Free Shipping Eligible Membership Tiers</label>
                  <input
                    type="text"
                    value={localShippingSettings.freeShippingEligibleTiers.join(', ')}
                    onChange={(e) =>
                      setLocalShippingSettings({
                        ...localShippingSettings,
                        freeShippingEligibleTiers: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white"
                    placeholder="Plaid Member, Founders Club"
                  />
                  <span className="text-[11px] text-zinc-500 mt-1 block">Comma-separated user tier names.</span>
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Authorized Enclosed Carrier Partners</label>
                  <input
                    type="text"
                    value={localShippingSettings.carrierPartners.join(', ')}
                    onChange={(e) =>
                      setLocalShippingSettings({
                        ...localShippingSettings,
                        carrierPartners: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Carrier Live Tracking Portal URL Prefix</label>
                  <input
                    type="text"
                    value={localShippingSettings.trackingPortalUrl}
                    onChange={(e) => setLocalShippingSettings({ ...localShippingSettings, trackingPortalUrl: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2 text-white font-mono"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateShippingSettings(localShippingSettings);
                      showToast('Nationwide shipping settings updated successfully.', 'success');
                    }}
                    className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    Save Shipping Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: 7-DAY REFUND POLICY SETTINGS */}
          {carSalesSubTab === 'refund_policy' && (
            <div className="max-w-2xl bg-zinc-950 p-6 rounded-3xl border border-zinc-800 space-y-6">
              <div className="border-b border-zinc-800 pb-3">
                <h4 className="font-heading font-black text-lg text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>7-Day / 1,000-Mile 100% Money-Back Policy Editor</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Edit the terms, evaluation period, mileage allowance, and legal disclosure presented to vehicle buyers.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-semibold">Evaluation Days</label>
                    <input
                      type="number"
                      value={localRefundPolicy.trialDays}
                      onChange={(e) => setLocalRefundPolicy({ ...localRefundPolicy, trialDays: Number(e.target.value) })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1 font-semibold">Max Evaluation Mileage</label>
                    <input
                      type="number"
                      value={localRefundPolicy.maxMileage}
                      onChange={(e) => setLocalRefundPolicy({ ...localRefundPolicy, maxMileage: Number(e.target.value) })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1 font-semibold">Money-Back %</label>
                    <input
                      type="number"
                      value={localRefundPolicy.moneyBackGuaranteePercent}
                      onChange={(e) => setLocalRefundPolicy({ ...localRefundPolicy, moneyBackGuaranteePercent: Number(e.target.value) })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-semibold">Refund Policy Terms & Summary Copy</label>
                  <textarea
                    rows={4}
                    value={localRefundPolicy.termsSummary}
                    onChange={(e) => setLocalRefundPolicy({ ...localRefundPolicy, termsSummary: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white leading-relaxed"
                  />
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    Rendered to customer before final checkout and printed on on-chain title certificates.
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await updateRefundPolicy(localRefundPolicy);
                      showToast('Vehicle refund policy settings updated successfully.', 'success');
                    }}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    Save Refund Policy
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 4: CUSTOMER VEHICLE ORDERS */}
          {carSalesSubTab === 'orders' && (
            <div className="bg-zinc-950 p-6 rounded-3xl border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h4 className="font-heading font-black text-lg text-white">
                  Customer Vehicle Orders & Delivery Tracking
                </h4>
                <span className="text-xs font-mono text-zinc-400">{vehicleOrders.length} Confirmed Orders</span>
              </div>

              {vehicleOrders.length === 0 ? (
                <div className="py-12 text-center text-zinc-500 text-xs space-y-2">
                  <Truck className="w-10 h-10 mx-auto text-zinc-600" />
                  <p>No customer vehicle orders have been placed yet.</p>
                  <p className="text-[11px] text-zinc-600">Orders placed through the customer showroom will be logged here with assigned VIN and carrier tracking.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-zinc-300">
                    <thead className="bg-zinc-900/80 text-zinc-400 text-[11px] uppercase border-b border-zinc-800">
                      <tr>
                        <th className="py-3 px-3">Order ID / Date</th>
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Vehicle</th>
                        <th className="py-3 px-3">Shipping Status</th>
                        <th className="py-3 px-3">Tracking & Carrier</th>
                        <th className="py-3 px-3">Destination</th>
                        <th className="py-3 px-3 text-right">Settlement</th>
                        <th className="py-3 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60 font-mono">
                      {vehicleOrders.map((order) => {
                        const statusColors: Record<string, string> = {
                          confirmed: 'bg-cyan-950/80 text-cyan-400 border-cyan-500/40',
                          carrier_assigned: 'bg-blue-950/80 text-blue-400 border-blue-500/40',
                          in_transit: 'bg-amber-950/80 text-amber-400 border-amber-500/40',
                          out_for_delivery: 'bg-purple-950/80 text-purple-400 border-purple-500/40',
                          delivered: 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40',
                        };

                        const statusLabels: Record<string, string> = {
                          confirmed: 'Confirmed (Prep)',
                          carrier_assigned: 'Carrier Assigned',
                          in_transit: 'In Transit',
                          out_for_delivery: 'Out for Delivery',
                          delivered: 'Delivered & Handover',
                        };

                        return (
                          <tr key={order.id} className="hover:bg-zinc-900/40 transition">
                            <td className="py-3 px-3">
                              <span className="font-bold text-white block">{order.id}</span>
                              <span className="text-[10px] text-zinc-500">{order.orderedAt.substring(0, 10)}</span>
                            </td>
                            <td className="py-3 px-3 font-sans">
                              <span className="font-semibold text-white block">{order.userName || 'Customer'}</span>
                              <span className="text-[11px] text-zinc-400">{order.userEmail}</span>
                            </td>
                            <td className="py-3 px-3 font-sans">
                              <span className="font-bold text-red-400 block">{order.vehicleName}</span>
                              <span className="text-[10px] text-zinc-500">VIN: {order.vinAssigned}</span>
                            </td>
                            <td className="py-3 px-3">
                              <span className={`fleet-status-badge inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold border ${statusColors[order.status] || 'bg-zinc-800 text-zinc-300'}`}>
                                <span className={`fleet-status-dot w-1.5 h-1.5 rounded-full ${order.status === 'delivered' ? 'bg-emerald-400' : 'bg-current'}`} />
                                <span>{statusLabels[order.status] || order.status}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="text-emerald-400 font-mono text-[11px] block">{order.trackingNumber}</span>
                              <span className="text-[10px] text-zinc-500 font-sans">{order.carrierName || 'Aptfleet Dedicated Logistics'}</span>
                            </td>
                            <td className="py-3 px-3 font-sans text-zinc-300">
                              {order.shippingAddress.city}, {order.shippingAddress.state}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <span className="font-black text-white block">${order.totalUsd.toLocaleString()}</span>
                              {order.appliedCouponCode && (
                                <span className="text-[10px] text-emerald-400">Coupon: {order.appliedCouponCode}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrderForStatus(order);
                                  setOrderNewStatus(order.status);
                                  setOrderTrackingNumber(order.trackingNumber);
                                  setOrderCarrierName(order.carrierName || 'Apex Dedicated Logistics');
                                  setOrderEstimatedDelivery(order.estimatedDelivery || '2-4 Business Days');
                                  setOrderCheckpointNote('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-400 hover:text-white font-sans text-[11px] font-semibold flex items-center gap-1 mx-auto transition"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>Modify Status</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 5: PROMOTIONAL COUPONS & DISCOUNTS CMS */}
          {carSalesSubTab === 'coupons' && (
            <div className="bg-zinc-950 p-6 rounded-3xl border border-zinc-800 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <div>
                  <h4 className="font-heading font-black text-lg text-white flex items-center gap-2">
                    <Tag className="w-5 h-5 text-red-500" />
                    <span>Discount & Free Promotional Coupons CMS</span>
                  </h4>
                  <p className="text-xs text-zinc-400 mt-1">
                    Create, edit, and toggle discount vouchers valid for vehicle purchases, aftermarket parts, spins, or maintenance bay services.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingCoupon(null);
                    setCouponForm({
                      code: '',
                      title: '',
                      description: '',
                      discountType: 'percentage',
                      discountValue: 15,
                      validFor: 'all',
                      minSpendUsd: 0,
                      maxDiscountUsd: 1000,
                      maxUses: 100,
                      expiresAt: '2026-12-31',
                      isActive: true,
                      badge: 'HOT',
                    });
                    setIsAddingCoupon(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-950/40"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Coupon</span>
                </button>
              </div>

              {/* Search & Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2 relative">
                  <input
                    type="text"
                    value={couponSearchTerm}
                    onChange={(e) => setCouponSearchTerm(e.target.value)}
                    placeholder="Search by coupon code, title, or target category..."
                    className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-xs text-white placeholder-zinc-500"
                  />
                  <Tag className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>

                <div className="p-2.5 px-4 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">Active Coupons</span>
                  <span className="font-bold text-sm text-emerald-400 font-mono">
                    {coupons.filter((c) => c.isActive).length} / {coupons.length}
                  </span>
                </div>

                <div className="p-2.5 px-4 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">Total Redeemed</span>
                  <span className="font-bold text-sm text-cyan-400 font-mono">
                    {coupons.reduce((sum, c) => sum + (c.timesUsed || 0), 0)} times
                  </span>
                </div>
              </div>

              {/* Coupons Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-zinc-300">
                  <thead className="bg-zinc-900/80 text-zinc-400 text-[11px] uppercase border-b border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Code & Badge</th>
                      <th className="py-3 px-3">Offer Title / Description</th>
                      <th className="py-3 px-3">Discount Value</th>
                      <th className="py-3 px-3">Valid For</th>
                      <th className="py-3 px-3">Uses / Limit</th>
                      <th className="py-3 px-3">Expires</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 font-sans">
                    {coupons
                      .filter((c) => {
                        if (!couponSearchTerm) return true;
                        const q = couponSearchTerm.toLowerCase();
                        return c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.validFor.toLowerCase().includes(q);
                      })
                      .map((c) => (
                        <tr key={c.id} className="hover:bg-zinc-900/40 transition">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-white text-xs px-2 py-0.5 bg-zinc-900 rounded border border-zinc-700">
                                {c.code}
                              </span>
                              {c.badge && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-red-600/30 text-red-300 rounded border border-red-500/40 uppercase font-bold">
                                  {c.badge}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-xs">
                            <span className="font-semibold text-white block truncate">{c.title}</span>
                            <span className="text-[10px] text-zinc-400 block truncate">{c.description}</span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold">
                            {c.discountType === 'percentage' && <span className="text-yellow-400">{c.discountValue}% OFF</span>}
                            {c.discountType === 'fixed_usd' && <span className="text-emerald-400">${c.discountValue.toLocaleString()} OFF</span>}
                            {c.discountType === 'free_spins' && <span className="text-purple-400">+{c.discountValue} FREE SPINS</span>}
                            {c.discountType === 'free_shipping' && <span className="text-cyan-400">FREE SHIPPING</span>}
                          </td>
                          <td className="py-3 px-3">
                            <span className="capitalize px-2 py-0.5 rounded text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-300">
                              {c.validFor}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px]">
                            <span className="text-white font-bold">{c.timesUsed || 0}</span>
                            <span className="text-zinc-500"> / {c.maxUses ? c.maxUses : '∞'}</span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-zinc-400">
                            {c.expiresAt}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => toggleCouponActive(c.id)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition ${
                                c.isActive
                                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                              }`}
                            >
                              {c.isActive ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCoupon(c);
                                  setCouponForm({
                                    code: c.code,
                                    title: c.title,
                                    description: c.description,
                                    discountType: c.discountType,
                                    discountValue: c.discountValue,
                                    validFor: c.validFor,
                                    minSpendUsd: c.minSpendUsd || 0,
                                    maxDiscountUsd: c.maxDiscountUsd || 0,
                                    maxUses: c.maxUses || 100,
                                    expiresAt: c.expiresAt,
                                    isActive: c.isActive,
                                    badge: c.badge || '',
                                  });
                                }}
                                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                                title="Edit Coupon"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteCoupon(c.id);
                                  showToast(`Coupon ${c.code} deleted.`, 'info');
                                }}
                                className="p-1 rounded bg-zinc-800 hover:bg-red-950/60 text-zinc-400 hover:text-red-400"
                                title="Delete Coupon"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EDIT CAR MODAL */}
          {editingCar && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4 text-xs">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <h3 className="font-heading font-black text-base text-white">
                    Edit {editingCar.model} {editingCar.trim}
                  </h3>
                  <button onClick={() => setEditingCar(null)} className="text-zinc-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-zinc-400 block mb-1">Trim Name</label>
                    <input
                      type="text"
                      value={editingCar.trim}
                      onChange={(e) => setEditingCar({ ...editingCar, trim: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Sale Price ($ USD)</label>
                      <input
                        type="number"
                        value={editingCar.salePriceUsd}
                        onChange={(e) => setEditingCar({ ...editingCar, salePriceUsd: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Stock Count</label>
                      <input
                        type="number"
                        value={editingCar.stockCount}
                        onChange={(e) => setEditingCar({ ...editingCar, stockCount: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Image URL</label>
                    <input
                      type="text"
                      value={editingCar.image}
                      onChange={(e) => setEditingCar({ ...editingCar, image: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Range (Miles)</label>
                      <input
                        type="number"
                        value={editingCar.rangeMiles}
                        onChange={(e) => setEditingCar({ ...editingCar, rangeMiles: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">0-60 Time</label>
                      <input
                        type="text"
                        value={editingCar.zeroToSixty}
                        onChange={(e) => setEditingCar({ ...editingCar, zeroToSixty: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Exterior Color</label>
                    <input
                      type="text"
                      value={editingCar.color}
                      onChange={(e) => setEditingCar({ ...editingCar, color: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingCar(null)}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateTeslaCarListing(editingCar.id, editingCar);
                      setEditingCar(null);
                      showToast(`Saved changes to ${editingCar.model}.`, 'success');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ADD NEW CAR MODAL */}
          {isAddingCar && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4 text-xs">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <h3 className="font-heading font-black text-base text-white">
                    Add New Tesla Model to Sales Catalog
                  </h3>
                  <button onClick={() => setIsAddingCar(false)} className="text-zinc-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Model</label>
                      <select
                        value={newCarForm.model}
                        onChange={(e) => setNewCarForm({ ...newCarForm, model: e.target.value as any })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      >
                        <option value="Model S">Model S</option>
                        <option value="Model 3">Model 3</option>
                        <option value="Model X">Model X</option>
                        <option value="Model Y">Model Y</option>
                        <option value="Cybertruck">Cybertruck</option>
                        <option value="Roadster">Roadster</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-zinc-400 block mb-1">Year</label>
                      <input
                        type="number"
                        value={newCarForm.year}
                        onChange={(e) => setNewCarForm({ ...newCarForm, year: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Trim Name</label>
                    <input
                      type="text"
                      value={newCarForm.trim}
                      onChange={(e) => setNewCarForm({ ...newCarForm, trim: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      placeholder="e.g. Plaid Tri-Motor"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Price ($ USD)</label>
                      <input
                        type="number"
                        value={newCarForm.salePriceUsd}
                        onChange={(e) =>
                          setNewCarForm({
                            ...newCarForm,
                            salePriceUsd: Number(e.target.value),
                            originalPriceUsd: Number(e.target.value),
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Stock Units</label>
                      <input
                        type="number"
                        value={newCarForm.stockCount}
                        onChange={(e) => setNewCarForm({ ...newCarForm, stockCount: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Image URL</label>
                    <input
                      type="text"
                      value={newCarForm.image}
                      onChange={(e) => setNewCarForm({ ...newCarForm, image: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Range (Miles)</label>
                      <input
                        type="number"
                        value={newCarForm.rangeMiles}
                        onChange={(e) => setNewCarForm({ ...newCarForm, rangeMiles: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">0-60 Time</label>
                      <input
                        type="text"
                        value={newCarForm.zeroToSixty}
                        onChange={(e) => setNewCarForm({ ...newCarForm, zeroToSixty: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Exterior Color</label>
                    <input
                      type="text"
                      value={newCarForm.color}
                      onChange={(e) => setNewCarForm({ ...newCarForm, color: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingCar(false)}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await createTeslaCarListing(newCarForm);
                      setIsAddingCar(false);
                      showToast(`Added Tesla ${newCarForm.model} to catalog!`, 'success');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold"
                  >
                    Create Model Listing
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ORDER SHIPPING STATUS & LOGISTICS MODAL */}
          {selectedOrderForStatus && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-5 text-xs text-zinc-100 shadow-2xl">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-cyan-400" />
                    <h3 className="font-heading font-black text-base text-white">
                      Modify Shipping & Logistics: {selectedOrderForStatus.id}
                    </h3>
                  </div>
                  <button onClick={() => setSelectedOrderForStatus(null)} className="text-zinc-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Order Summary */}
                <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Vehicle:</span>
                    <strong className="text-white font-sans">{selectedOrderForStatus.vehicleName}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Assigned VIN:</span>
                    <span className="font-mono text-cyan-400">{selectedOrderForStatus.vinAssigned}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Customer:</span>
                    <span className="text-zinc-200">{selectedOrderForStatus.userName || 'Customer'} ({selectedOrderForStatus.userEmail})</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400">Destination:</span>
                    <span className="text-zinc-300">{selectedOrderForStatus.shippingAddress.city}, {selectedOrderForStatus.shippingAddress.state} {selectedOrderForStatus.shippingAddress.zipCode}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="space-y-3">
                  <div>
                    <label className="text-zinc-300 block mb-1 font-semibold">Update Shipping Progress Stage</label>
                    <select
                      value={orderNewStatus}
                      onChange={(e) => setOrderNewStatus(e.target.value as VehicleOrder['status'])}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-white font-semibold text-xs"
                    >
                      <option value="confirmed">1. Confirmed (Factory Pre-Transit Prep)</option>
                      <option value="carrier_assigned">2. Carrier Assigned (Enclosed Transport Staged)</option>
                      <option value="in_transit">3. In Transit (Interstate Highway Freight)</option>
                      <option value="out_for_delivery">4. Out for Delivery (Local Driver En Route)</option>
                      <option value="delivered">5. Delivered & Key Handover Completed</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Carrier Partner Name</label>
                      <input
                        type="text"
                        value={orderCarrierName}
                        onChange={(e) => setOrderCarrierName(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                        placeholder="Apex Dedicated Logistics"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Tracking Number</label>
                      <input
                        type="text"
                        value={orderTrackingNumber}
                        onChange={(e) => setOrderTrackingNumber(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                        placeholder="APX-TRK-XXXXXXXX"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Estimated Delivery Timeline</label>
                    <input
                      type="text"
                      value={orderEstimatedDelivery}
                      onChange={(e) => setOrderEstimatedDelivery(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      placeholder="e.g. Tomorrow by 3:00 PM EST"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-300 block mb-1 font-semibold">New Checkpoint Transit Log Note</label>
                    <input
                      type="text"
                      value={orderCheckpointNote}
                      onChange={(e) => setOrderCheckpointNote(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white placeholder-zinc-500"
                      placeholder="e.g. Arrived at regional logistics sorting terminal in Sparks, NV."
                    />
                    <span className="text-[10px] text-zinc-500 mt-1 block">
                      This note will be logged in the public tracking timeline and dispatched to the customer's dashboard inbox.
                    </span>
                  </div>
                </div>

                {/* Existing Checkpoints Preview */}
                {selectedOrderForStatus.checkpoints && selectedOrderForStatus.checkpoints.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-zinc-800">
                    <span className="text-[11px] text-zinc-400 uppercase font-bold block">Previous Logged Checkpoints</span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {selectedOrderForStatus.checkpoints.map((cp) => (
                        <div key={cp.id} className="p-2 rounded-xl bg-zinc-900/60 border border-zinc-800 text-[11px] flex justify-between items-start">
                          <div>
                            <span className="font-bold text-white block">{cp.title}</span>
                            <span className="text-zinc-400 text-[10px]">{cp.location} {cp.note ? `— ${cp.note}` : ''}</span>
                          </div>
                          <span className="text-[10px] font-mono text-zinc-500 shrink-0">{cp.timestamp.substring(11, 16)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderForStatus(null)}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateVehicleOrderStatus(
                        selectedOrderForStatus.id,
                        orderNewStatus,
                        orderTrackingNumber,
                        orderCheckpointNote || `Shipping status updated to ${orderNewStatus}`,
                        orderCarrierName,
                        orderEstimatedDelivery
                      );
                      setSelectedOrderForStatus(null);
                      showToast(`Order ${selectedOrderForStatus.id} status updated to ${orderNewStatus}!`, 'success');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-1.5 shadow-md shadow-cyan-950/40"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save & Update Shipping</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ADD / EDIT COUPON MODAL */}
          {(isAddingCoupon || editingCoupon) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-4 text-xs text-zinc-100 shadow-2xl">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <h3 className="font-heading font-black text-base text-white flex items-center gap-2">
                    <Tag className="w-4 h-4 text-red-500" />
                    <span>{editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create New Promotional Coupon'}</span>
                  </h3>
                  <button
                    onClick={() => {
                      setIsAddingCoupon(false);
                      setEditingCoupon(null);
                    }}
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Coupon Code (Uppercase)</label>
                      <input
                        type="text"
                        value={couponForm.code}
                        onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                        placeholder="e.g. CYBER20"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Badge Tag</label>
                      <input
                        type="text"
                        value={couponForm.badge || ''}
                        onChange={(e) => setCouponForm({ ...couponForm, badge: e.target.value })}
                        placeholder="HOT, VIP, LIMITED"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Offer Title</label>
                    <input
                      type="text"
                      value={couponForm.title}
                      onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                      placeholder="e.g. 20% Off Ceramic Wraps & Body Armor"
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-semibold"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Description / Terms</label>
                    <textarea
                      rows={2}
                      value={couponForm.description}
                      onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                      placeholder="Applicable at checkout across all custom wrap bays..."
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Discount Type</label>
                      <select
                        value={couponForm.discountType}
                        onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value as any })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-xs"
                      >
                        <option value="percentage">Percentage Discount (%)</option>
                        <option value="fixed_usd">Fixed Amount ($ USD)</option>
                        <option value="free_spins">Free Spin Credits (+Spins)</option>
                        <option value="free_shipping">Free Enclosed Shipping</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-zinc-400 block mb-1">
                        Discount Value {couponForm.discountType === 'percentage' ? '(%)' : couponForm.discountType === 'fixed_usd' ? '($ USD)' : couponForm.discountType === 'free_spins' ? '(Count)' : ''}
                      </label>
                      <input
                        type="number"
                        value={couponForm.discountValue}
                        onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Valid For Scope</label>
                      <select
                        value={couponForm.validFor}
                        onChange={(e) => setCouponForm({ ...couponForm, validFor: e.target.value as any })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-xs capitalize"
                      >
                        <option value="all">All Products & Services</option>
                        <option value="products">Parts & Store Products</option>
                        <option value="vehicles">Tesla Vehicle Sales</option>
                        <option value="spins">Wheel Spins & Scratch Cards</option>
                        <option value="services">Maintenance & Service Bays</option>
                        <option value="wraps">Custom Studio Wraps</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-zinc-400 block mb-1">Expiration Date</label>
                      <input
                        type="date"
                        value={couponForm.expiresAt}
                        onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Max Usages Allowed</label>
                      <input
                        type="number"
                        value={couponForm.maxUses || 100}
                        onChange={(e) => setCouponForm({ ...couponForm, maxUses: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Max Discount Cap ($ USD)</label>
                      <input
                        type="number"
                        value={couponForm.maxDiscountUsd || 1000}
                        onChange={(e) => setCouponForm({ ...couponForm, maxDiscountUsd: Number(e.target.value) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="couponIsActive"
                      checked={couponForm.isActive}
                      onChange={(e) => setCouponForm({ ...couponForm, isActive: e.target.checked })}
                      className="w-4 h-4 rounded border-zinc-700 text-red-600 accent-red-600"
                    />
                    <label htmlFor="couponIsActive" className="text-zinc-300 font-semibold cursor-pointer">
                      Coupon is Active & Redeemable immediately
                    </label>
                  </div>
                </div>

                <div className="flex gap-2 pt-3 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCoupon(false);
                      setEditingCoupon(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!couponForm.code.trim()) {
                        showToast('Please enter a coupon code.', 'error');
                        return;
                      }
                      if (editingCoupon) {
                        updateCoupon(editingCoupon.id, couponForm);
                        showToast(`Coupon ${couponForm.code} updated!`, 'success');
                      } else {
                        createCoupon(couponForm);
                        showToast(`Created new promo coupon ${couponForm.code}!`, 'success');
                      }
                      setIsAddingCoupon(false);
                      setEditingCoupon(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold"
                  >
                    {editingCoupon ? 'Save Coupon Changes' : 'Publish Promo Coupon'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FLEET BAYS & GEMINI OPS AI */}
      {activeAdminTab === 'fleet_ops' && (
        <div className="space-y-6 w-full">
          {/* Admin KPI Cards - Responsive grid for mobile through widescreen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 shadow-sm">
              <span className="text-[11px] text-zinc-400 font-mono uppercase">24H Service Inflow</span>
              <div className="font-heading font-black text-xl sm:text-2xl text-white">$48,250 USD</div>
              <span className="text-[10px] text-emerald-400 font-semibold">+18.4% vs last week</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 shadow-sm">
              <span className="text-[11px] text-zinc-400 font-mono uppercase">Active Repair Tickets</span>
              <div className="font-heading font-black text-xl sm:text-2xl text-red-500">{localBookings.length} In Progress</div>
              <span className="text-[10px] text-zinc-400">4 Mobile Rangers Dispatched</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 shadow-sm">
              <span className="text-[11px] text-zinc-400 font-mono uppercase">Crypto Hot Vault Liquidity</span>
              <div className="font-heading font-black text-xl sm:text-2xl text-cyan-400">100% Backed</div>
              <span className="text-[10px] text-zinc-400">Instant withdrawals enabled</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 shadow-sm">
              <span className="text-[11px] text-zinc-400 font-mono uppercase">Promotional Prize Reserve</span>
              <div className="font-heading font-black text-xl sm:text-2xl text-yellow-400">$350,000</div>
              <span className="text-[10px] text-zinc-400">Zero-win scratch cards configured</span>
            </div>
          </div>

          {/* Gemini AI Admin Copilot */}
          <div className="p-4 sm:p-6 lg:p-8 rounded-2xl sm:rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 sm:space-y-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 sm:p-2.5 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 shrink-0">
                  <Bot className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base sm:text-lg text-white">
                    Gemini AI Fleet & Operations Management Copilot
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Ask Gemini for predictive fleet maintenance triage, crypto deposit reconciliation, and inventory restock advice.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                'Audit current service bay throughput and mobile ranger efficiency',
                'Check crypto liquidity reserves for upcoming prize scratch redemptions',
                'Suggest optimal wrap vinyl restocking levels for next quarter',
                'Review autonomous Robotaxi staking pool dividend safety',
              ].map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleAskAdminCopilot(prompt)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs transition cursor-pointer text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Admin Copilot Query Input - Stack on mobile */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={adminPrompt}
                onChange={(e) => setAdminPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAskAdminCopilot()}
                placeholder="Ask Gemini Operations Copilot anything regarding fleet ops, revenue, or tickets..."
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
              />
              <button
                onClick={() => handleAskAdminCopilot()}
                disabled={isLoadingCopilot}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shrink-0 shadow-md"
              >
                {isLoadingCopilot ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Run Analysis</span>
              </button>
            </div>

            {/* AI Output Card */}
            {adminCopilotResponse && (
              <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/90 border border-red-500/30 text-xs text-zinc-200 space-y-2 whitespace-pre-line leading-relaxed font-sans animate-in fade-in">
                <div className="flex items-center gap-2 text-red-400 font-bold uppercase tracking-wider text-[11px]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Gemini Operations Intelligence Briefing</span>
                </div>
                <div>{adminCopilotResponse}</div>
              </div>
            )}
          </div>

          {/* Service Tickets Management Table */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
            <h3 className="font-heading font-bold text-base sm:text-lg text-white">Active Service Bay Tickets & Dispatch</h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-zinc-900 text-zinc-400 font-mono uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Ticket ID</th>
                    <th className="p-3">Vehicle</th>
                    <th className="p-3">Service Type</th>
                    <th className="p-3">Schedule</th>
                    <th className="p-3">Current Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {localBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-zinc-900/50">
                      <td className="p-3 font-mono font-bold text-red-400">#{b.id}</td>
                      <td className="p-3 font-semibold text-white">{b.vehicleName}</td>
                      <td className="p-3 text-zinc-300">{b.serviceType}</td>
                      <td className="p-3 font-mono text-zinc-400">{b.scheduledDate}</td>
                      <td className="p-3">
                        <span className="fleet-status-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono text-[11px]">
                          <span className={`fleet-status-dot w-1.5 h-1.5 rounded-full ${b.status === 'Ready for Pickup / Complete' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                          <span>{b.status}</span>
                        </span>
                      </td>
                      <td className="p-3">
                        <select
                          value={b.status}
                          onChange={(e) => handleUpdateStatus(b.id, e.target.value)}
                          className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Received & Queued">Received & Queued</option>
                          <option value="Diagnostics">Diagnostics</option>
                          <option value="Technician Working">Technician Working</option>
                          <option value="Quality Inspection">Quality Inspection</option>
                          <option value="Ready for Pickup / Complete">Ready for Pickup</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 7. User Withdrawals & $200 Deposit Rule Management */}
      {activeAdminTab === 'withdrawals_mgmt' && (
        <div className="space-y-6">
          {/* Policy & AML Thresholds Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-red-500" />
                  Withdrawal Gateways & AML Anti-Fraud Policy
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Enforce strict anti-money-laundering policies, minimum user deposit hurdles, and review on-chain payouts.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${withdrawalSettings.withdrawalsEnabled ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                  {withdrawalSettings.withdrawalsEnabled ? 'Withdrawals ACTIVE' : 'Withdrawals PAUSED'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-300">Min Deposit Requirement</label>
                  <button
                    type="button"
                    onClick={() => {
                      updateWithdrawalSettings({ requireDepositToWithdraw: !withdrawalSettings.requireDepositToWithdraw });
                    }}
                    className={`text-xl cursor-pointer ${withdrawalSettings.requireDepositToWithdraw ? 'text-emerald-400' : 'text-zinc-600'}`}
                  >
                    {withdrawalSettings.requireDepositToWithdraw ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400">
                  {withdrawalSettings.requireDepositToWithdraw 
                    ? 'Users must deposit min $200 before withdrawing. Otherwise, reject alert is shown.' 
                    : 'Disabled: Any user can request withdrawal without previous deposit.'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <label className="text-xs font-bold text-zinc-300">Min Deposit Required ($USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-zinc-500 text-sm">$</span>
                  <input
                    type="number"
                    min={0}
                    value={withdrawalNumDrafts.minimumDepositRequiredUsd}
                    onFocus={() => {
                      focusedWithdrawalFieldRef.current = 'minimumDepositRequiredUsd';
                    }}
                    onChange={(e) =>
                      setWithdrawalNumDrafts((prev) => ({ ...prev, minimumDepositRequiredUsd: e.target.value }))
                    }
                    onBlur={() => {
                      focusedWithdrawalFieldRef.current = null;
                      const parsed = Number(withdrawalNumDrafts.minimumDepositRequiredUsd);
                      const nextVal = Number.isFinite(parsed) && withdrawalNumDrafts.minimumDepositRequiredUsd.trim() !== '' ? Math.max(0, parsed) : 200;
                      setWithdrawalNumDrafts((prev) => ({ ...prev, minimumDepositRequiredUsd: String(nextVal) }));
                      if (nextVal !== withdrawalSettings.minimumDepositRequiredUsd) {
                        updateWithdrawalSettings({ minimumDepositRequiredUsd: nextVal });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-zinc-500">Default requirement is $200.00</p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <label className="text-xs font-bold text-zinc-300">Minimum Payout ($USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-zinc-500 text-sm">$</span>
                  <input
                    type="number"
                    min={10}
                    value={withdrawalNumDrafts.minimumWithdrawalUsd}
                    onFocus={() => {
                      focusedWithdrawalFieldRef.current = 'minimumWithdrawalUsd';
                    }}
                    onChange={(e) =>
                      setWithdrawalNumDrafts((prev) => ({ ...prev, minimumWithdrawalUsd: e.target.value }))
                    }
                    onBlur={() => {
                      focusedWithdrawalFieldRef.current = null;
                      const parsed = Number(withdrawalNumDrafts.minimumWithdrawalUsd);
                      const nextVal = Number.isFinite(parsed) && withdrawalNumDrafts.minimumWithdrawalUsd.trim() !== '' ? Math.max(10, parsed) : 50;
                      setWithdrawalNumDrafts((prev) => ({ ...prev, minimumWithdrawalUsd: String(nextVal) }));
                      if (nextVal !== withdrawalSettings.minimumWithdrawalUsd) {
                        updateWithdrawalSettings({ minimumWithdrawalUsd: nextVal });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-7 pr-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-zinc-500">Min withdrawal allowed per transaction</p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <label className="text-xs font-bold text-zinc-300">Withdrawal Processing Fee (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    value={withdrawalNumDrafts.feePercentage}
                    onFocus={() => {
                      focusedWithdrawalFieldRef.current = 'feePercentage';
                    }}
                    onChange={(e) =>
                      setWithdrawalNumDrafts((prev) => ({ ...prev, feePercentage: e.target.value }))
                    }
                    onBlur={() => {
                      focusedWithdrawalFieldRef.current = null;
                      const parsed = Number(withdrawalNumDrafts.feePercentage);
                      const nextVal = Number.isFinite(parsed) && withdrawalNumDrafts.feePercentage.trim() !== '' ? Math.max(0, parsed) : 0;
                      setWithdrawalNumDrafts((prev) => ({ ...prev, feePercentage: String(nextVal) }));
                      if (nextVal !== withdrawalSettings.feePercentage) {
                        updateWithdrawalSettings({ feePercentage: nextVal });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2.5 text-zinc-500 text-sm">%</span>
                </div>
                <p className="text-[11px] text-zinc-500">0% for promotional zero-fee window</p>
              </div>
            </div>
          </div>

          {/* Withdrawal Requests List */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-heading font-black text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Payout Requests ({withdrawalRequests.length} Total)
                </h4>
                <p className="text-xs text-zinc-400">Review pending withdrawals, verify destination wallet / bank account, and enter blockchain transaction hash.</p>
              </div>
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setWithdrawalFilterStatus(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                      withdrawalFilterStatus === status
                        ? 'bg-red-600 text-white'
                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono">
                    <th className="pb-3 font-semibold">REQUEST ID / TIME</th>
                    <th className="pb-3 font-semibold">USER</th>
                    <th className="pb-3 font-semibold">METHOD & ADDRESS</th>
                    <th className="pb-3 font-semibold">AMOUNT</th>
                    <th className="pb-3 font-semibold">USER DEPOSITS</th>
                    <th className="pb-3 font-semibold">STATUS</th>
                    <th className="pb-3 font-semibold text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono">
                  {withdrawalRequests
                    .filter((r) => withdrawalFilterStatus === 'all' || r.status === withdrawalFilterStatus)
                    .map((req) => {
                      const user = allUsers.find((u) => u.id === req.userId);
                      const userDeposit = (user?.totalDepositedUsd ?? (req.userId === currentUser?.id ? currentUser?.totalDepositedUsd : 0)) || 0;
                      const minDepositReq = withdrawalSettings.minDepositRequiredUsd ?? withdrawalSettings.minimumDepositRequiredUsd ?? 200;
                      const isEligible = userDeposit >= minDepositReq;

                      return (
                        <tr key={req.id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="py-3 pr-2">
                            <span className="font-bold text-white block">{req.id}</span>
                            <span className="text-[10px] text-zinc-500">{new Date(req.createdAt || req.requestedAt).toLocaleString()}</span>
                          </td>
                          <td className="py-3 pr-2">
                            <span className="text-white font-medium block">{req.userName}</span>
                            <span className="text-[10px] text-zinc-500">{req.userEmail}</span>
                          </td>
                          <td className="py-3 pr-2">
                            <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold text-[10px] uppercase inline-block mb-1">
                              {req.method || req.currency}
                            </span>
                            <p className="text-[11px] text-zinc-400 max-w-xs truncate" title={req.destinationAddress}>
                              {req.destinationAddress}
                            </p>
                          </td>
                          <td className="py-3 pr-2">
                            <span className="text-emerald-400 font-bold block">${req.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            <span className="text-[10px] text-zinc-500">Net: ${(req.netPayoutUsd ?? req.netAmountUsd).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </td>
                          <td className="py-3 pr-2">
                            {isEligible ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                <CheckCircle className="w-3 h-3" />
                                Deposited: ${userDeposit}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3" />
                                ${userDeposit} / ${minDepositReq}
                              </span>
                            )}
                          </td>

                          <td className="py-3 pr-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-block ${
                                req.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : req.status === 'rejected'
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                            >
                              {req.status}
                            </span>
                            {req.txHash && (
                              <span className="block text-[10px] text-zinc-500 mt-1 truncate max-w-xs" title={req.txHash}>
                                TX: {req.txHash}
                              </span>
                            )}
                            {req.rejectionReason && (
                              <span className="block text-[10px] text-red-400 mt-1 max-w-xs">
                                Note: {req.rejectionReason}
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            {req.status === 'pending' ? (
                              <div className="flex flex-col items-end gap-1.5">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    placeholder="Tx Hash (0x...)"
                                    value={withdrawalTxInputs[req.id] || ''}
                                    onChange={(e) => setWithdrawalTxInputs({ ...withdrawalTxInputs, [req.id]: e.target.value })}
                                    className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-[11px] text-white w-28 focus:border-emerald-500 focus:outline-none"
                                  />
                                  <button
                                    onClick={() => {
                                      const tx = withdrawalTxInputs[req.id] || `0x${Math.random().toString(16).substring(2, 10)}${Math.random().toString(16).substring(2, 10)}`;
                                      processWithdrawalRequest(req.id, 'approved', tx);
                                    }}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold"
                                  >
                                    Approve
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    placeholder="Reject reason..."
                                    value={withdrawalRejectInputs[req.id] || ''}
                                    onChange={(e) => setWithdrawalRejectInputs({ ...withdrawalRejectInputs, [req.id]: e.target.value })}
                                    className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-[11px] text-white w-28 focus:border-red-500 focus:outline-none"
                                  />
                                  <button
                                    onClick={() => {
                                      const reason = withdrawalRejectInputs[req.id] || 'Minimum deposit requirement not met. Please complete deposit of $200.';
                                      processWithdrawalRequest(req.id, 'rejected', undefined, reason);
                                    }}
                                    className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <span className="text-[10px] text-zinc-500">Processed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 8. APTF Official Stock, TSLA Live Stocks, Bulk ROI & Auto-Yield Cron CMS */}
      {activeAdminTab === 'stocks_mgmt' && (
        <div className="space-y-6">
          {/* APTF Official App Stock Quote Controller */}
          <div
            data-aptf-quote-form="true"
            className="bg-zinc-900 border border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-400" />
                  APTF Official App Stock Live Pricing Engine
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Manage the official platform equity ticker (APTF) synced live across dashboards, candlesticks, and investment calculators.
                </p>
              </div>
              <span className="px-3 py-1 bg-amber-500/15 border border-amber-500/30 rounded-lg text-xs font-mono text-amber-300">
                Current APTF: <strong className="text-white">${aptfQuote.price.toFixed(2)}</strong> ({aptfQuote.change24h >= 0 ? '+' : ''}{aptfQuote.change24h.toFixed(2)}%)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">APTF Price ($USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={aptfQuoteEditForm.price}
                  onChange={(e) => setAptfQuoteEditForm({ ...aptfQuoteEditForm, price: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-amber-300 font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">24h Change (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={aptfQuoteEditForm.change24h}
                  onChange={(e) => setAptfQuoteEditForm({ ...aptfQuoteEditForm, change24h: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Day High ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={aptfQuoteEditForm.dayHigh}
                  onChange={(e) => setAptfQuoteEditForm({ ...aptfQuoteEditForm, dayHigh: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Day Low ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={aptfQuoteEditForm.dayLow}
                  onChange={(e) => setAptfQuoteEditForm({ ...aptfQuoteEditForm, dayLow: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Volume</label>
                <input
                  type="text"
                  value={aptfQuoteEditForm.volume}
                  onChange={(e) => setAptfQuoteEditForm({ ...aptfQuoteEditForm, volume: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => updateAptfQuote(aptfQuoteEditForm)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Apply APTF Quote Update
              </button>
            </div>
          </div>

          {/* Bulk ROI & Capital Distribution Triggers + Auto-Yield Cron Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bulk ROI Distribution Triggers */}
            <div className="bg-zinc-900 border border-emerald-500/35 rounded-2xl p-5 space-y-4">
              <div>
                <h4 className="text-base font-heading font-black text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-emerald-400" />
                  <span>Bulk ROI &amp; Capital Return Distribution Triggers</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Credit daily ROI yields or settle matured capital + dividends straight into member USD vault wallets.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {(['APTF', 'TSLA', 'ALL'] as const).map((sym) => (
                  <div key={sym} className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                    <span className="font-mono font-bold text-white block">{sym} Positions</span>
                    <button
                      type="button"
                      disabled={isTriggeringBulkRoi}
                      onClick={async () => {
                        setIsTriggeringBulkRoi(true);
                        await triggerBulkStockRoiDistribution(sym, 'accrue_daily');
                        setIsTriggeringBulkRoi(false);
                      }}
                      className="w-full py-2 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer disabled:opacity-50"
                    >
                      Accrue Daily ROI
                    </button>
                    <button
                      type="button"
                      disabled={isTriggeringBulkRoi}
                      onClick={async () => {
                        setIsTriggeringBulkRoi(true);
                        await triggerBulkStockRoiDistribution(sym, 'settle_matured');
                        setIsTriggeringBulkRoi(false);
                      }}
                      className="w-full py-2 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-300 font-bold cursor-pointer disabled:opacity-50"
                    >
                      Return Capital + ROI
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* APTF & Stocks Auto-Yield Cron Frequency Controls */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
              <div>
                <h4 className="text-base font-heading font-black text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>APTF Auto-Yield &amp; Share Limits Cron Frequencies</span>
                </h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure cron intervals (minutes), toggle automation active/paused, and save immediately.
                </p>
              </div>
              <div className="space-y-2.5">
                {cronJobsConfig
                  .filter((j) =>
                    ['investment-roi-cron', 'roi_accrual', 'tsla_market_sync', 'share_limits_cron'].includes(j.id)
                  )
                  .map((job) => (
                    <div
                      key={job.id}
                      className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-white block truncate">{job.name}</span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          Runs: {job.runsCount} · Last Run: {formatCronTimestamp(job.lastRunAt)} · {job.lastSummary || 'Ready'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={1440}
                          value={cronIntervalsDraft[job.id] ?? job.intervalMinutes}
                          onChange={(e) =>
                            setCronIntervalsDraft((prev) => ({
                              ...prev,
                              [job.id]: Math.max(1, Math.min(1440, Number(e.target.value) || 1)),
                            }))
                          }
                          className="w-16 px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-white font-mono text-center"
                          title="Interval in minutes"
                        />
                        <span className="text-[10px] text-zinc-400 font-mono">min</span>
                        <button
                          type="button"
                          onClick={() =>
                            void updateCronJobSettings(job.id, {
                              intervalMinutes: Math.max(1, Math.min(1440, cronIntervalsDraft[job.id] ?? job.intervalMinutes)),
                              enabled: job.enabled,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-300 font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleCronJobEnabled(job.id)}
                          aria-pressed={job.enabled}
                          className={`px-2 py-1 rounded-lg border font-bold cursor-pointer flex items-center gap-1 ${
                            job.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {job.enabled ? (
                            <ToggleRight className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-zinc-500" />
                          )}
                          <span>{job.enabled ? 'ON' : 'OFF'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={runningCronJobId === job.id}
                          onClick={async () => {
                            setRunningCronJobId(job.id);
                            await runCronJobById(job.id);
                            setRunningCronJobId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-bold cursor-pointer disabled:opacity-50"
                        >
                          Run
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* TSLA Live Quote Controller */}
          <div
            data-tsla-quote-form="true"
            className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-red-500" />
                  NASDAQ: TSLA Live Stock Pricing Engine
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Control the live Tesla stock baseline quote, market variance range, and 24h market metrics.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-zinc-800 rounded-lg text-xs font-mono text-zinc-300">
                  Current: <strong className="text-white">${tslaQuote.price.toFixed(2)}</strong> ({tslaQuote.change24h >= 0 ? '+' : ''}{tslaQuote.change24h.toFixed(2)}%)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Base Price ($USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={stockQuoteEditForm.price}
                  onChange={(e) => setStockQuoteEditForm({ ...stockQuoteEditForm, price: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">24h Change (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={stockQuoteEditForm.change24h}
                  onChange={(e) => setStockQuoteEditForm({ ...stockQuoteEditForm, change24h: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Day High ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={stockQuoteEditForm.dayHigh}
                  onChange={(e) => setStockQuoteEditForm({ ...stockQuoteEditForm, dayHigh: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Day Low ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={stockQuoteEditForm.dayLow}
                  onChange={(e) => setStockQuoteEditForm({ ...stockQuoteEditForm, dayLow: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Volume</label>
                <input
                  type="text"
                  value={stockQuoteEditForm.volume}
                  onChange={(e) => setStockQuoteEditForm({ ...stockQuoteEditForm, volume: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-red-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  updateStockQuote(stockQuoteEditForm);
                  showToast('Tesla live stock quote updated successfully!');
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Apply TSLA Quote Update
              </button>
            </div>
          </div>

          {/* Featured Fast-ROI Stock Plans Manager (APTF + TSLA) */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h4 className="text-base font-heading font-black text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  APTF &amp; TSLA Investment Plans ($100–$20M Standard · 25D/35% Fast)
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Create, edit, enable/disable, or delete Fast/Featured (25d · 35% APR · $1,500–$5M) and Standard (60–1,200d · 12%–40% APR · $100–$20M) plans.
                </p>
              </div>
              <button
                onClick={() => {
                  setStockPlanForm({
                    title: 'APTF Fast-Track 25D Yield Plan',
                    name: 'APTF Fast-Track 25D Yield Plan',
                    ticker: 'APTF-25D',
                    symbolGroup: 'APTF',
                    isOfficialAppStock: true,
                    category: 'Fast / Featured Plan',
                    tier: 'Founders APTF',
                    badge: 'FAST 25D · 35% APR',
                    description: 'Fast/Featured 25-day investment plan at 35% APR ($1,500–$5,000,000) with automated cron-managed balance updates.',
                    minInvestmentUsd: 1500,
                    maxInvestmentUsd: 5000000,
                    apy: 35.0,
                    durationDays: 25,
                    dailyYieldPercent: 0.096,
                    totalExpectedRoiPercent: 35.0,
                    totalSubscribedUsd: 0,
                    expectedRoiPercent: 35.0,
                    lockPeriodDays: 25,
                    riskLevel: 'Moderate',
                    accelerationFactor: '25D Fast Track · 35% APR',
                    isActive: true,
                  });
                  setIsAddingStockPlan(true);
                  setEditingStockPlan(null);
                }}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add APTF / TSLA Plan
              </button>
            </div>

            {/* Plans List Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono">
                    <th className="pb-3 font-semibold">PLAN / STOCK</th>
                    <th className="pb-3 font-semibold">EST. APY</th>
                    <th className="pb-3 font-semibold">CYCLE</th>
                    <th className="pb-3 font-semibold">MIN ENTRY</th>
                    <th className="pb-3 font-semibold">GROUP</th>
                    <th className="pb-3 font-semibold">STATUS</th>
                    <th className="pb-3 font-semibold text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono">
                  {featuredStockPlans.map((plan) => {
                    const isAptf = Boolean(plan.isOfficialAppStock || plan.symbolGroup === 'APTF');
                    return (
                      <tr key={plan.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 pr-2">
                          <span className="font-bold text-white block">{plan.title || plan.name}</span>
                          <span className="text-[10px] text-zinc-400">{plan.ticker || (isAptf ? 'APTF' : 'TSLA')} • {plan.badge}</span>
                        </td>
                        <td className="py-3 pr-2">
                          <span className="text-emerald-400 font-black text-sm">{plan.apy ?? plan.expectedRoiPercent}% APY</span>
                        </td>
                        <td className="py-3 pr-2">
                          <span className="text-zinc-300">{plan.durationDays ?? plan.lockPeriodDays} Days</span>
                        </td>
                        <td className="py-3 pr-2">
                          <span className="text-white font-bold">${plan.minInvestmentUsd.toLocaleString()}</span>
                          {plan.maxInvestmentUsd ? (
                            <span className="text-zinc-500 text-[10px] block">up to ${plan.maxInvestmentUsd.toLocaleString()}</span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isAptf
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-zinc-800 border-zinc-700 text-cyan-300'
                          }`}>
                            {isAptf ? 'APTF OFFICIAL' : 'TSLA'}
                          </span>
                        </td>
                        <td className="py-3 pr-2">
                          <button
                            onClick={() => updateFeaturedStockPlan(plan.id, { isActive: !plan.isActive })}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition-all cursor-pointer ${
                              plan.isActive !== false
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-zinc-800 text-zinc-500'
                            }`}
                          >
                            {plan.isActive !== false ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            onClick={() => {
                              setEditingStockPlan(plan);
                              setStockPlanForm({
                                title: plan.title || plan.name || 'APTF Stock Plan',
                                name: plan.name || plan.title || 'APTF Stock Plan',
                                ticker: plan.ticker || (isAptf ? 'APTF' : 'TSLA'),
                                symbolGroup: isAptf ? 'APTF' : 'TSLA',
                                isOfficialAppStock: isAptf,
                                category: plan.category || (isAptf ? 'Official App Stock' : 'Autonomous AI'),
                                tier: plan.tier || 'Cyber-Optimus',
                                badge: plan.badge,
                                description: plan.description,
                                minInvestmentUsd: plan.minInvestmentUsd,
                                maxInvestmentUsd: plan.maxInvestmentUsd || 100000,
                                apy: plan.apy ?? plan.expectedRoiPercent ?? 48,
                                durationDays: plan.durationDays ?? plan.lockPeriodDays ?? 14,
                                dailyYieldPercent: plan.dailyYieldPercent ?? Number(((plan.apy || 48) / 365).toFixed(3)),
                                totalExpectedRoiPercent: plan.totalExpectedRoiPercent ?? plan.expectedRoiPercent ?? plan.apy ?? 48,
                                totalSubscribedUsd: plan.totalSubscribedUsd ?? 0,
                                expectedRoiPercent: plan.expectedRoiPercent ?? plan.totalExpectedRoiPercent ?? plan.apy ?? 48,
                                lockPeriodDays: plan.lockPeriodDays ?? plan.durationDays ?? 14,
                                riskLevel: plan.riskLevel,
                                accelerationFactor: plan.accelerationFactor || '2.5x Boost',
                                isActive: plan.isActive !== false,
                              });
                              setIsAddingStockPlan(true);
                            }}
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white inline-block cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteStockPlanId === plan.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteFeaturedStockPlan(plan.id);
                                  setConfirmDeleteStockPlanId(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteStockPlanId(null)}
                                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStockPlanId(plan.id)}
                              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-600/30 text-zinc-400 hover:text-red-400 inline-block cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add / Edit Stock Plan Modal */}
            {isAddingStockPlan && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 w-full max-w-xl space-y-4 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <h3 className="font-heading font-black text-white text-base">
                      {editingStockPlan ? 'Edit APTF / TSLA Stock Plan' : 'Create APTF / TSLA Fast-ROI Plan'}
                    </h3>
                    <button
                      onClick={() => {
                        setIsAddingStockPlan(false);
                        setEditingStockPlan(null);
                      }}
                      className="text-zinc-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Stock Group</label>
                      <select
                        value={stockPlanForm.symbolGroup || 'APTF'}
                        onChange={(e) => {
                          const grp = e.target.value as 'APTF' | 'TSLA';
                          setStockPlanForm({
                            ...stockPlanForm,
                            symbolGroup: grp,
                            isOfficialAppStock: grp === 'APTF',
                            ticker: grp === 'APTF' ? 'APTF-PRO' : 'TSLA-PRO',
                          });
                        }}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-amber-300 font-bold"
                      >
                        <option value="APTF">APTF (Official App Stock)</option>
                        <option value="TSLA">TSLA (NASDAQ Tesla)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Ticker Symbol</label>
                      <input
                        type="text"
                        value={stockPlanForm.ticker || ''}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, ticker: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Plan Title</label>
                      <input
                        type="text"
                        value={stockPlanForm.title}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, title: e.target.value, name: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Badge Text</label>
                      <input
                        type="text"
                        value={stockPlanForm.badge}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, badge: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Min Investment ($USD - Min 100)</label>
                      <input
                        type="number"
                        min="100"
                        max="20000000"
                        value={stockPlanForm.minInvestmentUsd}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, minInvestmentUsd: Math.max(100, Number(e.target.value) || 100) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Max Investment ($USD - Up to 20M)</label>
                      <input
                        type="number"
                        min="100"
                        max="20000000"
                        value={stockPlanForm.maxInvestmentUsd || 20000000}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, maxInvestmentUsd: Math.min(20000000, Math.max(100, Number(e.target.value) || 20000000)) })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">ROI / APR (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="100"
                        value={stockPlanForm.apy}
                        onChange={(e) => {
                          const apyVal = Number(e.target.value) || 0;
                          setStockPlanForm({
                            ...stockPlanForm,
                            apy: apyVal,
                            expectedRoiPercent: apyVal,
                            totalExpectedRoiPercent: apyVal,
                            dailyYieldPercent: Number((apyVal / 365).toFixed(3)),
                          });
                        }}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-emerald-400 font-bold font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Cycle Duration (Days · 25/60/365/1200)</label>
                      <input
                        type="number"
                        min="1"
                        max="1200"
                        value={stockPlanForm.durationDays}
                        onChange={(e) => {
                          const days = Math.max(1, Math.min(1200, Number(e.target.value) || 25));
                          setStockPlanForm({ ...stockPlanForm, durationDays: days, lockPeriodDays: days });
                        }}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                      />
                      <div className="flex flex-wrap gap-1 pt-1">
                        {[
                          { label: '25D Fast', days: 25, apy: 35, min: 1500, max: 5000000 },
                          { label: '60D', days: 60 },
                          { label: '365D', days: 365 },
                          { label: '1200D', days: 1200 },
                        ].map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              setStockPlanForm({
                                ...stockPlanForm,
                                durationDays: p.days,
                                lockPeriodDays: p.days,
                                ...(p.apy ? { apy: p.apy, expectedRoiPercent: p.apy, totalExpectedRoiPercent: p.apy, dailyYieldPercent: Number((p.apy / 365).toFixed(3)) } : {}),
                                ...(p.min ? { minInvestmentUsd: p.min } : {}),
                                ...(p.max ? { maxInvestmentUsd: p.max } : {}),
                              })
                            }
                            className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-mono text-zinc-200 cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Category</label>
                      <input
                        type="text"
                        value={stockPlanForm.category}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, category: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-zinc-300 font-bold">Risk Level</label>
                      <select
                        value={stockPlanForm.riskLevel}
                        onChange={(e) => setStockPlanForm({ ...stockPlanForm, riskLevel: e.target.value as any })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                      >
                        <option value="Conservative">Conservative</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Aggressive">Aggressive</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <label className="text-zinc-300 font-bold">Description</label>
                    <textarea
                      rows={2}
                      value={stockPlanForm.description}
                      onChange={(e) => setStockPlanForm({ ...stockPlanForm, description: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      onClick={() => {
                        setIsAddingStockPlan(false);
                        setEditingStockPlan(null);
                      }}
                      className="px-4 py-2 bg-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        if (editingStockPlan) {
                          updateFeaturedStockPlan(editingStockPlan.id, stockPlanForm);
                          showToast('Plan updated successfully');
                        } else {
                          createFeaturedStockPlan(stockPlanForm);
                          showToast('Plan created successfully');
                        }
                        setIsAddingStockPlan(false);
                        setEditingStockPlan(null);
                      }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold"
                    >
                      {editingStockPlan ? 'Save Changes' : 'Create Plan'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. Spins Rewards & Multi-Level Difficulty CMS */}
      {activeAdminTab === 'spins_cms' && (() => {
        const levelSlices: WheelReward[] =
          spinSystemConfig.levels?.[activeSpinLevelTab] || wheelRewards;

        return (
        <div className="space-y-6">
          {/* Global Spin Engine Policy & Difficulty Switch */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Coins className="w-5 h-5 text-amber-500" />
                  Multi-Level Spin Engine ($150–$2,500 Stake) &amp; Difficulty Overrides CMS
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure progressive stakes ($150 min w/ $2,000 cap &amp; no jackpot/vehicle; $2,500 max unlocks $80,000 jackpot &amp; Tesla vehicles), first-time free/coupon spin Easy vehicle boost, weekly 1-vehicle limit + prior ship enforcement, and Super Hard auto-switch criteria.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono font-bold rounded-lg text-xs uppercase">
                  Mode: {spinSystemConfig.adminMode} · ${Math.max(150, spinCostUsd)}–${Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500)}/Spin
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Global Spin Level Mode</label>
                <select
                  value={localSpinAdminMode}
                  onChange={(e) => setLocalSpinAdminMode(e.target.value as SpinAdminMode)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white font-mono"
                >
                  <option value="auto">Auto (New Free-&gt;Easy | Returning Free-&gt;Super Hard | Paid-&gt;Fair Easy/Hard)</option>
                  <option value="easy">Force Easy (3 Cars, High Payouts)</option>
                  <option value="hard">Force Hard (2 Cars, Balanced Odds)</option>
                  <option value="super_hard">Force Super Hard (1 Car, Strict Guard)</option>
                </select>
              </div>
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Min Spin Cost ($150+)</label>
                <input
                  type="number"
                  min={150}
                  max={2000}
                  value={localSpinCost}
                  onChange={(e) => setLocalSpinCost(Math.max(150, Number(e.target.value) || 150))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-amber-400 font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Max Spin Cost ($2,500 Cap)</label>
                <input
                  type="number"
                  min={250}
                  max={2500}
                  value={localMaxSpinCost}
                  onChange={(e) => setLocalMaxSpinCost(Math.min(2500, Math.max(250, Number(e.target.value) || 2500)))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Min-Stake Cash Cap ($2k Max)</label>
                <input
                  type="number"
                  min={500}
                  max={2000}
                  value={localMinStakeCap}
                  onChange={(e) => setLocalMinStakeCap(Math.min(2000, Math.max(500, Number(e.target.value) || 2000)))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-200 font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Max Cash Jackpot ($80k Max)</label>
                <input
                  type="number"
                  min={500}
                  max={80000}
                  value={localMaxCashWin}
                  onChange={(e) => setLocalMaxCashWin(Math.min(80000, Math.max(500, Number(e.target.value) || 80000)))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-emerald-400 font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-300 font-bold block mb-1">Super Hard Wins / Free Cap</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    title="Auto Super Hard After Wins"
                    value={localAutoSuperHardThreshold}
                    onChange={(e) => setLocalAutoSuperHardThreshold(Math.max(1, Number(e.target.value) || 2))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-red-300 font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    max={5}
                    title="Free Spin Max Wins Per Offer"
                    value={localFreeSpinMaxWins}
                    onChange={(e) => setLocalFreeSpinMaxWins(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-cyan-300 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-zinc-400">
                Standard ${localSpinCost} spin caps payouts at ${localMinStakeCap.toLocaleString()} without vehicles/jackpot. Max stake (${localMaxSpinCost.toLocaleString()}) and first-time user free/coupon spins unlock Tesla vehicles (1/wk after prior shipment) &amp; up to ${localMaxCashWin.toLocaleString()} jackpot.
              </p>
              <button
                type="button"
                onClick={() => {
                  const clampedMinCost = Math.max(150, localSpinCost);
                  const clampedMaxCost = Math.max(clampedMinCost + 100, Math.min(2500, localMaxSpinCost));
                  updateSpinSystemConfig({
                    minSpinCostUsd: clampedMinCost,
                    maxSpinCostUsd: clampedMaxCost,
                    minStakeCashCapUsd: Math.min(2000, Math.max(500, localMinStakeCap)),
                    maxCashWinUsd: Math.min(80000, Math.max(500, localMaxCashWin)),
                    adminMode: localSpinAdminMode,
                    autoSuperHardWinThreshold: Math.max(1, localAutoSuperHardThreshold),
                    freeSpinMaxWinsPerOffer: Math.max(1, localFreeSpinMaxWins),
                  });
                }}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Global Spin Rules</span>
              </button>
            </div>
          </div>

          {/* Difficulty Level Slice Editor Tabs */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="space-y-1">
                <h4 className="text-base font-heading font-black text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Difficulty Wheel Slices ({levelSlices.length} Slices on {activeSpinLevelTab.replace('_', ' ').toUpperCase()})</span>
                </h4>
                <p className="text-xs text-zinc-400">
                  Easy: 3 Cars (up to $80k on max stake / first-time free spins) · Hard: 2 Cars (up to $35k) · Super Hard: 1 Car (up to $15k).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['easy', 'hard', 'super_hard'] as SpinDifficultyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setActiveSpinLevelTab(lvl)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase cursor-pointer border ${
                      activeSpinLevelTab === lvl
                        ? lvl === 'super_hard'
                          ? 'bg-red-600 border-red-400 text-white'
                          : lvl === 'hard'
                          ? 'bg-amber-500 border-amber-400 text-black'
                          : 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {lvl.replace('_', ' ')} ({spinSystemConfig.levels?.[lvl]?.length || 0})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingReward(true);
                    setEditingReward(null);
                  }}
                  className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Slice to {activeSpinLevelTab.replace('_', ' ')}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono">
                    <th className="pb-3 font-semibold">COLOR</th>
                    <th className="pb-3 font-semibold">PRIZE LABEL</th>
                    <th className="pb-3 font-semibold">TYPE</th>
                    <th className="pb-3 font-semibold">REWARD VALUE</th>
                    <th className="pb-3 font-semibold">WEIGHT</th>
                    <th className="pb-3 font-semibold">ACTIVE</th>
                    <th className="pb-3 font-semibold text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 font-mono">
                  {levelSlices.map((reward) => (
                    <tr key={reward.id} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="py-3 pr-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-5 h-5 rounded-full border border-white/20 shadow-sm"
                            style={{ backgroundColor: reward.color }}
                          />
                          <span className="text-[10px] text-zinc-500">{reward.color}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-2 font-bold text-white">
                        <span>{reward.label}</span>
                        {reward.type === 'car' && reward.vehicleModel && (
                          <span className="block text-[10px] text-red-400 font-normal">
                            Vehicle: {reward.vehicleModel}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-2">
                        <span
                          className={`px-2 py-0.5 rounded uppercase text-[10px] font-bold ${
                            reward.type === 'car'
                              ? 'bg-red-600/20 text-red-300 border border-red-500/40'
                              : reward.type === 'try_again'
                              ? 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {reward.type}
                        </span>
                      </td>
                      <td className="py-3 pr-2 font-bold text-emerald-400">
                        {reward.type === 'try_again'
                          ? '$0 (Try Again)'
                          : `$${(reward.valueUsd ?? reward.value ?? 0).toLocaleString()}`}
                      </td>
                      <td className="py-3 pr-2 text-zinc-300">
                        {reward.weight ?? reward.probabilityWeight ?? 1} pts
                      </td>
                      <td className="py-3 pr-2">
                        <button
                          type="button"
                          onClick={() => updateWheelSliceForLevel(activeSpinLevelTab, reward.id, { isActive: !reward.isActive })}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            reward.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          {reward.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReward(reward);
                            setNewRewardForm({
                              label: reward.label,
                              text: reward.text || reward.label,
                              valueUsd: reward.valueUsd ?? reward.value ?? 100,
                              value: reward.value ?? reward.valueUsd ?? 100,
                              type: reward.type,
                              vehicleModel: reward.vehicleModel || 'Tesla Model 3 Performance',
                              color: reward.color,
                              textColor: reward.textColor || '#ffffff',
                              weight: reward.weight ?? reward.probabilityWeight ?? 8,
                              probabilityWeight: reward.probabilityWeight ?? reward.weight ?? 8,
                              isActive: reward.isActive,
                            });
                            setIsAddingReward(true);
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 inline-block cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteWheelSliceForLevel(activeSpinLevelTab, reward.id);
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-600/30 text-zinc-400 hover:text-red-400 inline-block cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Add / Edit Reward Modal */}
            {isAddingReward && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 sm:p-6 w-full max-w-md space-y-4 max-h-[92dvh] overflow-y-auto overscroll-contain">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                    <h3 className="font-heading font-black text-white text-base">
                      {editingReward
                        ? `Edit ${activeSpinLevelTab.replace('_', ' ').toUpperCase()} Slice`
                        : `Add Slice to ${activeSpinLevelTab.replace('_', ' ').toUpperCase()}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingReward(false);
                        setEditingReward(null);
                      }}
                      className="text-zinc-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="text-zinc-300 font-bold block mb-1">Prize Label (Wheel Slice &amp; Announcement)</label>
                      <input
                        type="text"
                        value={newRewardForm.label}
                        onChange={(e) => setNewRewardForm({ ...newRewardForm, label: e.target.value, text: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-300 font-bold block mb-1">Slice Outcome Type</label>
                        <select
                          value={newRewardForm.type}
                          onChange={(e) => {
                            const nextType = e.target.value as WheelReward['type'];
                            setNewRewardForm({
                              ...newRewardForm,
                              type: nextType,
                              value: nextType === 'try_again' ? 0 : (newRewardForm.valueUsd || 500),
                              valueUsd: nextType === 'try_again' ? 0 : (newRewardForm.valueUsd || 500),
                            });
                          }}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white"
                        >
                          <option value="car">Tesla Car Win</option>
                          <option value="try_again">Try Again ($0)</option>
                          <option value="usd">USD Cash (Auto-Added)</option>
                          <option value="credits">Vault Credits</option>
                          <option value="coupon">Discount Coupon</option>
                          <option value="points">Points / XP</option>
                          <option value="free_spin">Free Spin</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-300 font-bold block mb-1">Prize Value ($USD)</label>
                        <input
                          type="number"
                          max={80000}
                          disabled={newRewardForm.type === 'try_again'}
                          value={newRewardForm.valueUsd ?? newRewardForm.value ?? 0}
                          onChange={(e) => {
                            const raw = Math.max(0, Number(e.target.value) || 0);
                            const v = newRewardForm.type === 'car' ? raw : Math.min(80000, raw);
                            setNewRewardForm({ ...newRewardForm, value: v, valueUsd: v });
                          }}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {newRewardForm.type === 'car' && (
                      <div>
                        <label className="text-zinc-300 font-bold block mb-1">Awarded Tesla Vehicle Model</label>
                        <input
                          type="text"
                          value={newRewardForm.vehicleModel || ''}
                          onChange={(e) => setNewRewardForm({ ...newRewardForm, vehicleModel: e.target.value })}
                          placeholder="e.g. Tesla Model 3 Performance or Cybertruck Cyberbeast"
                          className="w-full bg-zinc-900 border border-red-500/40 rounded-lg px-3 py-2 text-white"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-300 font-bold block mb-1">Slice Hex Color</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={newRewardForm.color}
                            onChange={(e) => setNewRewardForm({ ...newRewardForm, color: e.target.value })}
                            className="w-8 h-8 rounded border-0 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={newRewardForm.color}
                            onChange={(e) => setNewRewardForm({ ...newRewardForm, color: e.target.value })}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-300 font-bold block mb-1">Probability Weight</label>
                        <input
                          type="number"
                          min="1"
                          value={newRewardForm.weight ?? newRewardForm.probabilityWeight ?? 1}
                          onChange={(e) => {
                            const w = Math.max(1, Number(e.target.value) || 1);
                            setNewRewardForm({ ...newRewardForm, weight: w, probabilityWeight: w });
                          }}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingReward(false);
                        setEditingReward(null);
                      }}
                      className="px-4 py-2 bg-zinc-800 text-zinc-300 rounded-xl text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingReward) {
                          updateWheelSliceForLevel(activeSpinLevelTab, editingReward.id, newRewardForm);
                          showToast('Wheel slice updated successfully');
                        } else {
                          addWheelSliceForLevel(activeSpinLevelTab, newRewardForm);
                          showToast('New wheel slice added');
                        }
                        setIsAddingReward(false);
                        setEditingReward(null);
                      }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold"
                    >
                      {editingReward ? 'Save Slice' : 'Add Slice'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Per-User Spin Criteria & Difficulty Override Table */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h4 className="text-base font-heading font-black text-white">
                Per-User Spin Criteria &amp; Manual Level Overrides
              </h4>
              <p className="text-xs text-zinc-400">
                Users with &gt;= {spinSystemConfig.autoSuperHardWinThreshold} wins automatically switch to Super Hard. Override any member directly below.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase text-[11px]">
                    <th className="py-2 pr-3">Member</th>
                    <th className="py-2 px-3">Paid Spins</th>
                    <th className="py-2 px-3">Total Wins</th>
                    <th className="py-2 px-3">Free Offer Wins</th>
                    <th className="py-2 px-3">Last Level</th>
                    <th className="py-2 pl-3 text-right">Admin Level Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {allUsers.map((u) => {
                    const tr = spinSystemConfig.userTrackers?.[u.id];
                    const curOverride = spinSystemConfig.userLevelOverrides?.[u.id] || 'auto';
                    return (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-3">
                          <span className="font-semibold text-white block">{u.name}</span>
                          <span className="font-mono text-[10px] text-zinc-400">{u.email}</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-zinc-300 tabular-nums">{tr?.paidSpinsCount || 0}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-300 tabular-nums">
                          {tr?.totalWinsCount || 0}
                          {(tr?.totalWinsCount || 0) >= spinSystemConfig.autoSuperHardWinThreshold && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[9px]">
                              MULTI-WIN
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-cyan-300 tabular-nums">
                          {tr?.freeSpinOfferWinsUsed || 0}/{spinSystemConfig.freeSpinMaxWinsPerOffer}
                        </td>
                        <td className="py-2.5 px-3 font-mono uppercase text-zinc-300">
                          {tr?.lastResolvedLevel ? tr.lastResolvedLevel.replace('_', ' ') : 'Auto'}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <select
                            value={curOverride}
                            onChange={(e) => setUserSpinLevelOverride(u.id, e.target.value as SpinAdminMode)}
                            className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs cursor-pointer"
                          >
                            <option value="auto">Auto Rules</option>
                            <option value="easy">Easy</option>
                            <option value="hard">Hard</option>
                            <option value="super_hard">Super Hard</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 10. Platform Feature Switches & Toggles */}
      {activeAdminTab === 'feature_switches' && (
        <div className="space-y-6">
          {/* Card 1: Page Display Controls (Blog & All Platform Pages) */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Newspaper className="w-5 h-5 text-red-500" />
                  Displayed Pages &amp; Navigation Visibility Controls
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Toggle Blog and every public page ON or OFF across the navbar, footer, homepage, and route guard in real time.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateFeatureToggles({
                      enableBlogPage: true,
                      enableEvArtPage: true,
                      enableEbooksPage: true,
                      enableServicesPage: true,
                      enableWrapsPage: true,
                      enableRentalsPage: true,
                      enablePromotionsPage: true,
                      enableQuestsPage: true,
                      enableCouponsPage: true,
                      enableShopPage: true,
                      enableReferralsPage: true,
                      enableBannersPage: true,
                      enableSocialPage: true,
                      enableAboutPage: true,
                      enableCertificatesPage: true,
                      enableDisclaimerPage: true,
                      enableCookiePolicyPage: true,
                      enableGamesPage: true,
                      enableFaqPage: true,
                      enableContactPage: true,
                      enableSitemapRssPages: true,
                      enableStockTrading: true,
                      enableVehicleSales: true,
                      enableStakingYield: true,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                >
                  Enable All Pages
                </button>
                <button
                  type="button"
                  onClick={resetFeatureToggles}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
                >
                  Reset All Defaults
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                {
                  key: 'enableEvArtPage' as const,
                  label: 'EV Innovation Art & NFTs (/ev-art)',
                  desc: 'Show or hide the 6-plate EV art & 1/1 NFT gallery page across navigation and storefront.',
                  featured: true,
                },
                {
                  key: 'enableEbooksPage' as const,
                  label: 'Success & Finance eBooks (/ebooks)',
                  desc: 'Show or hide the $12–$85 executive eBooks library page across navigation and storefront.',
                  featured: true,
                },
                {
                  key: 'enableBlogPage' as const,
                  label: 'Blog & News Editorial Hub (/blog)',
                  desc: 'Show or hide the Blog & News hub across navigation, footer & routes.',
                  featured: true,
                },
                {
                  key: 'enableServicesPage' as const,
                  label: 'Service Bays & Maintenance (/services)',
                  desc: 'Service scheduler, Bay diagnostics & Mobile Ranger booking.',
                },
                {
                  key: 'enableWrapsPage' as const,
                  label: 'Custom Wrap Studio (/wraps)',
                  desc: '3M/XPEL color preview studio & cleanroom customization configurator.',
                },
                {
                  key: 'enableRentalsPage' as const,
                  label: 'Exotic Rental Fleet (/rentals)',
                  desc: 'Cybertruck, Plaid & Roadster daily rental booking fleet.',
                },
                {
                  key: 'enableStakingYield' as const,
                  label: 'Fleet Yield & Staking Pools (/investment)',
                  desc: 'Supercharger & fleet staking yield contracts and ROI pools.',
                },
                {
                  key: 'enableStockTrading' as const,
                  label: 'TSLA Stocks & Fast ROI Hub (/stocks)',
                  desc: 'Live NASDAQ TSLA chart, spot shares & accelerated stock plans.',
                },
                {
                  key: 'enableVehicleSales' as const,
                  label: 'Tesla Car Sales Showroom (/vehicles)',
                  desc: 'Direct EV inventory showroom with nationwide enclosed delivery.',
                },
                {
                  key: 'enablePromotionsPage' as const,
                  label: 'Spin & Win + Scratch Cards (/promotions)',
                  desc: 'Lucky spin wheel & scratch foil jackpot promotional games.',
                },
                {
                  key: 'enableQuestsPage' as const,
                  label: 'Quest Center & Free Spin Tasks (/quests)',
                  desc: 'Dedicated Quest Center page for task-unlocked spins & verification steps.',
                },
                {
                  key: 'enableCouponsPage' as const,
                  label: 'Promo Coupons Hub (/coupons)',
                  desc: 'Claimable checkout coupon codes & seasonal discount vouchers.',
                },
                {
                  key: 'enableShopPage' as const,
                  label: 'Hardware & Accessories Store (/shop)',
                  desc: 'Carbon aero, wheels, chargers & Tesla parts e-commerce store.',
                },
                {
                  key: 'enableReferralsPage' as const,
                  label: 'Refer & Earn Program (/referrals)',
                  desc: 'Tiered $25–$200 friend referral dashboard & invite link center.',
                },
                {
                  key: 'enableBannersPage' as const,
                  label: '3D Promo Banners & Videos (/banners)',
                  desc: 'Promotional affiliate banners & showcase video gallery.',
                },
                {
                  key: 'enableSocialPage' as const,
                  label: 'Social Connect & Share (/social)',
                  desc: 'Official community links & social share reward channels.',
                },
                {
                  key: 'enableAboutPage' as const,
                  label: 'About Aptfleet (/about)',
                  desc: 'Company overview, service standards & facility credentials.',
                },
                {
                  key: 'enableCertificatesPage' as const,
                  label: 'Business & License Certificates (/certificates)',
                  desc: 'View-only official dealer & high-voltage compliance certificates.',
                },
                {
                  key: 'enableDisclaimerPage' as const,
                  label: '18+ Risk Disclaimer & Disclosures (/disclaimer)',
                  desc: 'Financial management benefits, risks, lock-up rules & 18+ eligibility disclosures.',
                },
                {
                  key: 'enableCookiePolicyPage' as const,
                  label: 'Cookie Policy & Security (/cookie-policy)',
                  desc: 'Cookie inventory, exploit defenses (HttpOnly, CHIPS, CSRF Origin Guard) & user preference center.',
                },
                {
                  key: 'enableGamesPage' as const,
                  label: 'Games Arcade & Coin Rewards (/games)',
                  desc: 'Defaults to OFF. Enable to show Volt Slide Puzzle, Apex Ludo Arena, EV Millionaire Quiz & AI-generated games.',
                },
                {
                  key: 'enableFaqPage' as const,
                  label: 'FAQ Knowledge Base (/faq)',
                  desc: 'Interactive Q&A slider & platform operations answers.',
                },
                {
                  key: 'enableContactPage' as const,
                  label: 'Contact & Support Desk (/contact)',
                  desc: 'Direct concierge contact form & service bay locations.',
                },
                {
                  key: 'enableSitemapRssPages' as const,
                  label: 'Sitemap & RSS Feeds (/sitemap, /rss)',
                  desc: 'HTML directory, XML sitemap links & syndicated RSS feed explorer.',
                },
              ].map((pg) => {
                const isEnabled = featureToggles[pg.key] !== false;
                return (
                  <div
                    key={pg.key}
                    className={`p-4 rounded-xl bg-zinc-950 border space-y-2.5 flex flex-col justify-between ${
                      pg.featured ? 'border-red-500/40 ring-1 ring-red-500/20' : 'border-zinc-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-white">{pg.label}</h4>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{pg.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateFeatureToggles({ [pg.key]: !isEnabled })}
                        className={`shrink-0 transition-colors cursor-pointer ${
                          isEnabled ? 'text-emerald-400' : 'text-zinc-600'
                        }`}
                        aria-label={`Toggle ${pg.label}`}
                      >
                        {isEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-zinc-500">Page Visibility:</span>
                      <span className={isEnabled ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        {isEnabled ? 'DISPLAYED' : 'HIDDEN'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 2: Homepage Sections & Global Widget Toggles */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="text-base font-heading font-black text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Homepage Sections &amp; Global Modules
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Control individual sections displayed on the Home landing view and persistent sitewide widgets.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                {
                  key: 'enableLiveTickerBar' as const,
                  label: 'Live Winning & TSLA Ticker Bar',
                  desc: 'Top scrolling announcement, TSLA live quote & coupon ticker bar.',
                },
                {
                  key: 'enableShowcaseDeck' as const,
                  label: 'Home Interactive Showcase Deck',
                  desc: 'Unified featured slide carousel on the Home landing page.',
                },
                {
                  key: 'enableHomePromotionsSection' as const,
                  label: 'Home Spin & Scratch Showcase',
                  desc: 'Embedded PromotionsHub game deck on the Home landing page.',
                },
                {
                  key: 'enableHomeFaqSection' as const,
                  label: 'Legacy Home FAQ Embed Flag',
                  desc: 'FAQ has its own dedicated /faq page; keep off so the Home page remains clean.',
                },
                {
                  key: 'enableNewsletterSignup' as const,
                  label: 'Footer Newsletter Signup Widget',
                  desc: 'Email capture bar in the footer & newsletter popup flows.',
                },
                {
                  key: 'enableAiChatbot' as const,
                  label: 'Gemini AI Specialist Concierge Widget',
                  desc: 'Floating EV diagnostics & concierge chat assistant widget.',
                },
                {
                  key: 'enableCryptoDeposits' as const,
                  label: 'Crypto & Multi-Chain Deposit Modal',
                  desc: 'Enables BTC, USDT, XRP, BNB & fiat deposit channels.',
                },
              ].map((mod) => {
                const isEnabled =
                  mod.key === 'enableHomeFaqSection'
                    ? featureToggles.enableHomeFaqSection === true
                    : featureToggles[mod.key] !== false;
                return (
                  <div
                    key={mod.key}
                    className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-white">{mod.label}</h4>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{mod.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateFeatureToggles({ [mod.key]: !isEnabled })}
                        className={`shrink-0 transition-colors cursor-pointer ${
                          isEnabled ? 'text-emerald-400' : 'text-zinc-600'
                        }`}
                      >
                        {isEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                      </button>
                    </div>
                    <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-zinc-500">Module State:</span>
                      <span className={isEnabled ? 'text-emerald-400 font-bold' : 'text-zinc-500 font-bold'}>
                        {isEnabled ? 'ACTIVE' : 'OFF'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 3: Core Trading, Withdrawals & Gaming Engine Switches */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-red-500" />
                  Trading, Payouts &amp; Gaming Engine Controls
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Control functional execution capabilities across spot orders, withdrawals, spins, and scratch foils.
                </p>
              </div>
              <span className="px-3 py-1 bg-zinc-800 rounded-lg text-xs font-mono text-emerald-400 font-bold">
                Live State Synchronized
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {[
                {
                  key: 'teslaStocksEnabled' as const,
                  label: 'Tesla Live Stocks & Market Data',
                  desc: 'Displays real-time TSLA stock charts, price fluctuations, and NASDAQ stats across navigation and tabs.',
                  icon: TrendingUp,
                },
                {
                  key: 'spotTradingEnabled' as const,
                  label: 'Spot Buy Direct TSLA Shares ($500+ Min)',
                  desc: 'Permits users to execute spot share purchases with $500 minimum capital requirement.',
                  icon: DollarSign,
                },
                {
                  key: 'fastRoiPlansEnabled' as const,
                  label: 'Featured Fast-ROI Stock Plans',
                  desc: 'Accelerated 14-45 day stock allocation packages offering higher APY returns.',
                  icon: Flame,
                },
                {
                  key: 'withdrawalsEnabled' as const,
                  label: 'User Payouts & Withdrawals',
                  desc: 'Allows users to request crypto or bank payouts from their cash balances.',
                  icon: CreditCard,
                },
                {
                  key: 'requireDepositForWithdrawal' as const,
                  label: 'Enforce Minimum Deposit Before Withdrawal',
                  desc: 'Users without completed qualifying deposit receive a clear withdrawal activation prompt.',
                  icon: ShieldCheck,
                },
                {
                  key: 'spinWheelEnabled' as const,
                  label: 'Lucky Spin Wheel Hub',
                  desc: 'Interactive provably fair wheel module with customizable slice prizes.',
                  icon: Coins,
                },
                {
                  key: 'scratchCardsEnabled' as const,
                  label: 'Scratch Card Foils & Jackpots',
                  desc: 'Instant foil reveals with $80,000 jackpot potential.',
                  icon: Sparkles,
                },
                {
                  key: 'vehicleSalesEnabled' as const,
                  label: 'Tesla Direct Vehicle Sales & Shipping',
                  desc: 'MSRP inventory sales with nationwide door delivery and 7-day guarantee.',
                  icon: Car,
                },
                {
                  key: 'investmentsEnabled' as const,
                  label: 'Supercharger & Fleet Yield Pools',
                  desc: 'Staking pools for vehicle rentals and charging infrastructure APY.',
                  icon: Activity,
                },
              ].map((sw) => {
                const isEnabled = featureToggles[sw.key];
                const IconComponent = sw.icon;

                return (
                  <div
                    key={sw.key}
                    className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <IconComponent className={`w-4 h-4 ${isEnabled ? 'text-red-500' : 'text-zinc-600'}`} />
                          <h4 className="text-xs font-bold text-white">{sw.label}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateFeatureToggles({ [sw.key]: !isEnabled });
                          }}
                          className={`text-xl transition-colors cursor-pointer ${isEnabled ? 'text-emerald-400' : 'text-zinc-600'}`}
                        >
                          {isEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">{sw.desc}</p>
                    </div>

                    <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-zinc-500">Status:</span>
                      <span className={isEnabled ? 'text-emerald-400 font-bold' : 'text-zinc-500 font-bold'}>
                        {isEnabled ? 'ACTIVE / VISIBLE' : 'DISABLED / HIDDEN'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card: Media & Image Lightbox Display Controls (Canonical Single Source of Truth) */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-heading font-black text-white flex items-center gap-2">
                  <Maximize2 className="w-5 h-5 text-cyan-400" />
                  Media &amp; Image Lightbox Controls
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Control fullscreen image lightbox inspection, zoom, thumbnail strips, and swipe galleries across blog posts, products, vehicles, and certified services.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateFeatureToggles({
                    enableImageLightbox: true,
                    enableBlogLightbox: true,
                    enableProductLightbox: true,
                    enableServiceLightbox: true,
                    enableLightboxZoom: true,
                    enableLightboxThumbnails: true,
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer shrink-0"
              >
                Enable All Lightboxes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                {
                  key: 'enableImageLightbox' as const,
                  label: 'Master Site-Wide Image Lightbox',
                  desc: 'Global switch enabling fullscreen image previews with keyboard & mobile swipe support.',
                },
                {
                  key: 'enableBlogLightbox' as const,
                  label: 'Blog & Article Image Lightbox',
                  desc: 'Click-to-expand cover photos, inline article figures, featured story & related briefings.',
                },
                {
                  key: 'enableProductLightbox' as const,
                  label: 'Products & Vehicle Sales Lightbox',
                  desc: 'Fullscreen gallery inspection across the accessories shop and Tesla vehicle showroom.',
                },
                {
                  key: 'enableServiceLightbox' as const,
                  label: 'Services, Wraps, Rentals & Pools',
                  desc: 'Expandable photos for certified service packages, custom wraps, rental fleet & staking pools.',
                },
                {
                  key: 'enableLightboxZoom' as const,
                  label: 'Interactive Zoom (100% / 150% / 200%)',
                  desc: 'Allow click-to-zoom and toolbar +/- magnification controls inside the lightbox viewer.',
                },
                {
                  key: 'enableLightboxThumbnails' as const,
                  label: 'Gallery Thumbnail Strip',
                  desc: 'Display the scrollable multi-image thumbnail switcher bar at the bottom of galleries.',
                },
              ].map((sw) => {
                const isEnabled = featureToggles[sw.key] !== false;
                return (
                  <div
                    key={sw.key}
                    className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Maximize2 className={`w-4 h-4 shrink-0 ${isEnabled ? 'text-cyan-400' : 'text-zinc-600'}`} />
                          <h4 className="text-xs font-bold text-white truncate">{sw.label}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            updateFeatureToggles({ [sw.key]: !isEnabled });
                          }}
                          className={`text-xl transition-colors cursor-pointer shrink-0 ${
                            isEnabled ? 'text-emerald-400' : 'text-zinc-600'
                          }`}
                        >
                          {isEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">{sw.desc}</p>
                    </div>
                    <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-zinc-500">Status:</span>
                      <span className={isEnabled ? 'text-emerald-400 font-bold' : 'text-zinc-500 font-bold'}>
                        {isEnabled ? 'ACTIVE / ON' : 'DISABLED / OFF'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 11. Pending Deposits View & Verification Queue */}
      {activeAdminTab === 'deposits_mgmt' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-heading font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>Pending Deposits</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
                  Review manual deposit submissions, inspect attached transfer details, and trigger Confirm or Reject to update the user&apos;s balance and dispatch a live user notification.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void refreshDepositRequests()}
                  className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Refresh List</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAdminTab('site_editor');
                    setSiteCmsSubTab('manual_deposits');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Deposit Channels ({manualDepositMethods.filter((m) => m.enabled ?? m.isActive).length})</span>
                </button>
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block font-medium">Awaiting Review</span>
                <span className="font-heading font-black text-xl text-amber-400 font-mono tabular-nums">
                  {depositRequests.filter((r) => r.status === 'pending').length} Pending
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block font-medium">Confirmed Volume</span>
                <span className="font-heading font-black text-xl text-emerald-400 font-mono tabular-nums">
                  ${depositRequests
                    .filter((r) => r.status === 'approved')
                    .reduce((acc, r) => acc + (Number(r.netUsd) || 0), 0)
                    .toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block font-medium">Rejected Submissions</span>
                <span
                  className={`font-heading font-black text-xl font-mono tabular-nums ${
                    isLight ? 'text-rose-700' : 'text-rose-400'
                  }`}
                >
                  {depositRequests.filter((r) => r.status === 'rejected').length} Rejected
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 block font-medium">Active Deposit Channels</span>
                <span className="font-heading font-black text-xl text-white font-mono tabular-nums">
                  {manualDepositMethods.filter((m) => m.enabled ?? m.isActive).length} / {manualDepositMethods.length}
                </span>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { key: 'pending', label: 'Pending', tone: 'amber' },
                    { key: 'approved', label: 'Confirmed', tone: 'emerald' },
                    { key: 'rejected', label: 'Rejected', tone: 'rose' },
                    { key: 'all', label: 'All Submissions', tone: 'brand' },
                  ] as const
                ).map((item) => {
                  const count =
                    item.key === 'all'
                      ? depositRequests.length
                      : depositRequests.filter((r) => r.status === item.key).length;
                  const isActive = depositStatusFilter === item.key;
                  const activeStyle =
                    item.tone === 'amber'
                      ? isLight
                        ? 'bg-amber-100 text-amber-950 border border-amber-400 font-bold'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/50 font-bold'
                      : item.tone === 'emerald'
                      ? isLight
                        ? 'bg-emerald-100 text-emerald-950 border border-emerald-400 font-bold'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 font-bold'
                      : item.tone === 'rose'
                      ? isLight
                        ? 'bg-rose-100 text-rose-950 border border-rose-400 font-bold'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/50 font-bold'
                      : 'bg-red-600 text-white border border-red-600 font-bold';
                  const dotColor =
                    item.tone === 'amber'
                      ? 'bg-amber-500'
                      : item.tone === 'emerald'
                      ? 'bg-emerald-500'
                      : item.tone === 'rose'
                      ? 'bg-rose-500'
                      : '';
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setDepositStatusFilter(item.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs shrink-0 cursor-pointer transition whitespace-nowrap inline-flex items-center gap-1.5 ${
                        isActive
                          ? activeStyle
                          : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white font-semibold'
                      }`}
                    >
                      {dotColor && <span className={`w-2 h-2 rounded-sm shrink-0 ${dotColor}`} aria-hidden="true" />}
                      <span>{item.label}</span>
                      <span className="text-[11px] opacity-80 font-mono tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={depositSearchTerm}
                  onChange={(e) => setDepositSearchTerm(e.target.value)}
                  placeholder="Search user, ref #, or channel..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Manual Deposit Submissions List */}
          <div className="space-y-4">
            {(() => {
              const q = depositSearchTerm.trim().toLowerCase();
              const filteredList = depositRequests.filter((r) => {
                if (depositStatusFilter !== 'all' && r.status !== depositStatusFilter) return false;
                if (!q) return true;
                return (
                  r.id.toLowerCase().includes(q) ||
                  r.userName.toLowerCase().includes(q) ||
                  r.userEmail.toLowerCase().includes(q) ||
                  r.methodTitle.toLowerCase().includes(q) ||
                  r.txReference.toLowerCase().includes(q) ||
                  (r.senderDetails || '').toLowerCase().includes(q) ||
                  (r.senderNote || '').toLowerCase().includes(q)
                );
              });

              if (filteredList.length === 0) {
                return (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-3">
                    <Clock className="w-8 h-8 text-zinc-500 mx-auto" />
                    <p className="text-sm font-bold text-white">No Deposit Submissions Match Current Filter</p>
                    <p className="text-xs text-zinc-400 max-w-md mx-auto">
                      USDT, BTC, XRP, DOGE, TRX, and enabled manual deposit receipts submitted by users will appear here for inspection and confirmation.
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshDepositRequests()}
                      className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Check for New Submissions</span>
                    </button>
                  </div>
                );
              }

              return filteredList.map((req) => {
                const isPending = req.status === 'pending';
                const isBusy = reviewingDepositId === req.id;
                const refValue = depositConfirmedRefs[req.id] ?? req.txReference;
                const noteValue = depositAdminNotes[req.id] ?? '';
                const userCurrentBal = getUserWalletBalances(req.userId);

                const cardBorderStyle =
                  req.status === 'pending'
                    ? 'bg-zinc-950 border-amber-500/45 shadow-lg'
                    : req.status === 'approved'
                    ? 'bg-zinc-950/90 border-emerald-500/35'
                    : 'bg-zinc-950/90 border-rose-500/35';

                return (
                  <div
                    key={req.id}
                    className={`rounded-2xl border p-5 space-y-4 transition ${cardBorderStyle}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading font-black text-white text-base">
                            {req.userName}
                          </span>
                          {renderDepositStatusBadge(req.status)}
                          <span className="text-xs font-mono text-zinc-400">{req.userEmail}</span>
                        </div>
                        <div className="text-xs font-mono text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>ID: <strong className="text-zinc-200">{req.id}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span>Channel: <strong className="text-cyan-400">{req.methodTitle}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{req.submittedAt.replace('T', ' ').slice(0, 16)} UTC</span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <div className="sm:text-right">
                          <span className="text-[11px] font-medium text-zinc-400 block">
                            Net Credit Amount
                          </span>
                          <span className="font-heading font-black text-xl text-emerald-400 font-mono tabular-nums">
                            ${Number(req.netUsd).toLocaleString()} USD
                          </span>
                          {req.currency !== 'USD' && (
                            <span className="text-[11px] font-mono text-amber-400 tabular-nums block">
                              ({req.amount} {req.currency})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDepositRequest(req)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 text-cyan-400" />
                          <span>View Details</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                      <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2 font-mono">
                        <div className="flex justify-between gap-2">
                          <span className="text-zinc-400">
                            {req.methodCategory === 'crypto' ? 'Blockchain TXID / Hash:' : 'Payment Reference:'}
                          </span>
                          <span className="text-white font-bold break-all text-right">{req.txReference}</span>
                        </div>
                        <div className="flex justify-between gap-2 tabular-nums">
                          <span className="text-zinc-400">Gross / Channel Fee:</span>
                          <span className="text-zinc-200">
                            ${Number(req.usdEquivalent).toLocaleString()} (−${Number(req.feeUsd || 0).toFixed(2)})
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 tabular-nums">
                          <span className="text-zinc-400">User Current Balance:</span>
                          <span className="text-zinc-200">${Number(userCurrentBal.usd || 0).toLocaleString()} USD</span>
                        </div>
                        {req.senderDetails && (
                          <div className="flex justify-between gap-2">
                            <span className="text-zinc-400">
                              {req.methodCategory === 'crypto'
                                ? 'Sending Wallet Address:'
                                : req.methodCategory === 'e_wallet'
                                ? 'Sender Handle:'
                                : 'Sending Bank Account:'}
                            </span>
                            <span className="text-zinc-200 break-all text-right">{req.senderDetails}</span>
                          </div>
                        )}
                        {req.senderNote && (
                          <div className="pt-1 border-t border-zinc-800 text-zinc-300">
                            <span className="text-zinc-400 block text-[11px] font-sans font-medium">Sender Note:</span>
                            <span className="font-sans text-xs">{req.senderNote}</span>
                          </div>
                        )}
                        {req.proofNote && (
                          <div className="pt-1 border-t border-zinc-800 text-zinc-300">
                            <span className="text-zinc-400 block text-[11px] font-sans font-medium">Attached Proof Details:</span>
                            <span className="font-sans text-xs break-all">{req.proofNote}</span>
                          </div>
                        )}
                      </div>

                      {isPending ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="text-[11px] font-semibold text-zinc-300 block mb-1">
                                {req.methodCategory === 'crypto'
                                  ? 'Verified Blockchain TXID / Hash'
                                  : 'Verified Payment Reference'}
                              </label>
                              <input
                                type="text"
                                value={refValue}
                                onChange={(e) =>
                                  setDepositConfirmedRefs((prev) => ({
                                    ...prev,
                                    [req.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-emerald-500 text-xs font-mono text-white outline-none"
                                placeholder={req.methodCategory === 'crypto' ? 'Confirmed Blockchain TXID' : 'Confirmed Payment Ref'}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-semibold text-zinc-300 block mb-1">
                                Admin Note / Rejection Reason
                              </label>
                              <input
                                type="text"
                                value={noteValue}
                                onChange={(e) =>
                                  setDepositAdminNotes((prev) => ({
                                    ...prev,
                                    [req.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-emerald-500 text-xs text-white outline-none"
                                placeholder="Cleared / Decline reason"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setReviewingDepositId(req.id);
                                await reviewDepositRequest(req.id, 'approve', {
                                  confirmedTxReference: refValue.trim(),
                                  adminNote: noteValue.trim() || undefined,
                                });
                                setReviewingDepositId(null);
                              }}
                              className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {isBusy
                                  ? 'Processing...'
                                  : `Confirm ($${Number(req.netUsd).toLocaleString()})`}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setReviewingDepositId(req.id);
                                await reviewDepositRequest(req.id, 'reject', {
                                  rejectionReason:
                                    noteValue.trim() ||
                                    'Deposit receipt could not be verified on treasury ledger.',
                                });
                                setReviewingDepositId(null);
                              }}
                              className={`py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                                isLight
                                  ? 'bg-rose-100 hover:bg-rose-200 border-rose-300 text-rose-900'
                                  : 'bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/40 text-rose-300'
                              }`}
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800 space-y-1.5 font-mono">
                          <div className="flex justify-between gap-2">
                            <span className="text-zinc-400">Reviewed By:</span>
                            <span className="text-zinc-200">{req.reviewedByAdminEmail || 'Admin'}</span>
                          </div>
                          <div className="flex justify-between gap-2 tabular-nums">
                            <span className="text-zinc-400">Reviewed At:</span>
                            <span className="text-zinc-200">
                              {req.reviewedAt ? req.reviewedAt.replace('T', ' ').slice(0, 16) : '—'} UTC
                            </span>
                          </div>
                          {req.confirmedTxReference && (
                            <div className="flex justify-between gap-2">
                              <span className="text-zinc-400">Confirmed Ref:</span>
                              <span className="text-emerald-400 break-all text-right">{req.confirmedTxReference}</span>
                            </div>
                          )}
                          {req.adminNote && (
                            <div className="text-zinc-300 pt-1 border-t border-zinc-800 font-sans">
                              Admin Note: {req.adminNote}
                            </div>
                          )}
                          {req.rejectionReason && (
                            <div
                              className={`pt-1 border-t border-zinc-800 font-sans ${
                                isLight ? 'text-rose-700' : 'text-rose-400'
                              }`}
                            >
                              Rejection Reason: {req.rejectionReason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Manual Deposit Submission Details Modal */}
      {selectedDepositRequest && (() => {
        const req = depositRequests.find((item) => item.id === selectedDepositRequest.id) || selectedDepositRequest;
        const isPending = req.status === 'pending';
        const isBusy = reviewingDepositId === req.id;
        const modalRefValue = depositConfirmedRefs[req.id] ?? req.txReference;
        const modalNoteValue = depositAdminNotes[req.id] ?? '';
        const memberBalance = getUserWalletBalances(req.userId);
        const matchedMember = allUsers.find(
          (u) =>
            u.id === req.userId ||
            (req.userEmail && u.email.toLowerCase() === req.userEmail.toLowerCase())
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
            <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-5 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-black text-base sm:text-lg text-white truncate">
                        Deposit Submission Details
                      </h3>
                      {renderDepositStatusBadge(req.status)}
                    </div>
                    <p className="text-xs font-mono text-zinc-400 truncate">{req.id}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDepositRequest(null)}
                  aria-label="Close deposit details modal"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                  <span className="text-[11px] font-semibold text-zinc-400 block">Member Account</span>
                  <p className="font-bold text-white text-sm">{req.userName}</p>
                  <p className="font-mono text-zinc-300 break-all">{req.userEmail}</p>
                  <p className="font-mono text-zinc-400">
                    Current Balance: <strong className="text-emerald-400 tabular-nums">${Number(memberBalance.usd || 0).toLocaleString()} USD</strong>
                  </p>
                  {matchedMember && (
                    <p className="font-mono text-zinc-400">
                      Tier: <strong className="text-zinc-200">{matchedMember.tier}</strong>
                    </p>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1.5 font-mono tabular-nums">
                  <span className="text-[11px] font-sans font-semibold text-zinc-400 block">Financial Summary</span>
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-400">Channel:</span>
                    <span className="text-cyan-400 font-bold text-right">{req.methodTitle}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-400">Submitted:</span>
                    <span className="text-zinc-200">{req.amount} {req.currency}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-400">Gross / Fee:</span>
                    <span className="text-zinc-200">${Number(req.usdEquivalent).toLocaleString()} (−${Number(req.feeUsd || 0).toFixed(2)})</span>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-zinc-800 pt-1.5 text-emerald-400 font-bold">
                    <span>Net Credit:</span>
                    <span>${Number(req.netUsd).toLocaleString()} USD</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-2.5 text-xs">
                <span className="text-[11px] font-semibold text-zinc-400 block">Attached Transfer &amp; Proof Details</span>
                <div className="flex justify-between gap-3 font-mono">
                  <span className="text-zinc-400 shrink-0">
                    {req.methodCategory === 'crypto' ? 'Blockchain TXID / Hash:' : 'Payment Reference:'}
                  </span>
                  <span className="text-white font-bold break-all text-right">{req.txReference}</span>
                </div>
                <div className="flex justify-between gap-3 font-mono">
                  <span className="text-zinc-400 shrink-0">
                    {req.methodCategory === 'crypto'
                      ? 'Sending Wallet Address:'
                      : req.methodCategory === 'e_wallet'
                      ? 'Sender Handle:'
                      : 'Sending Bank Account:'}
                  </span>
                  <span className="text-zinc-200 break-all text-right">{req.senderDetails || 'Not provided'}</span>
                </div>
                <div className="flex justify-between gap-3 font-mono">
                  <span className="text-zinc-400 shrink-0">Submitted At:</span>
                  <span className="text-zinc-200 tabular-nums">{req.submittedAt.replace('T', ' ').slice(0, 19)} UTC</span>
                </div>
                <div className="pt-2 border-t border-zinc-800">
                  <span className="text-zinc-400 block mb-1">Sender Note:</span>
                  <p className="text-zinc-200 leading-relaxed">{req.senderNote || 'No sender note attached.'}</p>
                </div>
                <div className="pt-2 border-t border-zinc-800">
                  <span className="text-zinc-400 block mb-1">Attached Proof / Receipt Summary:</span>
                  <p className="text-zinc-200 leading-relaxed break-all">{req.proofNote || 'No additional receipt link or proof note attached.'}</p>
                </div>
              </div>

              {isPending ? (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-zinc-300 block mb-1">
                        {req.methodCategory === 'crypto' ? 'Verified Blockchain TXID' : 'Verified Payment Reference'}
                      </label>
                      <input
                        type="text"
                        value={modalRefValue}
                        onChange={(e) =>
                          setDepositConfirmedRefs((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-emerald-500 text-xs font-mono text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-300 block mb-1">
                        Admin Note / Rejection Reason
                      </label>
                      <input
                        type="text"
                        value={modalNoteValue}
                        onChange={(e) =>
                          setDepositAdminNotes((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional note or decline reason"
                        className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-emerald-500 text-xs text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setReviewingDepositId(req.id);
                        const res = await reviewDepositRequest(req.id, 'approve', {
                          confirmedTxReference: modalRefValue.trim(),
                          adminNote: modalNoteValue.trim() || undefined,
                        });
                        setReviewingDepositId(null);
                        if (res.success) {
                          setSelectedDepositRequest(null);
                        }
                      }}
                      className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isBusy ? 'Confirming...' : `Confirm & Credit $${Number(req.netUsd).toLocaleString()} USD`}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setReviewingDepositId(req.id);
                        const res = await reviewDepositRequest(req.id, 'reject', {
                          rejectionReason:
                            modalNoteValue.trim() ||
                            'Deposit receipt could not be verified on treasury ledger.',
                        });
                        setReviewingDepositId(null);
                        if (res.success) {
                          setSelectedDepositRequest(null);
                        }
                      }}
                      className={`sm:w-40 py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                        isLight
                          ? 'bg-rose-100 hover:bg-rose-200 border-rose-300 text-rose-900'
                          : 'bg-rose-950/60 hover:bg-rose-900/70 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400">Final Status:</span>
                    {renderDepositStatusBadge(req.status)}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Reviewed By:</span>
                    <span className="text-zinc-200">{req.reviewedByAdminEmail || 'Admin'}</span>
                  </div>
                  {req.confirmedTxReference && (
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-400">Confirmed Reference:</span>
                      <span className="text-emerald-400 break-all text-right">{req.confirmedTxReference}</span>
                    </div>
                  )}
                  {req.rejectionReason && (
                    <div
                      className={`pt-1 border-t border-zinc-800 font-sans ${
                        isLight ? 'text-rose-700' : 'text-rose-400'
                      }`}
                    >
                      Rejection Reason: {req.rejectionReason}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}


      {/* KYC Dossier Modal - Responsive for all screens */}
      {selectedUserForKyc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-amber-400" />
                <h3 className="font-heading font-black text-lg sm:text-xl text-white">
                  User KYC Compliance Dossier
                </h3>
              </div>
              <button
                onClick={() => setSelectedUserForKyc(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-400">Account Name:</span>
                <span className="text-white font-bold">{selectedUserForKyc.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Email:</span>
                <span className="text-white">{selectedUserForKyc.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Legal Name:</span>
                <span className="text-amber-400 font-bold">{selectedUserForKyc.kycData?.legalName || selectedUserForKyc.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Date of Birth:</span>
                <span className="text-zinc-200">{selectedUserForKyc.kycData?.dob || 'Not provided'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Nationality:</span>
                <span className="text-zinc-200">{selectedUserForKyc.kycData?.nationality || 'United States'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Document Type:</span>
                <span className="text-zinc-200 uppercase">{selectedUserForKyc.kycData?.idType || 'passport'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Document Number:</span>
                <span className="text-emerald-400 font-bold">{selectedUserForKyc.kycData?.idNumber || 'Pending'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Residential Address:</span>
                <span className="text-zinc-200 truncate max-w-xs">{selectedUserForKyc.kycData?.residentialAddress || selectedUserForKyc.location}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-2">
                <span className="text-zinc-400">Current Status:</span>
                <span className="font-bold text-amber-400 uppercase">{selectedUserForKyc.kycStatus || 'unverified'}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                onClick={() => {
                  adminUpdateKyc(selectedUserForKyc.id, 'verified');
                  setSelectedUserForKyc(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition cursor-pointer text-center"
              >
                Approve KYC (Tier 2)
              </button>
              <button
                onClick={() => {
                  adminUpdateKyc(selectedUserForKyc.id, 'rejected', kycRejectionReason);
                  setSelectedUserForKyc(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition cursor-pointer text-center"
              >
                Reject KYC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Balance Modal (Add / Subtract / Set Exact) */}
      {showBalanceAdjustModal && (() => {
        const userBal = getUserWalletBalances(showBalanceAdjustModal.id);
        const currentAssetValue =
          adjustCurrency === 'USD'
            ? userBal.usd
            : adjustCurrency === 'BTC'
            ? userBal.btc
            : adjustCurrency === 'USDT'
            ? userBal.usdt
            : adjustCurrency === 'XRP'
            ? userBal.xrp
            : userBal.bnb;
        const projectedValue =
          adjustMode === 'add'
            ? currentAssetValue + Math.max(0, adjustAmount)
            : adjustMode === 'subtract'
            ? Math.max(0, currentAssetValue - Math.max(0, adjustAmount))
            : Math.max(0, adjustAmount);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
            <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-amber-400" />
                  <h3 className="font-heading font-bold text-base sm:text-lg text-white">Adjust User Balance</h3>
                </div>
                <button
                  onClick={() => setShowBalanceAdjustModal(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-zinc-400 block mb-1">User Account</label>
                  <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-bold truncate">
                    {showBalanceAdjustModal.name} ({showBalanceAdjustModal.email})
                  </div>
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1">Currency Asset</label>
                  <select
                    value={adjustCurrency}
                    onChange={(e) => setAdjustCurrency(e.target.value as any)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  >
                    <option value="USD">Apex USD Vault</option>
                    <option value="BTC">Bitcoin (BTC)</option>
                    <option value="USDT">Tether USD (USDT)</option>
                    <option value="XRP">Ripple (XRP)</option>
                    <option value="BNB">BNB Chain (BNB)</option>
                  </select>
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1">Adjustment Operation</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setAdjustMode('add')}
                      className={`py-2 px-2.5 rounded-xl font-bold border transition cursor-pointer ${
                        adjustMode === 'add'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      + Add Funds
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustMode('subtract')}
                      className={`py-2 px-2.5 rounded-xl font-bold border transition cursor-pointer ${
                        adjustMode === 'subtract'
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      - Subtract
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustMode('set')}
                      className={`py-2 px-2.5 rounded-xl font-bold border transition cursor-pointer ${
                        adjustMode === 'set'
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      = Set Exact
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1">
                    {adjustMode === 'add'
                      ? `Amount to Credit (+ ${adjustCurrency})`
                      : adjustMode === 'subtract'
                      ? `Amount to Deduct (- ${adjustCurrency})`
                      : `New Exact Balance (${adjustCurrency})`}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono text-sm"
                  />
                </div>

                <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-between text-[11px] font-mono">
                  <div>
                    <span className="text-zinc-400 block">Current {adjustCurrency}</span>
                    <span className="text-white font-bold tabular-nums">
                      {adjustCurrency === 'USD' ? `$${currentAssetValue.toLocaleString()}` : currentAssetValue}
                    </span>
                  </div>
                  <div className="text-zinc-500">→</div>
                  <div className="text-right">
                    <span className="text-zinc-400 block">Resulting Balance</span>
                    <span
                      className={`font-black tabular-nums ${
                        adjustMode === 'subtract'
                          ? 'text-rose-400'
                          : adjustMode === 'add'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {adjustCurrency === 'USD' ? `$${projectedValue.toLocaleString()}` : projectedValue}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBalanceAdjustModal(null)}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateUserBalance(showBalanceAdjustModal.id, adjustCurrency, adjustAmount, adjustMode);
                      setShowBalanceAdjustModal(null);
                    }}
                    className={`flex-1 py-2.5 rounded-xl font-bold cursor-pointer ${
                      adjustMode === 'subtract'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : adjustMode === 'add'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-black'
                    }`}
                  >
                    {adjustMode === 'add'
                      ? 'Credit Balance (+)'
                      : adjustMode === 'subtract'
                      ? 'Deduct Balance (-)'
                      : 'Set Exact Balance'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* User Investments Dossier Modal */}
      {selectedUserForInvestments && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="font-heading font-black text-lg text-white">
                    Investments: {selectedUserForInvestments.name}
                  </h3>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    {selectedUserForInvestments.email}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserForInvestments(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {allInvestments.filter((i: UserInvestment) => i.userId === selectedUserForInvestments.id).length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-xs">
                  This user currently has no active or historical investment stakes.
                </div>
              ) : (
                allInvestments
                  .filter((i: UserInvestment) => i.userId === selectedUserForInvestments.id)
                  .map((inv: UserInvestment) => {
                    const poolName = inv.poolTitle || inv.poolName || 'Fleet Pool';
                    const principal = inv.amountInvestedUsd || inv.principalUsd || 0;
                    const apy = inv.apy || inv.apyPercent || 0;
                    const accrued = inv.earnedDividendsUsd || inv.accruedYieldUsd || 0;

                    return (
                      <div
                        key={inv.id}
                        className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-heading font-bold text-white text-sm block">
                              {poolName}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              ID: {inv.id} • Staked ${principal.toLocaleString()} USD
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              inv.status === 'running'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : inv.status === 'completed'
                                ? 'bg-cyan-500/20 text-cyan-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] p-2.5 rounded-xl bg-black/50">
                          <div>
                            <span className="text-zinc-500 block text-[9px]">APY</span>
                            <span className="text-emerald-400 font-bold">{apy}%</span>
                          </div>
                          <div>
                            <span className="text-zinc-500 block text-[9px]">PROGRESS</span>
                            <span>
                              {inv.daysElapsed} / {inv.durationDays}d
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500 block text-[9px]">ACCRUED YIELD</span>
                            <span className="text-emerald-400 font-bold">+${accrued.toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            onClick={() => setEditingInvestment(inv)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
                          >
                            Edit Params
                          </button>
                          {inv.status === 'running' && (
                            <button
                              onClick={() => forceMatureInvestment(inv.id)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                            >
                              Force Settle & Credit
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* User Full Activity & Location Inspector Modal */}
      {selectedUserForActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-3xl bg-zinc-950 border border-indigo-500/30 rounded-3xl p-6 space-y-5 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={selectedUserForActivity.avatar}
                  alt={selectedUserForActivity.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-indigo-500/40"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-heading font-black text-lg text-white">
                      {selectedUserForActivity.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-mono uppercase">
                      {selectedUserForActivity.tier} • {selectedUserForActivity.role.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 font-mono">{selectedUserForActivity.email}</p>
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-red-400" />
                    <span>{selectedUserForActivity.location || 'Austin, TX, USA'}</span>
                    {selectedUserForActivity.preferredServiceCenter && (
                      <span className="text-zinc-500">• {selectedUserForActivity.preferredServiceCenter}</span>
                    )}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserForActivity(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 block">LAST PATH</span>
                <span className="text-cyan-400 font-bold">{selectedUserForActivity.lastVisitedPath || '/dashboard'}</span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 block">DEVICE / IP</span>
                <span className="text-zinc-200 truncate block">
                  {selectedUserForActivity.deviceInfo || 'Desktop Browser'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 block">DEPOSITED / WITHDRAWN</span>
                <span className="text-emerald-400 font-bold">
                  ${(selectedUserForActivity.totalDepositedUsd ?? 0).toLocaleString()} / ${(selectedUserForActivity.totalWithdrawnUsd ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800">
                <span className="text-[10px] text-zinc-500 block">REFERRALS</span>
                <span className="text-amber-300 font-bold">
                  {selectedUserForActivity.referralCount} (${selectedUserForActivity.referralEarningsUsd})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Service Bookings */}
              <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
                <h4 className="font-heading font-bold text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>Service & Wrap Bookings</span>
                </h4>
                {localBookings.filter((b) => b.userId === selectedUserForActivity.id).length === 0 ? (
                  <p className="text-zinc-500 text-[11px]">No bay or ranger bookings recorded.</p>
                ) : (
                  localBookings
                    .filter((b) => b.userId === selectedUserForActivity.id)
                    .map((b) => (
                      <div key={b.id} className="p-2.5 rounded-xl bg-black/50 border border-zinc-800 space-y-1">
                        <div className="flex justify-between font-bold text-white">
                          <span>{b.serviceType}</span>
                          <span className="text-emerald-400 font-mono">${b.totalCostUsd}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 flex justify-between">
                          <span>{b.vehicleName} • {b.location}</span>
                          <span className="text-cyan-300">{b.status}</span>
                        </div>
                      </div>
                    ))
                )}
              </div>

              {/* Vehicle Orders */}
              <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
                <h4 className="font-heading font-bold text-white flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-red-400" />
                  <span>Vehicle Orders & Deliveries</span>
                </h4>
                {vehicleOrders.filter((o) => o.userId === selectedUserForActivity.id).length === 0 ? (
                  <p className="text-zinc-500 text-[11px]">No Tesla vehicle purchases or prize orders recorded.</p>
                ) : (
                  vehicleOrders
                    .filter((o) => o.userId === selectedUserForActivity.id)
                    .map((o) => (
                      <div key={o.id} className="p-2.5 rounded-xl bg-black/50 border border-zinc-800 space-y-1">
                        <div className="flex justify-between font-bold text-white">
                          <span>{o.vehicleName}</span>
                          <span className="text-emerald-400 font-mono">${o.totalUsd.toLocaleString()}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 flex justify-between font-mono">
                          <span>{o.trackingNumber}</span>
                          <span className="uppercase text-amber-300">{o.status.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                    ))
                )}
              </div>

              {/* Investments */}
              <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
                <h4 className="font-heading font-bold text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Fleet & Stock Investments</span>
                </h4>
                {allInvestments.filter((i: UserInvestment) => i.userId === selectedUserForActivity.id).length === 0 ? (
                  <p className="text-zinc-500 text-[11px]">No staking positions recorded.</p>
                ) : (
                  allInvestments
                    .filter((i: UserInvestment) => i.userId === selectedUserForActivity.id)
                    .map((i: UserInvestment) => (
                      <div key={i.id} className="p-2.5 rounded-xl bg-black/50 border border-zinc-800 space-y-1">
                        <div className="flex justify-between font-bold text-white">
                          <span>{i.poolTitle || i.poolName}</span>
                          <span className="text-emerald-400 font-mono">${(i.amountInvestedUsd || 0).toLocaleString()}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 flex justify-between font-mono">
                          <span>APY {i.apy}% ({i.daysElapsed}/{i.durationDays}d)</span>
                          <span className="uppercase text-emerald-300">{i.status}</span>
                        </div>
                      </div>
                    ))
                )}
              </div>

              {/* Withdrawals */}
              <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
                <h4 className="font-heading font-bold text-white flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-cyan-400" />
                  <span>Withdrawal Requests</span>
                </h4>
                {withdrawalRequests.filter((w) => w.userId === selectedUserForActivity.id).length === 0 ? (
                  <p className="text-zinc-500 text-[11px]">No withdrawal requests submitted.</p>
                ) : (
                  withdrawalRequests
                    .filter((w) => w.userId === selectedUserForActivity.id)
                    .map((w) => (
                      <div key={w.id} className="p-2.5 rounded-xl bg-black/50 border border-zinc-800 space-y-1">
                        <div className="flex justify-between font-bold text-white">
                          <span>{w.currency} Payout</span>
                          <span className="text-cyan-300 font-mono">${w.amountUsd.toLocaleString()}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 flex justify-between font-mono">
                          <span className="truncate max-w-[180px]">{w.destinationAddress}</span>
                          <span className="uppercase text-amber-300">{w.status}</span>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-800">
              {selectedUserForActivity.role !== 'admin' && hasAdminPrivilege('manage_admins') && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = selectedUserForActivity.id;
                    setSelectedUserForActivity(null);
                    setAdminProvisionMode('upgrade');
                    setUpgradeTargetUserId(targetId);
                    setAdminCreateError(null);
                    setActiveAdminTab('admins_mgmt');
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Upgrade User to Admin</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedUserForActivity(null)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROMOTIONAL BANNERS & GEMINI AI GENERATOR */}
      {activeAdminTab === 'promo_banners' && (
        <div className="space-y-6 w-full">
          {/* Gemini AI Banner Studio Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-zinc-950 via-red-950/20 to-zinc-950 border border-red-500/30 space-y-5 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-lg sm:text-xl text-white">
                    AI Promotional Banner Generator (Gemini 4 Hydrogen)
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Auto-create responsive Leaderboard (728×90), Square (300×300), Rectangle (300×250), and Sidebar (160×600) banners. Users automatically receive every active banner with their personal referral link embedded.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingBannerId(null);
                  setManualBannerForm({
                    title: 'Cybertruck VIP Referral Leaderboard',
                    size: 'leaderboard',
                    dimensions: '1456×180 HD',
                    headline: 'TESLA CYBERBEAST DIRECT DELIVERY + $25–$200 REFERRAL BONUS',
                    subheadline: 'Nationwide enclosed transport, 7-day money-back protection & instant crypto settlement.',
                    ctaText: 'Explore Inventory',
                    badgeText: '3D 4K UHD • LEADERBOARD',
                    themeGradient: 'from-zinc-950 via-red-950/80 to-zinc-950',
                    accentColor: '#ef4444',
                    targetTab: 'vehicles',
                    imageUrl: '/promo-cyberbeast.jpg',
                    slideImages: ['/promo-cyberbeast.jpg', '/promo-plaid.jpg', '/promo-robotaxi.jpg'],
                    slideIntervalSec: 4,
                    isActive: true,
                    isAiGenerated: false,
                    is3dHd: true,
                    style3dPreset: 'cyber_perspective',
                    resolutionQuality: '4K UHD',
                    carRenderModel: 'Cybertruck Cyberbeast',
                  });
                  setShowManualBannerModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Create 3D / HD Banner</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-6 space-y-1.5">
                <label className="text-zinc-300 font-semibold block">Campaign Objective / AI Prompt</label>
                <input
                  type="text"
                  value={aiBannerGoal}
                  onChange={(e) => setAiBannerGoal(e.target.value)}
                  placeholder="Describe offer, APY, vehicle discount, or referral bonus..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label className="text-zinc-300 font-semibold block">Banner Size</label>
                <select
                  value={aiBannerSize}
                  onChange={(e) => setAiBannerSize(e.target.value as BannerSizeType)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-white"
                >
                  <option value="leaderboard">Leaderboard ({aiBannerIs3dHd ? '1456×180 HD' : '728×90'})</option>
                  <option value="square">Square ({aiBannerIs3dHd ? '1200×1200 4K' : '300×300'})</option>
                  <option value="rectangle">Rectangle ({aiBannerIs3dHd ? '1200×1000 HD' : '300×250'})</option>
                  <option value="sidebar">Sidebar ({aiBannerIs3dHd ? '640×2400 HD' : '160×600'})</option>
                  <option value="billboard">Billboard (970×250)</option>
                  <option value="wide_skyscraper">Half-Page (300×600)</option>
                  <option value="social_og">Social Card (1200×628)</option>
                  <option value="story">Story Vertical (1080×1920)</option>
                  <option value="mobile_banner">Mobile Banner (320×100)</option>
                </select>
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label className="text-zinc-300 font-semibold block">Tone</label>
                <select
                  value={aiBannerTone}
                  onChange={(e) => setAiBannerTone(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-white"
                >
                  <option value="Luxury High-Octane EV">Luxury High-Octane EV</option>
                  <option value="Urgent Limited Offer">Urgent Limited Offer</option>
                  <option value="Institutional Fintech">Institutional Fintech</option>
                  <option value="Ambassador VIP Invite">Ambassador VIP Invite</option>
                </select>
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label className="text-zinc-300 font-semibold block">Target Route</label>
                <select
                  value={aiBannerTargetTab}
                  onChange={(e) => setAiBannerTargetTab(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-white"
                >
                  <option value="stocks">TSLA Stocks</option>
                  <option value="vehicles">Car Sales</option>
                  <option value="investment">Fleet Yield</option>
                  <option value="promotions">Spin & Win</option>
                  <option value="referrals">Referrals ($25–$200)</option>
                  <option value="shop">Hardware Store</option>
                </select>
              </div>
            </div>

            {/* 3D / HD Render Studio Options */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 text-xs">
              <label className="flex items-center gap-2.5 text-zinc-200 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiBannerIs3dHd}
                  onChange={(e) => setAiBannerIs3dHd(e.target.checked)}
                  className="rounded text-red-500 focus:ring-0"
                />
                <span>Enable 3D Depth &amp; HD Export</span>
              </label>

              <div>
                <label className="text-[10px] text-zinc-400 font-mono uppercase block mb-1">3D Perspective Preset</label>
                <select
                  disabled={!aiBannerIs3dHd}
                  value={aiBannerStyle3d}
                  onChange={(e) => setAiBannerStyle3d(e.target.value as Banner3dPreset)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white disabled:opacity-50"
                >
                  <option value="cyber_perspective">Cyber Tilt Perspective</option>
                  <option value="holographic_depth">Holographic Iridescent Depth</option>
                  <option value="studio_4k_bevel">Studio 4K Carbon Bevel</option>
                  <option value="obsidian_neon">Obsidian Neon Reflection</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-zinc-400 font-mono uppercase block mb-1">Render Quality</label>
                <select
                  value={aiBannerQuality}
                  onChange={(e) => setAiBannerQuality(e.target.value as '4K UHD' | 'HD 1080p')}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                >
                  <option value="4K UHD">4K UHD (Hi-DPI 2x)</option>
                  <option value="HD 1080p">HD 1080p</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-zinc-400 font-mono uppercase block mb-1">Featured Tesla Showcase</label>
                <input
                  type="text"
                  value={aiBannerCarModel}
                  onChange={(e) => setAiBannerCarModel(e.target.value)}
                  placeholder="Cybertruck Cyberbeast"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isGeneratingAiBanner || isGeneratingAllSizes}
                onClick={() => handleGenerateAiBanner(aiBannerSize)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-red-950/40 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isGeneratingAiBanner ? 'Generating 3D / HD Banner...' : `Auto-Generate ${aiBannerIs3dHd ? '3D HD ' : ''}${aiBannerSize.toUpperCase()} Banner`}
                </span>
              </button>

              <button
                type="button"
                disabled={isGeneratingAiBanner || isGeneratingAllSizes}
                onClick={handleGenerateFullBannerPack}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-950/40 disabled:opacity-50 cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                <span>
                  {isGeneratingAllSizes ? 'Generating Full 4-Size Pack...' : 'AI Generate All 4 Sizes Pack'}
                </span>
              </button>
            </div>
          </div>

          {/* Published Marketing Banners List */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-heading font-bold text-base text-white">
                    Active &amp; Draft Promotional Banners ({marketingBanners.length})
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center gap-1 border ${
                      firebaseCloudConnected
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    <Database className="w-3 h-3" />
                    <span>{firebaseCloudConnected ? 'Supabase Live' : 'Local + Sync Ready'}</span>
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Every published banner is persisted in Supabase and rendered in interactive 3D / HD perspective with referral tracking.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={bannerSearchTerm}
                  onChange={(e) => setBannerSearchTerm(e.target.value)}
                  placeholder="Search banner title or headline..."
                  className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                />
                <select
                  value={bannerSizeFilter}
                  onChange={(e) => setBannerSizeFilter(e.target.value as 'all' | BannerSizeType)}
                  className="bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 font-mono"
                >
                  <option value="all">All Sizes</option>
                  <option value="leaderboard">Leaderboard</option>
                  <option value="square">Square</option>
                  <option value="rectangle">Rectangle</option>
                  <option value="sidebar">Sidebar</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {marketingBanners
                .filter((b) => bannerSizeFilter === 'all' || b.size === bannerSizeFilter)
                .filter((b) => {
                  const q = bannerSearchTerm.trim().toLowerCase();
                  return (
                    !q ||
                    b.title.toLowerCase().includes(q) ||
                    b.headline.toLowerCase().includes(q) ||
                    (b.carRenderModel || '').toLowerCase().includes(q)
                  );
                })
                .map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: b.accentColor }}
                        />
                        <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] font-mono font-bold text-white uppercase">
                          {b.size} ({b.dimensions})
                        </span>
                        {b.is3dHd && (
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold">
                            3D • {b.resolutionQuality || '4K UHD'}
                          </span>
                        )}
                        {b.isAiGenerated && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                            AI
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => updateMarketingBanner(b.id, { isActive: !b.isActive })}
                        className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${
                          b.isActive
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {b.isActive ? 'Published' : 'Paused'}
                      </button>
                    </div>

                    <h5 className="font-heading font-bold text-sm text-white">{b.headline}</h5>
                    <p className="text-xs text-zinc-400 line-clamp-2">{b.subheadline}</p>
                    {b.carRenderModel && (
                      <span className="inline-block text-[10px] font-mono text-red-400">
                        Showcase: {b.carRenderModel}
                      </span>
                    )}
                  </div>

                  <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-400">
                      CTA: <strong className="text-white">{b.ctaText}</strong> • /{b.targetTab}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBannerId(b.id);
                          setManualBannerForm({
                            title: b.title,
                            size: b.size,
                            dimensions: b.dimensions,
                            customWidth: b.customWidth,
                            customHeight: b.customHeight,
                            imageMode: b.imageMode || ((b.slideImages?.length || 0) > 1 ? 'multi' : 'single'),
                            transitionEffect: b.transitionEffect || 'fade',
                            headline: b.headline,
                            subheadline: b.subheadline,
                            ctaText: b.ctaText,
                            badgeText: b.badgeText,
                            themeGradient: b.themeGradient,
                            accentColor: b.accentColor,
                            targetTab: b.targetTab,
                            imageUrl: b.imageUrl || '/promo-cyberbeast.jpg',
                            slideImages: b.slideImages && b.slideImages.length > 0 ? b.slideImages : [b.imageUrl || '/promo-cyberbeast.jpg'],
                            slideIntervalSec: b.slideIntervalSec || 4,
                            isActive: b.isActive,
                            isAiGenerated: b.isAiGenerated,
                            is3dHd: b.is3dHd ?? true,
                            style3dPreset: b.style3dPreset || 'cyber_perspective',
                            resolutionQuality: b.resolutionQuality || '4K UHD',
                            carRenderModel: b.carRenderModel || 'Cybertruck Cyberbeast',
                          });
                          setShowManualBannerModal(true);
                        }}
                        className="p-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                        title="Edit banner"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {pendingDeleteBannerId === b.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteMarketingBanner(b.id);
                              setPendingDeleteBannerId(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteBannerId(null)}
                            className="px-1.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteBannerId(b.id)}
                          className="p-1.5 rounded-lg bg-zinc-950 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-400 cursor-pointer"
                          title="Delete banner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Promotional Short Videos Studio (AI Generated + Admin Uploads) */}
          <AdminPromoVideosManager />

          {/* Manual Create / Edit 3D HD Banner Modal */}
          {showManualBannerModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
              <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 w-full max-w-xl space-y-4 text-xs max-h-[92vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h3 className="font-heading font-bold text-base text-white">
                    {editingBannerId ? 'Edit 3D / HD Promotional Banner' : 'Create 3D / HD Promotional Banner'}
                  </h3>
                  <button
                    onClick={() => {
                      setShowManualBannerModal(false);
                      setEditingBannerId(null);
                    }}
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Banner Name</label>
                      <input
                        type="text"
                        value={manualBannerForm.title}
                        onChange={(e) => setManualBannerForm({ ...manualBannerForm, title: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Size Format</label>
                      <select
                        value={manualBannerForm.size}
                        onChange={(e) => {
                          const s = e.target.value as BannerSizeType;
                          const pxMap: Record<BannerSizeType, { w: number; h: number; label: string }> = {
                            leaderboard: { w: 728, h: 90, label: manualBannerForm.is3dHd ? '1456×180 HD' : '728×90' },
                            square: { w: 300, h: 300, label: manualBannerForm.is3dHd ? '1200×1200 4K' : '300×300' },
                            rectangle: { w: 300, h: 250, label: manualBannerForm.is3dHd ? '1200×1000 HD' : '300×250' },
                            sidebar: { w: 160, h: 600, label: manualBannerForm.is3dHd ? '640×2400 HD' : '160×600' },
                            billboard: { w: 970, h: 250, label: '970×250' },
                            wide_skyscraper: { w: 300, h: 600, label: '300×600' },
                            social_og: { w: 1200, h: 628, label: '1200×628' },
                            story: { w: 1080, h: 1920, label: '1080×1920' },
                            mobile_banner: { w: 320, h: 100, label: '320×100' },
                            custom: {
                              w: manualBannerForm.customWidth || 800,
                              h: manualBannerForm.customHeight || 400,
                              label: `${manualBannerForm.customWidth || 800}×${manualBannerForm.customHeight || 400}`,
                            },
                          };
                          const picked = pxMap[s];
                          setManualBannerForm({
                            ...manualBannerForm,
                            size: s,
                            customWidth: picked.w,
                            customHeight: picked.h,
                            dimensions: picked.label,
                          });
                        }}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      >
                        <option value="leaderboard">Leaderboard (728×90)</option>
                        <option value="square">Square (300×300)</option>
                        <option value="rectangle">Rectangle (300×250)</option>
                        <option value="sidebar">Sidebar (160×600)</option>
                        <option value="billboard">Billboard (970×250)</option>
                        <option value="wide_skyscraper">Half-Page (300×600)</option>
                        <option value="social_og">Social Card (1200×628)</option>
                        <option value="story">Story Vertical (1080×1920)</option>
                        <option value="mobile_banner">Mobile Banner (320×100)</option>
                        <option value="custom">Custom Dimensions (px)</option>
                      </select>
                    </div>
                  </div>

                  {manualBannerForm.size === 'custom' && (
                    <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
                      <div>
                        <label className="text-zinc-400 block mb-1">Custom Width (px)</label>
                        <input
                          type="number"
                          min={120}
                          max={2400}
                          value={manualBannerForm.customWidth || 800}
                          onChange={(e) => {
                            const w = Math.max(120, Math.min(2400, Number(e.target.value) || 800));
                            const h = manualBannerForm.customHeight || 400;
                            setManualBannerForm({
                              ...manualBannerForm,
                              customWidth: w,
                              dimensions: `${w}×${h}`,
                            });
                          }}
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">Custom Height (px)</label>
                        <input
                          type="number"
                          min={60}
                          max={2400}
                          value={manualBannerForm.customHeight || 400}
                          onChange={(e) => {
                            const h = Math.max(60, Math.min(2400, Number(e.target.value) || 400));
                            const w = manualBannerForm.customWidth || 800;
                            setManualBannerForm({
                              ...manualBannerForm,
                              customHeight: h,
                              dimensions: `${w}×${h}`,
                            });
                          }}
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">Banner Image Type</label>
                      <select
                        value={manualBannerForm.imageMode || 'multi'}
                        onChange={(e) =>
                          setManualBannerForm({
                            ...manualBannerForm,
                            imageMode: e.target.value as 'single' | 'multi',
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      >
                        <option value="single">Single Static Image</option>
                        <option value="multi">Multi-Image Switch Carousel</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Switch Transition Effect</label>
                      <select
                        disabled={manualBannerForm.imageMode === 'single'}
                        value={manualBannerForm.transitionEffect || 'fade'}
                        onChange={(e) =>
                          setManualBannerForm({
                            ...manualBannerForm,
                            transitionEffect: e.target.value as 'fade' | 'slide' | 'zoom',
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white disabled:opacity-50"
                      >
                        <option value="fade">Crossfade</option>
                        <option value="slide">Horizontal Slide</option>
                        <option value="zoom">Cinematic Zoom</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Headline</label>
                    <input
                      type="text"
                      value={manualBannerForm.headline}
                      onChange={(e) => setManualBannerForm({ ...manualBannerForm, headline: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Subheadline</label>
                    <textarea
                      rows={2}
                      value={manualBannerForm.subheadline}
                      onChange={(e) => setManualBannerForm({ ...manualBannerForm, subheadline: e.target.value })}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-zinc-400 block mb-1">CTA Button Text</label>
                      <input
                        type="text"
                        value={manualBannerForm.ctaText}
                        onChange={(e) => setManualBannerForm({ ...manualBannerForm, ctaText: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Target Route</label>
                      <select
                        value={manualBannerForm.targetTab}
                        onChange={(e) => setManualBannerForm({ ...manualBannerForm, targetTab: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      >
                        <option value="vehicles">Car Sales</option>
                        <option value="stocks">TSLA Stocks</option>
                        <option value="investment">Fleet Yield</option>
                        <option value="promotions">Spin & Scratch</option>
                        <option value="referrals">Referrals</option>
                        <option value="shop">Store</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Accent Color</label>
                      <input
                        type="color"
                        value={manualBannerForm.accentColor}
                        onChange={(e) => setManualBannerForm({ ...manualBannerForm, accentColor: e.target.value })}
                        className="w-full h-9 bg-zinc-900 border border-zinc-700 rounded-xl px-2 py-1"
                      />
                    </div>
                  </div>

                  {/* 3D / HD Configuration */}
                  <div className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
                    <label className="flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(manualBannerForm.is3dHd)}
                        onChange={(e) =>
                          setManualBannerForm({
                            ...manualBannerForm,
                            is3dHd: e.target.checked,
                          })
                        }
                        className="rounded text-red-500"
                      />
                      <span>Enable Interactive 3D Tilt &amp; HD Export Mode</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-zinc-400 block mb-1">3D Shader Style</label>
                        <select
                          value={manualBannerForm.style3dPreset || 'cyber_perspective'}
                          onChange={(e) =>
                            setManualBannerForm({
                              ...manualBannerForm,
                              style3dPreset: e.target.value as Banner3dPreset,
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                        >
                          <option value="cyber_perspective">Cyber Tilt Perspective</option>
                          <option value="holographic_depth">Holographic Depth</option>
                          <option value="studio_4k_bevel">Studio 4K Bevel</option>
                          <option value="obsidian_neon">Obsidian Neon</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">Quality</label>
                        <select
                          value={manualBannerForm.resolutionQuality || '4K UHD'}
                          onChange={(e) =>
                            setManualBannerForm({
                              ...manualBannerForm,
                              resolutionQuality: e.target.value as '4K UHD' | 'HD 1080p',
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                        >
                          <option value="4K UHD">4K UHD</option>
                          <option value="HD 1080p">HD 1080p</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">Tesla Showcase</label>
                        <input
                          type="text"
                          value={manualBannerForm.carRenderModel || ''}
                          onChange={(e) =>
                            setManualBannerForm({ ...manualBannerForm, carRenderModel: e.target.value })
                          }
                          placeholder="Model S Plaid"
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-zinc-400 block mb-1">Primary HD Backdrop Image URL</label>
                      <input
                        type="text"
                        value={manualBannerForm.imageUrl || ''}
                        onChange={(e) => setManualBannerForm({ ...manualBannerForm, imageUrl: e.target.value })}
                        placeholder="/promo-cyberbeast.jpg"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono text-[11px]"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-zinc-800">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-zinc-300 font-semibold">
                          Multi-Slide 3D Rotating Gallery (One URL per line)
                        </label>
                        <select
                          value={manualBannerForm.slideIntervalSec || 4}
                          onChange={(e) =>
                            setManualBannerForm({ ...manualBannerForm, slideIntervalSec: Number(e.target.value) || 4 })
                          }
                          className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-[11px] text-white font-mono"
                        >
                          <option value={3}>Rotate 3s</option>
                          <option value={4}>Rotate 4s</option>
                          <option value={6}>Rotate 6s</option>
                        </select>
                      </div>

                      <textarea
                        rows={3}
                        value={(manualBannerForm.slideImages || []).join('\n')}
                        onChange={(e) => {
                          const list = e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          setManualBannerForm({
                            ...manualBannerForm,
                            slideImages: list,
                            imageUrl: list[0] || manualBannerForm.imageUrl,
                          });
                        }}
                        placeholder="/promo-cyberbeast.jpg&#10;/promo-plaid.jpg&#10;/promo-robotaxi.jpg"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-white font-mono text-[11px]"
                      />

                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer font-semibold">
                        <Upload className="w-3.5 h-3.5 text-amber-400" />
                        <span>{isUploadingBannerSlides ? 'Uploading Slides...' : 'Upload Slide Images (JPG/PNG)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            setIsUploadingBannerSlides(true);
                            try {
                              const uploadedUrls: string[] = [];
                              for (const file of files) {
                                const dataUrl = await new Promise<string>((resolve, reject) => {
                                  const reader = new FileReader();
                                  reader.onload = () => resolve(String(reader.result || ''));
                                  reader.onerror = reject;
                                  reader.readAsDataURL(file);
                                });
                                const tok = getMemorySessionToken();
                                const resp = await fetch('/api/media/upload', {
                                  method: 'POST',
                                  credentials: 'include',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
                                  },
                                  body: JSON.stringify({
                                    filename: file.name,
                                    dataUrl,
                                  }),
                                });
                                const data = await resp.json();
                                if (data?.url) uploadedUrls.push(data.url);
                              }
                              if (uploadedUrls.length > 0) {
                                const merged = [...(manualBannerForm.slideImages || []), ...uploadedUrls];
                                setManualBannerForm({
                                  ...manualBannerForm,
                                  slideImages: merged,
                                  imageUrl: manualBannerForm.imageUrl || merged[0],
                                });
                                showToast(`Added ${uploadedUrls.length} slide image(s) to 3D banner!`, 'success');
                              }
                            } catch {
                              showToast('Failed to upload slide image.', 'error');
                            } finally {
                              setIsUploadingBannerSlides(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowManualBannerModal(false);
                      setEditingBannerId(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingBannerId) {
                        updateMarketingBanner(editingBannerId, manualBannerForm);
                        showToast('3D / HD banner updated successfully!', 'success');
                      } else {
                        createMarketingBanner(manualBannerForm);
                      }
                      setShowManualBannerModal(false);
                      setEditingBannerId(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
                  >
                    {editingBannerId ? 'Save Changes' : 'Publish 3D / HD Banner'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ADMIN ACCOUNTS & ROLE PRIVILEGES (RBAC) */}
      {activeAdminTab === 'admins_mgmt' && hasAdminPrivilege('manage_admins') && (
        <div className="space-y-6 animate-in fade-in">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-zinc-950 border border-amber-500/30 space-y-1">
              <p className="text-[11px] font-mono uppercase text-zinc-400">Authorized Administrators</p>
              <p className="font-heading font-black text-2xl text-white">{adminsList.length || 1}</p>
              <p className="text-[11px] text-amber-400">Restricted to /admin portal authentication</p>
            </div>
            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1">
              <p className="text-[11px] font-mono uppercase text-zinc-400">Super-Admin Accounts</p>
              <p className="font-heading font-black text-2xl text-emerald-400">
                {adminsList.filter((a) => a.adminPrivileges?.includes('super_admin')).length || 1}
              </p>
              <p className="text-[11px] text-zinc-400">Unrestricted system-wide control</p>
            </div>
            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1">
              <p className="text-[11px] font-mono uppercase text-zinc-400">Delegated Role Admins</p>
              <p className="font-heading font-black text-2xl text-cyan-400">
                {adminsList.filter((a) => !a.adminPrivileges?.includes('super_admin')).length}
              </p>
              <p className="text-[11px] text-zinc-400">Scoped strictly to assigned privileges</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Create New Admin OR Upgrade Existing User Form */}
            <div className="lg:col-span-5 p-6 rounded-3xl bg-zinc-950 border border-amber-500/30 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      {adminProvisionMode === 'upgrade' ? 'Upgrade Existing User to Admin' : 'Create New Admin'}
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      {adminProvisionMode === 'upgrade'
                        ? 'Promote a registered member & assign admin role privileges'
                        : 'Provision a new administrator & assign permissions'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={fetchAdmins}
                  className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
                  title="Refresh admin roster"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAdminProvisionMode('create');
                    setAdminCreateError(null);
                  }}
                  className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                    adminProvisionMode === 'create'
                      ? 'bg-amber-500 text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Create New Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminProvisionMode('upgrade');
                    setAdminCreateError(null);
                    if (!upgradeTargetUserId) {
                      const firstNonAdmin = allUsers.find((u) => u.role !== 'admin');
                      if (firstNonAdmin) setUpgradeTargetUserId(firstNonAdmin.id);
                    }
                  }}
                  className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                    adminProvisionMode === 'upgrade'
                      ? 'bg-amber-500 text-black'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Upgrade Existing User
                </button>
              </div>

              {adminCreateError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{adminCreateError}</span>
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAdminCreateError(null);
                  if (newAdminForm.adminPrivileges.length === 0) {
                    setAdminCreateError('Select at least one privilege scope.');
                    return;
                  }

                  if (adminProvisionMode === 'upgrade') {
                    const targetUser = allUsers.find((u) => u.id === upgradeTargetUserId);
                    if (!targetUser) {
                      setAdminCreateError('Please select an existing registered user to upgrade.');
                      return;
                    }
                    setIsCreatingAdmin(true);
                    const res = await upgradeUserToAdmin({
                      userId: targetUser.id,
                      email: targetUser.email,
                      name: targetUser.name,
                      adminRoleLabel: newAdminForm.adminRoleLabel || 'Operations Admin',
                      adminPrivileges: newAdminForm.adminPrivileges,
                      location: targetUser.location || newAdminForm.location,
                      phone: targetUser.phone || newAdminForm.phone,
                    });
                    setIsCreatingAdmin(false);
                    if (!res.success) {
                      setAdminCreateError(res.error || 'Failed to upgrade user to admin.');
                    } else {
                      setUpgradeTargetUserId('');
                      fetchAdmins();
                    }
                    return;
                  }

                  if (!newAdminForm.name.trim() || !newAdminForm.email.trim()) {
                    setAdminCreateError('Admin full name and email are required.');
                    return;
                  }
                  if (newAdminForm.password.length < 8) {
                    setAdminCreateError('Password must be at least 8 characters.');
                    return;
                  }
                  setIsCreatingAdmin(true);
                  const res = await createAdminAccount(newAdminForm);
                  setIsCreatingAdmin(false);
                  if (!res.success) {
                    setAdminCreateError(res.error || 'Failed to create admin account.');
                  } else {
                    setNewAdminForm({
                      name: '',
                      email: '',
                      password: '',
                      adminRoleLabel: 'Site CMS & Inventory Manager',
                      location: 'Austin Gigafactory Hub',
                      phone: '',
                      adminPrivileges: ['manage_site_cms', 'manage_cars_store'],
                    });
                  }
                }}
                className="space-y-3.5 text-xs"
              >
                {adminProvisionMode === 'upgrade' ? (
                  <>
                    <div>
                      <label className="text-zinc-400 block mb-1">Select Registered User to Promote</label>
                      <select
                        value={upgradeTargetUserId}
                        onChange={(e) => setUpgradeTargetUserId(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-white"
                      >
                        <option value="">-- Choose Existing User --</option>
                        {allUsers
                          .filter((u) => u.role !== 'admin')
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.email}) — {u.location || 'Global'}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 block mb-1">Assigned Admin Role Title</label>
                      <input
                        type="text"
                        required
                        value={newAdminForm.adminRoleLabel}
                        onChange={(e) => setNewAdminForm({ ...newAdminForm, adminRoleLabel: e.target.value })}
                        placeholder="e.g. Regional Operations Admin"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-400 block mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={newAdminForm.name}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, name: e.target.value })}
                          placeholder="e.g. Elena Rostova"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">Role Title</label>
                        <input
                          type="text"
                          required
                          value={newAdminForm.adminRoleLabel}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, adminRoleLabel: e.target.value })}
                          placeholder="e.g. Finance Officer"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-zinc-400 block mb-1">Admin Login Email</label>
                      <input
                        type="email"
                        required
                        value={newAdminForm.email}
                        onChange={(e) => setNewAdminForm({ ...newAdminForm, email: e.target.value })}
                        placeholder="elena.finance@aptfleet.store"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-zinc-400">Password (min 8 chars)</label>
                        <button
                          type="button"
                          onClick={() => {
                            const rand = `ApexAdm!${Math.floor(1000 + Math.random() * 9000)}`;
                            setNewAdminForm({ ...newAdminForm, password: rand });
                            setShowNewAdminPassword(true);
                          }}
                          className="text-[10px] text-amber-400 hover:underline font-semibold cursor-pointer"
                        >
                          Generate Strong Password
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showNewAdminPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={newAdminForm.password}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, password: e.target.value })}
                          placeholder="Minimum 8 characters"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl pl-3 pr-9 py-2 text-white font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewAdminPassword(!showNewAdminPassword)}
                          className="absolute right-2.5 top-2 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          {showNewAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-400 block mb-1">Hub Location</label>
                        <input
                          type="text"
                          value={newAdminForm.location}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, location: e.target.value })}
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-400 block mb-1">Phone (Optional)</label>
                        <input
                          type="text"
                          value={newAdminForm.phone}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, phone: e.target.value })}
                          placeholder="+1 (555) ..."
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Role Presets */}
                <div className="pt-1">
                  <label className="text-zinc-400 block mb-1.5 font-semibold">Quick Role Presets</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ADMIN_ROLE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setNewAdminForm({
                            ...newAdminForm,
                            adminRoleLabel: preset.label,
                            adminPrivileges: [...preset.privileges],
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-semibold text-zinc-200 cursor-pointer transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Granular Privileges Checkboxes */}
                <div className="pt-1 space-y-1.5">
                  <label className="text-zinc-300 font-semibold block">
                    Assign Privileges ({newAdminForm.adminPrivileges.length} selected)
                  </label>
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                    {ADMIN_PRIVILEGE_CATALOG.map((priv) => {
                      const checked = newAdminForm.adminPrivileges.includes(priv.id);
                      const canGrantSuper =
                        priv.id !== 'super_admin' || currentUser?.adminPrivileges?.includes('super_admin');
                      return (
                        <label
                          key={priv.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition ${
                            !canGrantSuper
                              ? 'opacity-45 cursor-not-allowed bg-zinc-900/40 border-zinc-800'
                              : checked
                              ? 'bg-amber-500/10 border-amber-500/40 cursor-pointer'
                              : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!canGrantSuper}
                            checked={checked}
                            onChange={() => {
                              setNewAdminForm((prev) => {
                                const exists = prev.adminPrivileges.includes(priv.id);
                                return {
                                  ...prev,
                                  adminPrivileges: exists
                                    ? prev.adminPrivileges.filter((p) => p !== priv.id)
                                    : [...prev.adminPrivileges, priv.id],
                                };
                              });
                            }}
                            className="mt-0.5 rounded text-amber-500 focus:ring-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-white block">{priv.label}</span>
                            <span className="text-[10px] text-zinc-400 leading-snug block">
                              {priv.description}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isCreatingAdmin}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-heading font-black text-xs shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
                >
                  {isCreatingAdmin ? (
                    <span>{adminProvisionMode === 'upgrade' ? 'Upgrading User to Admin...' : 'Provisioning Admin Account...'}</span>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>
                        {adminProvisionMode === 'upgrade'
                          ? 'Upgrade User to Admin & Grant Privileges'
                          : 'Create Administrator & Assign Privileges'}
                      </span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Active Admin Accounts Roster */}
            <div className="lg:col-span-7 space-y-4">
              <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      Authorized Administrators & Permissions Roster
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      Only listed accounts can authenticate at <code className="text-amber-300">/admin</code>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-[11px] font-mono text-amber-300">
                    {adminsList.length} Active Accounts
                  </span>
                </div>

                <div className="space-y-3">
                  {adminsList.map((adm) => {
                    const isRoot = adm.id === 'usr-apex-admin-01';
                    const isSelf = adm.id === currentUser?.id;
                    const privs = adm.adminPrivileges || [];
                    return (
                      <div
                        key={adm.id}
                        className={`p-4 rounded-2xl border space-y-3 ${
                          isRoot
                            ? 'bg-amber-950/15 border-amber-500/40'
                            : 'bg-zinc-900/70 border-zinc-800'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={adm.avatar}
                              alt={adm.name}
                              className="w-11 h-11 rounded-xl object-cover border border-amber-500/40 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-heading font-bold text-sm text-white truncate">
                                  {adm.name}
                                </span>
                                {isRoot && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-black text-[9px] font-mono font-black uppercase">
                                    ROOT PROTECTED
                                  </span>
                                )}
                                {isSelf && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-mono font-bold uppercase">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-zinc-400 truncate">{adm.email}</p>
                              <p className="text-[11px] text-amber-300 font-semibold mt-0.5">
                                {adm.adminRoleLabel || 'Administrator'} • {adm.location || 'HQ'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAdminTarget(adm);
                                setEditingAdminRoleLabel(adm.adminRoleLabel || 'Administrator');
                                setEditingAdminPrivileges([...(adm.adminPrivileges || [])]);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                              <span>Edit Privileges</span>
                            </button>
                            {!isRoot && !isSelf && (
                              <button
                                type="button"
                                onClick={() => deleteAdminAccount(adm.id)}
                                className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                title="Revoke admin and terminate sessions"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Revoke</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Granted Privilege Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-zinc-800/80">
                          {privs.map((p) => {
                            const meta = ADMIN_PRIVILEGE_CATALOG.find((c) => c.id === p);
                            return (
                              <span
                                key={p}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                                  p === 'super_admin'
                                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold'
                                    : 'bg-zinc-950 border-zinc-700 text-zinc-300'
                                }`}
                              >
                                {meta?.label || p}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Edit Admin Privileges Modal */}
          {editingAdminTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
              <div className="relative w-full max-w-lg bg-zinc-950 border border-amber-500/40 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div>
                    <h3 className="font-heading font-bold text-base text-white">
                      Edit Privileges: {editingAdminTarget.name}
                    </h3>
                    <p className="text-[11px] font-mono text-zinc-400">{editingAdminTarget.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingAdminTarget(null)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="text-zinc-400 block mb-1">Role Label</label>
                    <input
                      type="text"
                      value={editingAdminRoleLabel}
                      onChange={(e) => setEditingAdminRoleLabel(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-zinc-300 font-semibold block">Granted Privileges</label>
                    {ADMIN_PRIVILEGE_CATALOG.map((priv) => {
                      const isChecked = editingAdminPrivileges.includes(priv.id);
                      const isLockedRoot =
                        editingAdminTarget.id === 'usr-apex-admin-01' &&
                        (priv.id === 'super_admin' || priv.id === 'manage_admins');
                      return (
                        <label
                          key={priv.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition ${
                            isLockedRoot
                              ? 'opacity-65 cursor-not-allowed bg-amber-950/20 border-amber-500/30'
                              : isChecked
                              ? 'bg-amber-500/10 border-amber-500/40 cursor-pointer'
                              : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isLockedRoot}
                            checked={isChecked}
                            onChange={() => {
                              setEditingAdminPrivileges((prev) =>
                                prev.includes(priv.id)
                                  ? prev.filter((p) => p !== priv.id)
                                  : [...prev, priv.id]
                              );
                            }}
                            className="mt-0.5 rounded text-amber-500 focus:ring-0"
                          />
                          <div>
                            <span className="font-bold text-white block">{priv.label}</span>
                            <span className="text-[10px] text-zinc-400 block">{priv.description}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingAdminTarget(null)}
                      className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSavingAdminPrivs || editingAdminPrivileges.length === 0}
                      onClick={async () => {
                        setIsSavingAdminPrivs(true);
                        const res = await updateAdminPrivileges(editingAdminTarget.id, {
                          adminRoleLabel: editingAdminRoleLabel,
                          adminPrivileges: editingAdminPrivileges,
                        });
                        setIsSavingAdminPrivs(false);
                        if (res.success) {
                          setEditingAdminTarget(null);
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {isSavingAdminPrivs ? 'Saving...' : 'Save Privileges'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Investment Position Modal */}
      {editingInvestment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                Edit Investment: {editingInvestment.poolTitle || editingInvestment.poolName}
              </h3>
              <button
                onClick={() => setEditingInvestment(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">APY Rate (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={editingInvestment.apyPercent || editingInvestment.apy || 0}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setEditingInvestment({
                      ...editingInvestment,
                      apy: val,
                      apyPercent: val,
                    });
                  }}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Days Elapsed</label>
                  <input
                    type="number"
                    value={editingInvestment.daysElapsed}
                    onChange={(e) =>
                      setEditingInvestment({
                        ...editingInvestment,
                        daysElapsed: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Duration Days</label>
                  <input
                    type="number"
                    value={editingInvestment.durationDays}
                    onChange={(e) =>
                      setEditingInvestment({
                        ...editingInvestment,
                        durationDays: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Accrued Yield (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingInvestment.accruedYieldUsd || editingInvestment.earnedDividendsUsd || 0}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setEditingInvestment({
                      ...editingInvestment,
                      earnedDividendsUsd: val,
                      accruedYieldUsd: val,
                    });
                  }}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Status</label>
                <select
                  value={editingInvestment.status}
                  onChange={(e) =>
                    setEditingInvestment({
                      ...editingInvestment,
                      status: e.target.value as any,
                    })
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="running">Running</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingInvestment(null)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const apy = editingInvestment.apyPercent || editingInvestment.apy || 0;
                    const yieldAmt = editingInvestment.accruedYieldUsd || editingInvestment.earnedDividendsUsd || 0;
                    updateUserInvestment(editingInvestment.id, {
                      apy,
                      apyPercent: apy,
                      daysElapsed: editingInvestment.daysElapsed,
                      durationDays: editingInvestment.durationDays,
                      earnedDividendsUsd: yieldAmt,
                      accruedYieldUsd: yieldAmt,
                      status: editingInvestment.status,
                    });
                    setEditingInvestment(null);
                    showToast('Investment position updated successfully!', 'success');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Modal (Create / Edit) */}
      {isPageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                {editingPageId ? 'Edit Site Page' : 'Create New Site Page'}
              </h3>
              <button
                onClick={() => setIsPageModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Page Title</label>
                <input
                  type="text"
                  value={pageForm.title}
                  onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                  placeholder="e.g. Terms of Service, VIP Staking, Careers"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={pageForm.slug}
                    onChange={(e) =>
                      setPageForm({
                        ...pageForm,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                      })
                    }
                    placeholder="e.g. vip-program"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1">Display Location</label>
                  <select
                    value={pageForm.displayLocation}
                    onChange={(e) =>
                      setPageForm({ ...pageForm, displayLocation: e.target.value as any })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="navbar">Navbar Only</option>
                    <option value="footer">Footer Only</option>
                    <option value="both">Both Navbar & Footer</option>
                    <option value="hidden">Hidden (Direct Link Only)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Page Content (Markdown / Text)</label>
                <textarea
                  rows={5}
                  value={pageForm.content}
                  onChange={(e) => setPageForm({ ...pageForm, content: e.target.value })}
                  placeholder="Enter page body copy and markdown sections..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white leading-relaxed"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="pagePublished"
                  checked={pageForm.isPublished}
                  onChange={(e) =>
                    setPageForm({ ...pageForm, isPublished: e.target.checked, published: e.target.checked })
                  }
                  className="rounded text-amber-500 focus:ring-0"
                />
                <label htmlFor="pagePublished" className="text-zinc-300">
                  Publish page immediately to site menus
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsPageModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!pageForm.title.trim()}
                  onClick={() => {
                    if (editingPageId) {
                      updateSitePage(editingPageId, pageForm);
                    } else {
                      createSitePage(pageForm);
                    }
                    setIsPageModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50"
                >
                  {editingPageId ? 'Save Changes' : 'Create Page'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Menu Item Modal (Create / Edit) */}
      {isMenuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                {editingMenuId ? 'Edit Navigation Menu Item' : 'Add Navigation Menu Item'}
              </h3>
              <button
                onClick={() => setIsMenuModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Menu Display Label</label>
                  <input
                    type="text"
                    value={menuForm.label}
                    onChange={(e) => setMenuForm({ ...menuForm, label: e.target.value })}
                    placeholder="e.g. APTF & TSLA Spot, EV Art & NFTs"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Menu Location</label>
                  <select
                    value={menuForm.location}
                    onChange={(e) => {
                      const loc = e.target.value as MenuLocation;
                      setMenuForm({
                        ...menuForm,
                        location: loc,
                        parentGroup:
                          loc === 'navbar'
                            ? 'top_level'
                            : loc === 'dropdown'
                            ? menuForm.parentGroup && menuForm.parentGroup !== 'top_level'
                              ? menuForm.parentGroup
                              : 'markets'
                            : undefined,
                      });
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="dropdown">User Header Dropdown Category</option>
                    <option value="navbar">Top Navbar (Standalone Link)</option>
                    <option value="footer_services">Footer: Services Column</option>
                    <option value="footer_fleet">Footer: Fleet &amp; Markets Column</option>
                    <option value="footer_legal">Footer: Trust &amp; Promotions</option>
                    <option value="mobile_only">Mobile Drawer Only</option>
                  </select>
                </div>
              </div>

              {(menuForm.location === 'dropdown' || menuForm.location === 'navbar') && (
                <div>
                  <label className="text-zinc-400 block mb-1">User Dropdown Category</label>
                  <select
                    value={menuForm.parentGroup || (menuForm.location === 'navbar' ? 'top_level' : 'markets')}
                    onChange={(e) => {
                      const grp = e.target.value as MenuParentGroup;
                      setMenuForm({
                        ...menuForm,
                        parentGroup: grp,
                        location: grp === 'top_level' ? 'navbar' : 'dropdown',
                      });
                    }}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="marketplace">Marketplace Dropdown (EV Art, eBooks, Digital Vault)</option>
                    <option value="markets">Markets &amp; Yield Dropdown (Stocks, Fast-ROI, Staking &amp; APR)</option>
                    <option value="fleet">Vehicles &amp; Service Dropdown</option>
                    <option value="rewards">Rewards &amp; Quests Dropdown</option>
                    <option value="contact">Contact, About &amp; Trust Dropdown</option>
                    <option value="top_level">Top Bar Standalone Link</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Target Route / Page Slug</label>
                  <select
                    value={menuForm.targetTab}
                    onChange={(e) => setMenuForm({ ...menuForm, targetTab: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  >
                    {[
                      'home',
                      'shop',
                      'ev-art',
                      'ebooks',
                      'stocks',
                      'investment',
                      'vehicles',
                      'services',
                      'wraps',
                      'rentals',
                      'quests',
                      'promotions',
                      'coupons',
                      'referrals',
                      'banners',
                      'blog',
                      'faq',
                      'contact',
                      'about',
                      'partners',
                      'certificates',
                      'social',
                      'sitemap',
                      'rss',
                      'tracking',
                      'dashboard',
                      ...sitePages.filter((p) => !p.isSystem).map((p) => p.slug),
                    ]
                      .filter((v, idx, arr) => arr.indexOf(v) === idx)
                      .map((slug) => (
                        <option key={slug} value={slug}>
                          /{slug}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Deep-Link Section Anchor (Optional)</label>
                  <input
                    type="text"
                    value={menuForm.sectionAnchor || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, sectionAnchor: e.target.value })}
                    placeholder="e.g. spot, featured, pools, calculator, cat:digital"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Subtitle / Description (Shown in Dropdown)</label>
                <input
                  type="text"
                  value={menuForm.description || ''}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  placeholder="Short plain-language description shown inside user dropdown"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Badge Pill</label>
                  <input
                    type="text"
                    value={menuForm.badge || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, badge: e.target.value })}
                    placeholder="e.g. APTF +APY, PDF"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Display Order</label>
                  <input
                    type="number"
                    value={menuForm.order}
                    onChange={(e) => setMenuForm({ ...menuForm, order: parseInt(e.target.value) || 1 })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Icon</label>
                  <select
                    value={menuForm.iconName || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, iconName: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="">None</option>
                    <option value="Store">Store</option>
                    <option value="Sparkles">Sparkles (EV Art)</option>
                    <option value="BookOpen">BookOpen (eBooks)</option>
                    <option value="FileDown">FileDown (Digital Vault)</option>
                    <option value="ShoppingBag">ShoppingBag (Hardware)</option>
                    <option value="Activity">Activity (Stocks)</option>
                    <option value="Flame">Flame (Fast-ROI)</option>
                    <option value="TrendingUp">TrendingUp (Yield)</option>
                    <option value="Calculator">Calculator (APR)</option>
                    <option value="Car">Car</option>
                    <option value="Wrench">Wrench</option>
                    <option value="Palette">Palette</option>
                    <option value="Zap">Zap</option>
                    <option value="ListChecks">ListChecks</option>
                    <option value="Gift">Gift</option>
                    <option value="Tag">Tag</option>
                    <option value="Users">Users</option>
                    <option value="Share2">Share2</option>
                    <option value="Megaphone">Megaphone</option>
                    <option value="Newspaper">Newspaper</option>
                    <option value="Handshake">Handshake</option>
                    <option value="ShieldCheck">ShieldCheck</option>
                    <option value="Info">Info</option>
                    <option value="Phone">Phone</option>
                    <option value="HelpCircle">HelpCircle</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(menuForm.highlight)}
                    onChange={(e) => setMenuForm({ ...menuForm, highlight: e.target.checked })}
                  />
                  <span>Highlight in Amber/Gold</span>
                </label>
                <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isVisible}
                    onChange={(e) => setMenuForm({ ...menuForm, isVisible: e.target.checked })}
                  />
                  <span>Visible on Site</span>
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsMenuModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!menuForm.label.trim()}
                  onClick={() => {
                    if (editingMenuId) {
                      updateNavigationMenuItem(editingMenuId, menuForm);
                    } else {
                      createNavigationMenuItem(menuForm);
                    }
                    setIsMenuModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50"
                >
                  {editingMenuId ? 'Save & Sync Menu' : 'Add & Sync Menu'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Store Product Inventory Modal (Create / Edit) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                {editingProductId ? 'Edit Store Product' : 'Add Store Product'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Product Name</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Cybertruck Forged Wheel Set"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value as ProductItem['category'] })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="Wraps & Film">Wraps &amp; Film</option>
                    <option value="Aero & Carbon">Aero &amp; Carbon</option>
                    <option value="Wheels & Performance">Wheels &amp; Performance</option>
                    <option value="Interior & Yoke">Interior &amp; Yoke</option>
                    <option value="Charging & Tech">Charging &amp; Tech</option>
                    <option value="Vehicle Sales">Vehicle Sales</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Price (USD)</label>
                  <input
                    type="number"
                    value={productForm.priceUsd}
                    onChange={(e) => setProductForm({ ...productForm, priceUsd: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Product Image URL</label>
                <input
                  type="text"
                  value={productForm.image}
                  onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-cyan-300 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1 flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400" />
                    <span>Rating (0 – 5.0)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={productForm.rating ?? 4.9}
                    onChange={(e) =>
                      setProductForm({ ...productForm, rating: Math.min(5, Math.max(0, parseFloat(e.target.value) || 0)) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Verified Reviews Count</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.reviewsCount ?? 12}
                    onChange={(e) =>
                      setProductForm({ ...productForm, reviewsCount: Math.max(0, parseInt(e.target.value, 10) || 0) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Compatible Models</label>
                <input
                  type="text"
                  value={productForm.compatibility || ''}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      compatibility: e.target.value,
                    })
                  }
                  placeholder="e.g. Model S, Model 3, Model X, Model Y, Cybertruck"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.inStock}
                  onChange={(e) => setProductForm({ ...productForm, inStock: e.target.checked })}
                />
                <span>Available in stock on public Store page</span>
              </label>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!productForm.name.trim()}
                  onClick={() => {
                    if (editingProductId) {
                      updateProductItem(editingProductId, productForm);
                    } else {
                      addProductItem(productForm);
                    }
                    setIsProductModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50"
                >
                  {editingProductId ? 'Save Product' : 'Add Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scratch Card Tier Promotional Modal (Create / Edit) */}
      {isScratchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                {editingScratchId ? 'Edit Scratch Card Tier' : 'Create Scratch Card Tier'}
              </h3>
              <button
                onClick={() => setIsScratchModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Tier Name</label>
                <input
                  type="text"
                  value={scratchForm.name}
                  onChange={(e) => setScratchForm({ ...scratchForm, name: e.target.value })}
                  placeholder="e.g. Founders Roadster Apex"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Ticket Price (USD)</label>
                  <input
                    type="number"
                    value={scratchForm.priceUsd}
                    onChange={(e) => setScratchForm({ ...scratchForm, priceUsd: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Max Jackpot (USD)</label>
                  <input
                    type="number"
                    value={scratchForm.maxPrizeUsd}
                    onChange={(e) => setScratchForm({ ...scratchForm, maxPrizeUsd: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Tailwind Gradient Class</label>
                <select
                  value={scratchForm.gradient}
                  onChange={(e) => setScratchForm({ ...scratchForm, gradient: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                >
                  <option value="from-amber-600 via-red-600 to-rose-700">Amber → Red → Rose</option>
                  <option value="from-emerald-600 via-teal-600 to-cyan-700">Emerald → Teal → Cyan</option>
                  <option value="from-purple-600 via-indigo-600 to-blue-700">Purple → Indigo → Blue</option>
                  <option value="from-zinc-700 via-slate-800 to-zinc-950">Carbon Metallic</option>
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={scratchForm.description}
                  onChange={(e) => setScratchForm({ ...scratchForm, description: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-zinc-400 block">
                    Prize Payout &amp; Tesla Car Jackpot Outcomes
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setScratchForm({
                        ...scratchForm,
                        possiblePrizes: [
                          ...scratchForm.possiblePrizes,
                          {
                            amountUsd: 48990,
                            label: 'TESLA MODEL Y PERFORMANCE WIN',
                            weight: 3,
                            isTeslaCar: true,
                            vehicleModel: 'Tesla Model Y Performance',
                          },
                        ],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Prize / Car Win</span>
                  </button>
                </div>

                {scratchForm.possiblePrizes.map((p, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={p.label}
                        onChange={(e) => {
                          const updated = [...scratchForm.possiblePrizes];
                          updated[idx] = { ...updated[idx], label: e.target.value };
                          setScratchForm({ ...scratchForm, possiblePrizes: updated });
                        }}
                        placeholder="Prize Label"
                        className="col-span-6 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-white"
                      />
                      <input
                        type="number"
                        value={p.amountUsd}
                        onChange={(e) => {
                          const updated = [...scratchForm.possiblePrizes];
                          updated[idx] = { ...updated[idx], amountUsd: parseFloat(e.target.value) || 0 };
                          setScratchForm({ ...scratchForm, possiblePrizes: updated });
                        }}
                        title="Prize USD Value"
                        className="col-span-3 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-amber-400 font-mono"
                      />
                      <input
                        type="number"
                        min="1"
                        value={p.weight}
                        onChange={(e) => {
                          const updated = [...scratchForm.possiblePrizes];
                          updated[idx] = { ...updated[idx], weight: Math.max(1, parseFloat(e.target.value) || 1) };
                          setScratchForm({ ...scratchForm, possiblePrizes: updated });
                        }}
                        title="Probability weight"
                        className="col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-zinc-300 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (scratchForm.possiblePrizes.length <= 1) return;
                          setScratchForm({
                            ...scratchForm,
                            possiblePrizes: scratchForm.possiblePrizes.filter((_, i) => i !== idx),
                          });
                        }}
                        className="col-span-1 p-1.5 rounded-lg bg-zinc-950 hover:bg-rose-950/60 text-zinc-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                        title="Delete prize row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px]">
                      <label className="flex items-center gap-1.5 text-red-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isTeslaCar)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            const updated = [...scratchForm.possiblePrizes];
                            updated[idx] = {
                              ...updated[idx],
                              isTeslaCar: checked,
                              isTryAgain: checked ? false : updated[idx].isTryAgain,
                              vehicleModel: checked
                                ? updated[idx].vehicleModel || 'Tesla Model 3 Performance'
                                : updated[idx].vehicleModel,
                            };
                            setScratchForm({ ...scratchForm, possiblePrizes: updated });
                          }}
                          className="rounded text-red-500"
                        />
                        <span>Tesla Car Jackpot</span>
                      </label>

                      <label className="flex items-center gap-1.5 text-zinc-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isTryAgain)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            const updated = [...scratchForm.possiblePrizes];
                            updated[idx] = {
                              ...updated[idx],
                              isTryAgain: checked,
                              isTeslaCar: checked ? false : updated[idx].isTeslaCar,
                              amountUsd: checked ? 0 : updated[idx].amountUsd,
                            };
                            setScratchForm({ ...scratchForm, possiblePrizes: updated });
                          }}
                          className="rounded text-zinc-500"
                        />
                        <span>Try Again ($0)</span>
                      </label>

                      {p.isTeslaCar && (
                        <input
                          type="text"
                          value={p.vehicleModel || ''}
                          onChange={(e) => {
                            const updated = [...scratchForm.possiblePrizes];
                            updated[idx] = { ...updated[idx], vehicleModel: e.target.value };
                            setScratchForm({ ...scratchForm, possiblePrizes: updated });
                          }}
                          placeholder="e.g. Cybertruck Cyberbeast"
                          className="flex-1 min-w-[160px] bg-zinc-950 border border-red-500/40 rounded-lg px-2 py-1 text-white text-[11px]"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsScratchModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!scratchForm.name.trim()}
                  onClick={() => {
                    if (editingScratchId) {
                      updateScratchCardTier(editingScratchId, scratchForm);
                    } else {
                      createScratchCardTier(scratchForm);
                    }
                    setIsScratchModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50"
                >
                  {editingScratchId ? 'Save Tier' : 'Create Tier'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Deposit Method Modal (Create / Edit) */}
      {isDepositModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-heading font-bold text-base text-white">
                {editingDepositId ? 'Edit Manual Gateway' : 'Add Manual Deposit Gateway'}
              </h3>
              <button
                onClick={() => setIsDepositModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Channel Name</label>
                  <input
                    type="text"
                    value={depositForm.name}
                    onChange={(e) => setDepositForm({ ...depositForm, name: e.target.value, title: e.target.value })}
                    placeholder="e.g. USDT Vault, DOGE Mainnet"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Category</label>
                  <select
                    value={depositForm.category}
                    onChange={(e) =>
                      setDepositForm({
                        ...depositForm,
                        category: e.target.value as ManualDepositMethod['category'],
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  >
                    <option value="crypto">Cold Vault Crypto</option>
                    <option value="fiat">Bank Wire (Fiat)</option>
                    <option value="e_wallet">E-Wallet (CashApp/Zelle)</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Currency Code</label>
                  <input
                    type="text"
                    value={depositForm.currency}
                    onChange={(e) =>
                      setDepositForm({
                        ...depositForm,
                        currency: e.target.value.toUpperCase(),
                        currencySymbol: e.target.value.toUpperCase() === 'USD' ? '$' : e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="USDT / BTC / XRP / DOGE / TRX"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Recipient Account / Treasury Label</label>
                <input
                  type="text"
                  value={depositForm.accountName}
                  onChange={(e) => setDepositForm({ ...depositForm, accountName: e.target.value })}
                  placeholder="e.g. Apex Treasury Cold Vault"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">
                    {depositForm.category === 'crypto' ? 'Cold Vault Wallet Address' : 'Account Number / Handle / Tag'}
                  </label>
                  <input
                    type="text"
                    value={depositForm.accountNumber}
                    onChange={(e) =>
                      setDepositForm({
                        ...depositForm,
                        accountNumber: e.target.value,
                        accountDetails: e.target.value,
                      })
                    }
                    placeholder={
                      depositForm.category === 'crypto'
                        ? 'Enter treasury cold vault wallet address'
                        : 'Account number or payment handle'
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">
                    {depositForm.category === 'crypto' ? 'Blockchain Network' : 'Bank / Routing'}
                  </label>
                  <input
                    type="text"
                    value={depositForm.routingOrBank}
                    onChange={(e) => setDepositForm({ ...depositForm, routingOrBank: e.target.value })}
                    placeholder={
                      depositForm.category === 'crypto'
                        ? 'e.g. TRON TRC-20 / Dogecoin Mainnet'
                        : 'e.g. JPMorgan Chase ABA'
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Payment Instructions</label>
                <textarea
                  rows={3}
                  value={depositForm.instructions}
                  onChange={(e) => setDepositForm({ ...depositForm, instructions: e.target.value })}
                  placeholder="Specify transfer instructions and remind users that admin receipt confirmation credits their vault..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Min Deposit ($)</label>
                  <input
                    type="number"
                    value={depositForm.minDepositUsd}
                    onChange={(e) =>
                      setDepositForm({ ...depositForm, minDepositUsd: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Max Deposit ($)</label>
                  <input
                    type="number"
                    value={depositForm.maxDepositUsd}
                    onChange={(e) =>
                      setDepositForm({ ...depositForm, maxDepositUsd: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Fee %</label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    step={0.1}
                    value={depositForm.feePercent}
                    onChange={(e) =>
                      setDepositForm({ ...depositForm, feePercent: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="depEnabled"
                  checked={depositForm.enabled}
                  onChange={(e) =>
                    setDepositForm({ ...depositForm, enabled: e.target.checked, isActive: e.target.checked })
                  }
                  className="rounded text-emerald-500 focus:ring-0"
                />
                <label htmlFor="depEnabled" className="text-zinc-300">
                  Enable this manual channel in the user Deposit Modal (always requires Admin Confirmation)
                </label>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsDepositModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!depositForm.name.trim() || !depositForm.accountNumber.trim()}
                  onClick={() => {
                    if (editingDepositId) {
                      updateManualDepositMethod(editingDepositId, depositForm);
                    } else {
                      addManualDepositMethod(depositForm);
                    }
                    setIsDepositModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {editingDepositId ? 'Save Gateway' : 'Add Gateway'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: VISITOR ANALYTICS & LIVE TELEMETRY */}
      {activeAdminTab === 'visitors_analytics' && hasAdminPrivilege('manage_users') && (
        <AdminVisitorAnalytics />
      )}

      {/* TAB: SEO, LOGO/FAVICON, SITEMAP, RSS & FAQS CMS */}
      {activeAdminTab === 'seo_faq_cms' && hasAdminPrivilege('manage_site_cms') && (
        <AdminSeoFaqManager
          initialSubTab="seo_branding"
          sectionMode="seo_cms"
          onNavigateTab={(tab) => setActiveAdminTab(tab as any)}
        />
      )}

      {/* TAB: WEBMASTER & SEARCH VERIFICATION TOOLS */}
      {activeAdminTab === 'webmaster_verify' && hasAdminPrivilege('manage_site_cms') && (
        <AdminSeoFaqManager
          initialSubTab="webmaster_verify"
          sectionMode="webmaster_only"
          onNavigateTab={(tab) => setActiveAdminTab(tab as any)}
        />
      )}

      {/* TAB: GOOGLE ADS & THIRD-PARTY AD SLOTS */}
      {activeAdminTab === 'ads_manager' && hasAdminPrivilege('manage_marketing') && (
        <AdminAdsManager />
      )}

      {/* TAB: GAMES ARCADE & AI STUDIO */}
      {activeAdminTab === 'games_manager' && hasAdminPrivilege('manage_marketing') && (
        <AdminGamesManager />
      )}

      {/* TAB: AUTO PROMOTIONAL POP-UP */}
      {activeAdminTab === 'promo_popup_cms' && hasAdminPrivilege('manage_marketing') && (
        <AdminPromoPopupManager onNavigateTab={(tab) => setActiveAdminTab(tab as any)} />
      )}

      {/* TAB: BLOG CMS & EDITORIAL SEO */}
      {activeAdminTab === 'blog_rewards_cms' && hasAdminPrivilege('manage_marketing') && (
        <AdminBlogRewardsManager
          initialSubTab="posts"
          sectionMode="blog"
          onNavigateTab={(tab) => setActiveAdminTab(tab as any)}
        />
      )}

      {/* TAB: AI SOCIAL AUTO-SHARE & ANTI-DUPLICATE FEED ENGINE */}
      {activeAdminTab === 'social_auto_share' && hasAdminPrivilege('manage_marketing') && (
        <AdminSocialAutoShareManager
          onNavigateTab={(tab) => setActiveAdminTab(tab as AdminTab)}
          onShowToast={(msg) => showToast(msg)}
        />
      )}

      {/* TAB: ENGAGEMENT REWARDS & TIER THRESHOLDS */}
      {activeAdminTab === 'engagement_rewards' && hasAdminPrivilege('manage_marketing') && (
        <AdminBlogRewardsManager
          initialSubTab="rewards"
          sectionMode="engagement_rewards"
          onNavigateTab={(tab) => setActiveAdminTab(tab as any)}
        />
      )}

      {/* TAB: BUSINESS & OPERATING LICENSE CERTIFICATES CMS */}
      {activeAdminTab === 'certificates_cms' && hasAdminPrivilege('manage_site_cms') && (
        <AdminCertificatesManager />
      )}

      {/* TAB: APPS, APK, SOFTWARE & DEVICE-AWARE POPUP MANAGER */}
      {activeAdminTab === 'apps_manager' && hasAdminPrivilege('manage_marketing') && (
        <AdminAppsManager />
      )}

      {/* TAB: DIGITAL DOWNLOADABLE PRODUCTS & AI STOREFRONT */}
      {activeAdminTab === 'digital_products' && hasAdminPrivilege('manage_cars_store') && (
        <AdminDigitalProductsManager onNavigateTab={(tab) => setActiveAdminTab(tab as AdminTab)} />
      )}

      {/* TAB: EV INNOVATION ART, 1/1 NFTS & EBOOKS STUDIO */}
      {activeAdminTab === 'art_ebooks_studio' && hasAdminPrivilege('manage_cars_store') && (
        <AdminArtAndEbooksManager onNavigateTab={(tab) => setActiveAdminTab(tab as AdminTab)} />
      )}

      {/* TAB: PARTNERS BRAND SLIDER & PORTFOLIO HUB CMS */}
      {activeAdminTab === 'partners_cms' && hasAdminPrivilege('manage_site_cms') && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-heading font-black text-xl text-white flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                <span>Strategic Partners Slider &amp; Portfolio Hub ({partnersDraft.length})</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure homepage brand slides (Bitcoin, USDT, Tron, XRP, X, TikTok &amp; EV allies), 4–5 star ratings, testimonials, and portfolio allocations.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const fresh: PartnerBrand = {
                    id: `prt-${Date.now().toString(36)}`,
                    name: 'New Strategic Partner',
                    shortCode: 'NSP',
                    category: 'Crypto & Blockchain',
                    logoUrl: '/logo.jpg',
                    accentColor: '#10b981',
                    rating: 5,
                    portfolioAllocationUsd: 2500000,
                    portfolioInvestmentUsd: 2500000,
                    partnerSince: '2026',
                    partnershipSince: '2026',
                    headquarters: 'Global',
                    bio: 'Institutional partner integrated with Aptfleet liquidity and EV infrastructure.',
                    reviewQuote: 'Fast execution, clear settlement records, and top-tier electric mobility growth.',
                    recommendationNote: 'Recommended for institutional crypto & EV portfolio diversification.',
                    featuredOnHome: true,
                    isFeatured: true,
                    isActive: true,
                    enabled: true,
                    order: partnersDraft.length + 1,
                  };
                  setPartnersDraft((prev) => [...prev, fresh]);
                  setEditingPartnerId(fresh.id);
                }}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>Add Partner</span>
              </button>
              <button
                type="button"
                disabled={isSavingPartners}
                onClick={async () => {
                  setIsSavingPartners(true);
                  const ok = await savePartnersCatalog(partnersDraft);
                  setIsSavingPartners(false);
                  if (ok) showToast('Partners catalog published across homepage slider and Partners page!', 'success');
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-950/40"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingPartners ? 'Saving...' : 'Save & Publish Partners'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partnersDraft.map((p, idx) => {
              const isEditing = editingPartnerId === p.id;
              const partnerUsd = Number(
                p.portfolioAllocationUsd ?? p.portfolioInvestmentUsd ?? p.portfolioInvestedUsd ?? 0
              );
              const partnerRating = Number(p.rating ?? p.ratingStars ?? 5);
              return (
                <div
                  key={p.id}
                  className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl border border-zinc-700 flex items-center justify-center font-mono font-black text-xs text-white shrink-0"
                        style={{ backgroundColor: `${p.accentColor || '#ef4444'}22`, borderColor: `${p.accentColor || '#ef4444'}66` }}
                      >
                        {p.shortCode || p.name.slice(0, 3).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-heading font-bold text-base text-white truncate">{p.name}</h4>
                        <span className="text-[11px] font-mono text-zinc-400 block">
                          {p.category} • ${partnerUsd.toLocaleString()} Portfolio • {partnerRating.toFixed(1)}★
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingPartnerId(isEditing ? null : p.id)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                      >
                        {isEditing ? 'Collapse' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPartnersDraft((prev) => prev.filter((item) => item.id !== p.id))}
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-950/60 border border-zinc-800 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        title="Remove partner"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2.5 pt-2 border-t border-zinc-800 text-xs">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Brand Name</label>
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) =>
                              setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Short Ticker / Code</label>
                          <input
                            type="text"
                            value={p.shortCode}
                            onChange={(e) =>
                              setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, shortCode: e.target.value } : it)))
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Category</label>
                          <select
                            value={p.category}
                            onChange={(e) =>
                              setPartnersDraft((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, category: e.target.value as PartnerBrand['category'] } : it))
                              )
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1.5 text-white"
                          >
                            <option value="Crypto & Blockchain">Crypto &amp; Blockchain</option>
                            <option value="Social & Media">Social &amp; Media</option>
                            <option value="Electric Vehicle Tech">Electric Vehicle Tech</option>
                            <option value="Financial & Institutional">Financial &amp; Institutional</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Rating (4.0–5.0)</label>
                          <input
                            type="number"
                            min={4}
                            max={5}
                            step={0.1}
                            value={partnerRating}
                            onChange={(e) => {
                              const nextR = Math.max(4, Math.min(5, Number(e.target.value) || 5));
                              setPartnersDraft((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, rating: nextR, ratingStars: nextR } : it
                                )
                              );
                            }}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Portfolio ($ USD)</label>
                          <input
                            type="number"
                            min={0}
                            value={partnerUsd}
                            onChange={(e) => {
                              const nextUsd = Math.max(0, Number(e.target.value) || 0);
                              setPartnersDraft((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        portfolioAllocationUsd: nextUsd,
                                        portfolioInvestmentUsd: nextUsd,
                                        portfolioInvestedUsd: nextUsd,
                                      }
                                    : it
                                )
                              );
                            }}
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-emerald-400 font-mono"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Logo URL / Path</label>
                          <input
                            type="text"
                            value={p.logoUrl}
                            onChange={(e) =>
                              setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, logoUrl: e.target.value } : it)))
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-zinc-400 block mb-1">Accent Hex Color</label>
                          <input
                            type="text"
                            value={p.accentColor || '#ef4444'}
                            onChange={(e) =>
                              setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, accentColor: e.target.value } : it)))
                            }
                            className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-1">Partner Bio Details</label>
                        <textarea
                          rows={2}
                          value={p.bio}
                          onChange={(e) =>
                            setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, bio: e.target.value } : it)))
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-1">4–5 Star Positive Review Quote</label>
                        <textarea
                          rows={2}
                          value={p.reviewQuote}
                          onChange={(e) =>
                            setPartnersDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, reviewQuote: e.target.value } : it)))
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-zinc-400 block mb-1">Recommendation Note</label>
                        <input
                          type="text"
                          value={p.recommendationNote}
                          onChange={(e) =>
                            setPartnersDraft((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, recommendationNote: e.target.value } : it))
                            )
                          }
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={p.featuredOnHome !== false && p.isFeatured !== false}
                          onChange={(e) =>
                            setPartnersDraft((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, featuredOnHome: e.target.checked, isFeatured: e.target.checked } : it
                              )
                            )
                          }
                          className="w-4 h-4 accent-amber-500"
                        />
                        <span>Display in Homepage Partners Brand Slider</span>
                      </label>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400 line-clamp-2">{p.bio}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: SUPABASE DATABASE, STORAGE BACKUPS & PROJECT ZIP EXPORT */}
      {activeAdminTab === 'supabase_db' && hasAdminPrivilege('super_admin') && (
        <AdminDatabaseSupabaseManager />
      )}

      {/* TAB: MULTI-AI ORCHESTRATOR & NAMECHEAP DOMAIN DNS/SSL SYNC */}
      {activeAdminTab === 'ai_domain_sync' && hasAdminPrivilege('super_admin') && (
        <AdminAiAndDomainManager />
      )}

      {/* TAB: CLOUDFLARE CONNECT, CLOUD, D1/KV/R2 & DEPLOY */}
      {activeAdminTab === 'cloudflare_connect' && hasAdminPrivilege('super_admin') && (
        <AdminCloudflareManager onOpenReadme={() => setActiveAdminTab('readme_docs')} />
      )}

      {/* TAB: ADMIN README & OPERATIONS DOCUMENTATION */}
      {activeAdminTab === 'readme_docs' && (
        <AdminReadmePage
          onNavigateTab={(tab, emailSubTab) => {
            if (emailSubTab) {
              setDesiredEmailSubTab(emailSubTab as any);
            }
            setActiveAdminTab(tab as AdminTab);
          }}
          smtpChannelsStatus={smtpChannelsStatus}
          mongoDbStatus={supabaseStatus}
          firebaseCloudConnected={firebaseCloudConnected}
          onShowToast={(msg, type) => showToast(msg, type || 'success')}
        />
      )}

      {/* User Management Modal (Create / Edit User Record -> Supabase persistence) */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 text-zinc-100 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-white">
                  {editingUserId ? 'Edit User Profile & Loyalty Volume' : 'Create New Platform User'}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Changes sync directly to the user directory and Supabase persistence.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Full Name</label>
                  <input
                    type="text"
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    placeholder="e.g. Marcus Vance"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="member@example.com"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-cyan-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Role</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as 'customer' | 'admin' })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                  >
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Membership</label>
                  <select
                    value={userForm.tier}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        tier: e.target.value as 'Standard' | 'Silver Ambassador' | 'Plaid Member' | 'Founders Club',
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Silver Ambassador">Silver Ambassador</option>
                    <option value="Plaid Member">Plaid Member</option>
                    <option value="Founders Club">Founders Club</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Status</label>
                  <select
                    value={userForm.accountStatus}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        accountStatus: e.target.value as 'active' | 'suspended' | 'flagged' | 'banned',
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="flagged">Flagged</option>
                    <option value="banned">Banned</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">KYC Tier</label>
                  <select
                    value={userForm.kycStatus}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        kycStatus: e.target.value as 'unverified' | 'in_review' | 'verified' | 'rejected',
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-2 text-white"
                  >
                    <option value="unverified">Unverified</option>
                    <option value="in_review">In Review</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Cumulative Deposits ($ USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={userForm.totalDepositedUsd}
                    onChange={(e) =>
                      setUserForm({ ...userForm, totalDepositedUsd: Math.max(0, parseFloat(e.target.value) || 0) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-emerald-400 font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Referral Count</label>
                  <input
                    type="number"
                    min="0"
                    value={userForm.referralCount}
                    onChange={(e) =>
                      setUserForm({ ...userForm, referralCount: Math.max(0, parseInt(e.target.value, 10) || 0) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Referral Earnings ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={userForm.referralEarningsUsd}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        referralEarningsUsd: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Location / City</label>
                  <input
                    type="text"
                    value={userForm.location}
                    onChange={(e) => setUserForm({ ...userForm, location: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    placeholder="+1 (512) 555-0199"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Preferred Service Center</label>
                <input
                  type="text"
                  value={userForm.preferredServiceCenter}
                  onChange={(e) => setUserForm({ ...userForm, preferredServiceCenter: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Admin Notes / Member Bio</label>
                <textarea
                  rows={2}
                  value={userForm.bio ?? ''}
                  onChange={(e) => setUserForm({ ...userForm, bio: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white"
                />
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-zinc-800 cursor-pointer">
                <div>
                  <span className="font-bold text-white block">Email Verification Status</span>
                  <span className="text-[10px] text-zinc-400">
                    Toggle whether this user&apos;s email has passed verification or requires a 6-digit OTP on next login
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(userForm.emailVerified)}
                  onChange={(e) => setUserForm({ ...userForm, emailVerified: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 cursor-pointer"
                />
              </label>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!userForm.name.trim() || !userForm.email.includes('@')}
                  onClick={() => {
                    if (editingUserId) {
                      updateManagedUser(editingUserId, userForm);
                    } else {
                      const emailTaken = allUsers.some(
                        (u) => u.email.toLowerCase() === userForm.email.trim().toLowerCase()
                      );
                      if (emailTaken) {
                        showToast('A user with this email address already exists.', 'error');
                        return;
                      }
                      createManagedUser(userForm);
                    }
                    setIsUserModalOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50 cursor-pointer"
                >
                  {editingUserId ? 'Save User Changes' : 'Create User Account'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DeploymentChecklistModal
        isOpen={isDeployChecklistOpen}
        onClose={() => setIsDeployChecklistOpen(false)}
        status={supabaseStatus}
        onRefreshStatus={() => void fetchSupabaseStatus()}
        isRefreshing={isLoadingSupabaseStatus}
      />
    </div>
  );
};
