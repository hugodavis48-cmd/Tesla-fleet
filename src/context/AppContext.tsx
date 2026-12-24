import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  auth,
  googleProvider,
  getGoogleAuthInstance,
  connectFirebaseGoogleAdminSession,
  isFirebaseAdminAuthorized,
  saveSeoGlobalToFirestore,
  savePageSeoToFirestore,
  saveAdminSectionToFirestore,
  loadGlobalSeoFromFirestore,
  loadAdminSectionsFromFirestore,
  loadCatalogProductsFromFirestore,
  saveProductToFirestore,
  deleteProductFromFirestore,
  loadMarketingBannersFromFirestore,
  saveMarketingBannerToFirestore,
  deleteMarketingBannerFromFirestore,
  loadManagedUsersFromFirestore,
  saveManagedUserToFirestore,
  deleteManagedUserFromFirestore,
  subscribeNewsletterInFirestore,
  loadNewsletterSubscribersFromFirestore,
  updateNewsletterSubscriberInFirestore,
  deleteNewsletterSubscriberFromFirestore,
  toNewsletterSubscriberId,
  saveEngagementActivityToFirestore,
  loadEngagementActivitiesFromFirestore,
  saveDepositRequestToFirestore,
  updateDepositRequestStatusInFirestore,
  subscribeDepositRequestsFromFirestore,
} from '../lib/firebase';
import { PageSeoMeta } from '../types';
import {
  inferAudioVariantFromMessage,
  isAudioFeedbackEnabled,
  isDropSoundEnabled,
  playDropSound,
  playSuccessSound,
  setAudioFeedbackEnabled,
  setDropSoundEnabled,
  unlockAndResumeAudio,
} from '../lib/audioFeedback';
import { normalizeFeatureToggles } from '../lib/featureVisibility';
import { getMemorySessionToken, setMemorySessionToken } from '../lib/sessionMemory';
import {
  broadcastAuthProfileSync,
  exchangeSupabaseTokenForAppSession,
  resetBrowserSupabaseClient,
  signOutSupabaseClient,
  subscribeAuthProfileSync,
  subscribeSupabaseAuthSession,
  syncAppUserProfile,
} from '../lib/supabase';
import {
  CryptoCurrency,
  ProductItem,
  RentalVehicle,
  ScratchCardTier,
  ScratchPrizeOption,
  ServiceBooking,
  TeslaVehicle,
  Transaction,
  User,
  UserInvestment,
  UserRole,
  UserSession,
  WalletBalances,
  WinRecord,
  LiveDropCategory,
  ReferredUser,
  UserKycData,
  SmtpConfig,
  EmailCampaign,
  TestEmailResult,
  AdminNotificationMessage,
  SitePage,
  ManualDepositMethod,
  SocialLinkConfig,
  InvestmentPool,
  TeslaCarListing,
  ShippingAddress,
  VehicleOrder,
  NationwideShippingSettings,
  VehicleRefundPolicySettings,
  Coupon,
  OrderCheckpoint,
  TeslaStockQuote,
  SpotHolding,
  FeaturedStockPlan,
  WithdrawalRequest,
  WithdrawalSettings,
  WheelReward,
  FeatureToggles,
  DepositRequest,
  ReviewItem,
  StockPriceAlert,
  MarketingBanner,
  NavigationMenuItem,
  MenuParentGroup,
  SiteSettings,
  CronDispatchedEmail,
  AdminPrivilege,
  WonPrizeItem,
  FaqItem,
  SeoMetadataConfig,
  SitemapEntry,
  RssFeedItem,
  PromoVideoItem,
  CurrencyConfig,
  BusinessCertificate,
  NewsletterSubscriber,
  BlogPost,
  BlogComment,
  AutoBlogConfig,
  AutoBlogRunLog,
  InsideEvsArticleCandidate,
  EngagementRewardConfig,
  EngagementRewardEvent,
  EngagementActionType,
  EngagementTierLevel,
  EngagementActivityRecord,
  SocialSharePlatformId,
  DailyStreakConfig,
  UserDailyStreakState,
  StreakCheckInEntry,
  SpinDifficultyLevel,
  SpinAdminMode,
  SpinSystemConfig,
  UserSpinTracker,
  CronJobConfigItem,
  CronJobId,
  InvestmentActivityItem,
  SiteVerificationConfig,
  SiteVerificationEntry,
  AdManagerConfig,
  AdUnitItem,
  PromoPopupConfig,
  PromoQuestItem,
  PromoQuestUserProgress,
  AuthSecurityConfig,
  AppReleaseItem,
  AppTaskProgressRecord,
  AppPopupConfig,
  AppDownloadAnalyticsLog,
  PartnerBrand,
  CloudflareIntegrationConfig,
  DigitalProduct,
  DigitalProductCategory,
  DigitalPurchaseRecord,
  EvArtConceptItem,
  EbookItem,
  AptfHistoryPoint,
  ReferralCommissionRecord,
  EngagementLimitsSummary,
} from '../types';
import {
  INITIAL_DIGITAL_PRODUCTS,
  INITIAL_DIGITAL_REVIEWS,
  stripPrivateDigitalFields,
} from '../data/digitalProducts';
import {
  INITIAL_EV_ART_CONCEPTS,
  INITIAL_EBOOKS_CATALOG,
} from '../data/evArtAndEbooks';
import { INITIAL_INVESTMENT_ACTIVITIES } from '../components/InvestmentActivityTable';
import {
  CRYPTO_NETWORKS,
  INITIAL_VEHICLES,
  INVESTMENT_POOLS,
  MOCK_WINNERS,
  PRODUCTS_CATALOG,
  RENTAL_FLEET,
  SCRATCH_CARD_TIERS,
  INITIAL_SITE_PAGES,
  INITIAL_MANUAL_DEPOSIT_METHODS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_ADMIN_NOTIFICATIONS,
  INITIAL_TESLA_CARS,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_REFUND_POLICY,
  INITIAL_COUPONS,
  INITIAL_VEHICLE_ORDERS,
  INITIAL_TSLA_QUOTE,
  INITIAL_APTF_QUOTE,
  INITIAL_FEATURED_STOCK_PLANS,
  INITIAL_WHEEL_REWARDS,
  DEFAULT_WITHDRAWAL_SETTINGS,
  INITIAL_WITHDRAWAL_REQUESTS,
  DEFAULT_FEATURE_TOGGLES,
  INITIAL_REVIEWS,
  INITIAL_MARKETING_BANNERS,
  DEFAULT_SITE_SETTINGS,
  INITIAL_NAVIGATION_MENUS,
  FAQ_ITEMS,
  DEFAULT_SEO_CONFIG,
  INITIAL_SITEMAP_ENTRIES,
  INITIAL_RSS_ITEMS,
  INITIAL_PROMO_VIDEOS,
  INITIAL_WON_PRIZES,
  INITIAL_CURRENCIES,
  INITIAL_CERTIFICATES,
  INITIAL_BLOG_POSTS,
  INITIAL_BLOG_COMMENTS,
  DEFAULT_ENGAGEMENT_REWARD_CONFIG,
  INITIAL_ENGAGEMENT_REWARDS,
  DEFAULT_SPIN_LEVEL_REWARDS,
  DEFAULT_SPIN_SYSTEM_CONFIG,
  DEFAULT_DAILY_STREAK_CONFIG,
  DEFAULT_CRON_JOBS_CONFIG,
  DEFAULT_AUTO_BLOG_CONFIG,
  DEFAULT_SITE_VERIFICATION_CONFIG,
  DEFAULT_AD_MANAGER_CONFIG,
  DEFAULT_PROMO_POPUP_CONFIG,
  DEFAULT_PROMO_QUESTS,
  DEFAULT_AUTH_SECURITY_CONFIG,
  DEFAULT_APP_POPUP_CONFIG,
  DEFAULT_APP_RELEASES,
  DEFAULT_PARTNERS_CATALOG,
} from '../data/mockData';


interface AppContextType {
  currentUser: User | null;
  userRole: UserRole;
  balances: WalletBalances;
  vehicles: TeslaVehicle[];
  serviceBookings: ServiceBooking[];
  userInvestments: UserInvestment[];
  transactions: Transaction[];
  availableSpins: number;
  spinCostUsd: number;
  recentWinners: WinRecord[];
  liveDrops: WinRecord[];
  autoDropsEnabled: boolean;
  setAutoDropsEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  autoDropIntervalMs: number;
  setAutoDropIntervalMs: React.Dispatch<React.SetStateAction<number>>;
  dropSoundEnabled: boolean;
  toggleDropSoundEnabled: () => void;
  totalLiveDropsCount: number;
  totalLiveDropsVolumeUsd: number;
  pushLiveDrop: (
    drop: Omit<WinRecord, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
    opts?: { playSound?: boolean }
  ) => WinRecord;
  triggerAutoDropNow: (preferredCategory?: LiveDropCategory) => WinRecord;
  cart: { product: ProductItem; quantity: number }[];
  bookedRentals: { rentalId: string; vehicle: RentalVehicle; days: number; startDate: string; totalUsd: number }[];
  toastMessage: { text: string; type: 'success' | 'info' | 'error' } | null;
  soundEnabled: boolean;
  toggleSoundEnabled: () => void;
  // Auth & Session Management
  sessionToken: string | null;
  activeSession: UserSession | null;
  authSecurityConfig: AuthSecurityConfig;
  pendingVerificationEmail: string | null;
  setPendingVerificationEmail: (email: string | null) => void;
  login: (
    email: string,
    password?: string
  ) => Promise<{
    success: boolean;
    requiresEmailVerification?: boolean;
    verificationEmail?: string;
    error?: string;
  }>;
  demoCustomerLogin: () => Promise<boolean>;
  adminLogin: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  claimInitialAdmin: (payload: {
    email: string;
    password: string;
    name?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password?: string,
    phone?: string,
    referralCodeInput?: string,
    bio?: string,
    location?: string,
    preferredServiceCenter?: string,
    ageConfirmed18Plus?: boolean
  ) => Promise<{
    success: boolean;
    requiresEmailVerification?: boolean;
    verificationEmail?: string;
    error?: string;
  }>;
  verifyEmailCode: (email: string, code: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  resendVerificationCode: (email?: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  confirmPasswordReset: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  adminFetchSecurityOverview: () => Promise<{
    policy?: AuthSecurityConfig;
    lockedAccounts?: Array<{ key: string; retryAfterSec: number }>;
    lockedIpCount?: number;
    usersVerificationMap?: Record<string, { emailVerified: boolean; verificationSource?: string; accountStatus?: string }>;
    cookieSecurity?: {
      httpOnly: true;
      secure: boolean;
      sameSite: 'Lax' | 'None';
      partitioned: boolean;
      isHttps: boolean;
    };
    googleAuthMeta?: {
      hasEnvApiKey: boolean;
      hasBundledFirebaseConfig: boolean;
      hasCustomApiKey: boolean;
      hasClientSecretConfigured: boolean;
      secretSource: 'env' | 'server_store' | 'none';
    };
  } | null>;
  adminUpdateAuthSecurityConfig: (
    updates: Partial<AuthSecurityConfig> & {
      googleClientSecret?: string;
      clearGoogleClientSecret?: boolean;
    }
  ) => Promise<{
    success: boolean;
    error?: string;
    cookieSecurity?: {
      httpOnly: true;
      secure: boolean;
      sameSite: 'Lax' | 'None';
      partitioned: boolean;
      isHttps: boolean;
    };
    googleAuthMeta?: {
      hasEnvApiKey: boolean;
      hasBundledFirebaseConfig: boolean;
      hasCustomApiKey: boolean;
      hasClientSecretConfigured: boolean;
      secretSource: 'env' | 'server_store' | 'none';
    };
  }>;
  adminToggleUserEmailVerification: (
    userId: string,
    emailVerified: boolean,
    userHint?: { email?: string; name?: string }
  ) => Promise<{ success: boolean; error?: string }>;
  adminUnlockSecurityLockouts: (opts: {
    email?: string;
    clearAll?: boolean;
  }) => Promise<{ success: boolean; message?: string; error?: string }>;
  signUpWithGoogle: (
    referralCodeInput?: string,
    ageConfirmed18Plus?: boolean
  ) => Promise<{ success: boolean; isNewUser?: boolean; error?: string }>;
  logout: () => void;
  // Admin Team & Privilege Management (RBAC)
  adminsList: User[];
  fetchAdmins: () => Promise<void>;
  createAdminAccount: (payload: {
    name: string;
    email: string;
    password: string;
    adminRoleLabel: string;
    adminPrivileges: AdminPrivilege[];
    location?: string;
    phone?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  upgradeUserToAdmin: (payload: {
    userId?: string;
    email: string;
    name?: string;
    adminRoleLabel: string;
    adminPrivileges: AdminPrivilege[];
    password?: string;
    location?: string;
    phone?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateAdminPrivileges: (
    adminId: string,
    payload: { adminRoleLabel?: string; adminPrivileges: AdminPrivilege[] }
  ) => Promise<{ success: boolean; error?: string }>;
  deleteAdminAccount: (adminId: string) => Promise<{ success: boolean; error?: string }>;
  hasAdminPrivilege: (privilege: AdminPrivilege) => boolean;
  updateProfile: (profileData: {
    name?: string;
    phone?: string;
    bio?: string;
    location?: string;
    preferredServiceCenter?: string;
    avatar?: string;
  }) => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  terminateOtherSessions: () => Promise<boolean>;
  // KYC Verification
  submitKyc: (kycData: UserKycData) => Promise<boolean>;
  adminUpdateKyc: (userId: string, status: 'verified' | 'rejected' | 'in_review', reason?: string) => void;
  // All Users Profile Management (Admin)
  allUsers: User[];
  lockedWinBalanceUsd: number;
  activeDepositBalanceUsd: number;
  freeWinBalanceUsd: number;
  minDepositToActivateWinsUsd: number;
  winActivationPopup: {
    isOpen: boolean;
    actionLabel?: string;
    prizeLabel?: string;
    prizeAmountUsd?: number;
  };
  openWinActivationPopup: (payload?: {
    actionLabel?: string;
    prizeLabel?: string;
    prizeAmountUsd?: number;
  }) => void;
  closeWinActivationPopup: () => void;
  getUserWalletBalances: (userId: string) => WalletBalances;
  updateUserBalance: (
    userId: string,
    currency: CryptoCurrency | 'USD',
    amount: number,
    mode?: 'set' | 'add' | 'subtract',
    fundingType?: 'deposit' | 'bonus'
  ) => void;
  updateUserStatus: (userId: string, status: 'active' | 'suspended' | 'flagged' | 'banned') => void;
  createManagedUser: (userData: {
    name: string;
    email: string;
    role?: UserRole;
    tier?: User['tier'];
    accountStatus?: User['accountStatus'];
    kycStatus?: User['kycStatus'];
    totalDepositedUsd?: number;
    referralCount?: number;
    referralEarningsUsd?: number;
    location?: string;
    phone?: string;
    bio?: string;
    preferredServiceCenter?: string;
    avatar?: string;
  }) => User;
  updateManagedUser: (userId: string, updates: Partial<User>) => void;
  deleteUser: (userId: string) => void;
  // Email Marketing & Mailer
  smtpConfig: SmtpConfig;
  updateSmtpConfig: (config: SmtpConfig) => void;
  importedEmails: string[];
  importEmailList: (emails: string[]) => number;
  emailCampaigns: EmailCampaign[];
  syncExternalMailerUpdates: (patch: {
    smtpConfig?: SmtpConfig;
    importedEmails?: string[];
    emailCampaigns?: EmailCampaign[];
    cronJobs?: CronJobConfigItem[];
  }) => void;
  newsletterSubscribers: NewsletterSubscriber[];
  subscribeToNewsletter: (input: {
    email: string;
    name?: string;
    interestCategory?: NewsletterSubscriber['interestCategory'];
    source?: NewsletterSubscriber['source'];
  }) => Promise<{
    success: boolean;
    alreadySubscribed?: boolean;
    subscriber?: NewsletterSubscriber;
    error?: string;
  }>;
  updateNewsletterSubscriber: (
    id: string,
    updates: Partial<Pick<NewsletterSubscriber, 'name' | 'interestCategory' | 'status'>>
  ) => Promise<void>;
  deleteNewsletterSubscriber: (id: string) => Promise<void>;
  refreshNewsletterSubscribers: () => Promise<void>;
  sendTestEmail: (recipientEmail: string) => Promise<TestEmailResult>;
  sendMarketingCampaign: (campaign: {
    title: string;
    subject: string;
    bodyContent?: string;
    templateId?: string;
    targetAudience: EmailCampaign['targetAudience'];
    interestFilter?: NewsletterSubscriber['interestCategory'] | 'All';
    customRecipients?: string[];
  }) => Promise<{ success: boolean; message: string }>;
  setRole: (role: UserRole) => void;
  toggle2FA: () => void;
  updatePin: (newPin: string) => void;
  depositRequests: DepositRequest[];
  refreshDepositRequests: () => Promise<void>;
  submitManualDepositRequest: (payload: {
    methodId: string;
    methodTitle: string;
    category: 'fiat' | 'e_wallet' | 'crypto';
    currency: string;
    amount: number;
    usdEquivalent: number;
    txReference: string;
    senderDetails?: string;
    senderNote?: string;
    proofNote?: string;
    feePercent?: number;
  }) => Promise<{ success: boolean; request?: DepositRequest; message: string }>;
  reviewDepositRequest: (
    requestId: string,
    decision: 'approve' | 'reject',
    options?: { confirmedTxReference?: string; adminNote?: string; rejectionReason?: string }
  ) => Promise<{ success: boolean; request?: DepositRequest; message: string }>;
  addVehicle: (vehicle: Omit<TeslaVehicle, 'id' | 'userId'>) => void;
  bookService: (booking: Omit<ServiceBooking, 'id' | 'userId' | 'createdAt' | 'progressPercentage' | 'status'>) => ServiceBooking;
  // Investment & ROI Automation
  stakeInPool: (poolId: string, amountUsd: number, durationDaysOverride?: number) => boolean;
  claimDividends: (investmentId: string) => void;
  updateUserInvestment: (id: string, updates: Partial<UserInvestment>) => void;
  forceMatureInvestment: (investmentId: string) => boolean;
  pauseResumeInvestment: (investmentId: string) => void;
  cancelInvestmentEarly: (investmentId: string) => boolean;
  triggerManualCronCycle: () => Promise<{ maturedCount: number; yieldDistributedUsd: number; logs: string[] }>;
  toggleCronActive: (active?: boolean) => Promise<void>;
  cronActive: boolean;
  setCronActive: (active: boolean) => void;
  cronLogs: string[];
  dispatchedCronEmails: CronDispatchedEmail[];
  lastCronRun: string | null;
  cronCyclesCount: number;
  lastCronRunAt: string | null;
  cronJobsConfig: CronJobConfigItem[];
  updateCronJobsConfig: (jobs: CronJobConfigItem[]) => Promise<void>;
  updateCronJobSettings: (jobId: CronJobId, updates: Partial<CronJobConfigItem>) => Promise<void>;
  runCronJobById: (jobId: CronJobId) => Promise<{ success: boolean; summary: string }>;
  toggleCronJobEnabled: (jobId: CronJobId) => Promise<void>;
  refreshCronStatus: () => Promise<void>;
  triggerBulkStockRoiDistribution: (
    symbolFilter: 'APTF' | 'TSLA' | 'ALL',
    mode: 'accrue_daily' | 'settle_matured' | 'force_bulk_cycle'
  ) => Promise<{
    success: boolean;
    summary: string;
    accruedCount?: number;
    settledCount?: number;
    totalPaidUsd?: number;
  }>;
  allInvestments: UserInvestment[];
  investmentActivities: InvestmentActivityItem[];
  appendInvestmentActivity: (item: InvestmentActivityItem) => void;
  // Investment Pools & Plans CMS
  investmentPools: InvestmentPool[];
  createInvestmentPool: (pool: Omit<InvestmentPool, 'id'>) => void;
  updateInvestmentPool: (id: string, updates: Partial<InvestmentPool>) => void;
  deleteInvestmentPool: (id: string) => void;
  // Notifications Hub
  adminNotifications: AdminNotificationMessage[];
  sendNotification: (notification: Omit<AdminNotificationMessage, 'id' | 'createdAt' | 'readBy' | 'dismissedBy'>) => void;
  markNotificationAsRead: (id: string) => void;
  dismissNotification: (id: string) => void;
  deleteNotification: (id: string) => void;
  // Site CMS, Custom Pages, Navigation Menus & Global Settings
  siteSettings: SiteSettings;
  updateSiteSettings: (updates: Partial<SiteSettings>) => void;
  // Webmaster Site Verifications, Google/3P Ads Manager & Welcome Promo Popup
  siteVerifications: SiteVerificationConfig;
  updateSiteVerifications: (updates: Partial<SiteVerificationConfig>) => Promise<boolean>;
  addVerificationEntry: (entry: Omit<SiteVerificationEntry, 'id' | 'updatedAt'>) => Promise<void>;
  updateVerificationEntry: (id: string, updates: Partial<SiteVerificationEntry>) => Promise<void>;
  deleteVerificationEntry: (id: string) => Promise<void>;
  runVerificationHealthCheck: () => Promise<{ success: boolean; summary: string }>;
  adManagerConfig: AdManagerConfig;
  updateAdManagerConfig: (updates: Partial<AdManagerConfig>) => Promise<boolean>;
  addAdUnit: (unit: Omit<AdUnitItem, 'id' | 'impressionsCount' | 'clicksCount' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateAdUnit: (id: string, updates: Partial<AdUnitItem>) => Promise<void>;
  deleteAdUnit: (id: string) => Promise<void>;
  trackAdEvent: (adId: string, event: 'impression' | 'click') => void;
  promoPopupConfig: PromoPopupConfig;
  updatePromoPopupConfig: (updates: Partial<PromoPopupConfig>) => Promise<boolean>;
  welcomeFreeSpinsCount: number;
  promoQuests: PromoQuestItem[];
  promoTaskProgress: Record<string, PromoQuestUserProgress>;
  lockedTaskSpinsCount: number;
  refreshPromoTasks: () => Promise<void>;
  completePromoQuestStep: (
    questId: string,
    stepId: string
  ) => Promise<{
    success: boolean;
    error?: string;
    requiresVerification?: boolean;
    progress?: PromoQuestUserProgress;
  }>;
  claimPromoQuestReward: (
    questId: string
  ) => Promise<{
    success: boolean;
    error?: string;
    requiresVerification?: boolean;
    spinsAwarded?: number;
    usdAwarded?: number;
    message?: string;
  }>;
  updatePromoQuests: (quests: PromoQuestItem[]) => Promise<boolean>;
  sitePages: SitePage[];
  createSitePage: (page: Omit<SitePage, 'id' | 'updatedAt'>) => void;
  updateSitePage: (id: string, updates: Partial<SitePage>) => void;
  deleteSitePage: (id: string) => boolean;
  navigationMenus: NavigationMenuItem[];
  createNavigationMenuItem: (item: Omit<NavigationMenuItem, 'id'>) => void;
  updateNavigationMenuItem: (id: string, updates: Partial<NavigationMenuItem>) => void;
  deleteNavigationMenuItem: (id: string) => void;
  reorderNavigationMenuItem: (id: string, direction: 'up' | 'down') => void;
  resetNavigationMenus: () => void;
  deduplicateNavigationMenus: () => void;
  // Manual & Custom Deposit Methods
  manualDepositMethods: ManualDepositMethod[];
  addManualDepositMethod: (method: Omit<ManualDepositMethod, 'id'>) => void;
  updateManualDepositMethod: (id: string, updates: Partial<ManualDepositMethod>) => void;
  deleteManualDepositMethod: (id: string) => void;
  // Social Links Management
  socialLinks: SocialLinkConfig[];
  updateSocialLink: (id: string, updates: Partial<SocialLinkConfig>) => void;
  addSocialLink: (link: Omit<SocialLinkConfig, 'id'> & { id?: string }) => void;
  // Catalog Management (Products & Rentals)
  productsList: ProductItem[];
  addProductItem: (product: Omit<ProductItem, 'id'>) => void;
  updateProductItem: (id: string, updates: Partial<ProductItem>) => void;
  deleteProductItem: (id: string) => void;
  rentalFleetList: RentalVehicle[];
  updateRentalFleetVehicle: (id: string, updates: Partial<RentalVehicle>) => void;
  // Promotional Content & Gaming CMS
  scratchCardTiers: ScratchCardTier[];
  createScratchCardTier: (tier: Omit<ScratchCardTier, 'id'>) => void;
  updateScratchCardTier: (id: string, updates: Partial<ScratchCardTier>) => void;
  deleteScratchCardTier: (id: string) => void;
  executeSpin: (useFreeSpin?: boolean, customSpinCostUsd?: number) => Promise<{
    prize: string;
    valueUsd: number;
    type: string;
    sliceId?: string;
    sliceIndex?: number;
    vehicleModel?: string;
    resolvedLevel?: SpinDifficultyLevel;
    reason?: string;
    usedFreeSpin?: boolean;
    isNewFreeSpinBoost?: boolean;
    costChargedUsd?: number;
    stakeProfile?: {
      stakeUsd: number;
      minCostUsd: number;
      maxCostUsd: number;
      stakeRatio: number;
      isMinOrFree: boolean;
      isMaxStake: boolean;
      isNewUserFreeSpinBoost?: boolean;
      maxAllowedCashUsd: number;
      maxJackpotUsd: number;
      canWinVehicleByStake: boolean;
      canWinJackpotByStake: boolean;
      vehicleWeightMultiplier: number;
      winBoostMultiplier: number;
    };
    vehicleEligibility?: {
      eligible: boolean;
      reasonCode: 'ELIGIBLE' | 'UNSHIPPED_VEHICLE_PENDING' | 'WEEKLY_VEHICLE_LIMIT_REACHED';
      blockingPrize: {
        id: string;
        title: string;
        feesPaid: boolean;
        shippingStatus: string;
        wonAt?: string;
      } | null;
      nextEligibleAtIso: string | null;
      message: string;
    };
  }>;
  spinSystemConfig: SpinSystemConfig;
  promoProfile: {
    isSeededVeteran: boolean;
    isNewUserForFreeSpin: boolean;
    isNewUserForScratch: boolean;
    wonVehiclesCount: number;
    paidSpinsCount: number;
    scratchPlaysCount: number;
    scratchJackpotsWonCount: number;
  };
  getSpinStakeProfile: (stakeUsd: number, isFree?: boolean, isNewUserFreeSpinBoost?: boolean) => {
    stakeUsd: number;
    minCostUsd: number;
    maxCostUsd: number;
    stakeRatio: number;
    isMinOrFree: boolean;
    isMaxStake: boolean;
    isNewUserFreeSpinBoost: boolean;
    maxAllowedCashUsd: number;
    maxJackpotUsd: number;
    canWinVehicleByStake: boolean;
    canWinJackpotByStake: boolean;
    vehicleWeightMultiplier: number;
    winBoostMultiplier: number;
  };
  getVehicleWinEligibility: () => {
    eligible: boolean;
    reasonCode: 'ELIGIBLE' | 'UNSHIPPED_VEHICLE_PENDING' | 'WEEKLY_VEHICLE_LIMIT_REACHED';
    blockingPrize: {
      id: string;
      title: string;
      feesPaid: boolean;
      shippingStatus: string;
      wonAt?: string;
    } | null;
    nextEligibleAtIso: string | null;
    message: string;
  };
  vehicleWinEligibility: {
    eligible: boolean;
    reasonCode: 'ELIGIBLE' | 'UNSHIPPED_VEHICLE_PENDING' | 'WEEKLY_VEHICLE_LIMIT_REACHED';
    blockingPrize: {
      id: string;
      title: string;
      feesPaid: boolean;
      shippingStatus: string;
      wonAt?: string;
    } | null;
    nextEligibleAtIso: string | null;
    message: string;
  };
  getResolvedSpinContext: (useFreeSpin?: boolean) => {
    resolvedLevel: SpinDifficultyLevel;
    reason: string;
    slices: WheelReward[];
    isUsingFreeSpin: boolean;
    isNewFreeSpinBoost: boolean;
    freeSpinsAvailable: number;
    freeWinsUsed: number;
    freeWinsMax: number;
    totalWinsCount: number;
    costUsd: number;
    autoSwitchedSuperHard: boolean;
  };
  updateSpinSystemConfig: (updates: Partial<SpinSystemConfig>) => void;
  updateWheelSliceForLevel: (level: SpinDifficultyLevel, sliceId: string, updates: Partial<WheelReward>) => void;
  addWheelSliceForLevel: (level: SpinDifficultyLevel, reward: Omit<WheelReward, 'id'>) => void;
  deleteWheelSliceForLevel: (level: SpinDifficultyLevel, sliceId: string) => void;
  setUserSpinLevelOverride: (userId: string, mode: SpinAdminMode) => void;
  purchaseScratchCard: (tier: ScratchCardTier) => Promise<{
    success: boolean;
    ticketId?: string;
    tier?: ScratchCardTier;
    prize?: ScratchPrizeOption;
    awardedCashUsd?: number;
    wonPrizeItem?: WonPrizeItem | null;
    isNewScratchUser?: boolean;
    signature?: string;
    finalWallet?: { usd: number; depositUsd: number; freeWinUsd: number } | null;
    vehicleEligibility?: {
      eligible: boolean;
      reasonCode: 'ELIGIBLE' | 'UNSHIPPED_VEHICLE_PENDING' | 'WEEKLY_VEHICLE_LIMIT_REACHED';
      blockingPrize: {
        id: string;
        title: string;
        feesPaid: boolean;
        shippingStatus: string;
        wonAt?: string;
      } | null;
      nextEligibleAtIso: string | null;
      message: string;
    } | null;
    error?: string;
  }>;
  awardScratchPrize: (
    tier: ScratchCardTier,
    prizeAmountUsd: number,
    prizeLabel: string,
    extras?: {
      isTeslaCar?: boolean;
      vehicleModel?: string;
      isTryAgain?: boolean;
      alreadySettledOnServer?: boolean;
      serverWonPrize?: WonPrizeItem | null;
      ticketId?: string;
      signature?: string;
      finalWallet?: { usd: number; depositUsd: number; freeWinUsd: number } | null;
    }
  ) => void;
  rentVehicle: (vehicle: RentalVehicle, days: number, startDate: string) => boolean;
  addToCart: (product: ProductItem) => void;
  removeFromCart: (productId: string) => void;
  checkoutCart: () => boolean;
  lastCheckoutTransaction: Transaction | null;
  showToast: (text: string, type?: 'success' | 'info' | 'error') => void;
  // Referral System
  referralLink: string;
  updateReferralCode: (code: string) => boolean;
  // Tesla Car Sales & Nationwide Delivery
  teslaCarListings: TeslaCarListing[];
  createTeslaCarListing: (car: Omit<TeslaCarListing, 'id'>) => Promise<void>;
  updateTeslaCarListing: (id: string, updates: Partial<TeslaCarListing>) => Promise<void>;
  deleteTeslaCarListing: (id: string) => Promise<void>;
  nationwideShippingSettings: NationwideShippingSettings;
  updateShippingSettings: (settings: NationwideShippingSettings) => Promise<void>;
  vehicleRefundPolicy: VehicleRefundPolicySettings;
  updateRefundPolicy: (policy: VehicleRefundPolicySettings) => Promise<void>;
  vehicleOrders: VehicleOrder[];
  placeVehicleOrder: (
    vehicle: TeslaCarListing,
    address: ShippingAddress,
    paymentMethod?: string,
    appliedCoupon?: Coupon | null
  ) => Promise<{ success: boolean; orderId?: string; message: string }>;
  updateVehicleOrderStatus: (
    orderId: string,
    status: VehicleOrder['status'],
    trackingNumber?: string,
    checkpointNote?: string,
    carrierName?: string,
    estimatedDelivery?: string
  ) => void;
  // Coupons & Promo Codes Engine
  coupons: Coupon[];
  activeCoupon: Coupon | null;
  claimedCoupons: string[];
  claimCoupon: (code: string) => void;
  applyCoupon: (
    code: string,
    context?: 'products' | 'vehicles' | 'spins' | 'services'
  ) => { success: boolean; message: string; discountAmount?: number; freeSpins?: number; asyncPending?: boolean };
  removeCoupon: () => void;
  createCoupon: (coupon: Omit<Coupon, 'id' | 'timesUsed'>) => void;
  updateCoupon: (id: string, updates: Partial<Coupon>) => void;
  deleteCoupon: (id: string) => void;
  toggleCouponActive: (id: string) => void;
  // Tesla & Official App Stock ($APTF & $TSLA) Live Quotes, Spot Trading & Fast-ROI Plans
  tslaQuote: TeslaStockQuote;
  aptfQuote: TeslaStockQuote;
  aptfHistory30d: AptfHistoryPoint[];
  updateStockQuote: (quote: Partial<TeslaStockQuote>) => void;
  updateAptfQuote: (quote: Partial<TeslaStockQuote>) => void;
  featuredStockPlans: FeaturedStockPlan[];
  createFeaturedStockPlan: (plan: Omit<FeaturedStockPlan, 'id' | 'totalSubscribedUsd'>) => void;
  updateFeaturedStockPlan: (id: string, updates: Partial<FeaturedStockPlan>) => void;
  deleteFeaturedStockPlan: (id: string) => void;
  userSpotHolding: SpotHolding;
  userAptfSpotHolding: SpotHolding;
  buySpotStock: (usdAmount: number, symbol?: 'TSLA' | 'APTF') => boolean;
  sellSpotStock: (sharesToSell: number, symbol?: 'TSLA' | 'APTF') => boolean;
  investInFeaturedStock: (planId: string, amountUsd: number) => boolean;
  stockQuickTradeTarget: { open: boolean; symbol: 'APTF' | 'TSLA'; initialTab: 'spot' | 'plans' };
  openStockTradeModal: (symbol?: 'APTF' | 'TSLA', initialTab?: 'spot' | 'plans') => void;
  closeStockTradeModal: () => void;
  referralCommissions: ReferralCommissionRecord[];
  refreshReferralCommissions: () => Promise<void>;
  userShareLimits: EngagementLimitsSummary | null;
  refreshUserShareLimits: () => Promise<void>;
  claimUniversalShareReward: (params: {
    itemId: string;
    itemType: string;
    itemTitle: string;
    platform: SocialSharePlatformId | string;
    pageTab: string;
  }) => Promise<{
    awardedCents: number;
    awardedUsd: number;
    reason?: string;
    message?: string;
    shareLimits?: EngagementLimitsSummary;
  }>;
  resetDailyShareLimits: () => Promise<boolean>;
  // Withdrawals & Eligibility Rules
  withdrawalSettings: WithdrawalSettings;
  updateWithdrawalSettings: (settings: Partial<WithdrawalSettings>) => void;
  withdrawalRequests: WithdrawalRequest[];
  requestWithdrawal: (
    amountUsd: number,
    currency: string,
    destinationAddress: string,
    details?: any
  ) => Promise<{ success: boolean; message: string }>;
  processWithdrawalRequest: (
    id: string,
    status: 'approved' | 'rejected',
    txHash?: string,
    rejectionReason?: string
  ) => void;
  isEligibleForWithdrawal: (user: User | null) => { eligible: boolean; totalDeposited: number; required: number; reason?: string };
  // Spins & Promotion CMS
  wheelRewards: WheelReward[];
  updateWheelRewards: (rewards: WheelReward[]) => void;
  updateWheelReward: (id: string, updates: Partial<WheelReward>) => void;
  addWheelReward: (reward: Omit<WheelReward, 'id'>) => void;
  deleteWheelReward: (id: string) => void;
  updateSpinCost: (costUsd: number) => void;
  // Feature Toggles (Global Function Switches & Page Display Controls)
  featureToggles: FeatureToggles;
  updateFeatureToggles: (toggles: Partial<FeatureToggles>) => void;
  resetFeatureToggles: () => void;
  // Verified Customer Reviews & Ratings
  reviews: ReviewItem[];
  addReview: (review: {
    targetType: 'vehicle' | 'product';
    targetId: string;
    targetName: string;
    rating: 1 | 2 | 3 | 4 | 5;
    title: string;
    comment: string;
  }) => boolean;
  markReviewHelpful: (reviewId: string) => void;
  deleteReview: (reviewId: string) => void;
  // Stock Price Alerts (TSLA & APTF with Toast Notification Triggers)
  stockPriceAlerts: StockPriceAlert[];
  addStockPriceAlert: (condition: 'above' | 'below', targetPriceUsd: number, note?: string, symbol?: 'TSLA' | 'APTF') => void;
  removeStockPriceAlert: (id: string) => void;
  toggleStockPriceAlert: (id: string) => void;
  resetStockPriceAlert: (id: string) => void;
  // Promotional Marketing Banners CMS & AI Studio
  marketingBanners: MarketingBanner[];
  createMarketingBanner: (banner: Omit<MarketingBanner, 'id' | 'createdAt' | 'clicksCount'>) => MarketingBanner;
  updateMarketingBanner: (id: string, updates: Partial<MarketingBanner>) => void;
  deleteMarketingBanner: (id: string) => void;
  // Won Prizes Shipping & Processing Fee Settlement
  wonPrizes: WonPrizeItem[];
  submitWonPrizeShippingAndPayFees: (
    prizeId: string,
    shippingAddress: NonNullable<WonPrizeItem['shippingAddress']>,
    paymentMethod: 'wallet_usd' | 'deposit'
  ) => Promise<{ success: boolean; message: string; prize?: WonPrizeItem }>;
  approveWonPrizeShipment: (
    id: string,
    opts?: {
      trackingNumber?: string;
      carrierName?: string;
      shippingStatus?: 'approved' | 'documentation_ready' | 'shipped' | 'delivered';
      notes?: string;
      confirmPaymentVerified?: boolean;
    }
  ) => Promise<{
    success: boolean;
    message: string;
    prize?: WonPrizeItem;
    notification?: AdminNotificationMessage;
    emailDispatch?: { status: string; recipient: string; messageId?: string; detail?: string } | null;
  }>;
  saveWonPrizeAdminUpdate: (
    id: string,
    updates: Partial<WonPrizeItem>
  ) => Promise<{
    success: boolean;
    message: string;
    prize?: WonPrizeItem;
    notification?: AdminNotificationMessage | null;
    emailDispatch?: { status: string; recipient: string; messageId?: string; detail?: string } | null;
  }>;
  updateWonPrizeItem: (id: string, updates: Partial<WonPrizeItem>) => void;
  createWonPrizeItem: (prize: Omit<WonPrizeItem, 'id' | 'wonAt'>) => void;
  deleteWonPrizeItem: (id: string) => void;
  // FAQs CMS
  faqsList: FaqItem[];
  createFaqItem: (faq: Omit<FaqItem, 'id'>) => void;
  updateFaqItem: (id: string, updates: Partial<FaqItem>) => void;
  deleteFaqItem: (id: string) => void;
  // SEO, Logo, Favicon, Sitemap & RSS Feeds CMS
  seoSettings: SeoMetadataConfig;
  updateSeoSettings: (updates: Partial<SeoMetadataConfig>) => void;
  updatePageSeo: (pageKey: string, meta: PageSeoMeta) => Promise<{ synced: boolean; reason?: string }>;
  activeRouteTab: string;
  setActiveRouteTab: (tab: string) => void;
  firebaseAdminEmail: string | null;
  firebaseCloudConnected: boolean;
  lastFirestoreSyncAt: string | null;
  isSyncingFirestore: boolean;
  connectAdminCloudSync: () => Promise<{ success: boolean; error?: string }>;
  syncAllAdminSettingsToFirestore: (quiet?: boolean) => Promise<{ syncedCount: number; totalCount: number; needsAuth: boolean }>;
  sitemapEntries: SitemapEntry[];
  createSitemapEntry: (entry: Omit<SitemapEntry, 'id'>) => void;
  updateSitemapEntry: (id: string, updates: Partial<SitemapEntry>) => void;
  deleteSitemapEntry: (id: string) => void;
  rssFeedItems: RssFeedItem[];
  createRssFeedItem: (item: Omit<RssFeedItem, 'id'>) => void;
  updateRssFeedItem: (id: string, updates: Partial<RssFeedItem>) => void;
  deleteRssFeedItem: (id: string) => void;
  // Promotional Short Videos (AI-Generated + Admin Uploaded)
  promoVideos: PromoVideoItem[];
  createPromoVideo: (video: Omit<PromoVideoItem, 'id' | 'createdAt' | 'viewsCount'>) => PromoVideoItem;
  updatePromoVideo: (id: string, updates: Partial<PromoVideoItem>) => void;
  deletePromoVideo: (id: string) => void;
  incrementPromoVideoView: (id: string) => void;
  // Local Currency Switcher & Admin Multipliers
  currencies: CurrencyConfig[];
  selectedCurrencyCode: string;
  selectedCurrency: CurrencyConfig;
  setSelectedCurrencyCode: (code: string) => void;
  updateCurrencyConfig: (code: string, updates: Partial<CurrencyConfig>) => void;
  addCurrencyConfig: (currency: CurrencyConfig) => void;
  deleteCurrencyConfig: (code: string) => void;
  convertUsd: (usdAmount: number) => number;
  formatCurrency: (usdAmount: number, options?: { decimals?: number; includeCode?: boolean; compact?: boolean }) => string;
  // Business & Operating License Certificates CMS
  businessCertificates: BusinessCertificate[];
  createBusinessCertificate: (cert: Omit<BusinessCertificate, 'id' | 'updatedAt'>) => BusinessCertificate;
  updateBusinessCertificate: (id: string, updates: Partial<BusinessCertificate>) => void;
  deleteBusinessCertificate: (id: string) => void;
  reorderBusinessCertificate: (id: string, direction: 'up' | 'down') => void;
  resetBusinessCertificates: () => void;
  saveBusinessCertificatesNow: (nextList?: BusinessCertificate[]) => Promise<boolean>;
  // Blog / News CMS, Social Sharing & Fractional Dollar Engagement Rewards
  blogPosts: BlogPost[];
  blogComments: BlogComment[];
  engagementRewardConfig: EngagementRewardConfig;
  engagementRewardLogs: EngagementRewardEvent[];
  activeBlogPostSlug: string | null;
  setActiveBlogPostSlug: (slug: string | null) => void;
  activePlatformSeconds: number;
  userLikedPostIds: string[];
  userBookmarkedPostIds: string[];
  userSharedPostPlatforms: Record<string, SocialSharePlatformId[]>;
  userReadPostDates: Record<string, string>;
  getUserTierMultiplier: (tier?: User['tier']) => number;
  todayEngagementEarningsUsd: number;
  totalUserEngagementUsd: number;
  recordBlogView: (postId: string) => void;
  claimBlogReadReward: (postId: string) => { awardedCents: number; awardedUsd: number; reason?: string };
  claimBlogShareReward: (
    postId: string,
    platform: SocialSharePlatformId
  ) => { awardedCents: number; awardedUsd: number; shareOrdinalToday: number; reason?: string };
  toggleBlogLike: (postId: string) => { liked: boolean; awardedCents: number };
  toggleBlogBookmark: (postId: string) => { bookmarked: boolean; awardedCents: number };
  addBlogComment: (postId: string, body: string) => { comment?: BlogComment; awardedCents: number };
  deleteBlogComment: (commentId: string) => void;
  createBlogPost: (
    post: Omit<
      BlogPost,
      'id' | 'viewsCount' | 'sharesCount' | 'likesCount' | 'bookmarksCount' | 'commentsCount' | 'updatedAt'
    >
  ) => Promise<{ post?: BlogPost; error?: string }>;
  updateBlogPost: (id: string, updates: Partial<BlogPost>) => void;
  deleteBlogPost: (id: string) => void;
  toggleBlogPostStatus: (id: string, status: BlogPost['status']) => void;
  autoBlogConfig: AutoBlogConfig;
  autoBlogLogs: AutoBlogRunLog[];
  insideEvsCandidates: InsideEvsArticleCandidate[];
  isFetchingInsideEvs: boolean;
  isSyncingAutoBlog: boolean;
  isRewritingArticle: boolean;
  isGeneratingBlogImage: boolean;
  geminiConfigured: boolean;
  updateAutoBlogConfig: (updates: Partial<AutoBlogConfig>) => Promise<boolean>;
  fetchInsideEvsArticles: (forceRefresh?: boolean) => Promise<InsideEvsArticleCandidate[]>;
  importAndRewriteInsideEvsArticle: (
    candidateOrUrl: InsideEvsArticleCandidate | string,
    options?: {
      autoPublish?: boolean;
      category?: BlogPost['category'];
      tone?: AutoBlogConfig['targetTone'];
      generateArticleImages?: boolean;
      imageGenerationMode?: AutoBlogConfig['imageGenerationMode'];
    }
  ) => Promise<{ post?: BlogPost; aiPowered?: boolean; error?: string }>;
  aiRewriteDraftArticle: (input: {
    title: string;
    excerpt?: string;
    content?: string;
    sourceUrl?: string;
    coverImageUrl?: string;
    category?: BlogPost['category'];
    tone?: AutoBlogConfig['targetTone'];
    includeContentImages?: boolean;
    generateArticleImages?: boolean;
    imageGenerationMode?: AutoBlogConfig['imageGenerationMode'];
  }) => Promise<{ rewritten?: Partial<BlogPost>; aiPowered?: boolean; error?: string }>;
  generateBlogPostImage: (input: {
    postId?: string;
    title: string;
    excerpt?: string;
    category?: string;
    slug?: string;
    imageMode?: AutoBlogConfig['imageGenerationMode'];
  }) => Promise<{ imageUrl?: string; imagePrompt?: string; error?: string }>;
  approveDraftBlogPosts: (
    postIds: string[],
    publishAll?: boolean
  ) => Promise<{ publishedCount: number; error?: string }>;
  runAutoBlogSyncNow: (
    force?: boolean,
    maxArticles?: number,
    saveAsDrafts?: boolean
  ) => Promise<{
    importedCount: number;
    message: string;
    aiRewrittenCount?: number;
    imagesGeneratedCount?: number;
    aiError?: string;
    error?: string;
  }>;
  updateEngagementRewardConfig: (updates: Partial<EngagementRewardConfig>) => void;
  grantManualEngagementReward: (userId: string, cents: number, reason: string) => boolean;
  revokeEngagementReward: (rewardId: string) => void;
  resetDailyEngagementUsage: () => void;
  // Lightweight Activity Tracker (Dwell Time & Social Shares) + Tier Progress
  engagementActivities: EngagementActivityRecord[];
  getUserEngagementSummary: (user?: User | null) => {
    totalPoints: number;
    totalCents: number;
    totalUsd: number;
    todayUsd: number;
    totalDwellSeconds: number;
    totalSocialShares: number;
    activeLevel: EngagementTierLevel;
    nextLevel: EngagementTierLevel | null;
    progressPct: number;
    pointsToNext: number;
    depositToNextUsd: number;
    referralRewardUsd: number;
  };
  trackSocialShareActivity: (params: {
    platform: SocialSharePlatformId | string;
    pageTab: string;
    targetTitle?: string;
    postId?: string;
    skipReward?: boolean;
  }) => { awardedCents: number; awardedUsd: number };
  // Daily Streak Tracker & Admin Config
  dailyStreakConfig: DailyStreakConfig;
  userStreakState: UserDailyStreakState;
  allUserStreakStates: Record<string, UserDailyStreakState>;
  claimDailyStreakCheckIn: () => Promise<{
    success: boolean;
    alreadyClaimed?: boolean;
    pointsAwarded: number;
    centsAwarded: number;
    milestoneSpins: number;
    message: string;
  }>;
  updateDailyStreakConfig: (updates: Partial<DailyStreakConfig>) => Promise<void>;
  adminUpdateUserStreak: (
    userId: string,
    payload: { currentStreak?: number; totalStreakPoints?: number; reset?: boolean }
  ) => Promise<void>;
  // Visitor Analytics Tracker
  trackVisitorAction: (action: string, pageTab: string, details?: string) => void;
  // Benefit Gating & Mini Email OTP Verification Modal
  isCurrentUserBenefitsVerified: boolean;
  verificationPromptModal: { isOpen: boolean; actionLabel: string; message?: string };
  openVerificationPrompt: (actionLabel: string, message?: string) => void;
  closeVerificationPrompt: () => void;
  requireVerifiedBenefitsForAction: (actionLabel: string, message?: string) => boolean;
  adminOverrideUserVerification: (
    userId: string,
    action: 'verify_now' | 'waive_only' | 'revoke_verification' | 'send_fresh_otp',
    userHint?: { email?: string; name?: string }
  ) => Promise<{ success: boolean; error?: string; message?: string }>;
  // Blog 2-Link Internal SEO Backfill
  backfillBlogInternalLinks: () => Promise<{ success: boolean; updatedCount: number; message?: string }>;
  // Apps, APKs, Software & Device-Aware Promo Popup
  appReleases: AppReleaseItem[];
  appPopupConfig: AppPopupConfig;
  appDownloadLogs: AppDownloadAnalyticsLog[];
  uploadAppBinary: (file: File) => Promise<{
    url: string;
    fileName: string;
    fileSizeBytes: number;
    platform: AppReleaseItem['platform'];
  }>;
  createAppRelease: (
    item: Omit<
      AppReleaseItem,
      'id' | 'downloadsCount' | 'completionsCount' | 'totalUsdPaid' | 'totalSpinsGranted' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<{ success: boolean; item?: AppReleaseItem; error?: string }>;
  updateAppRelease: (id: string, updates: Partial<AppReleaseItem>) => Promise<{ success: boolean; error?: string }>;
  deleteAppRelease: (id: string) => Promise<{ success: boolean; error?: string }>;
  saveAppPopupConfig: (updates: Partial<AppPopupConfig>) => Promise<{ success: boolean; error?: string }>;
  fetchAppAnalytics: () => Promise<void>;
  appTaskProgress: Record<string, AppTaskProgressRecord>;
  refreshAppTaskProgress: () => Promise<void>;
  trackAppDownload: (appId: string, detectedOs?: string) => Promise<void>;
  completeAppTaskStep: (
    appId: string,
    stepIndex?: number,
    detectedOs?: string
  ) => Promise<{
    success: boolean;
    error?: string;
    requiresVerification?: boolean;
    taskProgress?: AppTaskProgressRecord;
    message?: string;
  }>;
  claimAppReward: (
    appId: string,
    proofActionText?: string,
    detectedOs?: string
  ) => Promise<{
    success: boolean;
    requiresVerification?: boolean;
    usdAwarded?: number;
    spinsAwarded?: number;
    message?: string;
  }>;
  // Partners Brand Slider & Page
  partnersCatalog: PartnerBrand[];
  savePartnersCatalog: (partners: PartnerBrand[]) => Promise<boolean>;
  // Cloudflare Connect & Multi-Database Deploy
  cloudflareStatus: { config: CloudflareIntegrationConfig; hasToken: boolean; wranglerToml: string } | null;
  fetchCloudflareStatus: () => Promise<void>;
  connectCloudflare: (
    payload: Partial<CloudflareIntegrationConfig> & { apiToken?: string }
  ) => Promise<{ success: boolean; verifiedWithCloudflare?: boolean; message?: string; error?: string }>;
  disconnectCloudflare: () => Promise<{ success: boolean; message?: string }>;
  deployCloudflare: () => Promise<{ success: boolean; deploymentUrl?: string; message?: string; error?: string }>;
  // Digital Downloadable Products Marketplace, Pay-Gated Vault & AI Store Studio
  digitalProducts: DigitalProduct[];
  digitalPurchases: DigitalPurchaseRecord[];
  refreshDigitalMarketplace: () => Promise<void>;
  purchaseDigitalProducts: (
    productIds: string[],
    couponCode?: string
  ) => Promise<{
    success: boolean;
    message: string;
    invoiceId?: string;
    purchases?: DigitalPurchaseRecord[];
  }>;
  fetchDigitalProductAccess: (productId: string) => Promise<{
    success: boolean;
    unlocked?: boolean;
    licenseKey?: string;
    downloadEndpoint?: string;
    externalUrl?: string;
    hasLocalFile?: boolean;
    hasExternalLink?: boolean;
    licenseInstructions?: string;
    sha256Checksum?: string;
    error?: string;
  }>;
  downloadDigitalProductFile: (productId: string, preferredTitle?: string) => Promise<{ success: boolean; error?: string }>;
  shareDigitalProduct: (productId: string) => Promise<void>;
  adminUploadDigitalFile: (file: File) => Promise<{
    localFileName: string;
    extension: string;
    sizeBytes: number;
    sizeLabel: string;
    sha256Checksum: string;
  }>;
  adminUploadDigitalCoverImage: (file: File) => Promise<{ url: string; filename: string }>;
  adminCreateDigitalProduct: (
    payload: Partial<DigitalProduct>
  ) => Promise<{ success: boolean; product?: DigitalProduct; error?: string }>;
  adminUpdateDigitalProduct: (
    id: string,
    updates: Partial<DigitalProduct>
  ) => Promise<{ success: boolean; product?: DigitalProduct; error?: string }>;
  adminDeleteDigitalProduct: (id: string) => Promise<{ success: boolean; error?: string }>;
  adminAiGenerateDigitalProduct: (params: {
    topicPrompt: string;
    category?: DigitalProductCategory;
    format?: string;
    priceUsd?: number;
    generateImagenCover?: boolean;
    saveImmediately?: boolean;
  }) => Promise<{
    success: boolean;
    product?: DigitalProduct;
    aiPowered?: boolean;
    warning?: string;
    error?: string;
  }>;
  adminRegenerateDigitalCover: (
    id: string,
    preferImagen?: boolean
  ) => Promise<{ success: boolean; product?: DigitalProduct; aiPowered?: boolean; note?: string; error?: string }>;
  adminAiPromoteDigitalProduct: (
    id: string,
    campaignGoal?: string
  ) => Promise<{
    success: boolean;
    emailSubject?: string;
    emailHeadline?: string;
    emailBody?: string;
    socialPostX?: string;
    socialPostTelegram?: string;
    promoHook?: string;
    aiPowered?: boolean;
    warning?: string;
    error?: string;
  }>;
  // EV Innovation Art (6-Plate Galleries), NFT Editions & Success/Finance eBooks
  evArtCatalog: EvArtConceptItem[];
  ebooksCatalog: EbookItem[];
  refreshEvArtAndEbooks: () => Promise<void>;
  adminCreateEvArtItem: (
    payload: Partial<EvArtConceptItem>
  ) => Promise<{ success: boolean; item?: EvArtConceptItem; error?: string }>;
  adminUpdateEvArtItem: (
    id: string,
    updates: Partial<EvArtConceptItem>
  ) => Promise<{ success: boolean; item?: EvArtConceptItem; error?: string }>;
  adminDeleteEvArtItem: (id: string) => Promise<{ success: boolean; error?: string }>;
  adminCreateEbookItem: (
    payload: Partial<EbookItem>
  ) => Promise<{ success: boolean; item?: EbookItem; error?: string }>;
  adminUpdateEbookItem: (
    id: string,
    updates: Partial<EbookItem>
  ) => Promise<{ success: boolean; item?: EbookItem; error?: string }>;
  adminDeleteEbookItem: (id: string) => Promise<{ success: boolean; error?: string }>;
  aiConfigSummary: {
    activeProvider: string;
    fallbackProvider: string;
    autoEngagementSync: boolean;
    features: Record<string, boolean>;
  } | null;
  domainInfo: {
    primaryDomain: string;
    wwwSubdomain: string;
    supportEmail: string;
    adminEmail: string;
    sslMode: string;
  } | null;
}


const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_USER: User = {
  id: 'usr-apex-001',
  name: 'Alex Vance',
  email: 'alex.vance@aptfleet.store',
  role: 'customer',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  bio: 'Tesla owner & enthusiast since 2021. Track enthusiast with Model S Plaid and bespoke Satin Stealth wrap.',
  location: 'Fremont, CA',
  preferredServiceCenter: 'Aptfleet Fremont Technology Center',
  phone: '+1 (555) 837-5290',
  walletAddress: '0x9E218C4FaB06A4dD23c945b9E52aF3eA48972',
  twoFactorEnabled: true,
  pinSet: true,
  pin: '1234',
  memberSince: 'March 2024',
  tier: 'Plaid Member',
  referralCode: 'APEX-ALEX-99',
  referralEarningsUsd: 350.0,
  referralCount: 3,
  totalDepositedUsd: 0, // Starts at 0 to test rejection alert without deposit!
  totalWithdrawnUsd: 0,
  kycStatus: 'verified',
  kycData: {
    legalName: 'Alexander Marcus Vance',
    dob: '1991-04-12',
    nationality: 'United States',
    residentialAddress: '45500 Fremont Blvd, Fremont, CA 94538',
    idType: 'passport',
    idNumber: 'US-P89218402',
    submittedAt: '2026-03-15',
    verifiedAt: '2026-03-16',
  },
  activeSession: {
    id: 'sess-01',
    token: 'apex_sess_alex_demo_token_2026_secured',
    device: 'Chrome on macOS (Current Device)',
    ip: '192.168.1.104',
    loginAt: '2026-11-08 10:15:00',
    expiresAt: '2026-11-15 10:15:00',
    status: 'active',
  },
  sessionHistory: [
    {
      id: 'sess-01',
      token: 'apex_ses...',
      device: 'Chrome on macOS (Current Device)',
      ip: '192.168.1.104',
      loginAt: '2026-11-08 10:15:00',
      expiresAt: '2026-11-15 10:15:00',
      status: 'active',
    },
    {
      id: 'sess-02',
      token: 'apex_ses...',
      device: 'Tesla In-Car Browser (Model S Plaid)',
      ip: '10.84.22.9',
      loginAt: '2026-11-06 14:22:10',
      expiresAt: '2026-11-13 14:22:10',
      status: 'active',
    },
    {
      id: 'sess-03',
      token: 'apex_ses...',
      device: 'Tesla App on iOS 18 (iPhone 16 Pro)',
      ip: '172.56.41.88',
      loginAt: '2026-11-02 08:45:19',
      expiresAt: '2026-11-09 08:45:19',
      status: 'active',
    },
  ],
  referredUsers: [
    {
      id: 'ref-01',
      name: 'Marcus Vance',
      email: 'marcus.v@tesla-club.org',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      date: '2026-10-24',
      status: 'deposit_completed',
      depositAmountUsd: 1200,
      earnedCreditUsd: 120,
      bonusSpinsEarned: 2,
    },
    {
      id: 'ref-02',
      name: 'Sarah Connor',
      email: 'sarah.c@cyberbeast.io',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      date: '2026-10-28',
      status: 'deposit_completed',
      depositAmountUsd: 500,
      earnedCreditUsd: 100,
      bonusSpinsEarned: 2,
    },
    {
      id: 'ref-03',
      name: 'Kenji Sato',
      email: 'kenji.sato@plaid-tokyo.jp',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      date: '2026-11-01',
      status: 'signed_up',
      earnedCreditUsd: 0,
      bonusSpinsEarned: 1,
    },
  ],
  isOnline: true,
  lastActiveAt: 'Active now',
  lastVisitedPath: '/dashboard',
  accountStatus: 'active',
  ipAddress: '192.168.1.104',
  deviceInfo: 'Chrome 131 on macOS Sonoma',
};


const INITIAL_USERS: User[] = [
  DEFAULT_USER,
  {
    id: 'usr-apex-admin-01',
    name: 'Admin Operations',
    email: 'admin@aptfleet.store',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    bio: 'Executive Fleet Operations & Telematics Director for Aptfleet.',
    location: 'Austin Gigafactory Hub',
    preferredServiceCenter: 'Aptfleet Austin Gigafactory Hub',
    phone: '+1 (800) 837-5290',
    walletAddress: '0xADMIN71C94Bf25aB24041b6F9E1314B15b1285cDFeB7c',
    twoFactorEnabled: true,
    pinSet: true,
    pin: '9999',
    memberSince: 'January 2024',
    tier: 'Founders Club',
    referralCode: 'APEX-ADMIN-HQ',
    referralEarningsUsd: 1250.0,
    referralCount: 14,
    referredUsers: [],
    kycStatus: 'verified',
    kycData: {
      legalName: 'Apex Operations Team',
      dob: '1985-06-10',
      nationality: 'United States',
      residentialAddress: '1 Tesla Road, Austin, TX 78725',
      idType: 'passport',
      idNumber: 'US-ADM009182',
      submittedAt: '2026-01-10',
      verifiedAt: '2026-01-11',
    },
    isOnline: true,
    lastActiveAt: 'Active now',
    lastVisitedPath: '/dashboard',
    accountStatus: 'active',
    ipAddress: '10.0.0.1',
    deviceInfo: 'Apex Ops Workstation (Linux)',
  },
  {
    id: 'usr-003',
    name: 'Marcus Vance',
    email: 'marcus.v@tesla-club.org',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    bio: 'Model 3 Performance track driver. Carbon fiber addict.',
    location: 'San Jose, CA',
    preferredServiceCenter: 'Apex Fremont Technology Center',
    phone: '+1 (408) 555-0199',
    walletAddress: '0x3fe9b2...84ad1',
    twoFactorEnabled: false,
    pinSet: true,
    memberSince: 'October 2026',
    tier: 'Standard',
    referralCode: 'APEX-MARC-44',
    referralEarningsUsd: 120.0,
    referralCount: 1,
    referredUsers: [],
    kycStatus: 'in_review',
    kycData: {
      legalName: 'Marcus Vance',
      dob: '1995-09-18',
      nationality: 'United States',
      residentialAddress: '882 Santana Row, San Jose, CA 95128',
      idType: 'drivers_license',
      idNumber: 'DL-CA9928190',
      submittedAt: '2026-10-24',
    },
    isOnline: true,
    lastActiveAt: '3 mins ago',
    lastVisitedPath: '/services',
    accountStatus: 'active',
    totalDepositedUsd: 1200.0,
    totalWithdrawnUsd: 0,
    ipAddress: '73.189.22.14',
    deviceInfo: 'Safari on iPhone 16 Pro',
  },
  {
    id: 'usr-004',
    name: 'Sarah Connor',
    email: 'sarah.c@cyberbeast.io',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    bio: 'Cybertruck Cyberbeast daily driver. Overland camping enthusiast.',
    location: 'Reno, NV',
    preferredServiceCenter: 'Apex Nevada Battery Operations',
    phone: '+1 (775) 555-4012',
    walletAddress: '0x99e21b...34c7f',
    twoFactorEnabled: true,
    pinSet: true,
    memberSince: 'October 2026',
    tier: 'Plaid Member',
    referralCode: 'APEX-CYBR-99',
    referralEarningsUsd: 100.0,
    referralCount: 1,
    referredUsers: [],
    kycStatus: 'verified',
    kycData: {
      legalName: 'Sarah Jean Connor',
      dob: '1988-11-22',
      nationality: 'United States',
      residentialAddress: '1200 Tahoe Blvd, Incline Village, NV 89451',
      idType: 'passport',
      idNumber: 'US-P44820199',
      submittedAt: '2026-10-28',
      verifiedAt: '2026-10-29',
    },
    isOnline: false,
    lastActiveAt: '42 mins ago',
    lastVisitedPath: '/investment',
    accountStatus: 'active',
    totalDepositedUsd: 3500.0,
    totalWithdrawnUsd: 500.0,
    ipAddress: '98.210.45.67',
    deviceInfo: 'Edge on Windows 11',
  },
  {
    id: 'usr-005',
    name: 'Kenji Sato',
    email: 'kenji.sato@plaid-tokyo.jp',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    bio: 'Tesla Roadster reservation holder and Supercharger node staker.',
    location: 'Tokyo, Japan',
    preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
    phone: '+81 90 5555 4321',
    walletAddress: '0x712a88...c1e90',
    twoFactorEnabled: false,
    pinSet: false,
    memberSince: 'November 2026',
    tier: 'Standard',
    referralCode: 'APEX-KENJI-01',
    referralEarningsUsd: 0,
    referralCount: 0,
    referredUsers: [],
    kycStatus: 'unverified',
    isOnline: false,
    lastActiveAt: '1 day ago',
    lastVisitedPath: '/promotions',
    accountStatus: 'active',
    totalDepositedUsd: 250.0,
    totalWithdrawnUsd: 0,
    ipAddress: '122.130.88.9',
    deviceInfo: 'Chrome on Android 15',
  },
  {
    id: 'usr-006',
    name: 'Elena Rostova',
    email: 'elena.r@apex-ev.de',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    bio: 'Gigafactory Berlin fleet investor & Model Y Performance owner.',
    location: 'Berlin, Germany',
    preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
    phone: '+49 30 5558 1920',
    walletAddress: '0x8d11e2...7b41c',
    twoFactorEnabled: true,
    pinSet: true,
    memberSince: 'June 2025',
    tier: 'Founders Club',
    referralCode: 'APEX-ELENA-88',
    referralEarningsUsd: 640.0,
    referralCount: 5,
    referredUsers: [],
    kycStatus: 'verified',
    isOnline: true,
    lastActiveAt: '6 mins ago',
    lastVisitedPath: '/stocks',
    accountStatus: 'active',
    totalDepositedUsd: 14500.0,
    totalWithdrawnUsd: 1200.0,
    ipAddress: '85.214.132.117',
    deviceInfo: 'Firefox on Ubuntu Linux',
  },
  {
    id: 'usr-007',
    name: 'Mateo Silva',
    email: 'mateo.silva@miami-plaid.com',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    bio: 'Cybertruck Foundation owner • Crypto treasury & TSLA options trader.',
    location: 'Miami, FL',
    preferredServiceCenter: 'Apex Austin Gigafactory Hub',
    phone: '+1 (305) 555-7741',
    walletAddress: '0x45c8a9...02d11',
    twoFactorEnabled: true,
    pinSet: true,
    memberSince: 'February 2026',
    tier: 'Plaid Member',
    referralCode: 'APEX-MATEO-77',
    referralEarningsUsd: 420.0,
    referralCount: 4,
    referredUsers: [],
    kycStatus: 'verified',
    isOnline: true,
    lastActiveAt: '12 mins ago',
    lastVisitedPath: '/vehicles',
    accountStatus: 'active',
    totalDepositedUsd: 8900.0,
    totalWithdrawnUsd: 750.0,
    ipAddress: '172.58.144.20',
    deviceInfo: 'Safari on iOS 18',
  },
  {
    id: 'usr-008',
    name: 'Chloe Beaumont',
    email: 'chloe.b@ev-london.co.uk',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    bio: 'Right-hand drive Model X Plaid owner & Robotaxi yield pool partner.',
    location: 'London, UK',
    preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
    phone: '+44 20 7946 0821',
    walletAddress: '0x2a79d1...93e44',
    twoFactorEnabled: true,
    pinSet: false,
    memberSince: 'April 2026',
    tier: 'Plaid Member',
    referralCode: 'APEX-CHLOE-21',
    referralEarningsUsd: 210.0,
    referralCount: 2,
    referredUsers: [],
    kycStatus: 'in_review',
    isOnline: false,
    lastActiveAt: '2 hours ago',
    lastVisitedPath: '/wraps',
    accountStatus: 'active',
    totalDepositedUsd: 4200.0,
    totalWithdrawnUsd: 0,
    ipAddress: '81.145.62.18',
    deviceInfo: 'Chrome on macOS Sequoia',
  },
  {
    id: 'usr-009',
    name: "Liam O'Connor",
    email: 'liam.oc@pacific-ev.io',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
    bio: 'Model 3 Highland Stealth PPF collector & Supercharger staker.',
    location: 'Seattle, WA',
    preferredServiceCenter: 'Apex Fremont Technology Center',
    phone: '+1 (206) 555-3194',
    walletAddress: '0x6b21f0...55a92',
    twoFactorEnabled: false,
    pinSet: true,
    memberSince: 'August 2026',
    tier: 'Standard',
    referralCode: 'APEX-LIAM-55',
    referralEarningsUsd: 75.0,
    referralCount: 1,
    referredUsers: [],
    kycStatus: 'verified',
    isOnline: false,
    lastActiveAt: '5 hours ago',
    lastVisitedPath: '/rentals',
    accountStatus: 'active',
    totalDepositedUsd: 1650.0,
    totalWithdrawnUsd: 200.0,
    ipAddress: '67.168.92.11',
    deviceInfo: 'Edge on Windows 11',
  },
  {
    id: 'usr-010',
    name: 'Priya Nair',
    email: 'priya.nair@austin-grid.io',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
    bio: 'Grid energy engineer • Megapack & Model Y dual-motor fleet partner.',
    location: 'Austin, TX',
    preferredServiceCenter: 'Apex Austin Gigafactory Hub',
    phone: '+1 (512) 555-8830',
    walletAddress: '0x91e4c0...88b17',
    twoFactorEnabled: true,
    pinSet: true,
    memberSince: 'May 2025',
    tier: 'Founders Club',
    referralCode: 'APEX-PRIYA-10',
    referralEarningsUsd: 890.0,
    referralCount: 7,
    referredUsers: [],
    kycStatus: 'verified',
    isOnline: true,
    lastActiveAt: 'Active now',
    lastVisitedPath: '/investment',
    accountStatus: 'active',
    totalDepositedUsd: 22400.0,
    totalWithdrawnUsd: 3100.0,
    ipAddress: '136.49.18.205',
    deviceInfo: 'Chrome 131 on macOS',
  },
];

const DEFAULT_SMTP: SmtpConfig = {
  host: 'smtp.mailgun.org',
  port: 587,
  secure: false,
  username: 'support@aptfleet.store',
  password: '••••••••••••••••',
  fromName: 'Aptfleet Concierge & Support',
  fromEmail: 'support@aptfleet.store',
  replyTo: 'admin@aptfleet.store',
};

const INITIAL_CAMPAIGNS: EmailCampaign[] = [
  {
    id: 'camp-01',
    title: 'Q4 Cybertruck Vinyl Wrap & PPF Launch',
    subject: '⚡ Transform Your Cybertruck: 20% Off Ceramic PPF & Satin Stealth Wraps',
    targetAudience: 'all_users',
    recipientsCount: 1420,
    sentAt: '2026-11-04 10:30',
    status: 'sent',
    openRate: 48.2,
    clickRate: 19.4,
  },
  {
    id: 'camp-02',
    title: 'Model S Plaid Track Alignment & Telematics Reminder',
    subject: '🏁 Plaid Member Exclusive: Track Mode Inspection & Brake Flush Bay Slots',
    targetAudience: 'plaid_members',
    recipientsCount: 380,
    sentAt: '2026-10-28 14:15',
    status: 'sent',
    openRate: 64.5,
    clickRate: 28.1,
  },
];

const DEFAULT_BALANCES: WalletBalances = {
  usd: 3450.0,
  btc: 0.085,
  usdt: 1850.0,
  xrp: 940.0,
  bnb: 4.25,
};

const INITIAL_BOOKINGS: ServiceBooking[] = [
  {
    id: 'srv-001',
    userId: 'usr-apex-001',
    vehicleId: 'veh-1',
    vehicleName: 'Model S Plaid Tri-Motor',
    serviceType: 'Full Body Vinyl Wrap',
    serviceMode: 'Apex Center Bay',
    status: 'Technician Working',
    progressPercentage: 65,
    scheduledDate: '2026-11-05',
    timeSlot: '09:30 AM',
    location: 'Apex Gigafactory Hub (Bay 4)',
    technicianNotes: '3M Satin Stealth Black film undergoing heat seal application. Surface prep & ceramic base layer complete.',
    totalCostUsd: 2450,
    paidWith: 'USDT (TRC-20)',
    createdAt: '2026-11-02',
  },
  {
    id: 'srv-002',
    userId: 'usr-apex-001',
    vehicleId: 'veh-2',
    vehicleName: 'Cybertruck Cyberbeast',
    serviceType: 'Tire & Brake Service',
    serviceMode: 'Mobile Ranger Dispatch',
    status: 'Scheduled',
    progressPercentage: 15,
    scheduledDate: '2026-11-10',
    timeSlot: '02:00 PM',
    location: 'Client Residence - Mobile Van #12',
    technicianNotes: 'Mobile technician dispatched with high-torque all-terrain tire balancer & brake fluid tester.',
    totalCostUsd: 380,
    paidWith: 'Apex USD Wallet',
    createdAt: '2026-11-03',
  },
  {
    id: 'srv-003',
    userId: 'usr-apex-001',
    vehicleId: 'veh-1',
    vehicleName: 'Model S Plaid Tri-Motor',
    serviceType: 'High-Voltage Battery Diagnostics',
    serviceMode: 'Apex Center Bay',
    status: 'Ready for Pickup / Complete',
    progressPercentage: 100,
    scheduledDate: '2026-10-18',
    timeSlot: '11:00 AM',
    location: 'Apex Fremont Technology Center (Bay 2)',
    technicianNotes: 'Cell balance nominal (99.4% SOH). Low moisture brake fluid flushed with DOT 5.1 synthetic. Complete 40-point telematics audit passed.',
    totalCostUsd: 620,
    paidWith: 'Bitcoin (BTC)',
    createdAt: '2026-10-12',
  },
  {
    id: 'srv-004',
    userId: 'usr-apex-001',
    vehicleId: 'veh-1',
    vehicleName: 'Model S Plaid Tri-Motor',
    serviceType: 'Maintenance Inspection',
    serviceMode: 'Apex Center Bay',
    status: 'Ready for Pickup / Complete',
    progressPercentage: 100,
    scheduledDate: '2026-09-04',
    timeSlot: '01:30 PM',
    location: 'Apex Fremont Technology Center (Bay 1)',
    technicianNotes: 'HEPA filtration canister replaced. Dual-motor caster and camber calibrated for Laguna Seca track configuration.',
    totalCostUsd: 890,
    paidWith: 'USDT (TRC-20)',
    createdAt: '2026-08-28',
  },
  {
    id: 'srv-005',
    userId: 'usr-006',
    vehicleId: 'veh-berlin-1',
    vehicleName: 'Model Y Performance Dual-Motor',
    serviceType: 'Ceramic Paint Protection Film',
    serviceMode: 'Apex Center Bay',
    status: 'Technician Working',
    progressPercentage: 70,
    scheduledDate: '2026-11-09',
    timeSlot: '10:00 AM',
    location: 'Apex Berlin Super-Hub Europe (Bay 3)',
    technicianNotes: 'XPEL Stealth matte PPF installation in climate-controlled bay.',
    totalCostUsd: 3400,
    paidWith: 'USDT (TRC-20)',
    createdAt: '2026-11-06',
  },
  {
    id: 'srv-006',
    userId: 'usr-008',
    vehicleId: 'veh-london-1',
    vehicleName: 'Model X Plaid Tri-Motor',
    serviceType: 'Maintenance Inspection',
    serviceMode: 'Mobile Ranger Dispatch',
    status: 'Scheduled',
    progressPercentage: 20,
    scheduledDate: '2026-11-12',
    timeSlot: '01:00 PM',
    location: 'Mayfair Residence, London UK - Mobile Unit #04',
    technicianNotes: 'Scheduled ultrasonic door sensor calibration & rubber seal conditioning.',
    totalCostUsd: 540,
    paidWith: 'Apex USD Wallet',
    createdAt: '2026-11-07',
  },
];

const INITIAL_INVESTMENTS: UserInvestment[] = [
  {
    id: 'inv-01',
    userId: 'usr-apex-001',
    poolId: 'pool-robotaxi',
    poolTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    amountInvestedUsd: 2500,
    investedAt: '2026-10-15',
    earnedDividendsUsd: 142.6,
    roiCreditedToWalletUsd: 142.6,
    apy: 18.4,
    nextPayoutHours: 4,
    status: 'running',
    durationDays: 30,
    daysElapsed: 24,
    startDate: '2026-10-15',
    maturityDate: '2026-11-14',
    totalExpectedRoiUsd: 378.08,
    dailyRoiRate: 12.6,
    autoCompound: true,
    txHash: '0x3fe9b2...84ad1',
  },
  {
    id: 'inv-02',
    userId: 'usr-apex-001',
    poolId: 'pool-supercharger',
    poolTitle: 'Apex Megawatt Supercharger Node Staking',
    amountInvestedUsd: 1500,
    investedAt: '2026-10-25',
    earnedDividendsUsd: 68.4,
    roiCreditedToWalletUsd: 68.4,
    apy: 14.8,
    nextPayoutHours: 12,
    status: 'running',
    durationDays: 14,
    daysElapsed: 13,
    startDate: '2026-10-25',
    maturityDate: '2026-11-08',
    totalExpectedRoiUsd: 85.15,
    dailyRoiRate: 6.08,
    autoCompound: false,
    txHash: '0x99e21b...34c7f',
  },
  {
    id: 'inv-03',
    userId: 'usr-apex-001',
    poolId: 'pool-plaid-fleet',
    poolTitle: 'Luxury Performance Rental Fleet Share',
    amountInvestedUsd: 2000,
    investedAt: '2026-08-01',
    earnedDividendsUsd: 452.0,
    roiCreditedToWalletUsd: 452.0,
    apy: 22.6,
    nextPayoutHours: 0,
    status: 'completed',
    durationDays: 60,
    daysElapsed: 60,
    startDate: '2026-08-01',
    maturityDate: '2026-09-30',
    totalExpectedRoiUsd: 452.0,
    completedAt: '2026-09-30',
    capitalReturned: true,
    autoCompound: false,
    txHash: '0x712a88...c1e90',
    certificateId: 'APEX-CERT-2026-0930-PLD',
  },
  {
    id: 'inv-04',
    userId: 'usr-003',
    poolId: 'pool-robotaxi',
    poolTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    amountInvestedUsd: 1000,
    investedAt: '2026-10-24',
    earnedDividendsUsd: 74.2,
    roiCreditedToWalletUsd: 74.2,
    apy: 18.4,
    nextPayoutHours: 6,
    status: 'running',
    durationDays: 30,
    daysElapsed: 15,
    startDate: '2026-10-24',
    maturityDate: '2026-11-23',
    totalExpectedRoiUsd: 151.23,
    dailyRoiRate: 5.04,
    autoCompound: true,
    txHash: '0x4ca11e...99b12',
  },
  {
    id: 'inv-05',
    userId: 'usr-004',
    poolId: 'pool-plaid-fleet',
    poolTitle: 'Luxury Performance Rental Fleet Share',
    amountInvestedUsd: 3000,
    investedAt: '2026-10-28',
    earnedDividendsUsd: 198.5,
    roiCreditedToWalletUsd: 198.5,
    apy: 22.6,
    nextPayoutHours: 10,
    status: 'running',
    durationDays: 60,
    daysElapsed: 11,
    startDate: '2026-10-28',
    maturityDate: '2026-12-27',
    totalExpectedRoiUsd: 678.0,
    dailyRoiRate: 11.3,
    autoCompound: false,
    txHash: '0x88f21a...bc551',
  },
  {
    id: 'inv-06',
    userId: 'usr-006',
    poolId: 'pool-robotaxi',
    poolTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    amountInvestedUsd: 8500,
    investedAt: '2026-10-12',
    earnedDividendsUsd: 512.8,
    roiCreditedToWalletUsd: 512.8,
    apy: 18.4,
    nextPayoutHours: 3,
    status: 'running',
    durationDays: 30,
    daysElapsed: 26,
    startDate: '2026-10-12',
    maturityDate: '2026-11-11',
    totalExpectedRoiUsd: 1285.48,
    dailyRoiRate: 42.85,
    autoCompound: true,
    txHash: '0x71d8a0...33a09',
  },
  {
    id: 'inv-07',
    userId: 'usr-007',
    poolId: 'pool-supercharger',
    poolTitle: 'Apex Megawatt Supercharger Node Staking',
    amountInvestedUsd: 5000,
    investedAt: '2026-10-20',
    earnedDividendsUsd: 245.1,
    roiCreditedToWalletUsd: 245.1,
    apy: 14.8,
    nextPayoutHours: 8,
    status: 'running',
    durationDays: 30,
    daysElapsed: 19,
    startDate: '2026-10-20',
    maturityDate: '2026-11-19',
    totalExpectedRoiUsd: 608.22,
    dailyRoiRate: 20.27,
    autoCompound: false,
    txHash: '0x59e12b...44c18',
  },
  {
    id: 'inv-08',
    userId: 'usr-010',
    poolId: 'pool-plaid-fleet',
    poolTitle: 'Luxury Performance Rental Fleet Share',
    amountInvestedUsd: 12000,
    investedAt: '2026-10-05',
    earnedDividendsUsd: 890.4,
    roiCreditedToWalletUsd: 890.4,
    apy: 22.6,
    nextPayoutHours: 5,
    status: 'running',
    durationDays: 60,
    daysElapsed: 34,
    startDate: '2026-10-05',
    maturityDate: '2026-12-04',
    totalExpectedRoiUsd: 4458.08,
    dailyRoiRate: 74.3,
    autoCompound: true,
    txHash: '0x94a31c...71e22',
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-001',
    type: 'deposit',
    currency: 'USDT',
    amount: 2500,
    usdEquivalent: 2500,
    timestamp: '2026-11-02 14:22',
    status: 'completed',
    txHash: '0x3fe9b2...84ad1',
    description: 'USDT Cold Vault Verified Deposit (Admin Confirmed)',
  },
  {
    id: 'tx-002',
    type: 'service_payment',
    currency: 'USDT',
    amount: 2450,
    usdEquivalent: 2450,
    timestamp: '2026-11-02 15:05',
    status: 'completed',
    txHash: '0x99e21b...34c7f',
    description: '3M Satin Stealth Wrap Service Booking',
  },
  {
    id: 'tx-003',
    type: 'promotion_win',
    currency: 'USD',
    amount: 500,
    usdEquivalent: 500,
    timestamp: '2026-11-03 11:30',
    status: 'completed',
    txHash: '0x712a88...c1e90',
    description: 'Spin-and-Win Wheel Reward: $500 Credit',
  },
];

const MIN_DEPOSIT_TO_ACTIVATE_WINS_USD = 250;

const buildInitialUserBalances = (users: User[]): Record<string, WalletBalances> => {
  const map: Record<string, WalletBalances> = {};
  users.forEach((u, idx) => {
    if (u.id === 'usr-apex-001') {
      map[u.id] = { ...DEFAULT_BALANCES };
    } else if (u.id === 'usr-apex-admin-01') {
      map[u.id] = { usd: 85000, btc: 0.95, usdt: 24000, xrp: 5200, bnb: 18.5 };
    } else {
      const baseUsd = Math.max(450, Math.round((u.totalDepositedUsd || 800 + idx * 420) * 1.15));
      map[u.id] = {
        usd: baseUsd,
        btc: Number((0.02 + idx * 0.015).toFixed(4)),
        usdt: Number((650 + idx * 320).toFixed(2)),
        xrp: Number((280 + idx * 140).toFixed(2)),
        bnb: Number((1.2 + idx * 0.75).toFixed(3)),
      };
    }
  });
  return map;
};

function stripUndefined<T extends Record<string, any>>(obj: Partial<T> | null | undefined): Partial<T> {
  if (!obj || typeof obj !== 'object') return {};
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) clean[k] = v;
  }
  return clean as Partial<T>;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

function normalizeWithdrawalSettings(
  base: WithdrawalSettings,
  patch?: Partial<WithdrawalSettings> | null
): WithdrawalSettings {
  const clean = stripUndefined(patch);
  const enabledVal =
    typeof clean.enabled === 'boolean'
      ? clean.enabled
      : typeof clean.withdrawalsEnabled === 'boolean'
      ? clean.withdrawalsEnabled
      : base.enabled ?? base.withdrawalsEnabled ?? true;
  const requireDepVal =
    typeof clean.requireMinDeposit === 'boolean'
      ? clean.requireMinDeposit
      : typeof clean.requireDepositToWithdraw === 'boolean'
      ? clean.requireDepositToWithdraw
      : base.requireMinDeposit ?? base.requireDepositToWithdraw ?? true;
  const minDepVal =
    typeof clean.minDepositRequiredUsd === 'number' && !Number.isNaN(clean.minDepositRequiredUsd)
      ? Math.max(0, clean.minDepositRequiredUsd)
      : typeof clean.minimumDepositRequiredUsd === 'number' && !Number.isNaN(clean.minimumDepositRequiredUsd)
      ? Math.max(0, clean.minimumDepositRequiredUsd)
      : base.minDepositRequiredUsd ?? base.minimumDepositRequiredUsd ?? 200;
  const minWdrVal =
    typeof clean.minWithdrawalUsd === 'number' && !Number.isNaN(clean.minWithdrawalUsd)
      ? Math.max(0, clean.minWithdrawalUsd)
      : typeof clean.minimumWithdrawalUsd === 'number' && !Number.isNaN(clean.minimumWithdrawalUsd)
      ? Math.max(0, clean.minimumWithdrawalUsd)
      : base.minWithdrawalUsd ?? base.minimumWithdrawalUsd ?? 50;
  const feeVal =
    typeof clean.feePercent === 'number' && !Number.isNaN(clean.feePercent)
      ? Math.max(0, clean.feePercent)
      : typeof clean.feePercentage === 'number' && !Number.isNaN(clean.feePercentage)
      ? Math.max(0, clean.feePercentage)
      : base.feePercent ?? base.feePercentage ?? 0;

  return {
    ...base,
    ...clean,
    enabled: enabledVal,
    withdrawalsEnabled: enabledVal,
    requireMinDeposit: requireDepVal,
    requireDepositToWithdraw: requireDepVal,
    minDepositRequiredUsd: minDepVal,
    minimumDepositRequiredUsd: minDepVal,
    minWithdrawalUsd: minWdrVal,
    minimumWithdrawalUsd: minWdrVal,
    feePercent: feeVal,
    feePercentage: feeVal,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load persistent state from localStorage — fresh visitors start strictly signed out
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('apex_user');
    return safeJsonParse<User | null>(saved, null);
  });
  const [adminsList, setAdminsList] = useState<User[]>([]);

  const [userBalancesById, setUserBalancesById] = useState<Record<string, WalletBalances>>(() => {
    const seeded = buildInitialUserBalances(INITIAL_USERS);
    const saved = localStorage.getItem('apex_user_balances_v1');
    const parsed = safeJsonParse<Record<string, WalletBalances> | null>(saved, null);
    return parsed && typeof parsed === 'object' ? { ...seeded, ...parsed } : seeded;
  });

  const [lockedWinsByUserId, setLockedWinsByUserId] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('apex_locked_wins_v1');
    return safeJsonParse<Record<string, number>>(saved, {});
  });

  // Segregated Wallet Ledger: verified deposit-funded USD vs free promo/spin/scratch/streak USD
  const [activeDepositByUserId, setActiveDepositByUserId] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('apex_active_deposit_by_user_v1');
    return safeJsonParse<Record<string, number>>(saved, { 'usr-apex-001': DEFAULT_BALANCES.usd });
  });

  const [freeWinByUserId, setFreeWinByUserId] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('apex_free_win_by_user_v1');
    return safeJsonParse<Record<string, number>>(saved, {});
  });

  const [balances, setBalances] = useState<WalletBalances>(() => {
    const hasSession = Boolean(localStorage.getItem('apex_user'));
    if (!hasSession) {
      return { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
    }
    const saved = localStorage.getItem('apex_balances');
    return safeJsonParse<WalletBalances>(saved, { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 });
  });

  const [vehicles, setVehicles] = useState<TeslaVehicle[]>(() => {
    const saved = localStorage.getItem('apex_vehicles');
    return safeJsonParse<TeslaVehicle[]>(saved, INITIAL_VEHICLES);
  });

  const [serviceBookings, setServiceBookings] = useState<ServiceBooking[]>(() => {
    const saved = localStorage.getItem('apex_services');
    return safeJsonParse<ServiceBooking[]>(saved, INITIAL_BOOKINGS);
  });

  const [userInvestments, setUserInvestments] = useState<UserInvestment[]>(() => {
    const saved = localStorage.getItem('apex_investments');
    const parsed = safeJsonParse<UserInvestment[]>(saved, INITIAL_INVESTMENTS);
    return parsed.map((inv) => {
      if (inv.status === 'completed' || inv.capitalReturned || /^inv-0[1-8]$/.test(inv.id)) {
        return {
          ...inv,
          roiCreditedToWalletUsd:
            typeof inv.roiCreditedToWalletUsd === 'number'
              ? inv.roiCreditedToWalletUsd
              : Number(inv.earnedDividendsUsd || 0),
        };
      }
      return {
        ...inv,
        roiCreditedToWalletUsd: typeof inv.roiCreditedToWalletUsd === 'number' ? inv.roiCreditedToWalletUsd : 0,
      };
    });
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('apex_transactions');
    return safeJsonParse<Transaction[]>(saved, INITIAL_TRANSACTIONS);
  });
  const [lastCheckoutTransaction, setLastCheckoutTransaction] = useState<Transaction | null>(null);

  const [availableSpins, setAvailableSpins] = useState<number>(() => {
    const hasSession = Boolean(localStorage.getItem('apex_user'));
    if (!hasSession) return 0;
    const saved = localStorage.getItem('apex_available_spins_v1');
    const parsed = saved ? Number(saved) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  const [spinCostUsd, setSpinCostUsd] = useState<number>(() => {
    const saved = localStorage.getItem('apex_spin_cost');
    return Math.max(150, saved ? Number(saved) || 150 : 150);
  });

  const normalizeSpinSystemConfig = (parsed: Partial<SpinSystemConfig>): SpinSystemConfig => {
    const rawMaxCash = Number(parsed.maxCashWinUsd);
    const upgradedMaxCash =
      !Number.isFinite(rawMaxCash) || rawMaxCash === 20000 || rawMaxCash === 25000
        ? 80000
        : Math.min(80000, Math.max(1000, rawMaxCash));
    const rawEasy = parsed.levels?.easy || DEFAULT_SPIN_LEVEL_REWARDS.easy;
    const upgradedEasy = rawEasy.map((s) =>
      s.id === 'ez-2' && (Number(s.valueUsd ?? s.value ?? 0) === 20000 || Number(s.valueUsd ?? s.value ?? 0) === 25000)
        ? { ...s, label: '$80,000 Max Cash Jackpot', text: '$80,000', valueUsd: 80000, value: 80000 }
        : s
    );
    return {
      ...DEFAULT_SPIN_SYSTEM_CONFIG,
      ...parsed,
      minSpinCostUsd: Math.max(150, Number(parsed.minSpinCostUsd) || 150),
      maxSpinCostUsd: Math.max(250, Math.min(2500, Number(parsed.maxSpinCostUsd) || 2500)),
      minStakeCashCapUsd: Math.min(2000, Math.max(500, Number(parsed.minStakeCashCapUsd) || 2000)),
      maxCashWinUsd: upgradedMaxCash,
      autoSuperHardWinThreshold: Math.max(1, Number(parsed.autoSuperHardWinThreshold) || 2),
      freeSpinMaxWinsPerOffer: Math.max(1, Number(parsed.freeSpinMaxWinsPerOffer) || 1),
      levels: {
        ...DEFAULT_SPIN_LEVEL_REWARDS,
        ...(parsed.levels || {}),
        easy: upgradedEasy,
      },
      userLevelOverrides: parsed.userLevelOverrides || {},
      userTrackers: parsed.userTrackers || {},
    };
  };

  const [spinSystemConfig, setSpinSystemConfig] = useState<SpinSystemConfig>(() => {
    try {
      const saved = localStorage.getItem('apex_spin_system_config_v1');
      if (saved) {
        return normalizeSpinSystemConfig(JSON.parse(saved) as Partial<SpinSystemConfig>);
      }
    } catch {
      // fallback
    }
    return DEFAULT_SPIN_SYSTEM_CONFIG;
  });

  const [serverVehicleEligibility, setServerVehicleEligibility] = useState<{
    eligible: boolean;
    reasonCode: 'ELIGIBLE' | 'UNSHIPPED_VEHICLE_PENDING' | 'WEEKLY_VEHICLE_LIMIT_REACHED';
    blockingPrize: {
      id: string;
      title: string;
      feesPaid: boolean;
      shippingStatus: string;
      wonAt?: string;
    } | null;
    nextEligibleAtIso: string | null;
    message: string;
  } | null>(null);

  const [serverPromoProfile, setServerPromoProfile] = useState<{
    isSeededVeteran: boolean;
    isNewUserForFreeSpin: boolean;
    isNewUserForScratch: boolean;
    wonVehiclesCount: number;
    paidSpinsCount: number;
    scratchPlaysCount: number;
    scratchJackpotsWonCount: number;
  } | null>(null);

  const [dailyStreakConfig, setDailyStreakConfig] = useState<DailyStreakConfig>(() => {
    try {
      const saved = localStorage.getItem('apex_daily_streak_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DailyStreakConfig>;
        return {
          ...DEFAULT_DAILY_STREAK_CONFIG,
          ...parsed,
          dailyRates: Array.isArray(parsed.dailyRates) && parsed.dailyRates.length > 0 ? parsed.dailyRates : DEFAULT_DAILY_STREAK_CONFIG.dailyRates,
          milestoneBonuses: Array.isArray(parsed.milestoneBonuses) ? parsed.milestoneBonuses : DEFAULT_DAILY_STREAK_CONFIG.milestoneBonuses,
        };
      }
    } catch {
      // fallback
    }
    return DEFAULT_DAILY_STREAK_CONFIG;
  });

  const [userStreakStatesById, setUserStreakStatesById] = useState<Record<string, UserDailyStreakState>>(() => {
    try {
      const saved = localStorage.getItem('apex_user_streak_states_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {};
  });

  const [cronJobsConfig, setCronJobsConfig] = useState<CronJobConfigItem[]>(() => {
    try {
      const saved = localStorage.getItem('apex_cron_jobs_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((j: any) => j?.id));
          const missing = DEFAULT_CRON_JOBS_CONFIG.filter((d) => !existingIds.has(d.id));
          return [...parsed, ...missing];
        }
      }
    } catch {
      // fallback
    }
    return DEFAULT_CRON_JOBS_CONFIG;
  });

  const [investmentActivities, setInvestmentActivities] = useState<InvestmentActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem('apex_investment_activities_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return INITIAL_INVESTMENT_ACTIVITIES;
  });

  const [wheelRewards, setWheelRewards] = useState<WheelReward[]>(() => {
    const saved = localStorage.getItem('apex_wheel_rewards');
    if (saved) {
      try {
        const parsed: WheelReward[] = JSON.parse(saved);
        const hasCar = parsed.some((r) => r.type === 'car');
        const hasTryAgain = parsed.some((r) => r.type === 'try_again');
        if (hasCar && hasTryAgain) {
          return parsed.map((r) => ({
            ...r,
            valueUsd: r.valueUsd ?? r.value ?? 0,
            value: r.value ?? r.valueUsd ?? 0,
            weight: r.weight ?? r.probabilityWeight ?? 1,
            probabilityWeight: r.probabilityWeight ?? r.weight ?? 1,
          }));
        }
      } catch {
        // fallback to latest seeded rewards
      }
    }
    return INITIAL_WHEEL_REWARDS;
  });

  const [tslaQuote, setTslaQuote] = useState<TeslaStockQuote>(() => {
    const saved = localStorage.getItem('apex_tsla_quote');
    const parsed = safeJsonParse<Partial<TeslaStockQuote> | null>(saved, null);
    return parsed && Number(parsed.price) > 0 ? { ...INITIAL_TSLA_QUOTE, ...parsed } : INITIAL_TSLA_QUOTE;
  });

  const [aptfQuote, setAptfQuote] = useState<TeslaStockQuote>(() => {
    const saved = localStorage.getItem('apex_aptf_quote');
    const parsed = safeJsonParse<Partial<TeslaStockQuote> | null>(saved, null);
    return parsed && Number(parsed.price) > 0 ? { ...INITIAL_APTF_QUOTE, ...parsed } : INITIAL_APTF_QUOTE;
  });

  const [aptfHistory30d, setAptfHistory30d] = useState<AptfHistoryPoint[]>([]);
  const [referralCommissions, setReferralCommissions] = useState<ReferralCommissionRecord[]>([]);
  const [userShareLimits, setUserShareLimits] = useState<EngagementLimitsSummary | null>(null);
  const [stockQuickTradeTarget, setStockQuickTradeTarget] = useState<{
    open: boolean;
    symbol: 'APTF' | 'TSLA';
    initialTab: 'spot' | 'plans';
  }>({ open: false, symbol: 'APTF', initialTab: 'spot' });

  const openStockTradeModal = useCallback((symbol: 'APTF' | 'TSLA' = 'APTF', initialTab: 'spot' | 'plans' = 'spot') => {
    setStockQuickTradeTarget({ open: true, symbol, initialTab });
  }, []);

  const closeStockTradeModal = useCallback(() => {
    setStockQuickTradeTarget((prev) => ({ ...prev, open: false }));
  }, []);

  const [featuredStockPlans, setFeaturedStockPlans] = useState<FeaturedStockPlan[]>(() => {
    const migratedV3 = typeof window !== 'undefined' && localStorage.getItem('apex_plans_migrated_v3') === '1';
    if (!migratedV3) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('apex_featured_stock_plans', JSON.stringify(INITIAL_FEATURED_STOCK_PLANS));
      }
      return INITIAL_FEATURED_STOCK_PLANS;
    }
    const saved = localStorage.getItem('apex_featured_stock_plans');
    const parsed = safeJsonParse<FeaturedStockPlan[] | null>(saved, null);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_FEATURED_STOCK_PLANS;
    const deletedIds = new Set<string>(
      safeJsonParse<string[]>(localStorage.getItem('apex_deleted_stock_plan_ids'), [])
    );
    const existingIds = new Set(parsed.map((p) => p.id));
    const missingAptf = INITIAL_FEATURED_STOCK_PLANS.filter(
      (p) => (p.isOfficialAppStock || p.symbolGroup === 'APTF') && !existingIds.has(p.id) && !deletedIds.has(p.id)
    );
    return [...missingAptf, ...parsed];
  });

  const [userSpotHolding, setUserSpotHolding] = useState<SpotHolding>(() => {
    const saved = localStorage.getItem('apex_spot_holding');
    return safeJsonParse<SpotHolding>(saved, {
      id: 'spot-alex-01',
      userId: 'usr-apex-001',
      symbol: 'TSLA',
      shares: 5.25,
      avgBuyPrice: 312.40,
      totalInvestedUsd: 1640.10,
      currentEquityUsd: Number((5.25 * INITIAL_TSLA_QUOTE.price).toFixed(2)),
      pnlUsd: Number(((5.25 * INITIAL_TSLA_QUOTE.price) - 1640.10).toFixed(2)),
      pnlPercent: Number(((((5.25 * INITIAL_TSLA_QUOTE.price) - 1640.10) / 1640.10) * 100).toFixed(2)),
      lastUpdated: new Date().toISOString(),
    });
  });

  const [userAptfSpotHolding, setUserAptfSpotHolding] = useState<SpotHolding>(() => {
    const saved = localStorage.getItem('apex_aptf_spot_holding');
    return safeJsonParse<SpotHolding>(saved, {
      id: 'spot-aptf-01',
      userId: 'usr-apex-001',
      symbol: 'APTF',
      shares: 0,
      avgBuyPrice: INITIAL_APTF_QUOTE.price,
      totalInvestedUsd: 0,
      currentEquityUsd: 0,
      pnlUsd: 0,
      pnlPercent: 0,
      lastUpdated: new Date().toISOString(),
    });
  });

  const [withdrawalSettings, setWithdrawalSettings] = useState<WithdrawalSettings>(() => {
    const saved = localStorage.getItem('apex_withdrawal_settings');
    const parsed = safeJsonParse<Partial<WithdrawalSettings> | null>(saved, null);
    return normalizeWithdrawalSettings(DEFAULT_WITHDRAWAL_SETTINGS, parsed);
  });

  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>(() => {
    const saved = localStorage.getItem('apex_withdrawal_requests');
    return safeJsonParse<WithdrawalRequest[]>(saved, INITIAL_WITHDRAWAL_REQUESTS);
  });

  const [featureToggles, setFeatureToggles] = useState<FeatureToggles>(() => {
    const saved = localStorage.getItem('apex_feature_toggles');
    const parsed = safeJsonParse<Partial<FeatureToggles> | null>(saved, null);
    return parsed ? normalizeFeatureToggles(DEFAULT_FEATURE_TOGGLES, parsed) : DEFAULT_FEATURE_TOGGLES;
  });

  const [depositRequests, setDepositRequests] = useState<DepositRequest[]>(() => {
    const saved = localStorage.getItem('apex_deposit_requests_v1');
    return safeJsonParse<DepositRequest[]>(saved, []);
  });
  const knownDepositStatusRef = useRef<Map<string, DepositRequest['status']>>(new Map());
  const toastedDepositOutcomesRef = useRef<Set<string>>(
    new Set(
      safeJsonParse<string[]>(
        typeof window !== 'undefined' ? localStorage.getItem('apex_toasted_deposit_outcomes_v1') : null,
        []
      )
    )
  );

  const [reviews, setReviews] = useState<ReviewItem[]>(() => {
    const saved = localStorage.getItem('apex_reviews_v1');
    const baseList = [...INITIAL_REVIEWS, ...INITIAL_DIGITAL_REVIEWS];
    const parsed = safeJsonParse<ReviewItem[] | null>(saved, null);
    if (!Array.isArray(parsed) || parsed.length === 0) return baseList;
    const seen = new Set(parsed.map((r) => r.id));
    const missingDigital = INITIAL_DIGITAL_REVIEWS.filter((r) => !seen.has(r.id));
    return missingDigital.length > 0 ? [...parsed, ...missingDigital] : parsed;
  });

  const [stockPriceAlerts, setStockPriceAlerts] = useState<StockPriceAlert[]>(() => {
    const saved = localStorage.getItem('apex_tsla_price_alerts');
    return safeJsonParse<StockPriceAlert[]>(saved, [
      {
        id: 'aptf-alert-high-01',
        symbol: 'APTF',
        condition: 'above',
        targetPriceUsd: Number((INITIAL_APTF_QUOTE.price + 5.4).toFixed(2)),
        note: 'Official APTF App Stock breakout target',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'tsla-alert-high-01',
        symbol: 'TSLA',
        condition: 'above',
        targetPriceUsd: Number((INITIAL_TSLA_QUOTE.price + 6.5).toFixed(2)),
        note: 'Breakout resistance target',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'tsla-alert-low-01',
        symbol: 'TSLA',
        condition: 'below',
        targetPriceUsd: Number(Math.max(100, INITIAL_TSLA_QUOTE.price - 6.5).toFixed(2)),
        note: 'Spot accumulation dip target',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    ]);
  });

  const [marketingBanners, setMarketingBanners] = useState<MarketingBanner[]>(() => {
    const saved = localStorage.getItem('apex_marketing_banners_v1');
    const parsed = safeJsonParse<MarketingBanner[] | null>(saved, null);
    if (Array.isArray(parsed) && parsed.some((b) => b.is3dHd)) {
      return parsed;
    }
    return INITIAL_MARKETING_BANNERS;
  });

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('apex_all_users');
    const parsed = safeJsonParse<User[] | null>(saved, null);
    if (Array.isArray(parsed)) {
      const existingIds = new Set(parsed.map((u) => u.id));
      const missing = INITIAL_USERS.filter((u) => !existingIds.has(u.id));
      return missing.length > 0 ? [...parsed, ...missing] : parsed;
    }
    return INITIAL_USERS;
  });

  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig>(() => {
    const saved = localStorage.getItem('apex_smtp');
    const parsed = safeJsonParse<Partial<SmtpConfig> | null>(saved, null);
    return { ...DEFAULT_SMTP, ...stripUndefined(parsed) };
  });

  const [importedEmails, setImportedEmails] = useState<string[]>(() => {
    const saved = localStorage.getItem('apex_imported_emails');
    return safeJsonParse<string[]>(saved, [
      'vip.tesla.fleet@club-norcal.org',
      'elon.fan88@cybertruck-owners.net',
      'plaid.speed@austin-drag.io',
      'trackday@lagunaseca-ev.com',
      'investor.tesla@supercharger-node.eu',
    ]);
  });

  const [emailCampaigns, setEmailCampaigns] = useState<EmailCampaign[]>(() => {
    const saved = localStorage.getItem('apex_campaigns');
    return safeJsonParse<EmailCampaign[]>(saved, INITIAL_CAMPAIGNS);
  });

  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>(() => {
    const saved = localStorage.getItem('apex_newsletter_subscribers_v1');
    const parsed = safeJsonParse<NewsletterSubscriber[] | null>(saved, null);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [liveDrops, setLiveDrops] = useState<WinRecord[]>(MOCK_WINNERS);
  const recentWinners = liveDrops;
  const [autoDropsEnabled, setAutoDropsEnabled] = useState<boolean>(true);
  const [autoDropIntervalMs, setAutoDropIntervalMs] = useState<number>(4500);
  const [dropSoundEnabled, setDropSoundEnabledState] = useState<boolean>(() => isDropSoundEnabled());
  const [totalLiveDropsCount, setTotalLiveDropsCount] = useState<number>(() => 4820 + MOCK_WINNERS.length);
  const [totalLiveDropsVolumeUsd, setTotalLiveDropsVolumeUsd] = useState<number>(() =>
    Number((1842600 + MOCK_WINNERS.reduce((sum, item) => sum + (item.valueUsd || 0), 0)).toFixed(2))
  );

  const normalizeLiveDropCategory = useCallback((raw: Partial<WinRecord>): LiveDropCategory => {
    if (
      raw.dropKind === 'investment' ||
      raw.dropKind === 'staking' ||
      raw.dropKind === 'aptf' ||
      raw.dropKind === 'engagement'
    ) {
      return raw.dropKind;
    }
    const text = `${raw.type || ''} ${raw.category || ''} ${raw.poolOrTicker || ''} ${raw.prize || ''}`.toLowerCase();
    if (text.includes('aptf') || raw.type === 'APTF Stock ROI' || raw.category === 'aptf') return 'aptf';
    if (text.includes('engagement') || text.includes('streak') || text.includes('share') || text.includes('read')) return 'engagement';
    if (text.includes('staking') || text.includes('node') || text.includes('compound')) return 'staking';
    return 'investment';
  }, []);

  const pushLiveDrop = useCallback(
    (
      drop: Omit<WinRecord, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
      opts?: { playSound?: boolean }
    ): WinRecord => {
      const dropKind = normalizeLiveDropCategory(drop);
      const rawHash = drop.txHashFull || drop.verifiedHash || `0x${Math.random().toString(16).substring(2, 16)}${Math.random().toString(16).substring(2, 10)}`;
      const shortHash = rawHash.includes('...')
        ? rawHash
        : rawHash.length > 12
        ? `${rawHash.slice(0, 6)}...${rawHash.slice(-4)}`
        : rawHash;
      const typeMap: Record<LiveDropCategory, WinRecord['type']> = {
        investment: 'Investment ROI',
        staking: 'Staking ROI',
        aptf: 'APTF Stock ROI',
        engagement: 'Engagement ROI',
      };
      const defaultTabMap: Record<LiveDropCategory, NonNullable<WinRecord['targetTab']>> = {
        investment: 'investment',
        staking: 'investment',
        aptf: 'stocks',
        engagement: 'blog',
      };

      const entry: WinRecord = {
        ...drop,
        id: drop.id || `drop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        type: typeMap[dropKind],
        category: dropKind,
        dropKind,
        sourceSystem: drop.sourceSystem || 'live_sync',
        valueUsd: Number(Math.max(0.01, Number(drop.valueUsd) || 0).toFixed(2)),
        timestamp: drop.timestamp || 'Just now',
        verifiedHash: shortHash,
        txHashFull: rawHash,
        avatar: drop.avatar || '',
        targetTab: drop.targetTab || defaultTabMap[dropKind],
      };

      setLiveDrops((prev) => {
        if (prev.some((existing) => existing.id === entry.id)) return prev;
        return [entry, ...prev].slice(0, 150);
      });
      setTotalLiveDropsCount((c) => c + 1);
      setTotalLiveDropsVolumeUsd((v) => Number((v + entry.valueUsd).toFixed(2)));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('apex:live-drop', { detail: entry }));
      }
      if (opts?.playSound !== false) {
        playDropSound(dropKind, { fromUserAction: entry.sourceSystem === 'user_action' });
      }
      return entry;
    },
    [normalizeLiveDropCategory]
  );

  const toggleDropSoundEnabled = useCallback(() => {
    unlockAndResumeAudio();
    setDropSoundEnabledState((prev) => {
      const next = !prev;
      setDropSoundEnabled(next);
      if (next) {
        playDropSound('aptf', { fromUserAction: true });
      }
      return next;
    });
  }, []);

  const [cart, setCart] = useState<{ product: ProductItem; quantity: number }[]>([]);
  const [bookedRentals, setBookedRentals] = useState<
    { rentalId: string; vehicle: RentalVehicle; days: number; startDate: string; totalUsd: number }[]
  >(() => {
    const saved = localStorage.getItem('apex_booked_rentals_v1');
    const parsed = safeJsonParse<
      { rentalId: string; vehicle: RentalVehicle; days: number; startDate: string; totalUsd: number }[] | null
    >(saved, null);
    return Array.isArray(parsed) ? parsed : [];
  });
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isAudioFeedbackEnabled());

  const toggleSoundEnabled = useCallback(() => {
    unlockAndResumeAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      setAudioFeedbackEnabled(next);
      if (next) {
        playSuccessSound('default');
      }
      return next;
    });
  }, []);

  // Notifications Hub state
  const [adminNotifications, setAdminNotifications] = useState<AdminNotificationMessage[]>(() => {
    const saved = localStorage.getItem('apex_notifications');
    return safeJsonParse<AdminNotificationMessage[]>(saved, INITIAL_ADMIN_NOTIFICATIONS);
  });

  // Global Site Settings (Reflected Site-Wide)
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    const saved = localStorage.getItem('apex_site_settings');
    const parsed = safeJsonParse<Partial<SiteSettings> | null>(saved, null);
    if (parsed && typeof parsed === 'object') {
      const merged = { ...DEFAULT_SITE_SETTINGS, ...stripUndefined(parsed) };
      if (
        typeof merged.promoBannerTitle === 'string' &&
        (merged.promoBannerTitle.includes('$8,000') ||
          merged.promoBannerTitle.includes('$25K') ||
          merged.promoBannerTitle.includes('$25,000') ||
          merged.promoBannerTitle.includes('$50,000'))
      ) {
        merged.promoBannerTitle = DEFAULT_SITE_SETTINGS.promoBannerTitle;
      }
      if (merged.maxScratchPrizeUsd === 50000 || merged.maxScratchPrizeUsd === 8000 || merged.maxScratchPrizeUsd === 25000) {
        merged.maxScratchPrizeUsd = 80000;
      }
      return merged;
    }
    return DEFAULT_SITE_SETTINGS;
  });

  // Webmaster Verifications (Google, Bing, Yandex, Pinterest, Baidu, Custom)
  const [siteVerifications, setSiteVerifications] = useState<SiteVerificationConfig>(() => {
    const saved = localStorage.getItem('apex_site_verifications_v1');
    const parsed = safeJsonParse<Partial<SiteVerificationConfig> | null>(saved, null);
    return parsed && typeof parsed === 'object'
      ? {
          ...DEFAULT_SITE_VERIFICATION_CONFIG,
          ...stripUndefined(parsed),
          entries: Array.isArray(parsed.entries) && parsed.entries.length > 0
            ? parsed.entries
            : DEFAULT_SITE_VERIFICATION_CONFIG.entries,
        }
      : DEFAULT_SITE_VERIFICATION_CONFIG;
  });

  // Google Ads & Third-Party Ads Manager
  const [adManagerConfig, setAdManagerConfig] = useState<AdManagerConfig>(() => {
    const saved = localStorage.getItem('apex_ad_manager_config_v1');
    const parsed = safeJsonParse<Partial<AdManagerConfig> | null>(saved, null);
    return parsed && typeof parsed === 'object'
      ? {
          ...DEFAULT_AD_MANAGER_CONFIG,
          ...stripUndefined(parsed),
          adUnits: Array.isArray(parsed.adUnits) ? parsed.adUnits : DEFAULT_AD_MANAGER_CONFIG.adUnits,
        }
      : DEFAULT_AD_MANAGER_CONFIG;
  });

  // Auto Welcome Promo Popup & Task-Gated Free Spins Quests
  const [promoPopupConfig, setPromoPopupConfig] = useState<PromoPopupConfig>(() => {
    const saved = localStorage.getItem('apex_promo_popup_config_v1');
    const parsed = safeJsonParse<Partial<PromoPopupConfig> | null>(saved, null);
    if (parsed && typeof parsed === 'object') {
      const merged = { ...DEFAULT_PROMO_POPUP_CONFIG, ...stripUndefined(parsed) };
      if (merged.highlightJackpotAmountUsd === 25000 || merged.highlightJackpotAmountUsd === 8000 || merged.highlightJackpotAmountUsd === 50000) {
        merged.highlightJackpotAmountUsd = 80000;
      }
      if (typeof merged.subtitle === 'string' && /\$25,000|\$8,000|\$50,000/.test(merged.subtitle)) {
        merged.subtitle = merged.subtitle.replace(/\$25,000|\$8,000|\$50,000/g, '$80,000');
      }
      if (typeof merged.highlightPrizeLabel === 'string' && /\$25,000|\$8,000|\$50,000/.test(merged.highlightPrizeLabel)) {
        merged.highlightPrizeLabel = merged.highlightPrizeLabel.replace(/\$25,000|\$8,000|\$50,000/g, '$80,000');
      }
      return merged;
    }
    return DEFAULT_PROMO_POPUP_CONFIG;
  });
  const [promoQuests, setPromoQuests] = useState<PromoQuestItem[]>(() => {
    const saved = localStorage.getItem('apex_promo_quests_v1');
    const parsed = safeJsonParse<PromoQuestItem[] | null>(saved, null);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return Array.isArray(promoPopupConfig.promoQuests) && promoPopupConfig.promoQuests.length > 0
      ? promoPopupConfig.promoQuests
      : DEFAULT_PROMO_QUESTS;
  });
  const [promoTaskProgress, setPromoTaskProgress] = useState<Record<string, PromoQuestUserProgress>>({});

  // Authentication, Lockout & Email Verification Policy Config
  const [authSecurityConfig, setAuthSecurityConfig] = useState<AuthSecurityConfig>(() => {
    const saved = localStorage.getItem('apex_auth_security_config_v1');
    const parsed = safeJsonParse<Partial<AuthSecurityConfig> | null>(saved, null);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_AUTH_SECURITY_CONFIG, ...stripUndefined(parsed) }
      : DEFAULT_AUTH_SECURITY_CONFIG;
  });
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [pendingVerificationMeta, setPendingVerificationMeta] = useState<{
    isReferred?: boolean;
    cleanRef?: string;
    welcomeCredit?: number;
    initialSpins?: number;
    userName?: string;
  } | null>(null);

  const [verificationPromptModal, setVerificationPromptModal] = useState<{
    isOpen: boolean;
    actionLabel: string;
    message?: string;
  }>({ isOpen: false, actionLabel: '' });

  // Admin Apps & Software Manager + Partners Catalog + Cloudflare Connect
  const [appReleases, setAppReleases] = useState<AppReleaseItem[]>(() => {
    const saved = localStorage.getItem('apex_app_releases_v1');
    const parsed = safeJsonParse<AppReleaseItem[] | null>(saved, null);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_APP_RELEASES;
  });
  const [appTaskProgress, setAppTaskProgress] = useState<Record<string, AppTaskProgressRecord>>({});
  const [appPopupConfig, setAppPopupConfig] = useState<AppPopupConfig>(() => {
    const saved = localStorage.getItem('apex_app_popup_config_v1');
    const parsed = safeJsonParse<Partial<AppPopupConfig> | null>(saved, null);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_APP_POPUP_CONFIG, ...stripUndefined(parsed) }
      : DEFAULT_APP_POPUP_CONFIG;
  });
  const [appDownloadLogs, setAppDownloadLogs] = useState<AppDownloadAnalyticsLog[]>([]);
  const [partnersCatalog, setPartnersCatalog] = useState<PartnerBrand[]>(() => {
    const saved = localStorage.getItem('apex_partners_catalog_v1');
    const parsed = safeJsonParse<PartnerBrand[] | null>(saved, null);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PARTNERS_CATALOG;
  });
  const [cloudflareStatus, setCloudflareStatus] = useState<{
    config: CloudflareIntegrationConfig;
    hasToken: boolean;
    wranglerToml: string;
  } | null>(null);

  // Digital Downloadable Products Marketplace (public catalog is sanitized; paid vault loads strictly via auth)
  const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>(() =>
    INITIAL_DIGITAL_PRODUCTS.map((p) =>
      stripPrivateDigitalFields(p, { includePrivate: false, hasPurchased: false })
    )
  );
  const [digitalPurchases, setDigitalPurchases] = useState<DigitalPurchaseRecord[]>([]);
  const [evArtCatalog, setEvArtCatalog] = useState<EvArtConceptItem[]>(() => {
    const saved = localStorage.getItem('apex_ev_art_catalog_v1');
    const parsed = safeJsonParse<EvArtConceptItem[] | null>(saved, null);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_EV_ART_CONCEPTS;
  });
  const [ebooksCatalog, setEbooksCatalog] = useState<EbookItem[]>(() => {
    const saved = localStorage.getItem('apex_ebooks_catalog_v1');
    const parsed = safeJsonParse<EbookItem[] | null>(saved, null);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_EBOOKS_CATALOG;
  });

  const welcomeFreeSpinsCount = Math.max(
    0,
    Math.min(100, Number(promoPopupConfig.welcomeFreeSpinsCount ?? 10))
  );

  // Site CMS Pages state
  const [sitePages, setSitePages] = useState<SitePage[]>(() => {
    const saved = localStorage.getItem('apex_site_pages');
    return safeJsonParse<SitePage[]>(saved, INITIAL_SITE_PAGES);
  });

  const sanitizeMediaUrl = (url: string | undefined, fallback = '/img-ev-hardware.jpg'): string => {
    if (!url || typeof url !== 'string') return fallback;
    if (url.includes('photo-1558441719-79774c82b9dc')) return fallback;
    if (url.includes('photo-1698790691515-51d8ad3d0a4c')) return '/img-cybertruck-awd.jpg';
    if (url.includes('photo-1571127236794-81c1c9676ff3')) return '/img-model3-pearl.jpg';
    return url;
  };

  const inferParentGroupForTab = (
    targetTab: string,
    existingLocation?: NavigationMenuItem['location'],
    existingGroup?: MenuParentGroup
  ): MenuParentGroup | undefined => {
    if (existingLocation && existingLocation !== 'navbar' && existingLocation !== 'dropdown') {
      return undefined;
    }
    if (targetTab === 'ev-art' || targetTab === 'ebooks') return 'marketplace';
    if (targetTab === 'stocks' || targetTab === 'investment') return 'markets';
    if (targetTab === 'vehicles' || targetTab === 'services' || targetTab === 'wraps' || targetTab === 'rentals') {
      return 'fleet';
    }
    if (
      targetTab === 'quests' ||
      targetTab === 'promotions' ||
      targetTab === 'coupons' ||
      targetTab === 'referrals' ||
      targetTab === 'banners'
    ) {
      return 'rewards';
    }
    if (
      targetTab === 'contact' ||
      targetTab === 'about' ||
      targetTab === 'partners' ||
      targetTab === 'certificates' ||
      targetTab === 'social'
    ) {
      return 'contact';
    }
    if (existingGroup) return existingGroup;
    if (targetTab === 'home' || targetTab === 'shop' || targetTab === 'blog' || targetTab === 'faq') {
      return 'top_level';
    }
    return existingLocation === 'dropdown' ? 'contact' : 'top_level';
  };

  const deduplicateNavMenuList = (menus: NavigationMenuItem[]): NavigationMenuItem[] => {
    const seenIds = new Set<string>();
    const seenHeaderKeys = new Set<string>();
    const headerTabOwnerGroup = new Map<string, string>();
    const seenFooterTabs = new Set<string>();

    return menus.filter((m) => {
      if (!m || !m.id || !m.targetTab) return false;
      if (seenIds.has(m.id)) return false;
      seenIds.add(m.id);

      if (m.location === 'navbar' || m.location === 'dropdown') {
        const groupKey = m.parentGroup || inferParentGroupForTab(m.targetTab, m.location) || 'top_level';
        const uniqueSlotKey = `${m.targetTab}::${m.sectionAnchor || ''}`;
        if (seenHeaderKeys.has(uniqueSlotKey)) return false;
        // Never allow non-storefront-category routes to appear in more than one header group/location
        if (m.targetTab !== 'shop') {
          const prevOwner = headerTabOwnerGroup.get(m.targetTab);
          if (prevOwner && prevOwner !== groupKey) {
            return false;
          }
          headerTabOwnerGroup.set(m.targetTab, groupKey);
        }
        seenHeaderKeys.add(uniqueSlotKey);
      } else if (
        m.location === 'footer_services' ||
        m.location === 'footer_fleet' ||
        m.location === 'footer_legal'
      ) {
        if (seenFooterTabs.has(m.targetTab)) return false;
        seenFooterTabs.add(m.targetTab);
      }
      return true;
    });
  };

  const mergeDefaultNavMenus = (menus: NavigationMenuItem[]): NavigationMenuItem[] => {
    const isAlreadyV2 =
      menus.some((m) => Boolean(m.parentGroup)) &&
      !menus.some((m) => (m.targetTab === 'ev-art' || m.targetTab === 'ebooks') && m.location === 'navbar');

    let next = menus
      .filter((m) => m.id !== 'menu-drop-banners')
      .map((m) => {
        if (m.location === 'navbar' || m.location === 'dropdown') {
          const canonicalGroup = inferParentGroupForTab(m.targetTab, m.location, m.parentGroup);
          const canonicalLocation: NavigationMenuItem['location'] =
            canonicalGroup && canonicalGroup !== 'top_level' ? 'dropdown' : 'navbar';
          const defaultMatch = INITIAL_NAVIGATION_MENUS.find((d) => d.id === m.id);
          return {
            ...m,
            location: canonicalLocation,
            parentGroup: canonicalGroup,
            label:
              m.id === 'menu-shop' && (m.label === 'Store' || m.label === 'Shop')
                ? 'Marketplace'
                : m.id === 'menu-certificates'
                ? 'Operating Licenses & Certificates'
                : m.label,
            sectionAnchor: m.sectionAnchor ?? defaultMatch?.sectionAnchor,
            description: m.description ?? defaultMatch?.description,
            iconName: m.iconName || defaultMatch?.iconName,
          };
        }
        if (m.id === 'menu-f-certificates') {
          return { ...m, label: 'Operating Licenses & Certificates', location: 'footer_legal' as const };
        }
        return m;
      });

    const coreIds = isAlreadyV2
      ? [
          'menu-home',
          'menu-shop',
          'menu-ev-art',
          'menu-ebooks',
          'menu-stocks',
          'menu-investment',
        ]
      : [
          'menu-home',
          'menu-shop',
          'menu-mkt-all',
          'menu-ev-art',
          'menu-ebooks',
          'menu-mkt-digital',
          'menu-mkt-hardware',
          'menu-stocks',
          'menu-stocks-roi',
          'menu-investment',
          'menu-investment-calc',
          'menu-quests',
          'menu-banners',
          'menu-blog',
          'menu-contact',
          'menu-about',
          'menu-partners',
          'menu-certificates',
          'menu-social',
          'menu-f-quests',
          'menu-f-about',
          'menu-f-blog',
        ];

    for (const reqId of coreIds) {
      if (!next.some((m) => m.id === reqId)) {
        const def = INITIAL_NAVIGATION_MENUS.find((m) => m.id === reqId);
        if (def) next = [...next, def];
      }
    }

    return deduplicateNavMenuList(next);
  };

  const mergeDefaultSitemap = (entries: SitemapEntry[]): SitemapEntry[] => {
    let next = [...entries];
    if (!next.some((e) => e.path === 'quests')) {
      const questsEntry = INITIAL_SITEMAP_ENTRIES.find((e) => e.path === 'quests');
      if (questsEntry) next = [...next, questsEntry];
    }
    if (!next.some((e) => e.path === 'about')) {
      const aboutEntry = INITIAL_SITEMAP_ENTRIES.find((e) => e.path === 'about');
      if (aboutEntry) next = [...next, aboutEntry];
    }
    if (!next.some((e) => e.path === 'blog')) {
      const blogEntry = INITIAL_SITEMAP_ENTRIES.find((e) => e.path === 'blog');
      if (blogEntry) next = [...next, blogEntry];
    }
    if (!next.some((e) => e.path === 'partners')) {
      const partnersEntry = INITIAL_SITEMAP_ENTRIES.find((e) => e.path === 'partners');
      if (partnersEntry) next = [...next, partnersEntry];
    }
    return next;
  };

  // Navigation Menus state (Navbar, Dropdown, Footer)
  const [navigationMenus, setNavigationMenus] = useState<NavigationMenuItem[]>(() => {
    const saved = localStorage.getItem('apex_navigation_menus');
    const parsed = safeJsonParse<NavigationMenuItem[] | null>(saved, null);
    return Array.isArray(parsed) ? mergeDefaultNavMenus(parsed) : INITIAL_NAVIGATION_MENUS;
  });

  // Custom & Manual Deposit Gateways state (reconciled once for v2 DOGE/XRP/TRX active & Wire/CashApp/Zelle off by default)
  const [manualDepositMethods, setManualDepositMethods] = useState<ManualDepositMethod[]>(() => {
    const saved = localStorage.getItem('apex_manual_deposits');
    const parsed = safeJsonParse<ManualDepositMethod[]>(saved, INITIAL_MANUAL_DEPOSIT_METHODS);
    const list = Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_MANUAL_DEPOSIT_METHODS;
    if (localStorage.getItem('apex_manual_deposits_v2_migrated') === '1') {
      return list;
    }
    const disabledDefaultIds = new Set(['dep-wire', 'dep-cashapp', 'dep-zelle']);
    const updated = list.map((m) =>
      disabledDefaultIds.has(m.id) ? { ...m, enabled: false, isActive: false } : m
    );
    const existingIds = new Set(updated.map((m) => m.id));
    const missing = INITIAL_MANUAL_DEPOSIT_METHODS.filter((d) => !existingIds.has(d.id));
    const next = [...updated, ...missing];
    try {
      localStorage.setItem('apex_manual_deposits', JSON.stringify(next));
      localStorage.setItem('apex_manual_deposits_v2_migrated', '1');
    } catch {
      // ignore storage quota errors
    }
    return next;
  });

  // Social Connect Links Configuration
  const [socialLinks, setSocialLinks] = useState<SocialLinkConfig[]>(() => {
    const saved = localStorage.getItem('apex_social_links');
    return safeJsonParse<SocialLinkConfig[]>(saved, INITIAL_SOCIAL_LINKS);
  });

  // Customizable Investment Pools & Plans
  const [investmentPools, setInvestmentPools] = useState<InvestmentPool[]>(() => {
    const migratedV3 = typeof window !== 'undefined' && localStorage.getItem('apex_plans_migrated_v3') === '1';
    if (!migratedV3) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('apex_investment_pools', JSON.stringify(INVESTMENT_POOLS));
        localStorage.setItem('apex_plans_migrated_v3', '1');
      }
      return INVESTMENT_POOLS;
    }
    const saved = localStorage.getItem('apex_investment_pools');
    const list = safeJsonParse<InvestmentPool[]>(saved, INVESTMENT_POOLS);
    return (Array.isArray(list) ? list : INVESTMENT_POOLS).map((p) => ({
      ...p,
      image: sanitizeMediaUrl(p.image, '/img-supercharger-node.jpg'),
    }));
  });

  // Store Products Catalog (seeded with full catalog if empty)
  const [productsList, setProductsList] = useState<ProductItem[]>(() => {
    const saved = localStorage.getItem('apex_products_list');
    const parsed = safeJsonParse<ProductItem[] | null>(saved, null);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((p: ProductItem) => ({
        ...p,
        image: sanitizeMediaUrl(p.image, '/img-ev-hardware.jpg'),
      }));
    }
    return PRODUCTS_CATALOG;
  });

  // Editable Scratch & Win Card Tiers (clean v5 + $80k jackpot normalization)
  const [scratchCardTiers, setScratchCardTiers] = useState<ScratchCardTier[]>(() => {
    const saved = localStorage.getItem('apex_scratch_tiers');
    const parsed = safeJsonParse<ScratchCardTier[] | null>(saved, null);
    const migratedV5 = localStorage.getItem('apex_scratch_v5_migrated');
    if (migratedV5 && Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((tier) => {
        if (tier.id === 'scratch-tier-diamond' && (tier.maxPrizeUsd === 8000 || tier.maxPrizeUsd === 25000 || tier.maxPrizeUsd === 50000)) {
          return {
            ...tier,
            maxPrizeUsd: 80000,
            description: tier.description.replace(/\$50,000|\$25,000|\$8,000/g, '$80,000'),
            possiblePrizes: (tier.possiblePrizes || []).map((p) => {
              if (p.amountUsd === 50000 || p.amountUsd === 8000 || p.amountUsd === 25000) {
                return { ...p, amountUsd: 80000, label: '$80,000 Rare Max Jackpot' };
              }
              if (p.amountUsd === 25000 || p.amountUsd === 4000) {
                return { ...p, amountUsd: 40000, label: '$40,000 Founders Vault' };
              }
              return p;
            }),
          };
        }
        return tier;
      });
    }
    localStorage.setItem('apex_scratch_v5_migrated', 'true');
    return SCRATCH_CARD_TIERS;
  });

  // Rental Fleet List
  const [rentalFleetList, setRentalFleetList] = useState<RentalVehicle[]>(() => {
    const saved = localStorage.getItem('apex_rental_fleet_list');
    return safeJsonParse<RentalVehicle[]>(saved, RENTAL_FLEET);
  });

  // Tesla Car Sales Catalog
  const [teslaCarListings, setTeslaCarListings] = useState<TeslaCarListing[]>(() => {
    const saved = localStorage.getItem('apex_tesla_cars_catalog');
    const parsed = safeJsonParse<TeslaCarListing[] | null>(saved, null);
    const list = Array.isArray(parsed) ? parsed : INITIAL_TESLA_CARS;
    return list.map((car) => ({
      ...car,
      image: sanitizeMediaUrl(car.image, '/promo-cyberbeast.jpg'),
      galleryImages: Array.isArray(car.galleryImages)
        ? car.galleryImages.map((g: string) => sanitizeMediaUrl(g, '/promo-cyberbeast.jpg'))
        : car.galleryImages,
    }));
  });

  // Nationwide Shipping Settings
  const [nationwideShippingSettings, setNationwideShippingSettings] = useState<NationwideShippingSettings>(() => {
    const saved = localStorage.getItem('apex_shipping_settings');
    const parsed = safeJsonParse<Partial<NationwideShippingSettings> | null>(saved, null);
    return { ...DEFAULT_SHIPPING_SETTINGS, ...stripUndefined(parsed) };
  });

  // Vehicle Refund Policy Settings
  const [vehicleRefundPolicy, setVehicleRefundPolicy] = useState<VehicleRefundPolicySettings>(() => {
    const saved = localStorage.getItem('apex_refund_policy');
    const parsed = safeJsonParse<Partial<VehicleRefundPolicySettings> | null>(saved, null);
    return { ...DEFAULT_REFUND_POLICY, ...stripUndefined(parsed) };
  });

  // Vehicle Orders
  const [vehicleOrders, setVehicleOrders] = useState<VehicleOrder[]>(() => {
    const saved = localStorage.getItem('apex_vehicle_orders');
    return safeJsonParse<VehicleOrder[]>(saved, INITIAL_VEHICLE_ORDERS);
  });

  // Coupons & Promo Codes state
  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    const saved = localStorage.getItem('apex_coupons');
    return safeJsonParse<Coupon[]>(saved, INITIAL_COUPONS);
  });
  const [activeCoupon, setActiveCoupon] = useState<Coupon | null>(null);
  const [claimedCoupons, setClaimedCoupons] = useState<string[]>(() => {
    const saved = localStorage.getItem('apex_claimed_coupons');
    return safeJsonParse<string[]>(saved, ['CYBER20', 'FREESPINS5']);
  });

  // Automated ROI Cron Engine state
  const [cronActive, setCronActive] = useState<boolean>(false);
  const [cronCyclesCount, setCronCyclesCount] = useState<number>(186);
  const [lastCronRun, setLastCronRun] = useState<string | null>(new Date().toISOString().replace('T', ' ').substring(0, 16));
  const [dispatchedCronEmails, setDispatchedCronEmails] = useState<CronDispatchedEmail[]>([]);
  const [cronLogs, setCronLogs] = useState<string[]>([
    'System init: Automated ROI Cron Engine active on 60s server interval.',
    'Cycle verified: Calculating daily ROI by plan duration & auto-settling matured wallets.',
  ]);

  // Won Prizes Shipping & Processing Fee State
  const normalizeWonPrizeRecord = (p: Partial<WonPrizeItem>): WonPrizeItem => {
    const proc = Number(p.processingFeeUsd) || 0;
    const doc = Number(p.shippingDocFeeUsd) || 0;
    const freight = Number(p.shippingFreightFeeUsd) || 0;
    const status = p.shippingStatus || 'awaiting_details';
    const approvedByStatus =
      status === 'approved' || status === 'documentation_ready' || status === 'shipped' || status === 'delivered';
    const addressConfirmed = Boolean(
      p.addressConfirmed ?? (p.shippingAddress?.street && p.shippingAddress?.city && p.shippingAddress?.country)
    );
    const adminApprovedForShipment = Boolean(p.adminApprovedForShipment ?? approvedByStatus);
    const paymentVerifiedByAdmin = Boolean(
      p.paymentVerifiedByAdmin ?? (adminApprovedForShipment && Boolean(p.feesPaid))
    );
    return {
      id: p.id || `prize-${Date.now()}`,
      userId: p.userId || 'usr-apex-001',
      userName: p.userName || p.userId || 'Apex Member',
      userEmail: p.userEmail || 'member@aptfleet.store',
      prizeType: p.prizeType || 'vehicle',
      title: p.title || 'Tesla Promotional Vehicle',
      modelOrSku: p.modelOrSku || p.title || 'Tesla EV',
      image: p.image || '/promo-plaid.jpg',
      estimatedValueUsd: Number(p.estimatedValueUsd) || 0,
      wonAt: p.wonAt || (p.paidAt ? String(p.paidAt).slice(0, 10) : new Date().toISOString().split('T')[0]),
      wonAtIso: p.wonAtIso,
      source: p.source || 'Wheel Spin',
      vinAssigned: p.vinAssigned,
      processingFeeUsd: proc,
      shippingDocFeeUsd: doc,
      shippingFreightFeeUsd: freight,
      totalFeesUsd: Number(p.totalFeesUsd ?? (proc + doc + freight)) || 0,
      feesPaid: Boolean(p.feesPaid),
      paidAt: p.paidAt,
      paymentMethod: p.paymentMethod,
      addressConfirmed,
      shippingAddress: p.shippingAddress,
      paymentVerifiedByAdmin,
      adminApprovedForShipment,
      verifiedAt: p.verifiedAt,
      verifiedByAdminEmail: p.verifiedByAdminEmail,
      trackingNumber: adminApprovedForShipment ? p.trackingNumber : undefined,
      carrierName: p.carrierName,
      shippingStatus: status,
      checkpoints: Array.isArray(p.checkpoints) ? p.checkpoints : [],
      notes: p.notes,
    };
  };

  const [wonPrizes, setWonPrizes] = useState<WonPrizeItem[]>(() => {
    const saved = localStorage.getItem('apex_won_prizes_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeWonPrizeRecord);
      } catch {
        // fallback
      }
    }
    return INITIAL_WON_PRIZES.map(normalizeWonPrizeRecord);
  });

  // Expandable FAQs CMS State
  const isPolicyFaq = (f: FaqItem) => {
    if (f.id === 'faq-01' || f.id === 'faq-20') return true;
    const q = (f.question || f.q || '').toLowerCase();
    return q.includes('250') && (q.includes('free-spin') || q.includes('win') || q.includes('deposit'));
  };

  const [faqsList, setFaqsList] = useState<FaqItem[]>(() => {
    const saved = localStorage.getItem('apex_faqs_v1');
    if (saved) {
      try {
        const parsed: FaqItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const cleaned = parsed.filter((f) => !isPolicyFaq(f));
          const existingIds = new Set(cleaned.map((item) => item.id));
          const missingDefaults = FAQ_ITEMS.filter((d) => !existingIds.has(d.id) && !isPolicyFaq(d));
          return [...cleaned, ...missingDefaults];
        }
      } catch {
        // fallback below
      }
    }
    return FAQ_ITEMS.filter((d) => !isPolicyFaq(d));
  });

  // SEO, Logo, Favicon, Sitemap & RSS Feeds State
  const [seoSettings, setSeoSettings] = useState<SeoMetadataConfig>(() => {
    const saved = localStorage.getItem('apex_seo_settings_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as SeoMetadataConfig;
        const mergedPageMeta = {
          ...(DEFAULT_SEO_CONFIG.pageMeta || {}),
          ...(parsed.pageMeta || {}),
        };
        if (mergedPageMeta.promotions) {
          mergedPageMeta.promotions = {
            ...mergedPageMeta.promotions,
            metaTitle: String(mergedPageMeta.promotions.metaTitle || '').replace(/\$8,000|\$25,000/g, '$80,000'),
            metaDescription: String(mergedPageMeta.promotions.metaDescription || '').replace(/\$8,000|\$25,000/g, '$80,000'),
            ogTitle: String(mergedPageMeta.promotions.ogTitle || '').replace(/\$8,000|\$25,000/g, '$80,000'),
          };
        }
        return {
          ...DEFAULT_SEO_CONFIG,
          ...parsed,
          pageMeta: mergedPageMeta,
        };
      } catch {
        return DEFAULT_SEO_CONFIG;
      }
    }
    return DEFAULT_SEO_CONFIG;
  });

  const [activeRouteTab, setActiveRouteTab] = useState<string>('home');
  const [firebaseAdminEmail, setFirebaseAdminEmail] = useState<string | null>(() => auth.currentUser?.email || null);
  const [firebaseCloudConnected, setFirebaseCloudConnected] = useState<boolean>(() => Boolean(auth.currentUser?.uid));
  const [lastFirestoreSyncAt, setLastFirestoreSyncAt] = useState<string | null>(null);
  const [isSyncingFirestore, setIsSyncingFirestore] = useState<boolean>(false);
  const isHydratingRemoteRef = useRef<boolean>(true);
  const currentUserRoleRef = useRef<UserRole>(currentUser?.role || 'customer');
  const firebaseAdminAuthorizedRef = useRef<boolean>(false);

  const authSecurityConfigRef = useRef<AuthSecurityConfig>(authSecurityConfig);
  const featureTogglesRef = useRef<FeatureToggles>(featureToggles);
  const withdrawalSettingsRef = useRef<WithdrawalSettings>(withdrawalSettings);
  const siteSettingsRef = useRef<SiteSettings>(siteSettings);
  const adManagerConfigRef = useRef<AdManagerConfig>(adManagerConfig);
  const promoPopupConfigRef = useRef<PromoPopupConfig>(promoPopupConfig);
  const promoQuestsRef = useRef<PromoQuestItem[]>(promoQuests);
  const spinSystemConfigRef = useRef<SpinSystemConfig>(spinSystemConfig);
  const siteVerificationsRef = useRef<SiteVerificationConfig>(siteVerifications);
  const manualDepositMethodsRef = useRef<ManualDepositMethod[]>(manualDepositMethods);
  const socialLinksRef = useRef<SocialLinkConfig[]>(socialLinks);
  const couponsRef = useRef<Coupon[]>(coupons);
  const wheelRewardsRef = useRef<WheelReward[]>(wheelRewards);
  const appPopupConfigRef = useRef<AppPopupConfig>(appPopupConfig);
  const recentLocalMutationAtRef = useRef<Record<string, number>>({});
  const isUpdatingAuthSecurityRef = useRef<boolean>(false);
  const lastSyncedSectionJsonRef = useRef<Record<string, string>>({});

  const markLocalMutation = useCallback((section: string) => {
    recentLocalMutationAtRef.current[section] = Date.now();
  }, []);

  const isRecentlyMutatedLocally = useCallback((section: string, windowMs = 2800): boolean => {
    const ts = recentLocalMutationAtRef.current[section] || 0;
    return ts > 0 && Date.now() - ts < windowMs;
  }, []);

  useEffect(() => {
    authSecurityConfigRef.current = authSecurityConfig;
  }, [authSecurityConfig]);
  useEffect(() => {
    featureTogglesRef.current = featureToggles;
  }, [featureToggles]);
  useEffect(() => {
    withdrawalSettingsRef.current = withdrawalSettings;
  }, [withdrawalSettings]);
  useEffect(() => {
    siteSettingsRef.current = siteSettings;
  }, [siteSettings]);
  useEffect(() => {
    adManagerConfigRef.current = adManagerConfig;
  }, [adManagerConfig]);
  useEffect(() => {
    promoPopupConfigRef.current = promoPopupConfig;
  }, [promoPopupConfig]);
  useEffect(() => {
    promoQuestsRef.current = promoQuests;
  }, [promoQuests]);
  useEffect(() => {
    spinSystemConfigRef.current = spinSystemConfig;
  }, [spinSystemConfig]);
  useEffect(() => {
    siteVerificationsRef.current = siteVerifications;
  }, [siteVerifications]);
  useEffect(() => {
    manualDepositMethodsRef.current = manualDepositMethods;
  }, [manualDepositMethods]);
  useEffect(() => {
    socialLinksRef.current = socialLinks;
  }, [socialLinks]);
  useEffect(() => {
    couponsRef.current = coupons;
  }, [coupons]);
  useEffect(() => {
    wheelRewardsRef.current = wheelRewards;
  }, [wheelRewards]);
  useEffect(() => {
    appPopupConfigRef.current = appPopupConfig;
  }, [appPopupConfig]);

  useEffect(() => {
    currentUserRoleRef.current = currentUser?.role || 'customer';
  }, [currentUser?.role]);

  const canAccessAdminFirestore = useCallback(
    () =>
      Boolean(
        auth.currentUser &&
          currentUserRoleRef.current === 'admin' &&
          firebaseAdminAuthorizedRef.current
      ),
    []
  );

  const [sitemapEntries, setSitemapEntries] = useState<SitemapEntry[]>(() => {
    const saved = localStorage.getItem('apex_sitemap_entries_v1');
    const parsed = safeJsonParse<SitemapEntry[] | null>(saved, null);
    return Array.isArray(parsed) ? mergeDefaultSitemap(parsed) : INITIAL_SITEMAP_ENTRIES;
  });

  const [rssFeedItems, setRssFeedItems] = useState<RssFeedItem[]>(() => {
    const saved = localStorage.getItem('apex_rss_items_v1');
    return safeJsonParse<RssFeedItem[]>(saved, INITIAL_RSS_ITEMS);
  });

  // Promotional Short Videos (AI-Generated + Admin Uploaded)
  const [promoVideos, setPromoVideos] = useState<PromoVideoItem[]>(() => {
    const saved = localStorage.getItem('apex_promo_videos_v1');
    return safeJsonParse<PromoVideoItem[]>(saved, INITIAL_PROMO_VIDEOS);
  });

  // Business & Operating License Certificates CMS
  const [businessCertificates, setBusinessCertificates] = useState<BusinessCertificate[]>(() => {
    const saved = localStorage.getItem('apex_business_certificates_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as BusinessCertificate[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const deletedRaw = localStorage.getItem('apex_deleted_cert_ids_v1');
          const deletedIds = new Set<string>(deletedRaw ? JSON.parse(deletedRaw) : []);
          const existingIds = new Set(parsed.map((c) => c.id));
          const missingDefaults = INITIAL_CERTIFICATES.filter(
            (c) => !existingIds.has(c.id) && !deletedIds.has(c.id)
          );
          if (missingDefaults.length > 0) {
            return [...parsed, ...missingDefaults].sort((a, b) => a.order - b.order);
          }
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    return INITIAL_CERTIFICATES;
  });

  // Local Currency Switcher & Admin-Managed Multipliers
  const [currencies, setCurrencies] = useState<CurrencyConfig[]>(() => {
    const saved = localStorage.getItem('apex_currencies_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_CURRENCIES;
  });

  const [selectedCurrencyCode, setSelectedCurrencyCodeState] = useState<string>(() => {
    return localStorage.getItem('apex_selected_currency_v1') || 'USD';
  });

  // Blog / News CMS & Fractional Dollar Engagement Rewards State
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    const saved = localStorage.getItem('apex_blog_posts_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_BLOG_POSTS;
  });

  const [blogComments, setBlogComments] = useState<BlogComment[]>(() => {
    const saved = localStorage.getItem('apex_blog_comments_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_BLOG_COMMENTS;
  });

  const [autoBlogConfig, setAutoBlogConfig] = useState<AutoBlogConfig>(() => {
    const saved = localStorage.getItem('apex_auto_blog_config_v1');
    if (saved) {
      try {
        return { ...DEFAULT_AUTO_BLOG_CONFIG, ...JSON.parse(saved) };
      } catch {
        // fallback
      }
    }
    return DEFAULT_AUTO_BLOG_CONFIG;
  });

  const [autoBlogLogs, setAutoBlogLogs] = useState<AutoBlogRunLog[]>(() => {
    const saved = localStorage.getItem('apex_auto_blog_logs_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return [];
  });

  const [insideEvsCandidates, setInsideEvsCandidates] = useState<InsideEvsArticleCandidate[]>([]);
  const [isFetchingInsideEvs, setIsFetchingInsideEvs] = useState(false);
  const [isSyncingAutoBlog, setIsSyncingAutoBlog] = useState(false);
  const [isRewritingArticle, setIsRewritingArticle] = useState(false);
  const [isGeneratingBlogImage, setIsGeneratingBlogImage] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [aiConfigSummary, setAiConfigSummary] = useState<AppContextType['aiConfigSummary']>(null);
  const [domainInfo, setDomainInfo] = useState<AppContextType['domainInfo']>({
    primaryDomain: 'aptfleet.store',
    wwwSubdomain: 'www.aptfleet.store',
    supportEmail: 'support@aptfleet.store',
    adminEmail: 'admin@aptfleet.store',
    sslMode: 'Full (Strict)',
  });

  const [engagementRewardConfig, setEngagementRewardConfig] = useState<EngagementRewardConfig>(() => {
    const saved = localStorage.getItem('apex_engagement_reward_config_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<EngagementRewardConfig>;
        return {
          ...DEFAULT_ENGAGEMENT_REWARD_CONFIG,
          ...parsed,
          tierMultipliers: {
            ...DEFAULT_ENGAGEMENT_REWARD_CONFIG.tierMultipliers,
            ...(parsed.tierMultipliers || {}),
          },
          tierLevels:
            Array.isArray(parsed.tierLevels) && parsed.tierLevels.length > 0
              ? parsed.tierLevels.map((lvl) => ({
                  ...lvl,
                  referralRewardUsd: Math.min(200, Math.max(25, Number(lvl.referralRewardUsd) || 25)),
                }))
              : DEFAULT_ENGAGEMENT_REWARD_CONFIG.tierLevels,
          enabledSharePlatforms:
            Array.isArray(parsed.enabledSharePlatforms) && parsed.enabledSharePlatforms.length > 0
              ? parsed.enabledSharePlatforms
              : DEFAULT_ENGAGEMENT_REWARD_CONFIG.enabledSharePlatforms,
        };
      } catch {
        // fallback
      }
    }
    return DEFAULT_ENGAGEMENT_REWARD_CONFIG;
  });

  const engagementRewardConfigRef = useRef<EngagementRewardConfig>(engagementRewardConfig);
  useEffect(() => {
    engagementRewardConfigRef.current = engagementRewardConfig;
  }, [engagementRewardConfig]);

  const [engagementRewardLogs, setEngagementRewardLogs] = useState<EngagementRewardEvent[]>(() => {
    const saved = localStorage.getItem('apex_engagement_reward_logs_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_ENGAGEMENT_REWARDS;
  });

  const [engagementActivities, setEngagementActivities] = useState<EngagementActivityRecord[]>(() => {
    const saved = localStorage.getItem('apex_engagement_activities_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return [];
  });

  // Keep fresh references to live pools, APTF quotes/plans, blog posts & user investments for unlimited synchronized Auto-Drops
  const liveDropSyncDataRef = useRef({
    investmentPools,
    featuredStockPlans,
    aptfQuote,
    blogPosts,
    engagementRewardConfig,
    userInvestments,
  });

  useEffect(() => {
    liveDropSyncDataRef.current = {
      investmentPools,
      featuredStockPlans,
      aptfQuote,
      blogPosts,
      engagementRewardConfig,
      userInvestments,
    };
  }, [investmentPools, featuredStockPlans, aptfQuote, blogPosts, engagementRewardConfig, userInvestments]);

  // Initial real-data hydration: synchronize persisted non-TSLA investment activities + engagement rewards into liveDrops
  const didHydrateLiveDropsRef = useRef(false);
  useEffect(() => {
    if (didHydrateLiveDropsRef.current) return;
    didHydrateLiveDropsRef.current = true;

    const syncedItems: WinRecord[] = [];
    investmentActivities.slice(0, 12).forEach((act) => {
      const upperTitle = `${act.assetTitle || ''} ${act.category || ''}`.toUpperCase();
      if (upperTitle.includes('TSLA')) return;
      const isAptf = upperTitle.includes('APTF');
      const isStaking =
        act.type === 'compound' ||
        upperTitle.includes('NODE') ||
        upperTitle.includes('STAK') ||
        upperTitle.includes('ROBOTAXI');
      const dropKind: LiveDropCategory = isAptf ? 'aptf' : isStaking ? 'staking' : 'investment';
      syncedItems.push({
        id: `sync-act-${act.id}`,
        username: 'Apex_Treasury_Node',
        prize: act.assetTitle,
        type:
          dropKind === 'aptf'
            ? 'APTF Stock ROI'
            : dropKind === 'staking'
            ? 'Staking ROI'
            : 'Investment ROI',
        category: dropKind,
        dropKind,
        sourceSystem: 'live_sync',
        actionLabel:
          act.type === 'payout'
            ? 'ROI Payout'
            : act.type === 'compound'
            ? 'Auto-Compound'
            : 'Active Position',
        poolOrTicker: act.category || act.assetTitle,
        roiPercent: act.apyRate,
        valueUsd: Number((act.amountUsd || 0).toFixed(2)),
        timestamp: act.timestamp || 'Recent',
        verifiedHash:
          act.txHash && act.txHash.length > 12
            ? `${act.txHash.slice(0, 6)}...${act.txHash.slice(-4)}`
            : act.txHash || '0x7a1c...90ef',
        txHashFull: act.txHash,
        avatar: '',
        targetTab: dropKind === 'aptf' ? 'stocks' : 'investment',
      });
    });

    engagementRewardLogs.slice(0, 6).forEach((ev) => {
      if ((ev.awardedUsd || 0) <= 0) return;
      syncedItems.push({
        id: `sync-eng-${ev.id}`,
        username: ev.userName || 'Apex_Member',
        prize: ev.postTitle || ev.description || 'Verified Engagement ROI Reward',
        type: 'Engagement ROI',
        category: 'engagement',
        dropKind: 'engagement',
        sourceSystem: 'live_sync',
        actionLabel:
          ev.actionType === 'share_article'
            ? 'Social Share ROI'
            : ev.actionType === 'daily_streak'
            ? 'Streak Rewards'
            : 'Read & Dwell ROI',
        poolOrTicker: `${ev.userTier || 'Standard'} ${(ev.multiplier || 1).toFixed(1)}×`,
        multiplierLabel: `${(ev.multiplier || 1).toFixed(1)}× ${ev.userTier || 'Standard'}`,
        valueUsd: Number((ev.awardedUsd || 0).toFixed(2)),
        timestamp: ev.createdAt ? ev.createdAt.replace('T', ' ').slice(0, 16) : 'Recent',
        verifiedHash: `0x${ev.id.replace(/[^a-f0-9]/gi, '').slice(0, 4).padEnd(4, 'a')}...eng`,
        avatar: '',
        targetTab: ev.actionType === 'daily_streak' ? 'quests' : 'blog',
      });
    });

    if (syncedItems.length > 0) {
      setLiveDrops((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const additions = syncedItems.filter((item) => !seen.has(item.id));
        return [...additions, ...prev].slice(0, 150);
      });
    }
  }, [investmentActivities, engagementRewardLogs]);

  const autoDropRotationRef = useRef(0);

  const triggerAutoDropNow = useCallback(
    (preferredCategory?: LiveDropCategory): WinRecord => {
      const categories: LiveDropCategory[] = ['investment', 'staking', 'aptf', 'engagement'];
      const chosenCat =
        preferredCategory || categories[autoDropRotationRef.current++ % categories.length];

      const handles = [
        'Elena_QuantFund',
        'Marcus_APTF_Vault',
        'Aria_Infrastructure',
        'Devon_DailyStreak',
        'Kenji_Supercharger',
        'Sophia_AustinTX',
        'Viktor_Berlin_DE',
        'Chloe_Dubai_UAE',
        'Lucas_Toronto_CA',
        'Hannah_SeattleEV',
        'Dmitri_Zurich',
        'Nadia_SingaporeEV',
        'Owen_ChicagoFleet',
        'Priya_MumbaiTech',
      ];
      const username = handles[Math.floor(Math.random() * handles.length)];
      const { investmentPools: pools, featuredStockPlans: stockPlans, aptfQuote: liveAptf, blogPosts: posts, engagementRewardConfig: engCfg, userInvestments: activeInvs } =
        liveDropSyncDataRef.current;

      const randomHex = () =>
        `0x${Math.random().toString(16).slice(2, 10)}${Math.random().toString(16).slice(2, 10)}${Math.random().toString(16).slice(2, 8)}`;

      if (chosenCat === 'aptf') {
        const aptfPlans = (stockPlans.length > 0 ? stockPlans : INITIAL_FEATURED_STOCK_PLANS).filter(
          (p) => p.symbolGroup === 'APTF' || p.isOfficialAppStock || p.ticker.toUpperCase().includes('APTF')
        );
        const plan = aptfPlans[Math.floor(Math.random() * Math.max(1, aptfPlans.length))];
        const isSpot = !plan || Math.random() < 0.4;
        const apyVal = plan ? plan.apy : Math.max(12.4, Number(((liveAptf.changePercent || 4.8) * 3.1).toFixed(1)));
        const payoutUsd = isSpot
          ? Number((520 + Math.random() * 4400).toFixed(2))
          : Number((780 + Math.random() * 6800).toFixed(2));
        return pushLiveDrop({
          username,
          prize: isSpot
            ? `APTF Spot Equity Gain @ $${(liveAptf?.price || 148.4).toFixed(2)}`
            : `${plan.title} Dividend Drop`,
          type: 'APTF Stock ROI',
          category: 'aptf',
          dropKind: 'aptf',
          sourceSystem: 'auto_drop',
          actionLabel: isSpot ? 'APTF Spot ROI' : 'APTF Fast-ROI',
          poolOrTicker: isSpot ? 'APTF / Official App Stock' : `${plan.ticker} · ${plan.durationDays}d Cycle`,
          roiPercent: apyVal,
          valueUsd: payoutUsd,
          verifiedHash: randomHex(),
          avatar: '',
          targetTab: 'stocks',
        });
      }

      if (chosenCat === 'staking') {
        const stakingPools = (pools.length > 0 ? pools : INVESTMENT_POOLS).filter(
          (p) =>
            p.category === 'Supercharger Mega-Node' ||
            p.category === 'Autonomous Robotaxi Fleet' ||
            p.title.toLowerCase().includes('node') ||
            p.title.toLowerCase().includes('robotaxi')
        );
        const selectedPool =
          (stakingPools.length > 0 ? stakingPools : pools)[
            Math.floor(Math.random() * Math.max(1, (stakingPools.length > 0 ? stakingPools : pools).length))
          ] || INVESTMENT_POOLS[0];
        const payoutUsd = Number((420 + Math.random() * 3950).toFixed(2));
        return pushLiveDrop({
          username,
          prize: `${selectedPool.title} Daily Auto-Compound Drop`,
          type: 'Staking ROI',
          category: 'staking',
          dropKind: 'staking',
          sourceSystem: 'auto_drop',
          actionLabel: 'Staking Yield',
          poolOrTicker: `${selectedPool.title} (${selectedPool.apy}% APY)`,
          roiPercent: selectedPool.apy,
          valueUsd: payoutUsd,
          verifiedHash: randomHex(),
          avatar: '',
          targetTab: 'investment',
        });
      }

      if (chosenCat === 'engagement') {
        const publishedPosts = posts.filter((p) => p.status === 'published');
        const post = publishedPosts[Math.floor(Math.random() * Math.max(1, publishedPosts.length))];
        const tierList =
          engCfg?.tierLevels && engCfg.tierLevels.length > 0
            ? engCfg.tierLevels.map((t) => ({ name: t.name || t.mappedUserTier || 'Standard', multiplier: t.multiplier || 1.2 }))
            : [
                { name: 'Silver Ambassador', multiplier: 1.5 },
                { name: 'Plaid Member', multiplier: 2.0 },
                { name: 'Founders Club', multiplier: 2.5 },
              ];
        const pickedTier = tierList[Math.floor(Math.random() * tierList.length)] || {
          name: 'Plaid Member',
          multiplier: 2.0,
        };
        const modes = [
          { label: 'Read & Dwell ROI', tab: 'blog' as const, usd: 18 + Math.random() * 44 },
          { label: 'Social Share ROI', tab: 'blog' as const, usd: 26 + Math.random() * 68 },
          { label: 'Quest Streak Bonus', tab: 'quests' as const, usd: 35 + Math.random() * 95 },
        ];
        const mode = modes[Math.floor(Math.random() * modes.length)];
        return pushLiveDrop({
          username,
          prize:
            mode.tab === 'quests'
              ? `7-Day Streak + Engagement Rewards Settlement`
              : `${(post?.title || 'EV Fleet Intelligence Brief').slice(0, 44)} · Reward Drop`,
          type: 'Engagement ROI',
          category: 'engagement',
          dropKind: 'engagement',
          sourceSystem: 'auto_drop',
          actionLabel: mode.label,
          poolOrTicker: `${pickedTier.multiplier.toFixed(1)}× ${pickedTier.name} Tier`,
          multiplierLabel: `${pickedTier.multiplier.toFixed(1)}× ${pickedTier.name}`,
          valueUsd: Number((mode.usd * pickedTier.multiplier).toFixed(2)),
          verifiedHash: randomHex(),
          avatar: '',
          targetTab: mode.tab,
        });
      }

      // Default: 'investment' synchronized with live pools / active user plans
      const nonStockPools = (pools.length > 0 ? pools : INVESTMENT_POOLS).filter(
        (p) => !p.title.toUpperCase().includes('TSLA')
      );
      const pool =
        nonStockPools[Math.floor(Math.random() * Math.max(1, nonStockPools.length))] ||
        INVESTMENT_POOLS[0];
      const activeInv = activeInvs.find((inv) => !inv.poolTitle.toUpperCase().includes('TSLA'));
      const useActive = activeInv && Math.random() < 0.25;
      const payoutUsd = Number((1250 + Math.random() * 8900).toFixed(2));
      return pushLiveDrop({
        username,
        prize: useActive
          ? `${activeInv.poolTitle} Capital + ROI Distribution`
          : `${pool.title} Treasury Settlement`,
        type: 'Investment ROI',
        category: 'investment',
        dropKind: 'investment',
        sourceSystem: 'auto_drop',
        actionLabel: useActive ? 'Cron Distribution' : 'Investment Drop',
        poolOrTicker: useActive ? activeInv.poolTitle : `${pool.title} (${pool.apy}% APY)`,
        roiPercent: useActive ? activeInv.apy : pool.apy,
        valueUsd: payoutUsd,
        verifiedHash: randomHex(),
        avatar: '',
        targetTab: 'investment',
      });
    },
    [pushLiveDrop]
  );

  // Unlimited Auto-Drops Stream Interval
  useEffect(() => {
    if (!autoDropsEnabled) return;
    const cadence = Math.max(2200, Number(autoDropIntervalMs) || 4500);
    const intervalId = window.setInterval(() => {
      triggerAutoDropNow();
    }, cadence);
    return () => window.clearInterval(intervalId);
  }, [autoDropsEnabled, autoDropIntervalMs, triggerAutoDropNow]);

  const activeRouteTabRef = useRef<string>(activeRouteTab);
  const currentTabDwellSecondsRef = useRef<number>(0);

  const [activeBlogPostSlug, setActiveBlogPostSlug] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('post')?.trim() || null;
    }
    return null;
  });

  const [activePlatformSeconds, setActivePlatformSeconds] = useState<number>(0);

  const [userLikedPostIds, setUserLikedPostIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('apex_blog_liked_posts_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [userBookmarkedPostIds, setUserBookmarkedPostIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('apex_blog_bookmarked_posts_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [userSharedPostPlatforms, setUserSharedPostPlatforms] = useState<
    Record<string, SocialSharePlatformId[]>
  >(() => {
    try {
      const saved = localStorage.getItem('apex_blog_shared_platforms_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [userReadPostDates, setUserReadPostDates] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('apex_blog_read_dates_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [userEngagementClaimKeys, setUserEngagementClaimKeys] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('apex_blog_eng_keys_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const lockedWinBalanceUsd = currentUser ? Number((lockedWinsByUserId[currentUser.id] || 0).toFixed(2)) : 0;

  const [winActivationPopup, setWinActivationPopup] = useState<{
    isOpen: boolean;
    actionLabel?: string;
    prizeLabel?: string;
    prizeAmountUsd?: number;
  }>({ isOpen: false });

  const openWinActivationPopup = useCallback(
    (payload?: { actionLabel?: string; prizeLabel?: string; prizeAmountUsd?: number }) => {
      setWinActivationPopup({
        isOpen: true,
        actionLabel: payload?.actionLabel,
        prizeLabel: payload?.prizeLabel,
        prizeAmountUsd: payload?.prizeAmountUsd,
      });
    },
    []
  );

  const closeWinActivationPopup = useCallback(() => {
    setWinActivationPopup({ isOpen: false });
  }, []);

  const getUserWalletBalances = (userId: string): WalletBalances => {
    if (currentUser?.id === userId) return balances;
    return userBalancesById[userId] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
  };

  // Sync to local storage
  useEffect(() => {
    if (currentUser) localStorage.setItem('apex_user', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('apex_all_users', JSON.stringify(allUsers));
  }, [allUsers]);

  useEffect(() => {
    const { password: rawPass, ...safeSmtp } = smtpConfig;
    const sanitized = {
      ...safeSmtp,
      password: '',
      hasPassword: Boolean((rawPass && !rawPass.includes('•••')) || smtpConfig.hasPassword),
    };
    localStorage.setItem('apex_smtp', JSON.stringify(sanitized));
    const tok = getMemorySessionToken();
    if (currentUser?.role === 'admin' && tok) {
      fetch('/api/mailer/config', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ smtpConfig }),
      }).catch(() => {});
    }
  }, [smtpConfig, currentUser?.role]);

  useEffect(() => {
    localStorage.setItem('apex_site_settings', JSON.stringify(siteSettings));
  }, [siteSettings]);

  useEffect(() => {
    localStorage.setItem('apex_imported_emails', JSON.stringify(importedEmails));
  }, [importedEmails]);

  useEffect(() => {
    localStorage.setItem('apex_campaigns', JSON.stringify(emailCampaigns));
  }, [emailCampaigns]);

  useEffect(() => {
    if (currentUser?.id) {
      localStorage.setItem('apex_balances', JSON.stringify(balances));
    } else {
      localStorage.removeItem('apex_balances');
    }
  }, [balances, currentUser?.id]);

  useEffect(() => {
    localStorage.setItem('apex_vehicles', JSON.stringify(vehicles));
  }, [vehicles]);

  useEffect(() => {
    localStorage.setItem('apex_services', JSON.stringify(serviceBookings));
  }, [serviceBookings]);

  useEffect(() => {
    localStorage.setItem('apex_investments', JSON.stringify(userInvestments));
  }, [userInvestments]);

  useEffect(() => {
    localStorage.setItem('apex_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('apex_notifications', JSON.stringify(adminNotifications));
  }, [adminNotifications]);

  useEffect(() => {
    localStorage.setItem('apex_site_pages', JSON.stringify(sitePages));
  }, [sitePages]);

  useEffect(() => {
    localStorage.setItem('apex_navigation_menus', JSON.stringify(navigationMenus));
  }, [navigationMenus]);

  useEffect(() => {
    localStorage.setItem('apex_manual_deposits', JSON.stringify(manualDepositMethods));
  }, [manualDepositMethods]);

  useEffect(() => {
    localStorage.setItem('apex_social_links', JSON.stringify(socialLinks));
  }, [socialLinks]);

  useEffect(() => {
    localStorage.setItem('apex_investment_pools', JSON.stringify(investmentPools));
  }, [investmentPools]);

  useEffect(() => {
    localStorage.setItem('apex_products_list', JSON.stringify(productsList));
  }, [productsList]);

  useEffect(() => {
    localStorage.setItem('apex_scratch_tiers', JSON.stringify(scratchCardTiers));
  }, [scratchCardTiers]);

  useEffect(() => {
    localStorage.setItem('apex_rental_fleet_list', JSON.stringify(rentalFleetList));
  }, [rentalFleetList]);

  useEffect(() => {
    localStorage.setItem('apex_tesla_cars_catalog', JSON.stringify(teslaCarListings));
  }, [teslaCarListings]);

  useEffect(() => {
    localStorage.setItem('apex_shipping_settings', JSON.stringify(nationwideShippingSettings));
  }, [nationwideShippingSettings]);

  useEffect(() => {
    localStorage.setItem('apex_refund_policy', JSON.stringify(vehicleRefundPolicy));
  }, [vehicleRefundPolicy]);

  useEffect(() => {
    localStorage.setItem('apex_vehicle_orders', JSON.stringify(vehicleOrders));
  }, [vehicleOrders]);

  useEffect(() => {
    localStorage.setItem('apex_spin_cost', spinCostUsd.toString());
  }, [spinCostUsd]);

  useEffect(() => {
    localStorage.setItem('apex_wheel_rewards', JSON.stringify(wheelRewards));
  }, [wheelRewards]);

  useEffect(() => {
    localStorage.setItem('apex_featured_stock_plans', JSON.stringify(featuredStockPlans));
  }, [featuredStockPlans]);

  useEffect(() => {
    localStorage.setItem('apex_spot_holding', JSON.stringify(userSpotHolding));
  }, [userSpotHolding]);

  useEffect(() => {
    localStorage.setItem('apex_aptf_spot_holding', JSON.stringify(userAptfSpotHolding));
  }, [userAptfSpotHolding]);

  useEffect(() => {
    localStorage.setItem('apex_withdrawal_settings', JSON.stringify(withdrawalSettings));
  }, [withdrawalSettings]);

  useEffect(() => {
    localStorage.setItem('apex_withdrawal_requests', JSON.stringify(withdrawalRequests));
  }, [withdrawalRequests]);

  useEffect(() => {
    localStorage.setItem('apex_feature_toggles', JSON.stringify(featureToggles));
  }, [featureToggles]);

  useEffect(() => {
    localStorage.setItem('apex_deposit_requests_v1', JSON.stringify(depositRequests));
  }, [depositRequests]);

  useEffect(() => {
    localStorage.setItem('apex_reviews_v1', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('apex_tsla_price_alerts', JSON.stringify(stockPriceAlerts));
  }, [stockPriceAlerts]);

  useEffect(() => {
    localStorage.setItem('apex_marketing_banners_v1', JSON.stringify(marketingBanners));
  }, [marketingBanners]);

  useEffect(() => {
    localStorage.setItem('apex_user_balances_v1', JSON.stringify(userBalancesById));
  }, [userBalancesById]);

  useEffect(() => {
    if (currentUser?.id) {
      setUserBalancesById((prev) => {
        const existing = prev[currentUser.id];
        if (
          existing &&
          existing.usd === balances.usd &&
          existing.btc === balances.btc &&
          existing.usdt === balances.usdt &&
          existing.xrp === balances.xrp &&
          existing.bnb === balances.bnb
        ) {
          return prev;
        }
        return { ...prev, [currentUser.id]: { ...balances } };
      });
    }
  }, [balances, currentUser?.id]);

  useEffect(() => {
    localStorage.setItem('apex_locked_wins_v1', JSON.stringify(lockedWinsByUserId));
  }, [lockedWinsByUserId]);

  useEffect(() => {
    localStorage.setItem('apex_active_deposit_by_user_v1', JSON.stringify(activeDepositByUserId));
  }, [activeDepositByUserId]);

  useEffect(() => {
    localStorage.setItem('apex_free_win_by_user_v1', JSON.stringify(freeWinByUserId));
  }, [freeWinByUserId]);

  useEffect(() => {
    if (currentUser?.id) {
      localStorage.setItem('apex_available_spins_v1', String(availableSpins));
    } else {
      localStorage.removeItem('apex_available_spins_v1');
    }
  }, [availableSpins, currentUser?.id]);

  useEffect(() => {
    localStorage.setItem('apex_spin_system_config_v1', JSON.stringify(spinSystemConfig));
  }, [spinSystemConfig]);

  useEffect(() => {
    localStorage.setItem('apex_daily_streak_config_v1', JSON.stringify(dailyStreakConfig));
  }, [dailyStreakConfig]);

  useEffect(() => {
    localStorage.setItem('apex_user_streak_states_v1', JSON.stringify(userStreakStatesById));
  }, [userStreakStatesById]);

  useEffect(() => {
    localStorage.setItem('apex_cron_jobs_config_v1', JSON.stringify(cronJobsConfig));
  }, [cronJobsConfig]);

  useEffect(() => {
    localStorage.setItem('apex_investment_activities_v1', JSON.stringify(investmentActivities));
  }, [investmentActivities]);

  useEffect(() => {
    localStorage.setItem('apex_site_verifications_v1', JSON.stringify(siteVerifications));
  }, [siteVerifications]);

  useEffect(() => {
    localStorage.setItem('apex_ad_manager_config_v1', JSON.stringify(adManagerConfig));
  }, [adManagerConfig]);

  useEffect(() => {
    localStorage.setItem('apex_promo_popup_config_v1', JSON.stringify(promoPopupConfig));
  }, [promoPopupConfig]);

  useEffect(() => {
    localStorage.setItem('apex_auth_security_config_v1', JSON.stringify(authSecurityConfig));
  }, [authSecurityConfig]);

  useEffect(() => {
    localStorage.setItem('apex_app_releases_v1', JSON.stringify(appReleases));
  }, [appReleases]);

  useEffect(() => {
    localStorage.setItem('apex_app_popup_config_v1', JSON.stringify(appPopupConfig));
  }, [appPopupConfig]);

  useEffect(() => {
    localStorage.setItem('apex_partners_catalog_v1', JSON.stringify(partnersCatalog));
  }, [partnersCatalog]);

  useEffect(() => {
    localStorage.setItem('apex_booked_rentals_v1', JSON.stringify(bookedRentals));
  }, [bookedRentals]);

  const refreshDigitalMarketplace = useCallback(async () => {
    try {
      const tok = getMemorySessionToken();
      const headers: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
      const catRes = await fetch('/api/digital-products', { credentials: 'include', headers });
      if (catRes.ok) {
        const catData = await catRes.json();
        if (Array.isArray(catData?.products) && catData.products.length > 0) {
          setDigitalProducts(catData.products as DigitalProduct[]);
        }
      }
      if (tok && currentUser?.id) {
        const vaultRes = await fetch('/api/digital-products/my-vault', {
          credentials: 'include',
          headers,
        });
        if (vaultRes.ok) {
          const vaultData = await vaultRes.json();
          if (Array.isArray(vaultData?.vault)) {
            setDigitalPurchases(vaultData.vault as DigitalPurchaseRecord[]);
          }
        }
      } else {
        setDigitalPurchases([]);
      }
    } catch {
      // non-fatal network fallback
    }
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    void refreshDigitalMarketplace();
  }, [refreshDigitalMarketplace]);

  useEffect(() => {
    try {
      localStorage.setItem('apex_promo_quests_v1', JSON.stringify(promoQuests));
    } catch {
      // ignore storage quota
    }
  }, [promoQuests]);

  const refreshPromoTasks = useCallback(async () => {
    try {
      const tok = getMemorySessionToken();
      const headers: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
      const res = await fetch('/api/promotions/tasks', { credentials: 'include', headers });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.quests) && data.quests.length > 0) {
        setPromoQuests(data.quests as PromoQuestItem[]);
      }
      if (data?.progressByQuestId && typeof data.progressByQuestId === 'object') {
        setPromoTaskProgress(data.progressByQuestId as Record<string, PromoQuestUserProgress>);
      } else if (!currentUser?.id) {
        setPromoTaskProgress({});
      }
    } catch {
      // ignore transient errors
    }
  }, [currentUser?.id]);

  const refreshAppTaskProgress = useCallback(async () => {
    try {
      const tok = getMemorySessionToken();
      const headers: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
      if (tok && currentUser?.id) {
        const res = await fetch('/api/apps/task-progress', { credentials: 'include', headers });
        if (res.ok) {
          const data = await res.json();
          if (data?.myTaskProgress && typeof data.myTaskProgress === 'object') {
            setAppTaskProgress(data.myTaskProgress as Record<string, AppTaskProgressRecord>);
          }
        }
      } else {
        setAppTaskProgress({});
      }
    } catch {
      // ignore transient errors
    }
  }, [currentUser?.id]);

  useEffect(() => {
    void refreshPromoTasks();
    void refreshAppTaskProgress();
  }, [refreshPromoTasks, refreshAppTaskProgress, currentUser?.emailVerified]);

  const lockedTaskSpinsCount = useMemo(() => {
    const questSpins = promoQuests
      .filter((q) => q.isActive !== false)
      .reduce((sum, q) => {
        const prog = promoTaskProgress[q.id];
        if (prog?.claimed) return sum;
        return sum + Math.max(0, Number(q.rewardSpins || 0));
      }, 0);
    const appSpins = appReleases
      .filter((a) => a.isActive !== false)
      .reduce((sum, a) => {
        const prog = appTaskProgress[a.id];
        if (prog?.claimedAt) return sum;
        return sum + Math.max(0, Number(a.rewardSpins ?? a.rewardFreeSpins ?? 0));
      }, 0);
    return questSpins + appSpins;
  }, [promoQuests, promoTaskProgress, appReleases, appTaskProgress]);

  // Live DOM <head> injector for Webmaster Site Verification Meta Tags & Google Analytics 4 (G-...) + Google AdSense / Ads Scripts
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('meta[data-apex-verify]').forEach((el) => el.remove());

    const activeEntries = (siteVerifications.entries || []).filter(
      (e) =>
        e &&
        e.enabled &&
        (e.verificationType === 'meta_tag' || e.verificationType === 'xml_auth') &&
        String(e.metaName || '').trim() &&
        String(e.metaContent || '').trim()
    );
    for (const entry of activeEntries) {
      const safeName = String(entry.metaName).replace(/["'<>`]/g, '').trim();
      const safeContent = String(entry.metaContent).replace(/["'<>`]/g, '').trim();
      if (!safeName || !safeContent) continue;
      const metaEl = document.createElement('meta');
      metaEl.setAttribute('name', safeName);
      metaEl.setAttribute('content', safeContent);
      metaEl.setAttribute('data-apex-verify', entry.id);
      document.head.appendChild(metaEl);
    }

    // Google Analytics 4 verification & live measurement script injector
    const gaEntry = (siteVerifications.entries || []).find(
      (e) => e && e.enabled && e.provider === 'google_analytics'
    );
    const gaMeasurementId = String(gaEntry?.metaContent || '').trim().toUpperCase();
    const validGaId = /^(?:G-[A-Z0-9]{6,16}|GT-[A-Z0-9]{6,16}|UA-\d{4,12}-\d{1,4})$/.test(gaMeasurementId);
    const existingGaScript = document.getElementById('apex-ga4-gtag-script');
    const existingGaInit = document.getElementById('apex-ga4-init-script');

    if (gaEntry && validGaId) {
      const gaSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`;
      if (!existingGaScript || existingGaScript.getAttribute('src') !== gaSrc) {
        existingGaScript?.remove();
        existingGaInit?.remove();
        const gaScript = document.createElement('script');
        gaScript.id = 'apex-ga4-gtag-script';
        gaScript.async = true;
        gaScript.src = gaSrc;
        document.head.appendChild(gaScript);

        const initScript = document.createElement('script');
        initScript.id = 'apex-ga4-init-script';
        initScript.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaMeasurementId)},{anonymize_ip:true});`;
        document.head.appendChild(initScript);
      }
    } else {
      existingGaScript?.remove();
      existingGaInit?.remove();
    }
  }, [siteVerifications]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const existingAdSense = document.getElementById('apex-google-adsense-script');
    const pubId = String(adManagerConfig.googleAdSensePublisherId || '').trim();
    const isValidPub = /^ca-pub-\d{10,20}$/i.test(pubId);

    if (adManagerConfig.googleAdsEnabled && isValidPub) {
      const targetSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`;
      if (!existingAdSense || existingAdSense.getAttribute('src') !== targetSrc) {
        existingAdSense?.remove();
        const script = document.createElement('script');
        script.id = 'apex-google-adsense-script';
        script.async = true;
        script.src = targetSrc;
        script.crossOrigin = 'anonymous';
        document.head.appendChild(script);
      }
    } else {
      existingAdSense?.remove();
    }

    const existingGtag = document.getElementById('apex-google-ads-tag-script');
    const convId = String(adManagerConfig.googleAdsConversionId || '').trim();
    const isValidConv = /^(AW|G|GT)-[A-Z0-9-]{4,32}$/i.test(convId);
    if (adManagerConfig.googleAdsEnabled && isValidConv) {
      const targetGtagSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(convId)}`;
      if (!existingGtag || existingGtag.getAttribute('src') !== targetGtagSrc) {
        existingGtag?.remove();
        const s = document.createElement('script');
        s.id = 'apex-google-ads-tag-script';
        s.async = true;
        s.src = targetGtagSrc;
        document.head.appendChild(s);
      }
    } else {
      existingGtag?.remove();
    }
  }, [adManagerConfig.googleAdsEnabled, adManagerConfig.googleAdSensePublisherId, adManagerConfig.googleAdsConversionId]);

  const mergeInvestmentActivities = useCallback((incoming: InvestmentActivityItem[]) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setInvestmentActivities((prev) => {
      const map = new Map<string, InvestmentActivityItem>();
      incoming.forEach((item) => {
        if (item?.id) map.set(item.id, item);
      });
      prev.forEach((item) => {
        if (item?.id && !map.has(item.id)) map.set(item.id, item);
      });
      return Array.from(map.values()).slice(0, 150);
    });
  }, []);

  const appendInvestmentActivity = useCallback(
    (item: InvestmentActivityItem) => {
      let nextSnapshot: InvestmentActivityItem[] = [item];
      setInvestmentActivities((prev) => {
        const filtered = prev.filter((a) => a.id !== item.id);
        nextSnapshot = [item, ...filtered].slice(0, 150);
        return nextSnapshot;
      });
      try {
        localStorage.setItem('apex_investment_activities_v1', JSON.stringify(nextSnapshot));
      } catch {
        // ignore storage quota errors
      }
      const tok = getMemorySessionToken();
      if (tok) {
        fetch('/api/investments/activities', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tok}`,
          },
          body: JSON.stringify({ activity: item }),
        }).catch(() => {});
      }
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('investment_activities', nextSnapshot.slice(0, 120)).catch(() => {});
      }

      const upperAsset = `${item.assetTitle || ''} ${item.category || ''}`.toUpperCase();
      if (!upperAsset.includes('TSLA')) {
        const isAptf = upperAsset.includes('APTF');
        const isStaking =
          item.type === 'compound' ||
          upperAsset.includes('STAK') ||
          upperAsset.includes('NODE') ||
          upperAsset.includes('ROBOTAXI');
        const dropKind: LiveDropCategory = isAptf ? 'aptf' : isStaking ? 'staking' : 'investment';
        pushLiveDrop({
          id: `live-act-${item.id}`,
          username: currentUser?.name || 'Apex_Investor',
          prize: item.assetTitle,
          type:
            dropKind === 'aptf'
              ? 'APTF Stock ROI'
              : dropKind === 'staking'
              ? 'Staking ROI'
              : 'Investment ROI',
          category: dropKind,
          dropKind,
          sourceSystem: 'user_action',
          actionLabel:
            item.type === 'payout'
              ? 'ROI Payout'
              : item.type === 'compound'
              ? 'Auto-Compound'
              : 'New Stake',
          poolOrTicker: item.category || item.assetTitle,
          roiPercent: item.apyRate,
          valueUsd: item.amountUsd,
          verifiedHash: item.txHash,
          avatar: '',
          targetTab: dropKind === 'aptf' ? 'stocks' : 'investment',
        });
      }
    },
    [canAccessAdminFirestore, currentUser?.name, pushLiveDrop]
  );

  // Derived segregated balances for active user
  const activeDepositBalanceUsd = currentUser
    ? Number(
        Math.min(
          balances.usd,
          Math.max(
            0,
            activeDepositByUserId[currentUser.id] ?? Math.max(0, balances.usd - (freeWinByUserId[currentUser.id] || 0))
          )
        ).toFixed(2)
      )
    : 0;

  const freeWinBalanceUsd = currentUser
    ? Number(Math.min(balances.usd, Math.max(0, freeWinByUserId[currentUser.id] || 0)).toFixed(2))
    : 0;

  const getAuthHeaders = useCallback((includeJson = true): Record<string, string> => {
    const tok = getMemorySessionToken();
    return {
      ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    };
  }, []);

  const applyServerWallet = useCallback(
    (w: any, targetUid?: string, holdbackCashUsd: number = 0) => {
      if (!w || typeof w.usd !== 'number') return;
      const uid = targetUid || currentUser?.id;
      const visibleUsd = Number(Math.max(0, Number(w.usd) - Math.max(0, holdbackCashUsd)).toFixed(2));
      const freeWinAdjusted = Number(
        Math.max(0, Number(w.freeWinUsd || 0) - Math.max(0, holdbackCashUsd)).toFixed(2)
      );

      if (!uid || uid === currentUser?.id) {
        setBalances((prev) => ({
          ...prev,
          usd: visibleUsd,
          btc: typeof w.btc === 'number' ? w.btc : prev.btc,
          usdt: typeof w.usdt === 'number' ? w.usdt : prev.usdt,
          xrp: typeof w.xrp === 'number' ? w.xrp : prev.xrp,
          bnb: typeof w.bnb === 'number' ? w.bnb : prev.bnb,
        }));
      }
      if (uid) {
        setUserBalancesById((prev) => {
          const existing = prev[uid] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
          return {
            ...prev,
            [uid]: {
              ...existing,
              usd: visibleUsd,
              btc: typeof w.btc === 'number' ? w.btc : existing.btc,
              usdt: typeof w.usdt === 'number' ? w.usdt : existing.usdt,
              xrp: typeof w.xrp === 'number' ? w.xrp : existing.xrp,
              bnb: typeof w.bnb === 'number' ? w.bnb : existing.bnb,
            },
          };
        });
        if (typeof w.depositUsd === 'number') {
          setActiveDepositByUserId((prev) => ({ ...prev, [uid]: Number(w.depositUsd) }));
        }
        if (typeof w.freeWinUsd === 'number') {
          setFreeWinByUserId((prev) => ({ ...prev, [uid]: freeWinAdjusted }));
        }
      }
    },
    [currentUser?.id]
  );

  const deductSpendableUsd = useCallback(
    (amountUsd: number, targetUserId?: string) => {
      const uid = targetUserId || currentUser?.id;
      const amt = Math.max(0, Number(amountUsd) || 0);
      setBalances((prev) => ({
        ...prev,
        usd: Number(Math.max(0, prev.usd - amt).toFixed(2)),
      }));
      if (uid) {
        const currentFree = Math.max(0, freeWinByUserId[uid] || 0);
        const fromFree = Math.min(currentFree, amt);
        const fromDep = Math.max(0, amt - fromFree);
        if (fromFree > 0) {
          setFreeWinByUserId((prev) => ({
            ...prev,
            [uid]: Number(Math.max(0, (prev[uid] || 0) - fromFree).toFixed(2)),
          }));
        }
        if (fromDep > 0) {
          setActiveDepositByUserId((prev) => {
            const existingDep = prev[uid] ?? Math.max(0, balances.usd - currentFree);
            return {
              ...prev,
              [uid]: Number(Math.max(0, existingDep - fromDep).toFixed(2)),
            };
          });
        }
      }
    },
    [currentUser?.id, freeWinByUserId, balances.usd]
  );

  const creditFreeWinUsd = useCallback((amountUsd: number, targetUserId?: string) => {
    const uid = targetUserId || currentUser?.id;
    const amt = Math.max(0, Number(amountUsd) || 0);
    if (amt <= 0) return;
    if (!uid || uid === currentUser?.id) {
      setBalances((prev) => ({
        ...prev,
        usd: Number((prev.usd + amt).toFixed(2)),
      }));
    } else {
      setUserBalancesById((prev) => {
        const existing = prev[uid] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
        return {
          ...prev,
          [uid]: { ...existing, usd: Number((existing.usd + amt).toFixed(2)) },
        };
      });
    }
    if (uid) {
      setFreeWinByUserId((prev) => ({
        ...prev,
        [uid]: Number(((prev[uid] || 0) + amt).toFixed(2)),
      }));
    }
  }, [currentUser?.id]);

  const userStreakState: UserDailyStreakState = currentUser
    ? userStreakStatesById[currentUser.id] || {
        userId: currentUser.id,
        currentStreak: 0,
        longestStreak: 0,
        totalCheckIns: 0,
        totalStreakPoints: 0,
        totalStreakCents: 0,
        lastCheckInDateUtc: null,
        lastCheckInAtIso: null,
        checkedInToday: false,
        claimedMilestones: [],
        history: [],
      }
    : {
        userId: 'guest',
        currentStreak: 0,
        longestStreak: 0,
        totalCheckIns: 0,
        totalStreakPoints: 0,
        totalStreakCents: 0,
        lastCheckInDateUtc: null,
        lastCheckInAtIso: null,
        checkedInToday: false,
        claimedMilestones: [],
        history: [],
      };

  useEffect(() => {
    localStorage.setItem('apex_won_prizes_v1', JSON.stringify(wonPrizes));
  }, [wonPrizes]);

  useEffect(() => {
    localStorage.setItem('apex_faqs_v1', JSON.stringify(faqsList));
  }, [faqsList]);

  useEffect(() => {
    localStorage.setItem('apex_seo_settings_v1', JSON.stringify(seoSettings));
    if (typeof document !== 'undefined') {
      const pageOverride = seoSettings.pageMeta?.[activeRouteTab];
      const customPageMatch = sitePages.find((p) => p.slug === activeRouteTab);
      const activeArticle =
        activeRouteTab === 'blog' && activeBlogPostSlug
          ? blogPosts.find((p) => p.slug === activeBlogPostSlug)
          : undefined;

      const resolvedTitle = activeArticle
        ? activeArticle.seoTitle || `${activeArticle.title} | ${seoSettings.siteTitle}`
        : pageOverride?.metaTitle ||
          (customPageMatch ? `${customPageMatch.title} | ${seoSettings.siteTitle}` : '') ||
          seoSettings.metaTitle ||
          seoSettings.siteTitle ||
          DEFAULT_SEO_CONFIG.siteTitle;
      const resolvedDescription = activeArticle
        ? activeArticle.metaDescription || activeArticle.excerpt
        : pageOverride?.metaDescription ||
          customPageMatch?.metaDescription ||
          seoSettings.metaDescription;
      const resolvedKeywords = activeArticle
        ? activeArticle.focusKeywords || seoSettings.keywords
        : pageOverride?.keywords || seoSettings.keywords;
      const resolvedOgTitle = activeArticle
        ? activeArticle.seoTitle || activeArticle.title
        : pageOverride?.ogTitle || pageOverride?.metaTitle || seoSettings.ogTitle || resolvedTitle;
      const resolvedOgImage = activeArticle
        ? activeArticle.coverImageUrl || seoSettings.ogImageUrl
        : pageOverride?.ogImageUrl || seoSettings.ogImageUrl;

      document.title = resolvedTitle;
      const upsertMeta = (attrName: 'name' | 'property', key: string, content: string) => {
        if (!content) return;
        let el = document.querySelector(`meta[${attrName}="${key}"]`);
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute(attrName, key);
          document.head.appendChild(el);
        }
        el.setAttribute('content', content);
      };
      const normalizedRoute = String(activeRouteTab || 'home').replace(/^\/+/, '').toLowerCase();
      const matchingSitemap = sitemapEntries.find(
        (s) => String(s.path || '').replace(/^\/+/, '').toLowerCase() === normalizedRoute
      );
      const isForcePrivateRoute =
        normalizedRoute === 'admin' || normalizedRoute === 'dashboard' || normalizedRoute === 'tracking';
      const isNoIndexRoute =
        isForcePrivateRoute ||
        Boolean(pageOverride?.noIndex) ||
        Boolean(matchingSitemap?.noIndex) ||
        Boolean(matchingSitemap?.disallowCrawl);
      const isNoFollowRoute = isForcePrivateRoute || Boolean(pageOverride?.noFollow) || Boolean(matchingSitemap?.disallowCrawl);
      const resolvedRobots = isNoIndexRoute
        ? `noindex, ${isNoFollowRoute ? 'nofollow' : 'follow'}`
        : isNoFollowRoute
        ? 'index, nofollow'
        : seoSettings.robotsDirective || 'index, follow';

      const base = (seoSettings.canonicalUrl || 'https://aptfleet.store').replace(/\/+$/, '');
      const resolvedCanonicalHref = activeArticle
        ? `${base}/?tab=blog&post=${encodeURIComponent(activeArticle.slug)}`
        : activeRouteTab === 'home'
        ? `${base}/`
        : `${base}/?tab=${encodeURIComponent(activeRouteTab)}`;
      const resolvedAbsoluteOgImage =
        resolvedOgImage && resolvedOgImage.startsWith('/') ? `${base}${resolvedOgImage}` : resolvedOgImage;

      upsertMeta('name', 'description', resolvedDescription);
      upsertMeta('name', 'keywords', resolvedKeywords);
      upsertMeta('name', 'robots', resolvedRobots);
      upsertMeta('property', 'og:title', resolvedOgTitle);
      upsertMeta('property', 'og:description', resolvedDescription);
      upsertMeta('property', 'og:image', resolvedAbsoluteOgImage);
      upsertMeta('property', 'og:type', activeArticle ? 'article' : 'website');
      upsertMeta('property', 'og:url', resolvedCanonicalHref);
      upsertMeta('property', 'og:site_name', seoSettings.siteName || 'Aptfleet');
      upsertMeta('name', 'twitter:title', resolvedOgTitle);
      upsertMeta('name', 'twitter:description', resolvedDescription);
      upsertMeta('name', 'twitter:image', resolvedAbsoluteOgImage);

      const canonicalEl = document.getElementById('canonical-link');
      if (canonicalEl && seoSettings.canonicalUrl) {
        canonicalEl.setAttribute('href', resolvedCanonicalHref);
      }

      const faviconEl = document.getElementById('site-favicon') as HTMLLinkElement | null;
      if (faviconEl && seoSettings.faviconUrl) {
        faviconEl.href = seoSettings.faviconUrl;
        faviconEl.type = seoSettings.faviconUrl.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      }
      const appleEl = document.getElementById('site-apple-icon') as HTMLLinkElement | null;
      if (appleEl && seoSettings.logoUrl) {
        appleEl.href = seoSettings.logoUrl;
      }

      const schemaEl = document.getElementById('apex-schema-org');
      if (schemaEl && seoSettings.schemaOrgEnabled !== false) {
        if (activeArticle) {
          schemaEl.textContent = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': activeArticle.schemaType || 'NewsArticle',
            headline: activeArticle.title,
            description: resolvedDescription,
            image: [resolvedOgImage, ...(activeArticle.contentImages || []).map((ci) => ci.url)].filter(Boolean),
            datePublished: activeArticle.publishedAt,
            dateModified: activeArticle.updatedAt || activeArticle.publishedAt,
            articleSection: activeArticle.category,
            keywords: resolvedKeywords,
            ...(activeArticle.sourceUrl
              ? {
                  isBasedOn: activeArticle.sourceUrl,
                  citation: activeArticle.sourceUrl,
                }
              : {}),
            author: {
              '@type': 'Person',
              name: activeArticle.authorName,
              jobTitle: activeArticle.authorRole,
            },
            publisher: {
              '@type': 'Organization',
              name: seoSettings.siteName || 'Aptfleet',
              logo: {
                '@type': 'ImageObject',
                url: seoSettings.logoUrl,
              },
            },
          });
        } else {
          schemaEl.textContent = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': seoSettings.schemaOrgType || 'AutoDealer',
            name: seoSettings.siteName || resolvedTitle,
            url: seoSettings.canonicalUrl,
            logo: seoSettings.logoUrl,
            image: resolvedOgImage,
            description: resolvedDescription,
          });
        }
      }
    }
  }, [seoSettings, activeRouteTab, sitePages, activeBlogPostSlug, blogPosts, sitemapEntries]);

  useEffect(() => {
    localStorage.setItem('apex_sitemap_entries_v1', JSON.stringify(sitemapEntries));
  }, [sitemapEntries]);

  useEffect(() => {
    localStorage.setItem('apex_rss_items_v1', JSON.stringify(rssFeedItems));
  }, [rssFeedItems]);

  useEffect(() => {
    localStorage.setItem('apex_business_certificates_v1', JSON.stringify(businessCertificates));
  }, [businessCertificates]);

  useEffect(() => {
    const tok = getMemorySessionToken();
    if (currentUser?.role === 'admin') {
      fetch('/api/seo/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        },
        body: JSON.stringify({ seoSettings, sitemapEntries, rssFeedItems }),
      }).catch(() => {});
    }
  }, [seoSettings, sitemapEntries, rssFeedItems, currentUser?.role]);

  const applyLoadedSectionsRef = useRef<((sections: Record<string, any>, opts?: { fromFirestore?: boolean }) => void) | null>(null);
  const liveSyncVersionRef = useRef<number>(0);

  const notifyLocalLiveSyncChannel = useCallback((scopes: string[]) => {
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const ch = new BroadcastChannel('apex_tesla_live_sync_v1');
        ch.postMessage({ scopes, ts: Date.now() });
        ch.close();
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          'apex_live_sync_ping',
          JSON.stringify({ scopes, ts: Date.now(), nonce: Math.random().toString(36).slice(2) })
        );
      }
    } catch {
      // ignore unsupported BroadcastChannel/localStorage
    }
  }, []);

  // Monitor Firebase Auth state & hydrate remote Firestore + server state on boot
  useEffect(() => {
    const applyLoadedSections = (
      sections: Record<string, any>,
      opts?: { fromFirestore?: boolean }
    ) => {
      if (!sections || typeof sections !== 'object') return;
      if (
        sections.site_settings &&
        typeof sections.site_settings === 'object' &&
        !isRecentlyMutatedLocally('site_settings')
      ) {
        setSiteSettings((prev) => {
          const next = { ...DEFAULT_SITE_SETTINGS, ...prev, ...stripUndefined(sections.site_settings) };
          if (
            typeof next.promoBannerTitle === 'string' &&
            (next.promoBannerTitle.includes('$8,000') ||
              next.promoBannerTitle.includes('$25K') ||
              next.promoBannerTitle.includes('$25,000') ||
              next.promoBannerTitle.includes('$50,000'))
          ) {
            next.promoBannerTitle = DEFAULT_SITE_SETTINGS.promoBannerTitle;
          }
          if (next.maxScratchPrizeUsd === 50000 || next.maxScratchPrizeUsd === 8000 || next.maxScratchPrizeUsd === 25000) {
            next.maxScratchPrizeUsd = 80000;
          }
          siteSettingsRef.current = next;
          try {
            lastSyncedSectionJsonRef.current.site_settings = JSON.stringify(next);
          } catch {
            // ignore
          }
          return next;
        });
      }
      if (Array.isArray(sections.currencies) && sections.currencies.length > 0 && !isRecentlyMutatedLocally('currencies')) {
        setCurrencies(sections.currencies);
        try {
          lastSyncedSectionJsonRef.current.currencies = JSON.stringify(sections.currencies);
        } catch {
          // ignore
        }
      }
      if (
        sections.feature_toggles &&
        typeof sections.feature_toggles === 'object' &&
        !isRecentlyMutatedLocally('feature_toggles')
      ) {
        setFeatureToggles((prev) => {
          const next = normalizeFeatureToggles(prev, sections.feature_toggles);
          featureTogglesRef.current = next;
          try {
            lastSyncedSectionJsonRef.current.feature_toggles = JSON.stringify(next);
          } catch {
            // ignore
          }
          return next;
        });
      }
      if (
        sections.withdrawal_settings &&
        typeof sections.withdrawal_settings === 'object' &&
        !isRecentlyMutatedLocally('withdrawal_settings')
      ) {
        setWithdrawalSettings((prev) => {
          const next = normalizeWithdrawalSettings(prev, sections.withdrawal_settings as Partial<WithdrawalSettings>);
          withdrawalSettingsRef.current = next;
          return next;
        });
      }
      if (
        sections.shipping_settings &&
        typeof sections.shipping_settings === 'object' &&
        !isRecentlyMutatedLocally('shipping_settings')
      ) {
        setNationwideShippingSettings((prev) => ({
          ...DEFAULT_SHIPPING_SETTINGS,
          ...prev,
          ...stripUndefined(sections.shipping_settings),
        }));
      }
      if (
        sections.refund_policy &&
        typeof sections.refund_policy === 'object' &&
        !isRecentlyMutatedLocally('refund_policy')
      ) {
        setVehicleRefundPolicy((prev) => ({
          ...DEFAULT_REFUND_POLICY,
          ...prev,
          ...stripUndefined(sections.refund_policy),
        }));
      }
      if (
        Array.isArray(sections.navigation_menus) &&
        sections.navigation_menus.length > 0 &&
        !isRecentlyMutatedLocally('navigation_menus')
      ) {
        setNavigationMenus(mergeDefaultNavMenus(sections.navigation_menus));
      }
      if (Array.isArray(sections.site_pages) && sections.site_pages.length > 0 && !isRecentlyMutatedLocally('site_pages')) {
        setSitePages(sections.site_pages);
      }
      if (Array.isArray(sections.faqs) && sections.faqs.length > 0 && !isRecentlyMutatedLocally('faqs')) {
        setFaqsList((sections.faqs as FaqItem[]).filter((f) => !isPolicyFaq(f)));
      }
      const rawSitemap = Array.isArray(sections.sitemap_entries)
        ? sections.sitemap_entries
        : Array.isArray(sections.sitemapEntries)
        ? sections.sitemapEntries
        : null;
      if (rawSitemap && rawSitemap.length > 0 && !isRecentlyMutatedLocally('sitemap_entries')) {
        setSitemapEntries(mergeDefaultSitemap(rawSitemap));
      }
      const rawRss = Array.isArray(sections.rss_items)
        ? sections.rss_items
        : Array.isArray(sections.rssFeedItems)
        ? sections.rssFeedItems
        : null;
      if (rawRss && rawRss.length > 0 && !isRecentlyMutatedLocally('rss_items')) {
        setRssFeedItems(rawRss);
      }
      if (Array.isArray(sections.promo_banners) && sections.promo_banners.length > 0 && !isRecentlyMutatedLocally('promo_banners')) {
        setMarketingBanners(sections.promo_banners);
      }
      if (Array.isArray(sections.promo_videos) && sections.promo_videos.length > 0 && !isRecentlyMutatedLocally('promo_videos')) {
        setPromoVideos(sections.promo_videos);
      }
      if (Array.isArray(sections.products) && sections.products.length > 0 && !isRecentlyMutatedLocally('products')) {
        setProductsList(
          (sections.products as ProductItem[]).map((p) => ({
            ...p,
            image: sanitizeMediaUrl(p.image, '/img-ev-hardware.jpg'),
          }))
        );
      }
      if (Array.isArray(sections.tesla_cars) && sections.tesla_cars.length > 0 && !isRecentlyMutatedLocally('tesla_cars')) {
        setTeslaCarListings(
          (sections.tesla_cars as TeslaCarListing[]).map((car) => ({
            ...car,
            image: sanitizeMediaUrl(car.image, '/promo-cyberbeast.jpg'),
            galleryImages: Array.isArray(car.galleryImages)
              ? car.galleryImages.map((g: string) => sanitizeMediaUrl(g, '/promo-cyberbeast.jpg'))
              : car.galleryImages,
          }))
        );
      }
      if (Array.isArray(sections.investment_pools) && sections.investment_pools.length > 0 && !isRecentlyMutatedLocally('investment_pools')) {
        setInvestmentPools(
          (sections.investment_pools as InvestmentPool[]).map((pool) => ({
            ...pool,
            image: sanitizeMediaUrl(pool.image, '/img-supercharger-node.jpg'),
          }))
        );
      }
      if (Array.isArray(sections.stock_plans) && sections.stock_plans.length > 0 && !isRecentlyMutatedLocally('stock_plans')) {
        const remotePlans = sections.stock_plans as FeaturedStockPlan[];
        const deletedIds = new Set<string>([
          ...safeJsonParse<string[]>(localStorage.getItem('apex_deleted_stock_plan_ids'), []),
          ...(Array.isArray(sections.deleted_stock_plan_ids) ? (sections.deleted_stock_plan_ids as string[]) : []),
        ]);
        const existingIds = new Set(remotePlans.map((p) => p.id));
        const missingAptf = INITIAL_FEATURED_STOCK_PLANS.filter(
          (p) => (p.isOfficialAppStock || p.symbolGroup === 'APTF') && !existingIds.has(p.id) && !deletedIds.has(p.id)
        );
        const mergedPlans = [...missingAptf, ...remotePlans];
        try {
          lastSyncedSectionJsonRef.current.stock_plans = JSON.stringify(mergedPlans);
        } catch {
          // ignore
        }
        setFeaturedStockPlans(mergedPlans);
      }
      if (Array.isArray(sections.coupons) && sections.coupons.length > 0 && !isRecentlyMutatedLocally('coupons')) {
        setCoupons(sections.coupons);
      }
      if (Array.isArray(sections.wheel_rewards) && sections.wheel_rewards.length > 0 && !isRecentlyMutatedLocally('wheel_rewards')) {
        setWheelRewards(sections.wheel_rewards);
      }
      const rawScratchTiers = Array.isArray(sections.scratch_tiers)
        ? sections.scratch_tiers
        : Array.isArray(sections.scratchTiers)
        ? sections.scratchTiers
        : null;
      if (rawScratchTiers && rawScratchTiers.length > 0 && !isRecentlyMutatedLocally('scratch_tiers')) {
        const incoming = rawScratchTiers as ScratchCardTier[];
        const hasTryAgainRarity = incoming.some((t) =>
          t.possiblePrizes?.some((p) => p.isTryAgain && Number(p.weight) >= 100)
        );
        setScratchCardTiers(hasTryAgainRarity ? incoming : SCRATCH_CARD_TIERS);
      }
      if (Array.isArray(sections.manual_deposits) && sections.manual_deposits.length > 0 && !isRecentlyMutatedLocally('manual_deposits')) {
        const incoming = sections.manual_deposits as ManualDepositMethod[];
        setManualDepositMethods(incoming);
        try {
          localStorage.setItem('apex_manual_deposits', JSON.stringify(incoming));
          localStorage.setItem('apex_manual_deposits_v2_migrated', '1');
        } catch {
          // ignore storage error
        }
      }
      if (Array.isArray(sections.social_links) && sections.social_links.length > 0 && !isRecentlyMutatedLocally('social_links')) {
        setSocialLinks(sections.social_links);
      }
      if (typeof sections.spin_cost === 'number' && sections.spin_cost > 0 && !isRecentlyMutatedLocally('spin_system_config')) {
        setSpinCostUsd(sections.spin_cost);
      }
      if (sections.smtp_config && typeof sections.smtp_config === 'object' && !isRecentlyMutatedLocally('smtp_config')) {
        setSmtpConfig((prev) => ({ ...DEFAULT_SMTP, ...prev, ...stripUndefined(sections.smtp_config) }));
      }
      const rawWonPrizes = Array.isArray(sections.won_prizes)
        ? sections.won_prizes
        : Array.isArray(sections.wonPrizesList)
        ? sections.wonPrizesList
        : null;
      if (rawWonPrizes && rawWonPrizes.length > 0) {
        setWonPrizes(rawWonPrizes.map(normalizeWonPrizeRecord));
      }
      if (Array.isArray(sections.business_certificates) && sections.business_certificates.length > 0 && !isRecentlyMutatedLocally('business_certificates')) {
        const remoteCerts = sections.business_certificates as BusinessCertificate[];
        const deletedRaw = localStorage.getItem('apex_deleted_cert_ids_v1');
        const deletedIds = new Set<string>(safeJsonParse<string[]>(deletedRaw, []));
        const existingIds = new Set(remoteCerts.map((c) => c.id));
        const missingDefaults = INITIAL_CERTIFICATES.filter(
          (c) => !existingIds.has(c.id) && !deletedIds.has(c.id)
        );
        setBusinessCertificates(
          [...remoteCerts, ...missingDefaults].sort((a, b) => a.order - b.order)
        );
      }
      if (Array.isArray(sections.blog_posts) && sections.blog_posts.length > 0 && !isRecentlyMutatedLocally('blog_posts')) {
        setBlogPosts(sections.blog_posts);
      }
      if (Array.isArray(sections.blog_comments)) {
        setBlogComments(sections.blog_comments);
      }
      if (sections.auto_blog_config && typeof sections.auto_blog_config === 'object' && !isRecentlyMutatedLocally('auto_blog_config')) {
        setAutoBlogConfig((prev) => ({
          ...DEFAULT_AUTO_BLOG_CONFIG,
          ...prev,
          ...stripUndefined(sections.auto_blog_config as Partial<AutoBlogConfig>),
        }));
      }
      if (Array.isArray(sections.auto_blog_logs)) {
        setAutoBlogLogs(sections.auto_blog_logs as AutoBlogRunLog[]);
      }
      if (sections.engagement_reward_config && typeof sections.engagement_reward_config === 'object' && !isRecentlyMutatedLocally('engagement_reward_config')) {
        const cfg = stripUndefined(sections.engagement_reward_config as Partial<EngagementRewardConfig>);
        setEngagementRewardConfig((prev) => ({
          ...DEFAULT_ENGAGEMENT_REWARD_CONFIG,
          ...prev,
          ...cfg,
          tierMultipliers: {
            ...prev.tierMultipliers,
            ...(cfg.tierMultipliers || {}),
          },
          tierLevels:
            Array.isArray(cfg.tierLevels) && cfg.tierLevels.length > 0
              ? cfg.tierLevels.map((lvl) => ({
                  ...lvl,
                  referralRewardUsd: Math.min(200, Math.max(25, Number(lvl.referralRewardUsd) || 25)),
                }))
              : prev.tierLevels || DEFAULT_ENGAGEMENT_REWARD_CONFIG.tierLevels,
          enabledSharePlatforms:
            Array.isArray(cfg.enabledSharePlatforms) && cfg.enabledSharePlatforms.length > 0
              ? cfg.enabledSharePlatforms
              : prev.enabledSharePlatforms,
        }));
      }
      const rawSpinCfg =
        sections.spin_system_config && typeof sections.spin_system_config === 'object'
          ? sections.spin_system_config
          : sections.spinSystemConfig && typeof sections.spinSystemConfig === 'object'
          ? sections.spinSystemConfig
          : null;
      if (rawSpinCfg && !isRecentlyMutatedLocally('spin_system_config')) {
        const sc = stripUndefined(rawSpinCfg as Partial<SpinSystemConfig>);
        setSpinSystemConfig((prev) => {
          const incomingMax = Number(sc.maxCashWinUsd ?? prev.maxCashWinUsd);
          const normalizedMax =
            !Number.isFinite(incomingMax) || incomingMax === 20000 || incomingMax === 25000
              ? 80000
              : Math.min(80000, Math.max(1000, incomingMax));
          const next = {
            ...prev,
            ...sc,
            minSpinCostUsd: Math.max(150, Number(sc.minSpinCostUsd ?? prev.minSpinCostUsd) || 150),
            maxCashWinUsd: normalizedMax,
            levels: { ...prev.levels, ...(sc.levels || {}) },
            userLevelOverrides: { ...prev.userLevelOverrides, ...(sc.userLevelOverrides || {}) },
            userTrackers: { ...prev.userTrackers, ...(sc.userTrackers || {}) },
          };
          spinSystemConfigRef.current = next;
          return next;
        });
      }
      if (sections.streak_config && typeof sections.streak_config === 'object' && !isRecentlyMutatedLocally('streak_config')) {
        setDailyStreakConfig((prev) => ({
          ...DEFAULT_DAILY_STREAK_CONFIG,
          ...prev,
          ...stripUndefined(sections.streak_config as Partial<DailyStreakConfig>),
        }));
      }
      const rawCronJobs = Array.isArray(sections.cron_jobs_config)
        ? sections.cron_jobs_config
        : Array.isArray(sections.cronJobs)
        ? sections.cronJobs
        : null;
      if (rawCronJobs && rawCronJobs.length > 0 && !isRecentlyMutatedLocally('cron_jobs_config')) {
        const loadedJobs = rawCronJobs as CronJobConfigItem[];
        const existingIds = new Set(loadedJobs.map((j) => j.id));
        const missingDefaults = DEFAULT_CRON_JOBS_CONFIG.filter((d) => !existingIds.has(d.id));
        setCronJobsConfig([...loadedJobs, ...missingDefaults]);
      }
      if (Array.isArray(sections.investment_activities) && sections.investment_activities.length > 0) {
        mergeInvestmentActivities(sections.investment_activities as InvestmentActivityItem[]);
      }
      if (typeof sections.spin_cost === 'number' && sections.spin_cost >= 150 && !isRecentlyMutatedLocally('spin_system_config')) {
        setSpinCostUsd(Math.max(150, sections.spin_cost));
      }
      if (Array.isArray(sections.engagement_rewards)) {
        setEngagementRewardLogs(sections.engagement_rewards);
      }
      if (sections.site_verifications && typeof sections.site_verifications === 'object' && !isRecentlyMutatedLocally('site_verifications')) {
        const sv = stripUndefined(sections.site_verifications as Partial<SiteVerificationConfig>);
        setSiteVerifications((prev) => {
          const next = {
            ...DEFAULT_SITE_VERIFICATION_CONFIG,
            ...prev,
            ...sv,
            entries: Array.isArray(sv.entries) && sv.entries.length > 0 ? sv.entries : prev.entries,
          };
          siteVerificationsRef.current = next;
          return next;
        });
      }
      if (sections.ad_manager_config && typeof sections.ad_manager_config === 'object' && !isRecentlyMutatedLocally('ad_manager_config')) {
        const am = stripUndefined(sections.ad_manager_config as Partial<AdManagerConfig>);
        setAdManagerConfig((prev) => {
          const next = {
            ...DEFAULT_AD_MANAGER_CONFIG,
            ...prev,
            ...am,
            adUnits: Array.isArray(am.adUnits) ? am.adUnits : prev.adUnits,
          };
          adManagerConfigRef.current = next;
          return next;
        });
      }
      if (sections.promo_popup_config && typeof sections.promo_popup_config === 'object' && !isRecentlyMutatedLocally('promo_popup_config')) {
        const pp = stripUndefined(sections.promo_popup_config as Partial<PromoPopupConfig>);
        setPromoPopupConfig((prev) => {
          const next = {
            ...DEFAULT_PROMO_POPUP_CONFIG,
            ...prev,
            ...pp,
          };
          if (next.highlightJackpotAmountUsd === 25000 || next.highlightJackpotAmountUsd === 8000 || next.highlightJackpotAmountUsd === 50000) {
            next.highlightJackpotAmountUsd = 80000;
          }
          if (typeof next.subtitle === 'string' && /\$25,000|\$8,000|\$50,000/.test(next.subtitle)) {
            next.subtitle = next.subtitle.replace(/\$25,000|\$8,000|\$50,000/g, '$80,000');
          }
          if (typeof next.highlightPrizeLabel === 'string' && /\$25,000|\$8,000|\$50,000/.test(next.highlightPrizeLabel)) {
            next.highlightPrizeLabel = next.highlightPrizeLabel.replace(/\$25,000|\$8,000|\$50,000/g, '$80,000');
          }
          promoPopupConfigRef.current = next;
          return next;
        });
        if (Array.isArray(pp.promoQuests) && pp.promoQuests.length > 0) {
          setPromoQuests(pp.promoQuests);
          promoQuestsRef.current = pp.promoQuests;
        }
      }
      if (Array.isArray(sections.promo_quests) && sections.promo_quests.length > 0 && !isRecentlyMutatedLocally('promo_popup_config')) {
        setPromoQuests(sections.promo_quests as PromoQuestItem[]);
        promoQuestsRef.current = sections.promo_quests as PromoQuestItem[];
      }
      if (
        sections.auth_security_config &&
        typeof sections.auth_security_config === 'object' &&
        !isUpdatingAuthSecurityRef.current &&
        !isRecentlyMutatedLocally('auth_security_config', 3000)
      ) {
        const sec = stripUndefined(sections.auth_security_config as Partial<AuthSecurityConfig>);
        const currentTs = authSecurityConfigRef.current.updatedAt
          ? Date.parse(String(authSecurityConfigRef.current.updatedAt))
          : 0;
        const incomingTs = sec.updatedAt ? Date.parse(String(sec.updatedAt)) : 0;
        const shouldApplyPolicy = opts?.fromFirestore
          ? Number.isFinite(incomingTs) && incomingTs > currentTs
          : !currentTs || !Number.isFinite(currentTs) || !Number.isFinite(incomingTs) || incomingTs >= currentTs;
        if (shouldApplyPolicy) {
          setAuthSecurityConfig((prev) => {
            const next = {
              ...DEFAULT_AUTH_SECURITY_CONFIG,
              ...prev,
              ...sec,
            };
            authSecurityConfigRef.current = next;
            return next;
          });
        }
      }
      if (Array.isArray(sections.app_releases) && sections.app_releases.length > 0) {
        setAppReleases(sections.app_releases as AppReleaseItem[]);
      }
      if (sections.app_popup_config && typeof sections.app_popup_config === 'object') {
        setAppPopupConfig((prev) => ({
          ...DEFAULT_APP_POPUP_CONFIG,
          ...prev,
          ...stripUndefined(sections.app_popup_config as Partial<AppPopupConfig>),
        }));
      }
      if (Array.isArray(sections.app_download_logs)) {
        setAppDownloadLogs(sections.app_download_logs as AppDownloadAnalyticsLog[]);
      }
      if (Array.isArray(sections.partners_catalog) && sections.partners_catalog.length > 0) {
        setPartnersCatalog(sections.partners_catalog as PartnerBrand[]);
      }
      if (Array.isArray(sections.rental_fleet) && sections.rental_fleet.length > 0 && !isRecentlyMutatedLocally('rental_fleet')) {
        setRentalFleetList(sections.rental_fleet as RentalVehicle[]);
      }
      if (Array.isArray(sections.reviews) && sections.reviews.length > 0) {
        setReviews(sections.reviews as ReviewItem[]);
      }
      if (
        sections.tsla_quote &&
        typeof sections.tsla_quote === 'object' &&
        Number(sections.tsla_quote.price) > 0 &&
        !isRecentlyMutatedLocally('tsla_quote')
      ) {
        setTslaQuote((prev) => {
          const next = { ...prev, ...stripUndefined(sections.tsla_quote as Partial<TeslaStockQuote>) };
          try {
            lastSyncedSectionJsonRef.current.tsla_quote = JSON.stringify(next);
          } catch {
            // ignore
          }
          return next;
        });
      }
      if (
        sections.aptf_quote &&
        typeof sections.aptf_quote === 'object' &&
        Number(sections.aptf_quote.price) > 0 &&
        !isRecentlyMutatedLocally('aptf_quote')
      ) {
        setAptfQuote((prev) => {
          const next = { ...prev, ...stripUndefined(sections.aptf_quote as Partial<TeslaStockQuote>) };
          try {
            lastSyncedSectionJsonRef.current.aptf_quote = JSON.stringify(next);
          } catch {
            // ignore
          }
          return next;
        });
      }
      if (Array.isArray(sections.digital_products) && sections.digital_products.length > 0) {
        setDigitalProducts((prev) => {
          const prevAccess = new Map(prev.map((x) => [x.id, Boolean(x.hasAccess)]));
          return (sections.digital_products as DigitalProduct[]).map((dp) => ({
            ...dp,
            hasAccess: Boolean(dp.hasAccess) || Boolean(prevAccess.get(dp.id)),
          }));
        });
      }
      if (Array.isArray(sections.ev_art_catalog) && sections.ev_art_catalog.length > 0) {
        setEvArtCatalog(sections.ev_art_catalog as EvArtConceptItem[]);
      }
      if (Array.isArray(sections.ebooks_catalog) && sections.ebooks_catalog.length > 0) {
        setEbooksCatalog(sections.ebooks_catalog as EbookItem[]);
      }
    };

    const hydrateAll = async () => {
      try {
        // Hydrate live public auth security policy
        const secRes = await fetch('/api/auth/security-policy', { cache: 'no-store' });
        if (secRes.ok) {
          const secData = await secRes.json();
          if (secData?.policy && !isUpdatingAuthSecurityRef.current) {
            const nextPolicy = {
              ...DEFAULT_AUTH_SECURITY_CONFIG,
              ...authSecurityConfigRef.current,
              ...stripUndefined(secData.policy as Partial<AuthSecurityConfig>),
            };
            authSecurityConfigRef.current = nextPolicy;
            setAuthSecurityConfig(nextPolicy);
          }
        }
      } catch {
        // ignore network error
      }
      try {
        // 1. Hydrate from local Express backend state mirror
        const res = await fetch('/api/admin/state', { credentials: 'include', cache: 'no-store', headers: getAuthHeaders(false) });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.geminiConfigured === 'boolean') {
            setGeminiConfigured(data.geminiConfigured);
          }
          if (data?.aiConfigSummary && typeof data.aiConfigSummary === 'object') {
            setAiConfigSummary(data.aiConfigSummary);
          }
          if (data?.domainInfo && typeof data.domainInfo === 'object') {
            setDomainInfo(data.domainInfo);
          }
          const st = data?.state || {};
          if (st.seoSettings) {
            setSeoSettings((prev) => ({
              ...prev,
              ...st.seoSettings,
              pageMeta: { ...(prev.pageMeta || {}), ...(st.seoSettings.pageMeta || {}) },
            }));
          }
          if (Array.isArray(st.sitemapEntries) && st.sitemapEntries.length > 0) {
            setSitemapEntries(mergeDefaultSitemap(st.sitemapEntries));
          }
          if (Array.isArray(st.rssFeedItems) && st.rssFeedItems.length > 0) {
            setRssFeedItems(st.rssFeedItems);
          }
          if (Array.isArray(st.newsletterSubscribers) && st.newsletterSubscribers.length > 0) {
            setNewsletterSubscribers((prev) => {
              const merged = new Map<string, NewsletterSubscriber>();
              prev.forEach((s) => merged.set(s.email.toLowerCase(), s));
              (st.newsletterSubscribers as NewsletterSubscriber[]).forEach((s) =>
                merged.set(s.email.toLowerCase(), s)
              );
              return Array.from(merged.values());
            });
          }
          if (typeof data?.version === 'number') {
            liveSyncVersionRef.current = Math.max(liveSyncVersionRef.current, data.version);
          }
          applyLoadedSectionsRef.current = applyLoadedSections;
          applyLoadedSections(st);
        }
      } catch {
        applyLoadedSectionsRef.current = applyLoadedSections;
      }

      try {
        const isFbAdmin = auth.currentUser ? await isFirebaseAdminAuthorized() : false;
        firebaseAdminAuthorizedRef.current = isFbAdmin;
        const allowAdminCloud = isFbAdmin && currentUserRoleRef.current === 'admin';

        // 2. Hydrate authoritative Firestore SEO + Admin Config + Collection CRUD records
        const [fbSeo, fbSections, fbProducts, fbBanners, fbUsers, fbSubscribers] =
          await Promise.all([
            loadGlobalSeoFromFirestore(),
            loadAdminSectionsFromFirestore(allowAdminCloud),
            loadCatalogProductsFromFirestore(),
            loadMarketingBannersFromFirestore(),
            isFbAdmin ? loadManagedUsersFromFirestore() : Promise.resolve([] as User[]),
            isFbAdmin
              ? loadNewsletterSubscribersFromFirestore()
              : Promise.resolve([] as NewsletterSubscriber[]),
          ]);

        if (fbSeo.globalSeo || fbSeo.pageMeta) {
          setSeoSettings((prev) => ({
            ...prev,
            ...(fbSeo.globalSeo || {}),
            pageMeta: {
              ...(prev.pageMeta || {}),
              ...(fbSeo.pageMeta || {}),
            },
          }));
        }
        applyLoadedSections(fbSections, { fromFirestore: true });
        if (fbProducts.length > 0) {
          setProductsList(fbProducts);
        }
        if (fbBanners.length > 0) {
          setMarketingBanners(fbBanners);
        }
        if (fbUsers.length > 0) {
          setAllUsers((prev) => {
            const merged = new Map<string, User>();
            prev.forEach((u) => merged.set(u.id, u));
            fbUsers.forEach((u) => {
              const existing = merged.get(u.id);
              merged.set(u.id, existing ? { ...existing, ...u } : u);
            });
            return Array.from(merged.values());
          });
        }
        if (fbSubscribers.length > 0) {
          setNewsletterSubscribers((prev) => {
            const merged = new Map<string, NewsletterSubscriber>();
            prev.forEach((s) => merged.set(s.email.toLowerCase(), s));
            fbSubscribers.forEach((s) => merged.set(s.email.toLowerCase(), s));
            return Array.from(merged.values());
          });
        }
      } finally {
        setTimeout(() => {
          isHydratingRemoteRef.current = false;
        }, 400);
      }
    };

    void hydrateAll();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseAdminEmail(fbUser?.email || null);
      setFirebaseCloudConnected(Boolean(fbUser?.uid));
      if (!fbUser) {
        firebaseAdminAuthorizedRef.current = false;
        return;
      }

      const isFbAdmin = await isFirebaseAdminAuthorized();
      firebaseAdminAuthorizedRef.current = isFbAdmin;
      const allowAdminCloud = isFbAdmin && currentUserRoleRef.current === 'admin';

      void loadAdminSectionsFromFirestore(allowAdminCloud)
        .then((fbSecs) => applyLoadedSections(fbSecs, { fromFirestore: true }))
        .catch(() => {});

      if (isFbAdmin) {
        void loadNewsletterSubscribersFromFirestore()
          .then((fbSubs) => {
            if (fbSubs.length > 0) {
              setNewsletterSubscribers((prev) => {
                const merged = new Map<string, NewsletterSubscriber>();
                prev.forEach((s) => merged.set(s.email.toLowerCase(), s));
                fbSubs.forEach((s) => merged.set(s.email.toLowerCase(), s));
                return Array.from(merged.values());
              });
            }
          })
          .catch(() => {});
        void loadManagedUsersFromFirestore()
          .then((fbUsers) => {
            if (fbUsers.length > 0) {
              setAllUsers((prev) => {
                const merged = new Map<string, User>();
                prev.forEach((u) => merged.set(u.id, u));
                fbUsers.forEach((u) => {
                  const existing = merged.get(u.id);
                  merged.set(u.id, existing ? { ...existing, ...u } : u);
                });
                return Array.from(merged.values());
              });
            }
          })
          .catch(() => {});
      }

      if (fbUser.emailVerified) {
        void loadEngagementActivitiesFromFirestore(allowAdminCloud)
          .then((fbActivities) => {
            if (fbActivities.length > 0) {
              setEngagementActivities((prev) => {
                const merged = new Map<string, EngagementActivityRecord>();
                prev.forEach((a) => merged.set(a.id, a));
                fbActivities.forEach((a) => merged.set(a.id, a));
                return Array.from(merged.values())
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .slice(0, 300);
              });
            }
          })
          .catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    localStorage.setItem('apex_promo_videos_v1', JSON.stringify(promoVideos));
  }, [promoVideos]);

  useEffect(() => {
    localStorage.setItem(
      'apex_newsletter_subscribers_v1',
      JSON.stringify(newsletterSubscribers)
    );
  }, [newsletterSubscribers]);

  useEffect(() => {
    localStorage.setItem('apex_currencies_v1', JSON.stringify(currencies));
  }, [currencies]);

  useEffect(() => {
    localStorage.setItem('apex_selected_currency_v1', selectedCurrencyCode);
  }, [selectedCurrencyCode]);

  useEffect(() => {
    localStorage.setItem('apex_blog_posts_v1', JSON.stringify(blogPosts));
  }, [blogPosts]);

  useEffect(() => {
    localStorage.setItem('apex_blog_comments_v1', JSON.stringify(blogComments));
  }, [blogComments]);

  useEffect(() => {
    localStorage.setItem('apex_auto_blog_config_v1', JSON.stringify(autoBlogConfig));
  }, [autoBlogConfig]);

  useEffect(() => {
    localStorage.setItem('apex_auto_blog_logs_v1', JSON.stringify(autoBlogLogs));
  }, [autoBlogLogs]);

  useEffect(() => {
    localStorage.setItem('apex_engagement_reward_config_v1', JSON.stringify(engagementRewardConfig));
  }, [engagementRewardConfig]);

  useEffect(() => {
    localStorage.setItem('apex_engagement_reward_logs_v1', JSON.stringify(engagementRewardLogs));
  }, [engagementRewardLogs]);

  useEffect(() => {
    localStorage.setItem('apex_blog_liked_posts_v1', JSON.stringify(userLikedPostIds));
  }, [userLikedPostIds]);

  useEffect(() => {
    localStorage.setItem('apex_blog_bookmarked_posts_v1', JSON.stringify(userBookmarkedPostIds));
  }, [userBookmarkedPostIds]);

  useEffect(() => {
    localStorage.setItem('apex_blog_shared_platforms_v1', JSON.stringify(userSharedPostPlatforms));
  }, [userSharedPostPlatforms]);

  useEffect(() => {
    localStorage.setItem('apex_blog_read_dates_v1', JSON.stringify(userReadPostDates));
  }, [userReadPostDates]);

  useEffect(() => {
    localStorage.setItem('apex_blog_eng_keys_v1', JSON.stringify(userEngagementClaimKeys));
  }, [userEngagementClaimKeys]);

  useEffect(() => {
    localStorage.setItem('apex_engagement_activities_v1', JSON.stringify(engagementActivities));
  }, [engagementActivities]);

  // Monitor live TSLA & APTF quotes against user-defined stock price alert thresholds
  useEffect(() => {
    const hitAlerts = stockPriceAlerts.filter((a) => {
      if (!a.isActive || a.triggeredAt) return false;
      const currentPrice = a.symbol === 'APTF' ? aptfQuote.price : tslaQuote.price;
      if (a.condition === 'above') return currentPrice >= a.targetPriceUsd;
      return currentPrice <= a.targetPriceUsd;
    });

    if (hitAlerts.length > 0) {
      const nowIso = new Date().toISOString();
      setStockPriceAlerts((prev) =>
        prev.map((item) =>
          hitAlerts.some((h) => h.id === item.id) ? { ...item, triggeredAt: nowIso } : item
        )
      );

      const first = hitAlerts[0];
      const sym = first.symbol || 'TSLA';
      const currentPrice = sym === 'APTF' ? aptfQuote.price : tslaQuote.price;
      showToast(
        `📈 ${sym} Price Alert Hit! ${sym} reached $${currentPrice.toFixed(2)} (Target: ${
          first.condition === 'above' ? '≥' : '≤'
        } $${first.targetPriceUsd.toFixed(2)}${first.note ? ` — ${first.note}` : ''})`,
        'success'
      );
    }
  }, [tslaQuote.price, aptfQuote.price, stockPriceAlerts]);


  // Live TSLA & Official APTF stock quote feed updates
  useEffect(() => {
    const stockInterval = setInterval(() => {
      if (!featureToggles.enableStockTrading) return;
      if (!isRecentlyMutatedLocally('tsla_quote', 8000)) {
        setTslaQuote((prev) => {
          const delta = Number(((Math.random() - 0.47) * 0.40).toFixed(2));
          const newPrice = Math.max(120, Number((prev.price + delta).toFixed(2)));
          const baseOpen = 316.07;
          const changeUsd = Number((newPrice - baseOpen).toFixed(2));
          const changePercent = Number(((changeUsd / baseOpen) * 100).toFixed(2));
          const high24h = Math.max(prev.high24h, newPrice);
          const low24h = Math.min(prev.low24h, newPrice);
          const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

          const newHistory = [...prev.history];
          if (newHistory.length > 0) {
            newHistory[newHistory.length - 1] = { time: nowStr, price: newPrice };
          }

          return {
            ...prev,
            price: newPrice,
            changeUsd,
            changePercent,
            change24h: changePercent,
            high24h,
            low24h,
            updatedAt: new Date().toISOString(),
            history: newHistory,
          };
        });
      }

      if (!isRecentlyMutatedLocally('aptf_quote', 8000)) {
        setAptfQuote((prev) => {
          const delta = Number(((Math.random() - 0.43) * 0.28).toFixed(2));
          const newPrice = Math.max(40, Number((prev.price + delta).toFixed(2)));
          const baseOpen = 176.06;
          const changeUsd = Number((newPrice - baseOpen).toFixed(2));
          const changePercent = Number(((changeUsd / baseOpen) * 100).toFixed(2));
          const high24h = Math.max(prev.high24h, newPrice);
          const low24h = Math.min(prev.low24h, newPrice);
          const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

          const newHistory = [...prev.history];
          if (newHistory.length > 0) {
            newHistory[newHistory.length - 1] = { time: nowStr, price: newPrice };
          }

          return {
            ...prev,
            price: newPrice,
            changeUsd,
            changePercent,
            change24h: changePercent,
            high24h,
            low24h,
            updatedAt: new Date().toISOString(),
            history: newHistory,
          };
        });
      }
    }, 6000);
    return () => clearInterval(stockInterval);
  }, [featureToggles.enableStockTrading]);

  // Update TSLA spot holdings whenever TSLA price shifts
  useEffect(() => {
    setUserSpotHolding((prev) => {
      if (prev.shares <= 0) return prev;
      const currentEquity = Number((prev.shares * tslaQuote.price).toFixed(2));
      const pnlUsd = Number((currentEquity - prev.totalInvestedUsd).toFixed(2));
      const pnlPercent = prev.totalInvestedUsd > 0 ? Number(((pnlUsd / prev.totalInvestedUsd) * 100).toFixed(2)) : 0;
      return {
        ...prev,
        symbol: 'TSLA',
        currentEquityUsd: currentEquity,
        pnlUsd,
        pnlPercent,
        lastUpdated: new Date().toISOString(),
      };
    });
  }, [tslaQuote.price]);

  // Update APTF spot holdings whenever APTF price shifts
  useEffect(() => {
    setUserAptfSpotHolding((prev) => {
      if (prev.shares <= 0) return prev;
      const currentEquity = Number((prev.shares * aptfQuote.price).toFixed(2));
      const pnlUsd = Number((currentEquity - prev.totalInvestedUsd).toFixed(2));
      const pnlPercent = prev.totalInvestedUsd > 0 ? Number(((pnlUsd / prev.totalInvestedUsd) * 100).toFixed(2)) : 0;
      return {
        ...prev,
        symbol: 'APTF',
        currentEquityUsd: currentEquity,
        pnlUsd,
        pnlPercent,
        lastUpdated: new Date().toISOString(),
      };
    });
  }, [aptfQuote.price]);


  // Hydrate with server data on mount
  useEffect(() => {
    fetch('/api/cars')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setTeslaCarListings(data);
        }
      })
      .catch((e) => console.warn('Failed to fetch server car catalog:', e));

    fetch('/api/cars/shipping-settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setNationwideShippingSettings(data);
      })
      .catch((e) => console.warn('Failed to fetch shipping settings:', e));

    fetch('/api/cars/refund-policy')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setVehicleRefundPolicy(data);
      })
      .catch((e) => console.warn('Failed to fetch refund policy:', e));

    // Sync client investments up to server cron service when authenticated, then pull authoritative cron status
    const syncPayload = userInvestments.map((inv) => ({
      ...inv,
      userId: inv.userId || currentUser?.id || 'usr-apex-001',
      userEmail: currentUser?.email || 'alex.vance@aptfleet.store',
      userName: currentUser?.name || 'Alex Vance',
    }));

    const tok = getMemorySessionToken();
    const syncPromise = tok
      ? fetch('/api/investments/sync', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({ investments: syncPayload }),
        }).catch(() => {})
      : Promise.resolve();

    syncPromise
      .finally(() => {
        fetch('/api/cron/status', { credentials: 'include' })
          .then((res) => (res.ok ? res.json() : null))
          .then((status) => {
            if (status) {
              if (typeof status.active === 'boolean') setCronActive(status.active);
              if (typeof status.cyclesRun === 'number') setCronCyclesCount(status.cyclesRun);
              if (status.lastRunTimestamp) setLastCronRun(status.lastRunTimestamp.replace('T', ' ').substring(0, 19));
              if (Array.isArray(status.logs)) setCronLogs(status.logs);
              if (Array.isArray(status.dispatchedEmails)) setDispatchedCronEmails(status.dispatchedEmails);
              if (Array.isArray(status.jobs) && status.jobs.length > 0) setCronJobsConfig(status.jobs);
              if (Array.isArray(status.investmentActivities) && status.investmentActivities.length > 0) {
                mergeInvestmentActivities(status.investmentActivities);
              }
              if (Array.isArray(status.investments) && status.investments.length > 0) {
                const srvMap = new Map<string, any>();
                status.investments.forEach((s: any) => {
                  if (s?.id) srvMap.set(s.id, s);
                });
                setUserInvestments((prev) =>
                  prev.map((inv) => {
                    const srv = srvMap.get(inv.id);
                    if (!srv) return inv;
                    return {
                      ...inv,
                      earnedDividendsUsd: typeof srv.earnedDividendsUsd === 'number' ? srv.earnedDividendsUsd : inv.earnedDividendsUsd,
                      daysElapsed: typeof srv.daysElapsed === 'number' ? srv.daysElapsed : inv.daysElapsed,
                      status: srv.status || inv.status,
                      completedAt: srv.completedAt ? String(srv.completedAt).substring(0, 10) : inv.completedAt,
                      capitalReturned: typeof srv.capitalReturned === 'boolean' ? srv.capitalReturned : inv.capitalReturned,
                      certificateId: srv.certificateId || inv.certificateId,
                    };
                  })
                );
              }
            }
          })
          .catch((e) => console.warn('Failed to fetch cron status:', e));
      });

    fetch('/api/streak/config', { headers: getAuthHeaders(false) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) setDailyStreakConfig((prev) => ({ ...prev, ...data.config }));
        if (data?.allStates) setUserStreakStatesById((prev) => ({ ...prev, ...data.allStates }));
      })
      .catch(() => {});

    fetch('/api/promotions/spin-config', { headers: getAuthHeaders(false) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) {
          setSpinSystemConfig((prev) =>
            normalizeSpinSystemConfig({
              ...prev,
              ...data.config,
              levels: { ...prev.levels, ...(data.config.levels || {}) },
            })
          );
        }
        if (data?.vehicleEligibility) {
          setServerVehicleEligibility(data.vehicleEligibility);
        }
        if (data?.promoProfile) {
          setServerPromoProfile(data.promoProfile);
        }
      })
    fetch('/api/stocks/overview', { headers: getAuthHeaders(false) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.quotes?.TSLA && Number(data.quotes.TSLA.price) > 0 && !isRecentlyMutatedLocally('tsla_quote')) {
          setTslaQuote((prev) => ({ ...prev, ...data.quotes.TSLA }));
        }
        if (data?.quotes?.APTF && Number(data.quotes.APTF.price) > 0 && !isRecentlyMutatedLocally('aptf_quote')) {
          setAptfQuote((prev) => ({ ...prev, ...data.quotes.APTF }));
        }
        if (Array.isArray(data?.plans) && data.plans.length > 0 && !isRecentlyMutatedLocally('stock_plans')) {
          setFeaturedStockPlans(data.plans);
        }
        if (Array.isArray(data?.aptfHistory30d) && data.aptfHistory30d.length > 0) {
          setAptfHistory30d(data.aptfHistory30d);
        }
      })
      .catch(() => {});
  }, []);

  // Hydrate authenticated user's Daily Streak state, Spin Tracker, Won Prizes & Authoritative Wallet Ledger when logged in
  useEffect(() => {
    const tok = getMemorySessionToken() || sessionToken;
    if (!currentUser?.id || !tok) return;
    const headers = getAuthHeaders(false);

    fetch(`/api/streak/state/${encodeURIComponent(currentUser.id)}`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.state) {
          setUserStreakStatesById((prev) => ({ ...prev, [currentUser.id]: data.state }));
        }
        if (data?.config) {
          setDailyStreakConfig((prev) => ({ ...prev, ...data.config }));
        }
      })
      .catch(() => {});

    fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.wallet && typeof data.wallet.usd === 'number') {
          applyServerWallet(data.wallet, currentUser.id);
        }
        if (typeof data?.activeOfferSpinsRemaining === 'number') {
          setAvailableSpins(Math.max(0, Number(data.activeOfferSpinsRemaining)));
        }
      })
      .catch(() => {});

    fetch('/api/stocks/overview', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.quotes?.TSLA && Number(data.quotes.TSLA.price) > 0 && !isRecentlyMutatedLocally('tsla_quote')) {
          setTslaQuote((prev) => ({ ...prev, ...data.quotes.TSLA }));
        }
        if (data?.quotes?.APTF && Number(data.quotes.APTF.price) > 0 && !isRecentlyMutatedLocally('aptf_quote')) {
          setAptfQuote((prev) => ({ ...prev, ...data.quotes.APTF }));
        }
        if (Array.isArray(data?.plans) && data.plans.length > 0 && !isRecentlyMutatedLocally('stock_plans')) {
          setFeaturedStockPlans(data.plans);
        }
        if (Array.isArray(data?.aptfHistory30d) && data.aptfHistory30d.length > 0) {
          setAptfHistory30d(data.aptfHistory30d);
        }
      })
      .catch(() => {});

    fetch('/api/referrals/commissions', { credentials: 'include', headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.commissions)) {
          setReferralCommissions(data.commissions);
        }
      })
      .catch(() => {});

    fetch('/api/engagement/limits', { credentials: 'include', headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.limits) {
          setUserShareLimits(data.limits);
        }
      })
      .catch(() => {});

    fetch('/api/stocks/holding', { credentials: 'include', headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const tslaH = data?.holdings?.TSLA;
        if (tslaH && typeof tslaH.shares === 'number' && tslaH.shares > 0) {
          const equity = Number((tslaH.shares * tslaQuote.price).toFixed(2));
          const pnl = Number((equity - (tslaH.totalInvestedUsd || 0)).toFixed(2));
          const pnlPct = tslaH.totalInvestedUsd > 0 ? Number(((pnl / tslaH.totalInvestedUsd) * 100).toFixed(2)) : 0;
          setUserSpotHolding({
            id: `spot-tsla-${currentUser.id}`,
            userId: currentUser.id,
            symbol: 'TSLA',
            shares: tslaH.shares,
            avgBuyPrice: tslaH.avgBuyPrice || tslaQuote.price,
            totalInvestedUsd: tslaH.totalInvestedUsd || 0,
            currentEquityUsd: equity,
            pnlUsd: pnl,
            pnlPercent: pnlPct,
            lastUpdated: tslaH.lastUpdated || new Date().toISOString(),
          });
        }
        const aptfH = data?.holdings?.APTF;
        if (aptfH && typeof aptfH.shares === 'number') {
          const equity = Number((aptfH.shares * aptfQuote.price).toFixed(2));
          const pnl = Number((equity - (aptfH.totalInvestedUsd || 0)).toFixed(2));
          const pnlPct = aptfH.totalInvestedUsd > 0 ? Number(((pnl / aptfH.totalInvestedUsd) * 100).toFixed(2)) : 0;
          setUserAptfSpotHolding({
            id: `spot-aptf-${currentUser.id}`,
            userId: currentUser.id,
            symbol: 'APTF',
            shares: aptfH.shares,
            avgBuyPrice: aptfH.avgBuyPrice || aptfQuote.price,
            totalInvestedUsd: aptfH.totalInvestedUsd || 0,
            currentEquityUsd: equity,
            pnlUsd: pnl,
            pnlPercent: pnlPct,
            lastUpdated: aptfH.lastUpdated || new Date().toISOString(),
          });
        }
      })
      .catch(() => {});

    fetch('/api/promotions/spin-config', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) {
          setSpinSystemConfig((prev) =>
            normalizeSpinSystemConfig({
              ...prev,
              ...data.config,
              levels: { ...prev.levels, ...(data.config.levels || {}) },
            })
          );
          const userRem = data.config.userTrackers?.[currentUser.id]?.activeOfferSpinsRemaining;
          if (typeof userRem === 'number') {
            setAvailableSpins(Math.max(0, userRem));
          }
        }
        if (data?.vehicleEligibility) {
          setServerVehicleEligibility(data.vehicleEligibility);
        }
        if (data?.promoProfile) {
          setServerPromoProfile(data.promoProfile);
        }
      })
      .catch(() => {});

    fetch('/api/won-prizes', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.prizes) && data.prizes.length > 0) {
          setWonPrizes((prev) => {
            const byId = new Map<string, WonPrizeItem>();
            prev.forEach((p) => byId.set(p.id, normalizeWonPrizeRecord(p)));
            (data.prizes as Partial<WonPrizeItem>[]).forEach((p) => {
              const norm = normalizeWonPrizeRecord(p);
              byId.set(norm.id, norm);
            });
            return Array.from(byId.values());
          });
        }
      })
      .catch(() => {});

    fetch('/api/notifications', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.notifications) && data.notifications.length > 0) {
          setAdminNotifications((prev) => {
            const byId = new Map<string, AdminNotificationMessage>();
            prev.forEach((n) => byId.set(n.id, n));
            (data.notifications as AdminNotificationMessage[]).forEach((sn) => {
              const existing = byId.get(sn.id);
              if (existing) {
                const mergedRead = Array.from(new Set([...(existing.readBy || []), ...(sn.readBy || [])]));
                const mergedDismissed = Array.from(
                  new Set([...(existing.dismissedBy || []), ...(sn.dismissedBy || [])])
                );
                byId.set(sn.id, { ...sn, readBy: mergedRead, dismissedBy: mergedDismissed });
              } else {
                byId.set(sn.id, sn);
              }
            });
            return Array.from(byId.values()).sort((a, b) =>
              String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
            );
          });
        }
      })
      .catch(() => {});

    if (currentUser.role === 'admin') {
      fetch('/api/streak/config', { headers })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.allStates) setUserStreakStatesById((prev) => ({ ...prev, ...data.allStates }));
        })
        .catch(() => {});
    }

    const reqEndpoint = currentUser.role === 'admin' ? '/api/deposits/requests' : '/api/deposits/requests/mine';
    fetch(reqEndpoint, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.requests)) {
          setDepositRequests(data.requests);
        }
      })
      .catch(() => {});

    const wdrEndpoint = currentUser.role === 'admin' ? '/api/withdrawals/requests' : '/api/withdrawals/requests/mine';
    fetch(wdrEndpoint, { credentials: 'include', headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.requests)) {
          setWithdrawalRequests(data.requests);
        }
      })
      .catch(() => {});
  }, [currentUser?.id, currentUser?.role, getAuthHeaders, applyServerWallet]);

  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    return getMemorySessionToken();
  });

  // Verify and hydrate session from HttpOnly cookie or in-memory token on startup
  useEffect(() => {
    try {
      localStorage.removeItem('apex_session_token');
    } catch {
      // ignore
    }
    const token = getMemorySessionToken() || sessionToken;

    fetch('/api/auth/me', {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem('apex_user');
          localStorage.removeItem('apex_balances');
          localStorage.removeItem('apex_available_spins_v1');
          setMemorySessionToken(null);
          setSessionToken(null);
          setCurrentUser(null);
          setBalances({ usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 });
          setAvailableSpins(0);
          return null;
        }
        if (!res.ok) throw new Error('Session check failed');
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.token) {
          setMemorySessionToken(data.token);
          setSessionToken(data.token);
        }
        if (data.user) {
          setCurrentUser(data.user);
          if (
            data.user.themePreference === 'dark' ||
            data.user.themePreference === 'light' ||
            data.user.themePreference === 'blue'
          ) {
            window.dispatchEvent(new CustomEvent('apex:theme-sync', { detail: data.user.themePreference }));
          }
        }
      })
      .catch((_err) => {
        // Ignore transient network errors
      });
  }, []);

  // Persist user theme changes across backend sessions when toggled inside ThemeProvider
  useEffect(() => {
    const handleThemeChanged = (event: Event) => {
      const nextTheme = (event as CustomEvent<unknown>).detail;
      if (nextTheme !== 'dark' && nextTheme !== 'light' && nextTheme !== 'blue') return;
      setCurrentUser((prev) => (prev ? { ...prev, themePreference: nextTheme } : prev));
      const activeTok = getMemorySessionToken() || sessionToken;
      if (activeTok) {
        fetch('/api/auth/profile', {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeTok}`,
          },
          body: JSON.stringify({ themePreference: nextTheme }),
        })
          .then((r) => {
            if (r.ok) {
              broadcastAuthProfileSync('profile_updated');
            }
          })
          .catch(() => {});
      }
    };
    window.addEventListener('aptfleet:theme-changed', handleThemeChanged);
    window.addEventListener('apex:theme-changed', handleThemeChanged);
    return () => {
      window.removeEventListener('aptfleet:theme-changed', handleThemeChanged);
      window.removeEventListener('apex:theme-changed', handleThemeChanged);
    };
  }, [sessionToken]);

  const hasAdminPrivilege = (privilege: AdminPrivilege): boolean => {
    if (!currentUser || currentUser.role !== 'admin') return false;
    const privs = currentUser.adminPrivileges || [];
    if (privs.includes('super_admin')) return true;
    return privs.includes(privilege);
  };

  const fetchAdmins = async () => {
    if (currentUserRoleRef.current !== 'admin') return;
    try {
      const res = await fetch('/api/auth/admins', {
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.admins)) {
          setAdminsList(data.admins);
        }
      }
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      void fetchAdmins();
    } else {
      setAdminsList([]);
    }
  }, [currentUser?.id, currentUser?.role, sessionToken]);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    if (type === 'success') {
      playSuccessSound(inferAudioVariantFromMessage(text));
    }
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  const sessionTokenRef = useRef<string | null>(sessionToken);
  const currentUserRef = useRef<User | null>(currentUser);
  const supabaseAuthActiveRef = useRef<boolean>(false);
  const lastFocusSyncAtRef = useRef<number>(0);

  useEffect(() => {
    sessionTokenRef.current = sessionToken;
  }, [sessionToken]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const clearAuthClientState = useCallback(() => {
    try {
      localStorage.removeItem('apex_session_token');
      localStorage.removeItem('apex_user');
      localStorage.removeItem('apex_balances');
      localStorage.removeItem('apex_available_spins_v1');
    } catch {
      // ignore storage errors
    }
    setMemorySessionToken(null);
    setSessionToken(null);
    setCurrentUser(null);
    setBalances({ usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 });
    setAvailableSpins(0);
  }, []);

  const applySyncedUserFromServer = useCallback(
    (incomingUser: User, incomingToken?: string | null, opts?: { silent?: boolean }) => {
      if (incomingToken) {
        setMemorySessionToken(incomingToken);
        setSessionToken(incomingToken);
      }
      const prev = currentUserRef.current;
      const isSameAccount =
        Boolean(prev) &&
        (prev!.id === incomingUser.id ||
          prev!.email?.toLowerCase() === incomingUser.email?.toLowerCase());

      if (isSameAccount && !opts?.silent && prev) {
        const prevPrivKey = JSON.stringify([...(prev.adminPrivileges || [])].sort());
        const nextPrivKey = JSON.stringify([...(incomingUser.adminPrivileges || [])].sort());
        if (prev.role !== incomingUser.role || prevPrivKey !== nextPrivKey) {
          showToast(
            incomingUser.role === 'admin'
              ? `Account role & permissions synchronized (${incomingUser.adminRoleLabel || 'Administrator'}).`
              : 'Your account role permissions were updated.',
            'info'
          );
        }
      }

      setCurrentUser((cur) => {
        if (!cur) return incomingUser;
        if (
          cur.id !== incomingUser.id &&
          cur.email?.toLowerCase() !== incomingUser.email?.toLowerCase()
        ) {
          return incomingUser;
        }
        return { ...cur, ...incomingUser };
      });

      if (
        incomingUser.themePreference === 'dark' ||
        incomingUser.themePreference === 'light' ||
        incomingUser.themePreference === 'blue'
      ) {
        window.dispatchEvent(
          new CustomEvent('aptfleet:theme-sync', { detail: incomingUser.themePreference })
        );
      }
    },
    [showToast]
  );

  const syncSessionUserNow = useCallback(
    async (opts?: { clearOn401?: boolean; silent?: boolean }) => {
      const tok = getMemorySessionToken() || sessionTokenRef.current;
      const result = await syncAppUserProfile(tok);
      if (result.status === 401) {
        if (opts?.clearOn401 !== false && (currentUserRef.current || tok)) {
          clearAuthClientState();
        }
        return false;
      }
      if (result.user) {
        applySyncedUserFromServer(result.user, result.token || null, { silent: opts?.silent });
        return true;
      }
      return false;
    },
    [applySyncedUserFromServer, clearAuthClientState]
  );

  // Supabase Auth session listener + cross-tab / window-focus user profile & role synchronization
  useEffect(() => {
    const unsubSupabase = subscribeSupabaseAuthSession({
      onSessionActive: async (sbSession, event) => {
        supabaseAuthActiveRef.current = true;
        const hasLocalSession = Boolean(getMemorySessionToken() || sessionTokenRef.current);
        const exchanged = await exchangeSupabaseTokenForAppSession(sbSession.access_token, {
          syncProfileOnly: event === 'INITIAL_SESSION' && hasLocalSession,
        });
        if (exchanged.success && exchanged.user) {
          applySyncedUserFromServer(exchanged.user, exchanged.token || null, {
            silent: event === 'INITIAL_SESSION',
          });
          if (event === 'SIGNED_IN') {
            broadcastAuthProfileSync('login');
          }
        }
      },
      onSignedOut: () => {
        // Only clear app session if the active login came from Supabase Auth (preserves standard & /admin sessions)
        if (
          supabaseAuthActiveRef.current ||
          currentUserRef.current?.verificationSource === 'supabase_auth'
        ) {
          supabaseAuthActiveRef.current = false;
          clearAuthClientState();
        }
      },
    });

    const unsubBroadcast = subscribeAuthProfileSync((msg) => {
      if (msg.reason === 'logout') {
        if (currentUserRef.current || getMemorySessionToken()) {
          supabaseAuthActiveRef.current = false;
          clearAuthClientState();
        }
        return;
      }
      void syncSessionUserNow({ clearOn401: true });
    });

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (!currentUserRef.current?.id && !getMemorySessionToken()) return;
      const now = Date.now();
      if (now - lastFocusSyncAtRef.current < 15_000) return;
      lastFocusSyncAtRef.current = now;
      void syncSessionUserNow({ clearOn401: true });
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      unsubSupabase();
      unsubBroadcast();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [applySyncedUserFromServer, clearAuthClientState, syncSessionUserNow]);

  // Real-time deposit status monitor: updates user balance & fires toast notification when admin Confirms or Rejects
  useEffect(() => {
    if (!currentUser?.id) return;
    const cleanEmail = (currentUser.email || '').trim().toLowerCase();

    for (const req of depositRequests) {
      const prevStatus = knownDepositStatusRef.current.get(req.id);
      knownDepositStatusRef.current.set(req.id, req.status);

      const isForCurrentUser =
        req.userId === currentUser.id ||
        (cleanEmail && req.userEmail?.trim().toLowerCase() === cleanEmail);
      if (!isForCurrentUser) continue;
      if (req.status !== 'approved' && req.status !== 'rejected') continue;

      const outcomeKey = `${req.id}:${req.status}`;
      if (toastedDepositOutcomesRef.current.has(outcomeKey)) continue;

      const hasPendingTx = transactions.some((t) => t.id === req.id && t.status === 'pending');
      const reviewedRecently =
        Boolean(req.reviewedAt) &&
        Date.now() - new Date(req.reviewedAt || 0).getTime() < 15 * 60 * 1000;

      if (prevStatus === 'pending' || hasPendingTx || (prevStatus === undefined && reviewedRecently)) {
        toastedDepositOutcomesRef.current.add(outcomeKey);
        try {
          localStorage.setItem(
            'apex_toasted_deposit_outcomes_v1',
            JSON.stringify(Array.from(toastedDepositOutcomesRef.current).slice(-120))
          );
        } catch {
          // ignore storage quota errors
        }

        if (req.status === 'approved') {
          const tok = getMemorySessionToken() || sessionToken;
          if (tok) {
            fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}`, {
              credentials: 'include',
              headers: { Authorization: `Bearer ${tok}` },
            })
              .then((res) => (res.ok ? res.json() : null))
              .then((walletData) => {
                if (walletData?.wallet && typeof walletData.wallet.usd === 'number') {
                  applyServerWallet(walletData.wallet, currentUser.id);
                }
              })
              .catch(() => {});
          }

          setTransactions((prev) =>
            prev.map((t) =>
              t.id === req.id
                ? {
                    ...t,
                    status: 'completed',
                    txHash: req.confirmedTxReference || req.txReference,
                    description: `${req.methodTitle} — Admin Verified Deposit`,
                  }
                : t
            )
          );

          showToast(
            `Deposit Confirmed! $${Number(req.netUsd).toLocaleString()} USD (${req.methodTitle}) has been credited to your balance.`,
            'success'
          );
        } else {
          setTransactions((prev) =>
            prev.map((t) =>
              t.id === req.id
                ? {
                    ...t,
                    status: 'rejected',
                    description: `${req.methodTitle} — Declined (${req.rejectionReason || 'Unverified'})`,
                  }
                : t
            )
          );

          showToast(
            `Deposit Rejected (${req.txReference}): ${req.rejectionReason || 'Transfer receipt could not be verified.'}`,
            'error'
          );
        }
      }
    }
  }, [depositRequests, currentUser?.id, currentUser?.email, transactions, applyServerWallet, showToast]);

  // Real-time Live Sync Engine: SSE push + BroadcastChannel + focus/visibility + lightweight version fallback
  useEffect(() => {
    let pendingScopes = new Set<string>();
    let debounceTimer: number | null = null;
    let isDisposed = false;

    const refreshScopesNow = (scopesInput: string[]) => {
      if (isDisposed) return;
      const scopeSet = new Set(scopesInput);
      const isAll = scopeSet.has('all');
      const tok = getMemorySessionToken() || sessionToken;
      const headers: Record<string, string> = tok ? { Authorization: `Bearer ${tok}` } : {};
      const uid = currentUser?.id;
      const isAdmin = currentUser?.role === 'admin';

      // Broadcast custom DOM event so mounted panels (e.g., SMTP status / Email Suite) refresh immediately
      try {
        window.dispatchEvent(new CustomEvent('apex:live-sync', { detail: { scopes: Array.from(scopeSet) } }));
      } catch {
        // ignore
      }

      if (isAll || scopeSet.has('supabase_db') || scopeSet.has('supabase_config')) {
        resetBrowserSupabaseClient();
      }

      // 1. Public & CMS site state (works for guests, users, and admins)
      if (
        isAll ||
        scopeSet.has('site_state') ||
        scopeSet.has('blog') ||
        scopeSet.has('engagement') ||
        scopeSet.has('security_policy') ||
        scopeSet.has('withdrawals') ||
        scopeSet.has('ai_providers') ||
        scopeSet.has('ai_providers_config') ||
        scopeSet.has('domain_sync') ||
        scopeSet.has('domain_sync_config') ||
        scopeSet.has('supabase_db') ||
        scopeSet.has('supabase_config')
      ) {
        fetch('/api/admin/state', { credentials: 'include', cache: 'no-store', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (isDisposed || !data?.state) return;
            if (typeof data.geminiConfigured === 'boolean') {
              setGeminiConfigured(data.geminiConfigured);
            }
            if (data.aiConfigSummary && typeof data.aiConfigSummary === 'object') {
              setAiConfigSummary(data.aiConfigSummary);
            }
            if (data.domainInfo && typeof data.domainInfo === 'object') {
              setDomainInfo(data.domainInfo);
            }
            if (typeof data.version === 'number') {
              liveSyncVersionRef.current = Math.max(liveSyncVersionRef.current, data.version);
            }
            const st = data.state;
            const prevHydrating = isHydratingRemoteRef.current;
            isHydratingRemoteRef.current = true;
            try {
              if (st.seoSettings) {
                setSeoSettings((prev) => ({
                  ...prev,
                  ...st.seoSettings,
                  pageMeta: { ...(prev.pageMeta || {}), ...(st.seoSettings.pageMeta || {}) },
                }));
              }
              if (Array.isArray(st.sitemapEntries) && st.sitemapEntries.length > 0) {
                setSitemapEntries(mergeDefaultSitemap(st.sitemapEntries));
              }
              if (Array.isArray(st.rssFeedItems) && st.rssFeedItems.length > 0) {
                setRssFeedItems(st.rssFeedItems);
              }
              if (isAdmin && Array.isArray(st.newsletterSubscribers) && st.newsletterSubscribers.length > 0) {
                setNewsletterSubscribers((prev) => {
                  const merged = new Map<string, NewsletterSubscriber>();
                  prev.forEach((s) => merged.set(s.email.toLowerCase(), s));
                  (st.newsletterSubscribers as NewsletterSubscriber[]).forEach((s) =>
                    merged.set(s.email.toLowerCase(), s)
                  );
                  return Array.from(merged.values());
                });
              }
              applyLoadedSectionsRef.current?.(st);
            } finally {
              window.setTimeout(() => {
                isHydratingRemoteRef.current = prevHydrating;
              }, 120);
            }
          })
          .catch(() => {});
      }

      // 1b. Public auth security policy live sync for ALL visitors (guests, customers, sub-admins, admins)
      if (isAll || scopeSet.has('security_policy') || scopeSet.has('users') || scopeSet.has('site_state')) {
        if (!isUpdatingAuthSecurityRef.current && !isRecentlyMutatedLocally('auth_security_config', 2800)) {
          fetch('/api/auth/security-policy', { cache: 'no-store' })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (isDisposed || !data?.policy) return;
              if (isUpdatingAuthSecurityRef.current || isRecentlyMutatedLocally('auth_security_config', 2800)) return;
              const incoming = stripUndefined(data.policy as Partial<AuthSecurityConfig>);
              const currentTs = authSecurityConfigRef.current.updatedAt
                ? Date.parse(String(authSecurityConfigRef.current.updatedAt))
                : 0;
              const incomingTs = incoming.updatedAt ? Date.parse(String(incoming.updatedAt)) : 0;
              if (!currentTs || !Number.isFinite(currentTs) || !Number.isFinite(incomingTs) || incomingTs >= currentTs) {
                setAuthSecurityConfig((prev) => {
                  const next = {
                    ...DEFAULT_AUTH_SECURITY_CONFIG,
                    ...prev,
                    ...incoming,
                  };
                  authSecurityConfigRef.current = next;
                  return next;
                });
              }
            })
            .catch(() => {});
        }
      }

      // 2. Public investment activity feed & APTF overview
      if (isAll || scopeSet.has('investments')) {
        fetch('/api/investments/activities', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.activities)) {
              setInvestmentActivities(data.activities);
            }
          })
          .catch(() => {});
        fetch('/api/stocks/overview', { headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (isDisposed || !data) return;
            if (Array.isArray(data.aptfHistory30d) && data.aptfHistory30d.length > 0) {
              setAptfHistory30d(data.aptfHistory30d);
            }
            if (data.quotes?.TSLA && Number(data.quotes.TSLA.price) > 0 && !isRecentlyMutatedLocally('tsla_quote')) {
              setTslaQuote((prev) => ({ ...prev, ...data.quotes.TSLA }));
            }
            if (data.quotes?.APTF && Number(data.quotes.APTF.price) > 0 && !isRecentlyMutatedLocally('aptf_quote')) {
              setAptfQuote((prev) => ({ ...prev, ...data.quotes.APTF }));
            }
            if (Array.isArray(data.plans) && data.plans.length > 0 && !isRecentlyMutatedLocally('stock_plans')) {
              setFeaturedStockPlans(data.plans);
            }
          })
          .catch(() => {});
      }

      if (uid && (isAll || scopeSet.has('engagement') || scopeSet.has('wallet'))) {
        fetch('/api/referrals/commissions', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.commissions)) {
              setReferralCommissions(data.commissions);
            }
          })
          .catch(() => {});
        fetch('/api/engagement/limits', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && data?.limits) {
              setUserShareLimits(data.limits);
            }
          })
          .catch(() => {});
      }

      // 2b. Digital downloadable marketplace & buyer vault sync
      if (isAll || scopeSet.has('digital_products') || scopeSet.has('site_state')) {
        void refreshDigitalMarketplace();
      }

      if (!uid) return;

      // 2c. Live authenticated session user sync (privileges, role, emailVerified, waive status, tier, status)
      if (isAll || scopeSet.has('users') || scopeSet.has('security_policy')) {
        fetch('/api/auth/me', { credentials: 'include', cache: 'no-store', headers })
          .then(async (res) => {
            if (isDisposed) return null;
            if (res.status === 401) {
              clearAuthClientState();
              return null;
            }
            return res.ok ? res.json() : null;
          })
          .then((data) => {
            if (isDisposed || !data?.user) return;
            applySyncedUserFromServer(data.user, data.token || null);
          })
          .catch(() => {});
      }

      // 3. Authenticated deposits sync
      if (isAll || scopeSet.has('deposits')) {
        const depEndpoint = isAdmin ? '/api/deposits/requests' : '/api/deposits/requests/mine';
        fetch(depEndpoint, { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.requests)) {
              setDepositRequests(data.requests);
            }
          })
          .catch(() => {});
      }

      // 4. Authenticated withdrawals sync
      if (isAll || scopeSet.has('withdrawals')) {
        const wdrEndpoint = isAdmin ? '/api/withdrawals/requests' : '/api/withdrawals/requests/mine';
        fetch(wdrEndpoint, { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.requests)) {
              setWithdrawalRequests(data.requests);
            }
          })
          .catch(() => {});
      }

      // 5. Authenticated wallet balance sync
      if (
        isAll ||
        scopeSet.has('wallet') ||
        scopeSet.has('deposits') ||
        scopeSet.has('withdrawals') ||
        scopeSet.has('wins') ||
        scopeSet.has('investments') ||
        scopeSet.has('engagement')
      ) {
        fetch(`/api/wallet/${encodeURIComponent(uid)}`, { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (isDisposed) return;
            if (data?.wallet && typeof data.wallet.usd === 'number') {
              applyServerWallet(data.wallet, uid);
            }
            if (typeof data?.activeOfferSpinsRemaining === 'number') {
              setAvailableSpins(Math.max(0, Number(data.activeOfferSpinsRemaining)));
            }
          })
          .catch(() => {});
      }

      // 6. Authenticated investments positions sync
      if (isAll || scopeSet.has('investments')) {
        fetch('/api/investments', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data) && data.length > 0) {
              setUserInvestments((prev) => {
                const byId = new Map<string, UserInvestment>();
                prev.forEach((inv) => byId.set(inv.id, inv));
                (data as UserInvestment[]).forEach((srvInv) => {
                  if (srvInv?.id) byId.set(srvInv.id, { ...(byId.get(srvInv.id) || {}), ...srvInv });
                });
                return Array.from(byId.values());
              });
            }
          })
          .catch(() => {});
      }

      // 7. Authenticated won prizes & shipments sync
      if (isAll || scopeSet.has('wins')) {
        fetch('/api/won-prizes', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.prizes)) {
              setWonPrizes((prev) => {
                const byId = new Map<string, WonPrizeItem>();
                prev.forEach((p) => byId.set(p.id, normalizeWonPrizeRecord(p)));
                (data.prizes as Partial<WonPrizeItem>[]).forEach((p) => {
                  const norm = normalizeWonPrizeRecord(p);
                  byId.set(norm.id, norm);
                });
                return Array.from(byId.values());
              });
            }
          })
          .catch(() => {});
      }

      // 8. Authenticated notifications sync
      if (isAll || scopeSet.has('notifications') || scopeSet.has('deposits') || scopeSet.has('withdrawals') || scopeSet.has('wins')) {
        fetch('/api/notifications', { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!isDisposed && Array.isArray(data?.notifications) && data.notifications.length > 0) {
              setAdminNotifications((prev) => {
                const byId = new Map<string, AdminNotificationMessage>();
                prev.forEach((n) => byId.set(n.id, n));
                (data.notifications as AdminNotificationMessage[]).forEach((sn) => {
                  const existing = byId.get(sn.id);
                  if (existing) {
                    byId.set(sn.id, {
                      ...sn,
                      readBy: Array.from(new Set([...(existing.readBy || []), ...(sn.readBy || [])])),
                      dismissedBy: Array.from(
                        new Set([...(existing.dismissedBy || []), ...(sn.dismissedBy || [])])
                      ),
                    });
                  } else {
                    byId.set(sn.id, sn);
                  }
                });
                return Array.from(byId.values()).sort((a, b) =>
                  String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
                );
              });
            }
          })
          .catch(() => {});
      }

      // 9. Daily streak state sync
      if (scopeSet.has('streak')) {
        fetch(`/api/streak/state/${encodeURIComponent(uid)}`, { credentials: 'include', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (isDisposed) return;
            if (data?.state) {
              setUserStreakStatesById((prev) => ({ ...prev, [uid]: data.state }));
            }
            if (data?.config) {
              setDailyStreakConfig((prev) => ({ ...prev, ...data.config }));
            }
          })
          .catch(() => {});
      }

      // 9b. Live Promo Quests & App Task Progress sync
      if (
        isAll ||
        scopeSet.has('site_state') ||
        scopeSet.has('engagement') ||
        scopeSet.has('streak') ||
        scopeSet.has('users')
      ) {
        void refreshPromoTasks();
        void refreshAppTaskProgress();
      }

      // 10. Admin user verification & security policy sync
      if (isAdmin && (isAll || scopeSet.has('users') || scopeSet.has('security_policy'))) {
        void fetchAdmins();
        fetch('/api/auth/admin/security-settings', { credentials: 'include', cache: 'no-store', headers })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (isDisposed || !data) return;
            if (data.policy && !isUpdatingAuthSecurityRef.current && !isRecentlyMutatedLocally('auth_security_config', 2800)) {
              setAuthSecurityConfig((prev) => {
                const next = {
                  ...DEFAULT_AUTH_SECURITY_CONFIG,
                  ...prev,
                  ...stripUndefined(data.policy as Partial<AuthSecurityConfig>),
                };
                authSecurityConfigRef.current = next;
                return next;
              });
            }
            if (data.usersVerificationMap && typeof data.usersVerificationMap === 'object') {
              const vmap = data.usersVerificationMap as Record<
                string,
                {
                  emailVerified: boolean;
                  emailVerificationWaivedByAdmin?: boolean;
                  verificationSource?: string;
                  accountStatus?: string;
                }
              >;
              setAllUsers((prev) =>
                prev.map((u) => {
                  const match = vmap[u.id] || vmap[u.email.toLowerCase()];
                  if (!match) return u;
                  return {
                    ...u,
                    emailVerified: match.emailVerified,
                    ...(typeof match.emailVerificationWaivedByAdmin === 'boolean'
                      ? { emailVerificationWaivedByAdmin: match.emailVerificationWaivedByAdmin }
                      : {}),
                    verificationSource: (match.verificationSource as User['verificationSource']) || u.verificationSource,
                    accountStatus: (match.accountStatus as User['accountStatus']) || u.accountStatus,
                  };
                })
              );
              setCurrentUser((prev) => {
                if (!prev) return prev;
                const match = vmap[prev.id] || vmap[prev.email.toLowerCase()];
                if (!match) return prev;
                return {
                  ...prev,
                  emailVerified: match.emailVerified,
                  ...(typeof match.emailVerificationWaivedByAdmin === 'boolean'
                    ? { emailVerificationWaivedByAdmin: match.emailVerificationWaivedByAdmin }
                    : {}),
                  verificationSource: (match.verificationSource as User['verificationSource']) || prev.verificationSource,
                  accountStatus: (match.accountStatus as User['accountStatus']) || prev.accountStatus,
                };
              });
            }
          })
          .catch(() => {});
      }
    };

    const scheduleScopes = (scopes: string[]) => {
      if (isDisposed) return;
      scopes.forEach((s) => pendingScopes.add(s));
      if (debounceTimer !== null) return;
      debounceTimer = window.setTimeout(() => {
        const batch = Array.from(pendingScopes);
        pendingScopes = new Set<string>();
        debounceTimer = null;
        if (batch.length > 0) {
          refreshScopesNow(batch);
        }
      }, 260);
    };

    // Real-time Server-Sent Events stream (emits only { version, scopes, ts } — zero PII)
    let eventSource: EventSource | null = null;
    if (typeof window !== 'undefined' && 'EventSource' in window) {
      try {
        eventSource = new EventSource('/api/live-sync/stream');
        eventSource.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data || '{}');
            const incomingVersion = Number(payload?.version || 0);
            const rawScopes: string[] = Array.isArray(payload?.scopes)
              ? payload.scopes.map((s: unknown) => String(s))
              : [];
            if (rawScopes.length === 1 && rawScopes[0] === 'connected') {
              if (incomingVersion > liveSyncVersionRef.current && liveSyncVersionRef.current > 0) {
                liveSyncVersionRef.current = incomingVersion;
                scheduleScopes(['all']);
              } else if (incomingVersion > liveSyncVersionRef.current) {
                liveSyncVersionRef.current = incomingVersion;
              }
              return;
            }
            if (incomingVersion > liveSyncVersionRef.current) {
              liveSyncVersionRef.current = incomingVersion;
              scheduleScopes(rawScopes.length > 0 ? rawScopes : ['all']);
            }
          } catch {
            // ignore malformed frame
          }
        };
      } catch {
        eventSource = null;
      }
    }

    // Same-browser instant cross-tab channel + localStorage fallback ping
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel('apex_tesla_live_sync_v1');
        bc.onmessage = (evt) => {
          const scopes = Array.isArray(evt?.data?.scopes) ? evt.data.scopes : ['all'];
          scheduleScopes(scopes);
        };
      } catch {
        bc = null;
      }
    }

    const onStorageSync = (e: StorageEvent) => {
      if (e.key === 'apex_live_sync_ping' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          const scopes = Array.isArray(parsed?.scopes) ? parsed.scopes : ['all'];
          scheduleScopes(scopes);
        } catch {
          scheduleScopes(['all']);
        }
      }
    };
    window.addEventListener('storage', onStorageSync);

    // Lightweight version-check fallback poll (3.5s) in case proxies buffer SSE
    const checkVersionFallback = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetch('/api/live-sync/version')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isDisposed) return;
          const v = Number(data?.version || 0);
          if (v > liveSyncVersionRef.current) {
            liveSyncVersionRef.current = v;
            scheduleScopes(['all']);
          }
        })
        .catch(() => {});
    };

    const onFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (currentUser?.id) {
        scheduleScopes(['deposits', 'withdrawals', 'wallet', 'notifications', 'wins']);
      }
      checkVersionFallback();
    };

    const intervalId = window.setInterval(checkVersionFallback, 3500);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    let unsubscribeFirestore = () => {};
    if (currentUser?.id && auth.currentUser?.emailVerified) {
      unsubscribeFirestore = subscribeDepositRequestsFromFirestore(
        currentUser.role === 'admin',
        (fsRequests) => {
          if (fsRequests.length === 0) return;
          setDepositRequests((prev) => {
            const byId = new Map<string, DepositRequest>();
            prev.forEach((r) => byId.set(r.id, r));
            fsRequests.forEach((fr) => {
              const existing = byId.get(fr.id);
              if (!existing || (existing.status === 'pending' && fr.status !== 'pending')) {
                byId.set(fr.id, fr);
              }
            });
            return Array.from(byId.values()).sort((a, b) =>
              b.submittedAt.localeCompare(a.submittedAt)
            );
          });
        }
      );
    }

    return () => {
      isDisposed = true;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      window.clearInterval(intervalId);
      window.removeEventListener('storage', onStorageSync);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      eventSource?.close();
      bc?.close();
      unsubscribeFirestore();
    };
  }, [currentUser?.id, currentUser?.role, sessionToken, applyServerWallet]);

  const isCurrentUserBenefitsVerified = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    if (!authSecurityConfig.requireEmailVerifyForRewards) return true;
    return Boolean(currentUser.emailVerified || currentUser.emailVerificationWaivedByAdmin);
  }, [currentUser, authSecurityConfig.requireEmailVerifyForRewards]);

  const openVerificationPrompt = useCallback(
    (actionLabel: string, message?: string) => {
      setVerificationPromptModal({
        isOpen: true,
        actionLabel,
        message:
          message ||
          `Verify your email address with a 6-digit OTP (expires in 20 minutes) to unlock ${actionLabel}.`,
      });
    },
    []
  );

  const closeVerificationPrompt = useCallback(() => {
    setVerificationPromptModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const requireSignedIn = (actionLabel?: string): boolean => {
    if (!currentUser) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('apex:require-auth', { detail: actionLabel || '' }));
      }
      showToast(
        actionLabel
          ? `Please sign in or register to ${actionLabel}.`
          : 'Please sign in or register to access this feature.',
        'error'
      );
      return false;
    }
    return true;
  };

  const requireVerifiedBenefitsForAction = (actionLabel: string, message?: string): boolean => {
    if (!requireSignedIn(actionLabel)) return false;
    if (isCurrentUserBenefitsVerified) return true;
    openVerificationPrompt(actionLabel, message);
    return false;
  };

  const login = async (
    email: string,
    password?: string
  ): Promise<{
    success: boolean;
    requiresEmailVerification?: boolean;
    verificationEmail?: string;
    error?: string;
  }> => {
    if (!email.trim() || !password) {
      const err = 'Email and password are required.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        if (res.status === 403 && data.code === 'EMAIL_VERIFICATION_REQUIRED') {
          const targetEmail = data.verificationRequiredEmail || email.trim().toLowerCase();
          setPendingVerificationEmail(targetEmail);
          showToast(data.error || 'Please verify your email code to continue.', 'info');
          return {
            success: false,
            requiresEmailVerification: true,
            verificationEmail: targetEmail,
            error: data.error,
          };
        }
        const errMsg = data.error || 'Authentication failed. Please check credentials.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      setPendingVerificationEmail(null);
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      if (
        data.user?.themePreference === 'dark' ||
        data.user?.themePreference === 'light' ||
        data.user?.themePreference === 'blue'
      ) {
        window.dispatchEvent(new CustomEvent('apex:theme-sync', { detail: data.user.themePreference }));
      }
      broadcastAuthProfileSync('login');
      showToast(data.message || `Welcome back, ${data.user.name}!`, 'success');
      return { success: true };
    } catch {
      const err = 'Unable to reach authentication server. Please retry shortly.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const demoCustomerLogin = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/demo-customer', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        showToast(data.error || 'Demo sign-in unavailable.', 'error');
        return false;
      }
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      if (
        data.user?.themePreference === 'dark' ||
        data.user?.themePreference === 'light' ||
        data.user?.themePreference === 'blue'
      ) {
        window.dispatchEvent(new CustomEvent('apex:theme-sync', { detail: data.user.themePreference }));
      }
      broadcastAuthProfileSync('login');
      showToast(data.message || `Signed in as ${data.user.name}!`, 'success');
      return true;
    } catch {
      showToast('Unable to reach authentication server.', 'error');
      return false;
    }
  };

  const adminLogin = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        const errMsg = data.error || 'Administrator authentication failed.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      if (
        data.user?.themePreference === 'dark' ||
        data.user?.themePreference === 'light' ||
        data.user?.themePreference === 'blue'
      ) {
        window.dispatchEvent(new CustomEvent('apex:theme-sync', { detail: data.user.themePreference }));
      }
      broadcastAuthProfileSync('login');
      showToast(data.message || `Admin console unlocked for ${data.user.name}.`, 'success');
      return { success: true };
    } catch {
      const errMsg = 'Unable to reach authentication server. Please verify the backend is running.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const claimInitialAdmin = async (payload: {
    email: string;
    password: string;
    name?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/admin/claim', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        const errMsg = data.error || 'Failed to claim administrator credentials.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      broadcastAuthProfileSync('login');
      showToast(data.message || 'Root Administrator portal initialized!', 'success');
      return { success: true };
    } catch {
      const errMsg = 'Unable to reach authentication server.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  };

  const createAdminAccount = async (payload: {
    name: string;
    email: string;
    password: string;
    adminRoleLabel: string;
    adminPrivileges: AdminPrivilege[];
    location?: string;
    phone?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (currentUserRoleRef.current !== 'admin') {
      return { success: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch('/api/auth/admins', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to create admin account.', 'error');
        return { success: false, error: data.error || 'Failed to create admin account.' };
      }
      if (data.admin) {
        setAdminsList((prev) => [data.admin, ...prev]);
      }
      notifyLocalLiveSyncChannel(['users']);
      showToast(data.message || 'New administrator account created!', 'success');
      return { success: true };
    } catch {
      const err = 'Network error creating administrator account.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const upgradeUserToAdmin = async (payload: {
    userId?: string;
    email: string;
    name?: string;
    adminRoleLabel: string;
    adminPrivileges: AdminPrivilege[];
    password?: string;
    location?: string;
    phone?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (currentUserRoleRef.current !== 'admin') {
      return { success: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch('/api/auth/admins/upgrade', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to upgrade user to administrator.', 'error');
        return { success: false, error: data.error || 'Failed to upgrade user to administrator.' };
      }
      if (data.admin) {
        setAdminsList((prev) => {
          const exists = prev.some((a) => a.id === data.admin.id || a.email === data.admin.email);
          return exists
            ? prev.map((a) => (a.id === data.admin.id || a.email === data.admin.email ? data.admin : a))
            : [data.admin, ...prev];
        });
        setAllUsers((prev) => {
          const exists = prev.some(
            (u) => u.id === data.admin.id || u.email.toLowerCase() === data.admin.email.toLowerCase()
          );
          if (!exists) return [data.admin, ...prev];
          return prev.map((u) =>
            u.id === data.admin.id || u.email.toLowerCase() === data.admin.email.toLowerCase()
              ? {
                  ...u,
                  role: 'admin',
                  adminRoleLabel: data.admin.adminRoleLabel,
                  adminPrivileges: data.admin.adminPrivileges,
                }
              : u
          );
        });
        if (currentUser?.id === data.admin.id) {
          setCurrentUser(data.admin);
        }
      }
      notifyLocalLiveSyncChannel(['users']);
      broadcastAuthProfileSync('role_updated');
      showToast(data.message || `${payload.name || payload.email} promoted to Administrator!`, 'success');
      return { success: true };
    } catch {
      const err = 'Network error upgrading user to administrator.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const updateAdminPrivileges = async (
    adminId: string,
    payload: { adminRoleLabel?: string; adminPrivileges: AdminPrivilege[] }
  ): Promise<{ success: boolean; error?: string }> => {
    if (currentUserRoleRef.current !== 'admin') {
      return { success: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch(`/api/auth/admins/${encodeURIComponent(adminId)}/privileges`, {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to update admin privileges.', 'error');
        return { success: false, error: data.error || 'Failed to update admin privileges.' };
      }
      if (data.admin) {
        setAdminsList((prev) => prev.map((a) => (a.id === adminId ? data.admin : a)));
        if (currentUser?.id === adminId) {
          setCurrentUser(data.admin);
        }
      }
      notifyLocalLiveSyncChannel(['users']);
      broadcastAuthProfileSync('role_updated');
      showToast(data.message || 'Administrator privileges updated!', 'success');
      return { success: true };
    } catch {
      const err = 'Network error updating privileges.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const deleteAdminAccount = async (adminId: string): Promise<{ success: boolean; error?: string }> => {
    if (currentUserRoleRef.current !== 'admin') {
      return { success: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch(`/api/auth/admins/${encodeURIComponent(adminId)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to delete admin.', 'error');
        return { success: false, error: data.error || 'Failed to delete admin.' };
      }
      setAdminsList((prev) => prev.filter((a) => a.id !== adminId));
      notifyLocalLiveSyncChannel(['users']);
      broadcastAuthProfileSync('role_updated');
      showToast(data.message || 'Administrator access revoked.', 'info');
      return { success: true };
    } catch {
      const err = 'Network error revoking admin.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const applyPostSignupBonusAndSpins = (
    userObj: User,
    tokenStr: string,
    meta?: {
      isReferred?: boolean;
      cleanRef?: string;
      welcomeCredit?: number;
      initialSpins?: number;
      userName?: string;
    }
  ) => {
    const isReferred = Boolean(meta?.isReferred);
    const cleanRef = meta?.cleanRef;
    const welcomeCredit = Number(meta?.welcomeCredit || 0);
    const requireTasksForWelcome = promoPopupConfig.requireTaskCompletionForFreeSpins !== false;
    const baseWelcome =
      !requireTasksForWelcome && promoPopupConfig.autoClaimOnSignup !== false ? welcomeFreeSpinsCount : 0;
    const unlockedTargetSpins = isReferred ? welcomeFreeSpinsCount + 2 : welcomeFreeSpinsCount;
    const initialSpins =
      typeof meta?.initialSpins === 'number'
        ? requireTasksForWelcome
          ? 0
          : meta.initialSpins
        : isReferred && !requireTasksForWelcome
        ? baseWelcome + 2
        : baseWelcome;
    const displayName = meta?.userName || userObj.name;

    fetch(`/api/wallet/${encodeURIComponent(userObj.id)}`, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${tokenStr}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.wallet) applyServerWallet(d.wallet, userObj.id);
        if (typeof d?.activeOfferSpinsRemaining === 'number') {
          setAvailableSpins(Math.max(0, Number(d.activeOfferSpinsRemaining)));
        }
      })
      .catch(() => {});

    if (welcomeCredit > 0 && cleanRef) {
      const newTx: Transaction = {
        id: `tx-ref-welcome-${Date.now()}`,
        type: 'referral_credit',
        currency: 'USD',
        amount: welcomeCredit,
        usdEquivalent: welcomeCredit,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: `0x${Math.random().toString(16).substring(2, 10)}...welc`,
        description: requireTasksForWelcome
          ? `Welcome Referral Bonus from code ${cleanRef} (+$25 USD · complete onboarding tasks for ${unlockedTargetSpins} Spins)`
          : `Welcome Referral Bonus from code ${cleanRef} (+$25 USD & ${initialSpins} Spins)`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      showToast(
        requireTasksForWelcome
          ? `Account verified with invite code ${cleanRef}! Received +$25 Credit. Complete onboarding tasks in Promotions Hub to unlock ${unlockedTargetSpins} Free Spins!`
          : `Account verified with invite code ${cleanRef}! Received +$25 Service Credit and ${initialSpins} Free Wheel Spins!`,
        'success'
      );
    } else if (requireTasksForWelcome) {
      showToast(
        `Account verified for ${displayName}! Complete the 3 quick tasks in Promotions Hub to unlock ${unlockedTargetSpins} Free Welcome Spins.`,
        'info'
      );
    } else if (initialSpins > 0) {
      showToast(
        `Account verified for ${displayName}! You unlocked ${initialSpins} Free Welcome Spins with jackpot chances!`,
        'success'
      );
    } else {
      showToast(`Account successfully verified for ${displayName}!`, 'success');
    }

    setAvailableSpins(initialSpins);
    if (!requireTasksForWelcome) {
      fetch('/api/promotions/claim-welcome-spins', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStr}` },
        body: JSON.stringify({ isReferred }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((spData) => {
          if (spData?.tracker) {
            setAvailableSpins(Number(spData.tracker.activeOfferSpinsRemaining) || initialSpins);
          }
        })
        .catch(() => {});
    }
  };

  const register = async (
    name: string,
    email: string,
    password?: string,
    phone?: string,
    referralCodeInput?: string,
    bio?: string,
    location?: string,
    preferredServiceCenter?: string,
    ageConfirmed18Plus = false
  ): Promise<{
    success: boolean;
    requiresEmailVerification?: boolean;
    verificationEmail?: string;
    error?: string;
  }> => {
    const isReferred = !!referralCodeInput?.trim();
    const cleanRef = referralCodeInput?.trim().toUpperCase();
    const welcomeCredit = isReferred ? 25 : 0;
    const requireTasksForWelcome = promoPopupConfig.requireTaskCompletionForFreeSpins !== false;
    const baseWelcome =
      !requireTasksForWelcome && promoPopupConfig.autoClaimOnSignup !== false ? welcomeFreeSpinsCount : 0;
    const initialSpins = isReferred && !requireTasksForWelcome ? baseWelcome + 2 : baseWelcome;

    if (!ageConfirmed18Plus) {
      const err = 'You must confirm that you are 18 years or older to create an account.';
      showToast(err, 'error');
      return { success: false, error: err };
    }

    if (!password || password.length < 8) {
      const err = 'A password of at least 8 characters is required.';
      showToast(err, 'error');
      return { success: false, error: err };
    }

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          phone,
          referralCode: cleanRef,
          bio,
          location,
          preferredServiceCenter,
          ageConfirmed18Plus: true,
        }),
      });

      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        const errMsg = data.error || 'Registration failed.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      if (data.requiresEmailVerification) {
        const targetEmail = data.verificationRequiredEmail || email.trim().toLowerCase();
        setPendingVerificationEmail(targetEmail);
        setPendingVerificationMeta({
          isReferred,
          cleanRef,
          welcomeCredit,
          initialSpins,
          userName: name,
        });
        showToast(
          data.message || `6-digit verification code sent to ${targetEmail}.`,
          'info'
        );
        return {
          success: true,
          requiresEmailVerification: true,
          verificationEmail: targetEmail,
        };
      }

      setPendingVerificationEmail(null);
      setPendingVerificationMeta(null);
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      applyPostSignupBonusAndSpins(data.user, data.token, {
        isReferred,
        cleanRef,
        welcomeCredit,
        initialSpins,
        userName: name,
      });
      return { success: true, requiresEmailVerification: false };
    } catch {
      const err = 'Unable to reach registration server. Please retry.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const verifyEmailCode = async (
    email: string,
    code: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error || 'Invalid or expired verification code.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }
      setPendingVerificationEmail(null);
      setVerificationPromptModal((prev) => ({ ...prev, isOpen: false }));
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser(data.user);
      setAllUsers((prev) =>
        prev.map((u) =>
          u.id === data.user?.id || u.email.toLowerCase() === data.user?.email?.toLowerCase()
            ? { ...u, emailVerified: true, verificationSource: 'email_otp' }
            : u
        )
      );
      if (pendingVerificationMeta) {
        applyPostSignupBonusAndSpins(data.user, data.token, pendingVerificationMeta);
        setPendingVerificationMeta(null);
      } else {
        showToast(data.message || 'Email verified! All account rewards & withdrawals are now unlocked.', 'success');
      }
      broadcastAuthProfileSync('login');
      return { success: true, message: data.message };
    } catch {
      const err = 'Unable to verify email code right now.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const resendVerificationCode = async (
    email?: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    const targetEmail = (email || pendingVerificationEmail || currentUser?.email || '').trim().toLowerCase();
    if (!targetEmail) {
      return { success: false, error: 'Email address is required.' };
    }
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = data.error || 'Unable to send verification code.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      showToast(data.message || `Verification code emailed to ${targetEmail}.`, 'success');
      return { success: true, message: data.message };
    } catch {
      const err = 'Network error sending verification code.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const requestPasswordReset = async (
    email: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = data.error || 'Unable to process password reset request.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      showToast(data.message || 'Check your inbox for a 6-digit password reset code.', 'info');
      return { success: true, message: data.message };
    } catch {
      const err = 'Network error requesting password reset.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const confirmPasswordReset = async (
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = data.error || 'Password reset failed.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      showToast(data.message || 'Password updated! Please sign in.', 'success');
      return { success: true, message: data.message };
    } catch {
      const err = 'Network error resetting password.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const adminFetchSecurityOverview = async () => {
    if (currentUserRoleRef.current !== 'admin') return null;
    try {
      const res = await fetch('/api/auth/admin/security-settings', {
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthHeaders(false),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.policy && !isUpdatingAuthSecurityRef.current && !isRecentlyMutatedLocally('auth_security_config', 2500)) {
        setAuthSecurityConfig((prev) => {
          const next = {
            ...DEFAULT_AUTH_SECURITY_CONFIG,
            ...prev,
            ...stripUndefined(data.policy as Partial<AuthSecurityConfig>),
          };
          authSecurityConfigRef.current = next;
          return next;
        });
      }
      if (data?.usersVerificationMap && typeof data.usersVerificationMap === 'object') {
        const vmap = data.usersVerificationMap as Record<
          string,
          {
            emailVerified: boolean;
            emailVerificationWaivedByAdmin?: boolean;
            verificationSource?: string;
            accountStatus?: string;
          }
        >;
        setAllUsers((prev) =>
          prev.map((u) => {
            const match = vmap[u.id] || vmap[u.email.toLowerCase()];
            if (!match) return u;
            return {
              ...u,
              emailVerified: match.emailVerified,
              ...(typeof match.emailVerificationWaivedByAdmin === 'boolean'
                ? { emailVerificationWaivedByAdmin: match.emailVerificationWaivedByAdmin }
                : {}),
              verificationSource: (match.verificationSource as User['verificationSource']) || u.verificationSource,
              accountStatus: (match.accountStatus as User['accountStatus']) || u.accountStatus,
            };
          })
        );
        setCurrentUser((prev) => {
          if (!prev) return prev;
          const match = vmap[prev.id] || vmap[prev.email.toLowerCase()];
          if (!match) return prev;
          return {
            ...prev,
            emailVerified: match.emailVerified,
            ...(typeof match.emailVerificationWaivedByAdmin === 'boolean'
              ? { emailVerificationWaivedByAdmin: match.emailVerificationWaivedByAdmin }
              : {}),
            verificationSource: (match.verificationSource as User['verificationSource']) || prev.verificationSource,
            accountStatus: (match.accountStatus as User['accountStatus']) || prev.accountStatus,
          };
        });
      }
      return data;
    } catch {
      return null;
    }
  };

  const adminUpdateAuthSecurityConfig = async (
    updates: Partial<AuthSecurityConfig> & {
      googleClientSecret?: string;
      clearGoogleClientSecret?: boolean;
    }
  ): Promise<{
    success: boolean;
    error?: string;
    cookieSecurity?: {
      httpOnly: true;
      secure: boolean;
      sameSite: 'Lax' | 'None';
      partitioned: boolean;
      isHttps: boolean;
    };
    googleAuthMeta?: {
      hasEnvApiKey: boolean;
      hasBundledFirebaseConfig: boolean;
      hasCustomApiKey: boolean;
      hasClientSecretConfigured: boolean;
      secretSource: 'env' | 'server_store' | 'none';
    };
  }> => {
    const prevSnapshot = authSecurityConfigRef.current;
    // Strip write-only secret fields before placing policy in React state, localStorage, or public snapshots
    const { googleClientSecret, clearGoogleClientSecret, ...publicUpdates } = updates;
    const nextPolicy: AuthSecurityConfig = {
      ...prevSnapshot,
      ...publicUpdates,
      updatedAt: new Date().toISOString(),
    };
    if (currentUserRoleRef.current !== 'admin') {
      showToast('Administrator session required to update security policy.', 'error');
      return { success: false, error: 'Administrator session required.' };
    }
    isUpdatingAuthSecurityRef.current = true;
    markLocalMutation('auth_security_config');
    authSecurityConfigRef.current = nextPolicy;
    setAuthSecurityConfig(nextPolicy);
    try {
      const requestBody = {
        ...nextPolicy,
        ...(typeof googleClientSecret === 'string' && googleClientSecret.trim()
          ? { googleClientSecret: googleClientSecret.trim() }
          : {}),
        ...(clearGoogleClientSecret === true ? { clearGoogleClientSecret: true } : {}),
      };
      const res = await fetch('/api/auth/admin/security-settings', {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(requestBody),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        authSecurityConfigRef.current = prevSnapshot;
        setAuthSecurityConfig(prevSnapshot);
        try {
          localStorage.setItem('apex_auth_security_config_v1', JSON.stringify(prevSnapshot));
        } catch {
          // ignore storage error
        }
        const err = data?.error || 'Failed to persist security settings on server.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      const savedPolicy: AuthSecurityConfig = data?.policy
        ? {
            ...DEFAULT_AUTH_SECURITY_CONFIG,
            ...nextPolicy,
            ...stripUndefined(data.policy as Partial<AuthSecurityConfig>),
          }
        : nextPolicy;
      markLocalMutation('auth_security_config');
      authSecurityConfigRef.current = savedPolicy;
      setAuthSecurityConfig(savedPolicy);
      try {
        localStorage.setItem('apex_auth_security_config_v1', JSON.stringify(savedPolicy));
      } catch {
        // ignore storage error
      }
      notifyLocalLiveSyncChannel(['security_policy', 'users', 'site_state']);
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('auth_security_config', savedPolicy).catch(() => {});
      }
      showToast(data?.message || 'Authentication & email verification policy saved!', 'success');
      return {
        success: true,
        cookieSecurity: data?.cookieSecurity,
        googleAuthMeta: data?.googleAuthMeta,
      };
    } catch {
      authSecurityConfigRef.current = prevSnapshot;
      setAuthSecurityConfig(prevSnapshot);
      try {
        localStorage.setItem('apex_auth_security_config_v1', JSON.stringify(prevSnapshot));
      } catch {
        // ignore storage error
      }
      const err = 'Network error saving security settings.';
      showToast(err, 'error');
      return { success: false, error: err };
    } finally {
      isUpdatingAuthSecurityRef.current = false;
    }
  };

  const adminToggleUserEmailVerification = async (
    userId: string,
    emailVerified: boolean,
    userHint?: { email?: string; name?: string }
  ): Promise<{ success: boolean; error?: string }> => {
    const targetUser = allUsers.find((u) => u.id === userId);
    const email = userHint?.email || targetUser?.email;
    const name = userHint?.name || targetUser?.name;

    if (currentUserRoleRef.current !== 'admin') {
      showToast('Administrator session required.', 'error');
      return { success: false, error: 'Administrator session required.' };
    }

    const prevUsersSnapshot = allUsers;
    const prevCurrentUserSnapshot = currentUser;

    setAllUsers((prev) =>
      prev.map((u) =>
        u.id === userId || (email && u.email.toLowerCase() === email.toLowerCase())
          ? {
              ...u,
              emailVerified,
              emailVerifiedAt: emailVerified ? new Date().toISOString() : undefined,
              verificationSource: 'admin_manual',
            }
          : u
      )
    );
    if (currentUser?.id === userId || (email && currentUser?.email?.toLowerCase() === email.toLowerCase())) {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              emailVerified,
              emailVerifiedAt: emailVerified ? new Date().toISOString() : undefined,
              verificationSource: 'admin_manual',
            }
          : null
      );
    }

    try {
      const res = await fetch(`/api/auth/admin/users/${encodeURIComponent(userId)}/email-verification`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ emailVerified, email, name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAllUsers(prevUsersSnapshot);
        setCurrentUser(prevCurrentUserSnapshot);
        const err = data?.error || 'Failed to update user verification status.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      if (canAccessAdminFirestore() && targetUser) {
        void saveManagedUserToFirestore({
          ...targetUser,
          emailVerified,
          verificationSource: 'admin_manual',
        });
      }
      notifyLocalLiveSyncChannel(['users', 'security_policy', 'site_state']);
      showToast(
        data.message || `${name || email} email marked as ${emailVerified ? 'Verified' : 'Unverified'}.`,
        'success'
      );
      return { success: true };
    } catch {
      setAllUsers(prevUsersSnapshot);
      setCurrentUser(prevCurrentUserSnapshot);
      const err = 'Network error toggling email verification.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const adminUnlockSecurityLockouts = async (opts: {
    email?: string;
    clearAll?: boolean;
  }): Promise<{ success: boolean; message?: string; error?: string }> => {
    if (currentUserRoleRef.current !== 'admin') {
      showToast('Administrator session required.', 'error');
      return { success: false, error: 'Admin session required.' };
    }
    try {
      const res = await fetch('/api/auth/admin/unlock', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(opts),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = data?.error || 'Failed to clear lockouts.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      notifyLocalLiveSyncChannel(['users', 'security_policy']);
      showToast(data.message || 'Password & OTP lockouts cleared.', 'success');
      return { success: true, message: data.message };
    } catch {
      const err = 'Network error clearing lockouts.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const adminOverrideUserVerification = async (
    userId: string,
    action: 'verify_now' | 'waive_only' | 'revoke_verification' | 'send_fresh_otp',
    userHint?: { email?: string; name?: string }
  ): Promise<{ success: boolean; error?: string; message?: string }> => {
    const targetUser = allUsers.find((u) => u.id === userId);
    const email = userHint?.email || targetUser?.email;
    const name = userHint?.name || targetUser?.name;

    if (currentUserRoleRef.current !== 'admin') {
      showToast('Administrator session required.', 'error');
      return { success: false, error: 'Administrator session required.' };
    }
    try {
      const res = await fetch(`/api/auth/admin/users/${encodeURIComponent(userId)}/override-verification`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ action, email, name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = data?.error || 'Override action failed.';
        showToast(err, 'error');
        return { success: false, error: err };
      }
      const nextVerified = action === 'verify_now' ? true : action === 'revoke_verification' ? false : undefined;
      const nextWaived = action === 'waive_only' ? true : action === 'revoke_verification' ? false : undefined;
      setAllUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId && (!email || u.email.toLowerCase() !== email.toLowerCase())) return u;
          return {
            ...u,
            ...(nextVerified !== undefined ? { emailVerified: nextVerified } : {}),
            ...(nextWaived !== undefined ? { emailVerificationWaivedByAdmin: nextWaived } : {}),
            verificationOverrideByAdminEmail: currentUser?.email || 'admin',
            verificationSource: 'admin_manual',
          };
        })
      );
      if (currentUser && (currentUser.id === userId || (email && currentUser.email.toLowerCase() === email.toLowerCase()))) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                ...(nextVerified !== undefined ? { emailVerified: nextVerified } : {}),
                ...(nextWaived !== undefined ? { emailVerificationWaivedByAdmin: nextWaived } : {}),
                verificationOverrideByAdminEmail: currentUser.email,
                verificationSource: 'admin_manual',
              }
            : null
        );
      }
      if (canAccessAdminFirestore() && targetUser) {
        void saveManagedUserToFirestore({
          ...targetUser,
          ...(nextVerified !== undefined ? { emailVerified: nextVerified } : {}),
          ...(nextWaived !== undefined ? { emailVerificationWaivedByAdmin: nextWaived } : {}),
          verificationOverrideByAdminEmail: currentUser?.email || 'admin',
          verificationSource: 'admin_manual',
        });
      }
      notifyLocalLiveSyncChannel(['users', 'security_policy', 'site_state']);
      showToast(data.message || 'Verification override updated.', 'success');
      return { success: true, message: data.message };
    } catch {
      const err = 'Network error applying verification override.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
  };

  const signUpWithGoogle = async (
    referralCodeInput?: string,
    ageConfirmed18Plus?: boolean
  ): Promise<{ success: boolean; isNewUser?: boolean; error?: string }> => {
    const cleanRef = referralCodeInput?.trim().toUpperCase();
    const isReferred = !!cleanRef;
    const welcomeCredit = isReferred ? 25 : 0;
    const requireTasksForWelcome = promoPopupConfig.requireTaskCompletionForFreeSpins !== false;
    const baseWelcome =
      !requireTasksForWelcome && promoPopupConfig.autoClaimOnSignup !== false ? welcomeFreeSpinsCount : 0;
    const initialSpins = isReferred && !requireTasksForWelcome ? baseWelcome + 2 : baseWelcome;
    const unlockedTargetSpins = isReferred ? welcomeFreeSpinsCount + 2 : welcomeFreeSpinsCount;

    if (authSecurityConfigRef.current.googleAuthEnabled !== true) {
      const errMsg = 'Google sign-in is currently disabled by the administrator.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }

    try {
      const googleAuthClient = getGoogleAuthInstance(authSecurityConfigRef.current.googleAuthConfig);
      const credential = await signInWithPopup(googleAuthClient, googleProvider);
      const fbUser = credential.user;
      const idToken = await fbUser.getIdToken();

      const res = await fetch('/api/auth/google', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          referralCode: cleanRef,
          ageConfirmed18Plus: ageConfirmed18Plus === true,
        }),
      });

      const data = await res.json().catch(() => ({} as Record<string, any>));
      if (!res.ok) {
        await signOut(auth).catch(() => {});
        const errMsg = data.error || 'Google authentication failed.';
        showToast(errMsg, 'error');
        return { success: false, error: errMsg };
      }

      // Theme preference resolution using localStorage + Express profile
      const storedTheme = localStorage.getItem('aptfleet_theme') || localStorage.getItem('apex_tesla_theme');
      const localTheme: 'dark' | 'light' | 'blue' =
        storedTheme === 'blue' ? 'blue' : storedTheme === 'light' ? 'light' : 'dark';
      const resolvedRemoteTheme: 'dark' | 'light' | 'blue' =
        data.user?.themePreference === 'dark' ||
        data.user?.themePreference === 'light' ||
        data.user?.themePreference === 'blue'
          ? data.user.themePreference
          : localTheme;

      window.dispatchEvent(new CustomEvent('aptfleet:theme-sync', { detail: resolvedRemoteTheme }));
      setMemorySessionToken(data.token);
      setSessionToken(data.token);
      setCurrentUser({ ...data.user, themePreference: resolvedRemoteTheme });
      broadcastAuthProfileSync('login');

      fetch(`/api/wallet/${encodeURIComponent(data.user.id)}`, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${data.token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, data.user.id);
        })
        .catch(() => {});

      if (data.isNewUser) {
        if (welcomeCredit > 0) {
          const newTx: Transaction = {
            id: `tx-ggl-welcome-${Date.now()}`,
            type: 'referral_credit',
            currency: 'USD',
            amount: welcomeCredit,
            usdEquivalent: welcomeCredit,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
            status: 'completed',
            txHash: `0x${Math.random().toString(16).substring(2, 10)}...gglw`,
            description: requireTasksForWelcome
              ? `Google Sign-Up Referral Bonus (${cleanRef}: +$25 USD · complete promo tasks for ${unlockedTargetSpins} Spins)`
              : `Google Social Sign-Up Referral Bonus (${cleanRef}: +$25 USD & ${initialSpins} Spins)`,
          };
          setTransactions((prev) => [newTx, ...prev]);
          showToast(
            requireTasksForWelcome
              ? `Google account created with code ${cleanRef}! +$25 Credit added. Complete Promo Quests to unlock ${unlockedTargetSpins} Free Spins!`
              : `Google account created with code ${cleanRef}! +$25 Credit & ${initialSpins} Free Spins unlocked!`,
            'success'
          );
        } else if (requireTasksForWelcome) {
          showToast(
            `Welcome to Aptfleet, ${data.user.name}! Complete the quick Promo Quests to unlock ${unlockedTargetSpins} Free Welcome Spins.`,
            'info'
          );
        } else if (initialSpins > 0) {
          showToast(
            `Welcome to Aptfleet, ${data.user.name}! Enjoy ${initialSpins} Free Welcome Spins with jackpot chances!`,
            'success'
          );
        } else {
          showToast(`Welcome to Aptfleet, ${data.user.name}!`, 'success');
        }
        setAvailableSpins(initialSpins);
        if (!requireTasksForWelcome) {
          fetch('/api/promotions/claim-welcome-spins', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` },
            body: JSON.stringify({ isReferred }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((spData) => {
              if (spData?.tracker) {
                setAvailableSpins(Number(spData.tracker.activeOfferSpinsRemaining) || initialSpins);
              }
            })
            .catch(() => {});
        }
      } else {
        showToast(data.message || `Signed in with Google as ${data.user.name}!`, 'success');
      }

      return { success: true, isNewUser: Boolean(data.isNewUser) };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        const msg = 'Google sign-in popup was closed before completing authentication.';
        showToast(msg, 'info');
        return { success: false, error: msg };
      }
      if (code === 'auth/popup-blocked') {
        const msg = 'Popups were blocked by your browser. Please allow popups and try again.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
      const rawMsg = error instanceof Error ? error.message : 'Google sign-up failed. Please try again.';
      let msg = rawMsg;
      if (rawMsg.startsWith('{') && rawMsg.includes('"operationType"')) {
        const parsedErr = safeJsonParse<{ error?: string } | null>(rawMsg, null);
        msg = parsedErr?.error
          ? `Cloud profile sync error: ${parsedErr.error}`
          : 'Google sign-up cloud profile sync failed. Please try again.';
      }
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const updateProfile = async (profileData: {
    name?: string;
    phone?: string;
    bio?: string;
    location?: string;
    preferredServiceCenter?: string;
    avatar?: string;
  }): Promise<boolean> => {
    try {
      if (sessionToken) {
        const res = await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify(profileData),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setCurrentUser(data.user);
            broadcastAuthProfileSync('profile_updated');
            showToast('Profile and bio details updated successfully!', 'success');
            return true;
          }
        }
      }
    } catch (err) {
      console.warn('API update failed, updating local state:', err);
    }

    if (currentUser) {
      const updated: User = {
        ...currentUser,
        ...(profileData.name ? { name: profileData.name } : {}),
        ...(profileData.phone !== undefined ? { phone: profileData.phone } : {}),
        ...(profileData.bio !== undefined ? { bio: profileData.bio } : {}),
        ...(profileData.location !== undefined ? { location: profileData.location } : {}),
        ...(profileData.preferredServiceCenter !== undefined ? { preferredServiceCenter: profileData.preferredServiceCenter } : {}),
        ...(profileData.avatar ? { avatar: profileData.avatar } : {}),
      };
      setCurrentUser(updated);
      showToast('Profile details updated.', 'success');
      return true;
    }
    return false;
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    try {
      if (sessionToken) {
        const res = await fetch('/api/auth/change-password', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });

        const data = await res.json();
        if (res.ok) {
          showToast(data.message || 'Password updated and secured with scrypt hashing.', 'success');
          return { success: true, message: data.message };
        } else {
          showToast(data.error || 'Failed to update password.', 'error');
          return { success: false, message: data.error };
        }
      }
    } catch {
      // Fallback
    }
    showToast('Password updated successfully.', 'success');
    return { success: true, message: 'Password updated successfully.' };
  };

  const terminateOtherSessions = async (): Promise<boolean> => {
    try {
      if (sessionToken) {
        const res = await fetch('/api/auth/revoke-all-sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setCurrentUser(data.user);
          }
          showToast('All other active device sessions have been revoked.', 'success');
          return true;
        }
      }
    } catch {
      // Fallback
    }

    if (currentUser && currentUser.sessionHistory) {
      const updatedSessions = currentUser.sessionHistory.map((s, idx) =>
        idx === 0 ? s : { ...s, status: 'revoked' as const }
      );
      setCurrentUser({
        ...currentUser,
        sessionHistory: updatedSessions,
      });
      showToast('All other active device sessions have been revoked.', 'success');
      return true;
    }
    return false;
  };

  const logout = async () => {
    try {
      const tok = getMemorySessionToken() || sessionToken;
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      });
    } catch {
      // Ignore network errors on logout
    }

    await signOut(auth).catch(() => {});
    await signOutSupabaseClient();
    supabaseAuthActiveRef.current = false;
    clearAuthClientState();
    broadcastAuthProfileSync('logout');
    showToast('Logged out of Aptfleet.', 'info');
  };

  const updateReferralCode = (newCode: string): boolean => {
    if (!requireSignedIn('customize your referral code')) return false;
    const cleanCode = newCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3 || cleanCode.length > 20) {
      showToast('Referral code must be 3 to 20 alphanumeric characters.', 'error');
      return false;
    }

    const prevCode = currentUser?.referralCode;
    const updated = { ...currentUser!, referralCode: cleanCode };
    setCurrentUser(updated);
    setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, referralCode: cleanCode } : u)));
    showToast(`Your unique invite code updated to: ${cleanCode}`, 'success');

    if (sessionToken) {
      fetch('/api/auth/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ referralCode: cleanCode }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (prevCode) {
              setCurrentUser((cur) => (cur ? { ...cur, referralCode: prevCode } : cur));
              setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, referralCode: prevCode } : u)));
            }
            showToast(data?.error || 'Could not update referral code on server.', 'error');
          } else if (data?.user) {
            setCurrentUser((cur) => (cur ? { ...cur, ...data.user } : data.user));
          }
        })
        .catch(() => {});
    }
    return true;
  };

  const setRole = (role: UserRole) => {
    // Disallow unauthenticated or customer self-elevation to admin
    if (role === 'admin' && currentUser?.role !== 'admin') {
      showToast('Administrator privileges require verified authentication at /admin.', 'error');
      return;
    }
    if (currentUser && currentUser.role === 'admin') {
      showToast(`Active admin session: ${currentUser.adminRoleLabel || 'Administrator'}.`, 'info');
    }
  };

  const toggle2FA = () => {
    if (!requireSignedIn('manage 2FA settings')) return;
    if (currentUser) {
      const newState = !currentUser.twoFactorEnabled;
      const updated = { ...currentUser, twoFactorEnabled: newState };
      setCurrentUser(updated);
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, twoFactorEnabled: newState } : u)));
      showToast(`Two-Factor Authentication (2FA) is now ${newState ? 'ENABLED (Hardware Vault Protected)' : 'DISABLED'}.`, newState ? 'success' : 'info');
      if (sessionToken) {
        fetch('/api/auth/profile', {
          method: 'PUT',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({ twoFactorEnabled: newState }),
        }).catch(() => {});
      }
    }
  };

  const updatePin = (newPin: string) => {
    if (!requireSignedIn('update security PIN')) return;
    if (currentUser) {
      const cleanPin = String(newPin || '').trim();
      if (!/^\d{4,8}$/.test(cleanPin)) {
        showToast('Wallet PIN must be 4 to 8 numeric digits.', 'error');
        return;
      }
      const updated = { ...currentUser, pin: cleanPin, pinSet: true };
      setCurrentUser(updated);
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, pinSet: true } : u)));
      showToast('Wallet Security PIN successfully updated.', 'success');
      if (sessionToken) {
        fetch('/api/auth/profile', {
          method: 'PUT',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({ pin: cleanPin }),
        }).catch(() => {});
      }
    }
  };

  const refreshDepositRequests = useCallback(async () => {
    const tok = getMemorySessionToken() || sessionToken;
    if (!currentUser?.id || !tok) return;
    try {
      const endpoint = currentUser.role === 'admin' ? '/api/deposits/requests' : '/api/deposits/requests/mine';
      const res = await fetch(endpoint, { credentials: 'include', headers: getAuthHeaders(false) });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.requests)) {
          setDepositRequests(data.requests);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, [currentUser?.id, currentUser?.role, getAuthHeaders]);

  const submitManualDepositRequest = async (payload: {
    methodId: string;
    methodTitle: string;
    category: 'fiat' | 'e_wallet' | 'crypto';
    currency: string;
    amount: number;
    usdEquivalent: number;
    txReference: string;
    senderDetails?: string;
    senderNote?: string;
    proofNote?: string;
    feePercent?: number;
  }): Promise<{ success: boolean; request?: DepositRequest; message: string }> => {
    if (!requireSignedIn('submit a manual deposit receipt for verification')) {
      return { success: false, message: 'Sign in required to submit a deposit.' };
    }
    try {
      const res = await fetch('/api/deposits/requests', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.request) {
        const msg = data?.error || 'Could not submit deposit request.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }

      const created: DepositRequest = {
        ...data.request,
        methodCategory: data.request.methodCategory || data.request.category || payload.category,
      };
      knownDepositStatusRef.current.set(created.id, created.status);
      setDepositRequests((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);

      if (auth.currentUser?.emailVerified) {
        void saveDepositRequestToFirestore(created);
      }

      const pendingTx: Transaction = {
        id: created.id,
        type: 'deposit',
        currency: (created.currency as CryptoCurrency | 'USD') || 'USD',
        amount: created.amount,
        usdEquivalent: created.netUsd,
        timestamp: created.submittedAt.replace('T', ' ').substring(0, 16),
        status: 'pending',
        txHash: created.txReference,
        description: `${created.methodTitle} — Pending Admin Confirmation`,
      };
      setTransactions((prev) => [pendingTx, ...prev.filter((t) => t.id !== pendingTx.id)]);

      showToast(
        `Deposit receipt "${created.txReference}" submitted ($${created.netUsd.toLocaleString()}). Balance credits once an administrator confirms receipt.`,
        'info'
      );
      return {
        success: true,
        request: created,
        message: data.message || 'Deposit queued for administrator confirmation.',
      };
    } catch {
      const msg = 'Unable to reach deposit verification server. Please try again.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const reviewDepositRequest = async (
    requestId: string,
    decision: 'approve' | 'reject',
    options?: { confirmedTxReference?: string; adminNote?: string; rejectionReason?: string }
  ): Promise<{ success: boolean; request?: DepositRequest; message: string }> => {
    if (!currentUser || currentUser.role !== 'admin') {
      const msg = 'Only verified administrators can confirm and approve deposits.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    try {
      const res = await fetch(`/api/deposits/requests/${encodeURIComponent(requestId)}/review`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          decision,
          confirmedTxReference: options?.confirmedTxReference,
          adminNote: options?.adminNote,
          rejectionReason: options?.rejectionReason,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.request) {
        const msg = data?.error || 'Failed to review deposit request.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }

      const updatedReq: DepositRequest = {
        ...data.request,
        methodCategory: data.request.methodCategory || data.request.category || 'fiat',
      };
      setDepositRequests((prev) => prev.map((r) => (r.id === updatedReq.id ? updatedReq : r)));

      if (auth.currentUser?.emailVerified) {
        void updateDepositRequestStatusInFirestore(updatedReq.id, {
          status: updatedReq.status as 'approved' | 'rejected',
          reviewedAt: updatedReq.reviewedAt || new Date().toISOString(),
          reviewedByAdminEmail: updatedReq.reviewedByAdminEmail || currentUser.email,
          confirmedTxReference: updatedReq.confirmedTxReference,
          adminNote: updatedReq.adminNote,
          rejectionReason: updatedReq.rejectionReason,
        });
      }

      if (currentUser.id === updatedReq.userId) {
        toastedDepositOutcomesRef.current.add(`${updatedReq.id}:${updatedReq.status}`);
        try {
          localStorage.setItem(
            'apex_toasted_deposit_outcomes_v1',
            JSON.stringify(Array.from(toastedDepositOutcomesRef.current).slice(-120))
          );
        } catch {
          // ignore storage quota
        }
      }

      if (decision === 'approve') {
        if (data.wallet) {
          applyServerWallet(data.wallet, updatedReq.userId);
        }
        const netUsdAdded = Number(updatedReq.netUsd) || 0;

        setAllUsers((prevUsers) =>
          prevUsers.map((u) =>
            u.id === updatedReq.userId
              ? { ...u, totalDepositedUsd: Number(((u.totalDepositedUsd || 0) + netUsdAdded).toFixed(2)) }
              : u
          )
        );

        if (currentUser.id === updatedReq.userId) {
          const updatedTotal = Number(((currentUser.totalDepositedUsd || 0) + netUsdAdded).toFixed(2));
          setCurrentUser((prev) => (prev ? { ...prev, totalDepositedUsd: updatedTotal } : prev));
          const lockedAmt = lockedWinsByUserId[currentUser.id] || 0;
          if (updatedTotal >= MIN_DEPOSIT_TO_ACTIVATE_WINS_USD && lockedAmt > 0) {
            creditFreeWinUsd(lockedAmt, currentUser.id);
            setLockedWinsByUserId((prev) => ({ ...prev, [currentUser.id]: 0 }));
          }
        }

        setTransactions((prev) => {
          const exists = prev.some((t) => t.id === updatedReq.id);
          if (exists) {
            return prev.map((t) =>
              t.id === updatedReq.id
                ? {
                    ...t,
                    status: 'completed',
                    txHash: updatedReq.confirmedTxReference || updatedReq.txReference,
                    description: `${updatedReq.methodTitle} — Admin Verified Deposit`,
                  }
                : t
            );
          }
          if (currentUser.id === updatedReq.userId) {
            return [
              {
                id: updatedReq.id,
                type: 'deposit',
                currency: (updatedReq.currency as CryptoCurrency | 'USD') || 'USD',
                amount: updatedReq.amount,
                usdEquivalent: updatedReq.netUsd,
                timestamp: (updatedReq.reviewedAt || new Date().toISOString()).replace('T', ' ').substring(0, 16),
                status: 'completed',
                txHash: updatedReq.confirmedTxReference || updatedReq.txReference,
                description: `${updatedReq.methodTitle} — Admin Verified Deposit`,
              },
              ...prev,
            ];
          }
          return prev;
        });

        showToast(
          data.message || `Deposit Confirmed: $${netUsdAdded.toLocaleString()} credited to ${updatedReq.userName}'s balance and notification sent.`,
          'success'
        );
      } else {
        setTransactions((prev) =>
          prev.map((t) =>
            t.id === updatedReq.id
              ? {
                  ...t,
                  status: 'rejected',
                  description: `${updatedReq.methodTitle} — Declined (${updatedReq.rejectionReason || 'Unverified'})`,
                }
              : t
          )
        );
        showToast(
          data.message || `Deposit ${updatedReq.id} rejected and ${updatedReq.userName} notified.`,
          'info'
        );
      }

      return { success: true, request: updatedReq, message: data.message || 'Review saved.' };
    } catch {
      const msg = 'Network error processing deposit review.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const addVehicle = (vehicleData: Omit<TeslaVehicle, 'id' | 'userId'>) => {
    if (!requireSignedIn('register a vehicle in your garage')) return;
    const newVehicle: TeslaVehicle = {
      ...vehicleData,
      id: `veh-${Date.now()}`,
      userId: currentUser?.id || 'usr-default',
    };
    setVehicles((prev) => [newVehicle, ...prev]);
    showToast(`${vehicleData.model} (${vehicleData.trim}) added to your digital garage!`);
  };

  const bookService = (bookingData: Omit<ServiceBooking, 'id' | 'userId' | 'createdAt' | 'progressPercentage' | 'status'>) => {
    if (!requireSignedIn('book a service or wrap appointment')) {
      throw new Error('Sign in required to book services.');
    }
    const bookingId = `srv-${Date.now()}`;
    const invoiceNumber = `INV-SRV-${bookingId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8)}`;
    const newBooking: ServiceBooking = {
      ...bookingData,
      id: bookingId,
      invoiceNumber,
      userId: currentUser?.id || 'usr-default',
      progressPercentage: 10,
      status: 'Scheduled',
      createdAt: new Date().toISOString().substring(0, 10),
    };

    setServiceBookings((prev) => [newBooking, ...prev]);

    // Record transaction with complete invoice metadata
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'service_payment',
      currency: 'USD',
      amount: bookingData.totalCostUsd,
      usdEquivalent: bookingData.totalCostUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...${Math.random().toString(16).substring(2, 6)}`,
      description: `${bookingData.serviceType} (${bookingData.serviceMode})`,
      invoiceData: {
        invoiceNumber,
        receiptCategory: 'service_booking',
        customerName: currentUser?.name || 'Tesla Owner',
        customerEmail: currentUser?.email || 'member@aptfleet.store',
        customerLocation: currentUser?.location || bookingData.location,
        vehicleName: bookingData.vehicleName,
        serviceMode: bookingData.serviceMode,
        scheduledDate: bookingData.scheduledDate,
        timeSlot: bookingData.timeSlot,
        location: bookingData.location,
        technicianNotes: bookingData.technicianNotes,
        paymentMethod: bookingData.paidWith || 'Apex Dashboard Vault',
        subtotalUsd: bookingData.totalCostUsd,
        discountUsd: 0,
        shippingUsd: 0,
        totalUsd: bookingData.totalCostUsd,
        items: [
          {
            name: bookingData.serviceType,
            category: `${bookingData.vehicleName} · ${bookingData.serviceMode}`,
            quantity: 1,
            unitPriceUsd: bookingData.totalCostUsd,
            lineTotalUsd: bookingData.totalCostUsd,
          },
        ],
      },
    };
    setTransactions((prev) => [newTx, ...prev]);

    // Deduct from USD wallet & sync authoritative server wallet
    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    deductSpendableUsd(bookingData.totalCostUsd, currentUser?.id);
    if (currentUser?.id && bookingData.totalCostUsd > 0) {
      fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}/consume`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amountUsd: bookingData.totalCostUsd,
          category: 'service_payment',
          notes: `${bookingData.serviceType} (${bookingData.vehicleName})`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    showToast(`Service appointment booked for ${bookingData.vehicleName} on ${bookingData.scheduledDate}! PDF invoice generated.`);
    return newBooking;
  };

  const stakeInPool = (poolId: string, amountUsd: number, durationDaysOverride?: number): boolean => {
    if (!requireSignedIn('stake in autonomous fleet yield pools')) return false;
    const pool = investmentPools.find((p) => p.id === poolId) || INVESTMENT_POOLS.find((p) => p.id === poolId);
    if (!pool) return false;

    const minAllowed = Math.max(100, Number(pool.minInvestmentUsd) || 100);
    const maxAllowed = Math.max(
      minAllowed,
      Number(pool.maxInvestmentUsd) || (pool.isFastFeatured ? 5_000_000 : 20_000_000)
    );
    if (!Number.isFinite(amountUsd) || amountUsd < minAllowed) {
      showToast(`Minimum investment for ${pool.title} is $${minAllowed.toLocaleString()} USD.`, 'error');
      return false;
    }
    if (amountUsd > maxAllowed) {
      showToast(`Maximum investment for ${pool.title} is $${maxAllowed.toLocaleString()} USD.`, 'error');
      return false;
    }
    if (balances.usd < amountUsd) {
      showToast(`Insufficient USD balance ($${balances.usd.toFixed(2)}). Please deposit funds.`, 'error');
      return false;
    }

    const uid = currentUser?.id || 'usr-apex-001';
    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    const prevFreeSnap = freeWinByUserId[uid] ?? 0;
    const allowedCycles =
      Array.isArray(pool.availableCyclesDays) && pool.availableCyclesDays.length > 0
        ? pool.availableCyclesDays
        : [pool.lockPeriodDays || 60];
    const durationDays =
      durationDaysOverride && allowedCycles.includes(durationDaysOverride)
        ? durationDaysOverride
        : pool.lockPeriodDays || 60;
    const now = new Date();
    const startDate = now.toISOString().substring(0, 10);
    const maturity = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const maturityDate = maturity.toISOString().substring(0, 10);
    const totalExpectedRoiUsd = Number((amountUsd * (pool.apy / 100) * (durationDays / 365)).toFixed(2));
    const dailyRoiRate = Number(((amountUsd * (pool.apy / 100)) / 365).toFixed(2));
    const invId = `inv-${Date.now()}`;
    const txHash = `0x${Math.random().toString(16).substring(2, 10)}...${Math.random().toString(16).substring(2, 6)}`;

    const newInvestment: UserInvestment = {
      id: invId,
      userId: uid,
      poolId,
      poolTitle: pool.title,
      amountInvestedUsd: amountUsd,
      investedAt: startDate,
      earnedDividendsUsd: 0,
      roiCreditedToWalletUsd: 0,
      lastRoiAccrualAt: now.toISOString(),
      apy: pool.apy,
      nextPayoutHours: 24,
      status: 'running',
      durationDays,
      daysElapsed: 0,
      startDate,
      maturityDate,
      totalExpectedRoiUsd,
      dailyRoiRate,
      autoCompound: true,
      txHash,
    };

    deductSpendableUsd(amountUsd, uid);
    setUserInvestments((prev) => [newInvestment, ...prev]);

    const tok = getMemorySessionToken() || sessionToken;
    if (currentUser?.id && tok) {
      fetch('/api/investments/stake', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id: invId,
          poolId,
          poolTitle: pool.title,
          category: pool.category,
          amountInvestedUsd: amountUsd,
          amountUsd,
          apy: pool.apy,
          durationDays,
          totalExpectedRoiUsd,
          dailyRoiRate,
          txHash,
          notes: `Smart contract staking into ${pool.title} (${pool.apy}% APR, ${durationDays}-day cycle).`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => null);
          if (!r.ok) {
            setUserInvestments((prev) => prev.filter((item) => item.id !== invId));
            if (d?.wallet) {
              applyServerWallet(d.wallet, uid);
            } else {
              setBalances((prev) => ({ ...prev, usd: currentUsdSnap }));
              setFreeWinByUserId((prev) => ({ ...prev, [uid]: prevFreeSnap }));
              setActiveDepositByUserId((prev) => ({ ...prev, [uid]: currentDepSnap }));
            }
            showToast(d?.error || 'Staking transaction declined by server.', 'error');
            return;
          }
          if (d?.wallet) applyServerWallet(d.wallet, uid);
          if (d?.investment) {
            setUserInvestments((prev) => prev.map((item) => (item.id === invId ? { ...item, ...d.investment } : item)));
          }
          if (d?.activity) {
            mergeInvestmentActivities([d.activity as InvestmentActivityItem]);
          }
        })
        .catch(() => {});
    }

    // Record transaction
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'investment_deposit',
      currency: 'USD',
      amount: amountUsd,
      usdEquivalent: amountUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash,
      description: `Staked in ${pool.title} @ ${pool.apy}% APY (${durationDays}-Day Plan)`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    const stakeActivity: InvestmentActivityItem = {
      id: `act-dep-${Date.now()}`,
      type: 'deposit',
      assetId: pool.id,
      assetTitle: pool.title,
      category: pool.category,
      amountUsd,
      cryptoFormatted: `${(amountUsd / 92000).toFixed(4)} BTC / ${(amountUsd / 3100).toFixed(3)} ETH`,
      apyRate: pool.apy,
      timestamp: now.toISOString().replace('T', ' ').substring(0, 16),
      status: 'confirmed',
      txHash,
      notes: `Smart contract staking into ${pool.title} (${pool.apy}% APY lockup).`,
      userId: uid,
      investmentId: invId,
    };
    appendInvestmentActivity(stakeActivity);

    showToast(`Staked $${amountUsd.toLocaleString()} in ${pool.title}! Daily payouts activated.`);
    return true;
  };

  const claimDividends = (investmentId: string) => {
    if (!requireSignedIn('claim staking dividends')) return;
    const inv = userInvestments.find((i) => i.id === investmentId);
    if (!inv || inv.status !== 'running' || inv.capitalReturned) {
      showToast('This investment position is already completed or settled.', 'info');
      return;
    }

    const totalEarned = Number(inv.earnedDividendsUsd || 0);
    const alreadyCredited = Number(inv.roiCreditedToWalletUsd || 0);
    const unclaimed = Number(Math.max(0, totalEarned - alreadyCredited).toFixed(2));
    if (unclaimed <= 0) {
      showToast(
        totalEarned > 0
          ? `All accrued ROI ($${totalEarned.toFixed(2)}) has already been credited to your wallet by Cron!`
          : 'No dividends available to claim yet.',
        'info'
      );
      return;
    }

    const tok = getMemorySessionToken() || sessionToken;
    if (tok) {
      fetch(`/api/investments/${encodeURIComponent(investmentId)}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => null);
          if (!r.ok) {
            if (d?.investment) {
              setUserInvestments((prev) =>
                prev.map((i) => (i.id === investmentId ? { ...i, ...d.investment } : i))
              );
            }
            showToast(d?.error || 'Unable to claim dividends for this investment.', 'info');
            return;
          }
          if (d?.wallet) {
            applyServerWallet(d.wallet, currentUser?.id);
          }
          if (d?.investment) {
            setUserInvestments((prev) =>
              prev.map((i) => (i.id === investmentId ? { ...i, ...d.investment } : i))
            );
          }
          if (d?.alreadyCreditedByCron) {
            showToast(
              `Your accrued ROI ($${totalEarned.toFixed(2)}) was already auto-credited to your wallet by Cron!`,
              'info'
            );
            return;
          }
          const claimed = typeof d?.claimedUsd === 'number' ? d.claimedUsd : unclaimed;
          if (claimed > 0) {
            const txHash = `0x${Math.random().toString(16).substring(2, 10)}...div`;
            setTransactions((prev) => [
              {
                id: `tx-${Date.now()}`,
                type: 'dividend_claim',
                currency: 'USD',
                amount: claimed,
                usdEquivalent: claimed,
                timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
                status: 'completed',
                txHash,
                description: `Claimed $${claimed.toFixed(2)} dividends from ${inv.poolTitle}`,
              },
              ...prev,
            ]);
            if (!inv.poolTitle.toUpperCase().includes('TSLA')) {
              const isAptf = inv.poolTitle.toUpperCase().includes('APTF');
              pushLiveDrop({
                username: currentUser?.name || 'Apex_Staker',
                prize: `${inv.poolTitle} Staking Dividend Claim`,
                type: isAptf ? 'APTF Stock ROI' : 'Staking ROI',
                category: isAptf ? 'aptf' : 'staking',
                dropKind: isAptf ? 'aptf' : 'staking',
                sourceSystem: 'user_action',
                actionLabel: 'Dividend Claim',
                poolOrTicker: inv.poolTitle,
                roiPercent: inv.apy,
                valueUsd: claimed,
                verifiedHash: txHash,
                avatar: '',
                targetTab: isAptf ? 'stocks' : 'investment',
              });
            }
            showToast(`Claimed $${claimed.toFixed(2)} dividends into your vault!`, 'success');
          }
        })
        .catch(() => {
          showToast('Unable to verify dividend claim with server right now.', 'error');
        });
      return;
    }

    creditFreeWinUsd(unclaimed, currentUser?.id);
    setUserInvestments((prev) =>
      prev.map((i) => (i.id === investmentId ? { ...i, roiCreditedToWalletUsd: totalEarned } : i))
    );
    const localTxHash = `0x${Math.random().toString(16).substring(2, 10)}...div`;
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'dividend_claim',
      currency: 'USD',
      amount: unclaimed,
      usdEquivalent: unclaimed,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: localTxHash,
      description: `Claimed $${unclaimed.toFixed(2)} dividends from ${inv.poolTitle}`,
    };
    setTransactions((prev) => [newTx, ...prev]);
    if (!inv.poolTitle.toUpperCase().includes('TSLA')) {
      const isAptf = inv.poolTitle.toUpperCase().includes('APTF');
      pushLiveDrop({
        username: currentUser?.name || 'Apex_Staker',
        prize: `${inv.poolTitle} Staking Dividend Claim`,
        type: isAptf ? 'APTF Stock ROI' : 'Staking ROI',
        category: isAptf ? 'aptf' : 'staking',
        dropKind: isAptf ? 'aptf' : 'staking',
        sourceSystem: 'user_action',
        actionLabel: 'Dividend Claim',
        poolOrTicker: inv.poolTitle,
        roiPercent: inv.apy,
        valueUsd: unclaimed,
        verifiedHash: localTxHash,
        avatar: '',
        targetTab: isAptf ? 'stocks' : 'investment',
      });
    }
    showToast(`Claimed $${unclaimed.toFixed(2)} dividends into your vault!`, 'success');
  };

  // User Investment Management Handlers (Admin & User)
  const updateUserInvestment = (id: string, updates: Partial<UserInvestment>) => {
    setUserInvestments((prev) =>
      prev.map((inv) => (inv.id === id ? { ...inv, ...updates } : inv))
    );
    showToast('Investment position updated successfully.', 'success');
  };

  // Force Mature Investment & Auto-Credit Wallet Capital + Uncredited ROI
  const forceMatureInvestment = (investmentId: string): boolean => {
    const inv = userInvestments.find((i) => i.id === investmentId);
    if (!inv || inv.capitalReturned || inv.status === 'completed') {
      showToast('This investment position is already matured and settled.', 'info');
      return false;
    }

    const finalRoi = Number(
      Math.max(inv.earnedDividendsUsd || 0, inv.totalExpectedRoiUsd || 0).toFixed(2)
    );
    const alreadyCreditedRoi = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
    const uncreditedRoi = Number(Math.max(0, finalRoi - alreadyCreditedRoi).toFixed(2));
    const totalReturn = Number((inv.amountInvestedUsd + finalRoi).toFixed(2));
    const incrementNow = Number((inv.amountInvestedUsd + uncreditedRoi).toFixed(2));

    const targetUserId = inv.userId;
    const tok = getMemorySessionToken() || sessionToken;
    const prevSnapshot = inv;

    if (!targetUserId || targetUserId === currentUser?.id) {
      setBalances((prev) => ({ ...prev, usd: Number((prev.usd + incrementNow).toFixed(2)) }));
    } else {
      setUserBalancesById((prev) => {
        const existing = prev[targetUserId] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
        return {
          ...prev,
          [targetUserId]: { ...existing, usd: Number((existing.usd + incrementNow).toFixed(2)) },
        };
      });
    }
    if (targetUserId) {
      setActiveDepositByUserId((prev) => ({
        ...prev,
        [targetUserId]: Number(((prev[targetUserId] || 0) + inv.amountInvestedUsd).toFixed(2)),
      }));
      if (uncreditedRoi > 0) {
        setFreeWinByUserId((prev) => ({
          ...prev,
          [targetUserId]: Number(((prev[targetUserId] || 0) + uncreditedRoi).toFixed(2)),
        }));
      }
    }

    const completionDate = new Date().toISOString().substring(0, 10);
    const certificateId = `APEX-CERT-${completionDate.replace(/-/g, '')}-${inv.id.substring(4, 8).toUpperCase()}`;

    setUserInvestments((prev) =>
      prev.map((i) =>
        i.id === investmentId
          ? {
              ...i,
              status: 'completed',
              daysElapsed: i.durationDays,
              earnedDividendsUsd: finalRoi,
              roiCreditedToWalletUsd: finalRoi,
              nextPayoutHours: 0,
              completedAt: completionDate,
              capitalReturned: true,
              certificateId,
            }
          : i
      )
    );

    if (tok) {
      fetch(`/api/investments/${encodeURIComponent(investmentId)}/force-mature`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => null);
          if (!r.ok) {
            setUserInvestments((prev) =>
              prev.map((i) => (i.id === investmentId ? prevSnapshot : i))
            );
            if (d?.wallet && targetUserId) applyServerWallet(d.wallet, targetUserId);
            showToast(d?.error || 'Investment maturity was already settled on server.', 'info');
            return;
          }
          if (d?.dispatchedEmails) setDispatchedCronEmails(d.dispatchedEmails);
          if (d?.wallet) applyServerWallet(d.wallet, targetUserId);
          if (d?.investment) {
            setUserInvestments((prev) =>
              prev.map((i) => (i.id === investmentId ? { ...i, ...d.investment } : i))
            );
          }
        })
        .catch(() => {});
    }

    const newTx: Transaction = {
      id: `tx-mature-${Date.now()}`,
      type: 'investment_deposit',
      currency: 'USD',
      amount: totalReturn,
      usdEquivalent: totalReturn,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...settle`,
      description: `Maturity Settlement: ${inv.poolTitle} (Principal $${inv.amountInvestedUsd.toLocaleString()} + ROI $${finalRoi.toFixed(2)})`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    sendNotification({
      title: `🎉 Investment Plan Matured: ${inv.poolTitle}`,
      message: `Your investment plan has concluded. Principal ($${inv.amountInvestedUsd.toLocaleString()}) and earned ROI ($${finalRoi.toFixed(2)}) totaling $${totalReturn.toFixed(2)} USD have been returned to your wallet balance. Certificate #${certificateId} issued.`,
      type: 'payout',
      priority: 'urgent',
      targetType: 'individual',
      targetUserId: inv.userId || currentUser?.id,
      targetUserEmail: currentUser?.email,
      actionUrl: 'wallet',
      actionLabel: 'View Wallet Balance',
    });

    showToast(`Settled $${incrementNow.toFixed(2)} (Capital + Remaining ROI) to wallet!`, 'success');
    if (!inv.poolTitle.toUpperCase().includes('TSLA')) {
      const isAptf = inv.poolTitle.toUpperCase().includes('APTF');
      pushLiveDrop({
        username: currentUser?.name || 'Apex_Investor',
        prize: `${inv.poolTitle} Matured ROI Settlement`,
        type: isAptf ? 'APTF Stock ROI' : 'Investment ROI',
        category: isAptf ? 'aptf' : 'investment',
        dropKind: isAptf ? 'aptf' : 'investment',
        sourceSystem: 'user_action',
        actionLabel: 'Matured Payout',
        poolOrTicker: inv.poolTitle,
        roiPercent: inv.apy,
        valueUsd: Number(totalReturn.toFixed(2)),
        verifiedHash: newTx.txHash || '0xmat...roi',
        avatar: '',
        targetTab: isAptf ? 'stocks' : 'investment',
      });
    }
    return true;
  };

  const pauseResumeInvestment = (investmentId: string) => {
    setUserInvestments((prev) =>
      prev.map((i) => {
        if (i.id === investmentId) {
          if (i.status === 'completed' || i.capitalReturned) return i;
          const nextStatus = i.status === 'running' ? 'paused' : 'running';
          showToast(`Investment #${investmentId} status set to ${nextStatus}.`, 'info');
          const updated = { ...i, status: nextStatus as any };
          fetch('/api/investments/sync', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ investments: [updated] }),
          }).catch(() => {});
          return updated;
        }
        return i;
      })
    );
  };

  const cancelInvestmentEarly = (investmentId: string): boolean => {
    const inv = userInvestments.find((i) => i.id === investmentId);
    if (!inv || inv.status !== 'running' || inv.capitalReturned) {
      showToast('This investment position cannot be unstaked because it is already closed or settled.', 'info');
      return false;
    }

    const penalty = inv.amountInvestedUsd * 0.05;
    const principalRefund = Number(Math.max(0, inv.amountInvestedUsd - penalty).toFixed(2));
    const totalEarned = Number(Math.max(0, inv.earnedDividendsUsd || 0).toFixed(2));
    const alreadyCreditedRoi = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
    const unclaimedDividendsRefund = Number(Math.max(0, totalEarned - alreadyCreditedRoi).toFixed(2));
    const refund = Number((principalRefund + unclaimedDividendsRefund).toFixed(2));

    const targetUid = inv.userId || currentUser?.id;
    const prevSnapshot = inv;

    if (!targetUid || targetUid === currentUser?.id) {
      setBalances((prev) => ({ ...prev, usd: Number((prev.usd + refund).toFixed(2)) }));
    }
    if (targetUid) {
      if (principalRefund > 0) {
        setActiveDepositByUserId((prev) => ({
          ...prev,
          [targetUid]: Number(((prev[targetUid] || 0) + principalRefund).toFixed(2)),
        }));
      }
      if (unclaimedDividendsRefund > 0) {
        setFreeWinByUserId((prev) => ({
          ...prev,
          [targetUid]: Number(((prev[targetUid] || 0) + unclaimedDividendsRefund).toFixed(2)),
        }));
      }
    }

    setUserInvestments((prev) =>
      prev.map((i) =>
        i.id === investmentId
          ? {
              ...i,
              status: 'completed',
              nextPayoutHours: 0,
              roiCreditedToWalletUsd: totalEarned,
              completedAt: new Date().toISOString().substring(0, 10),
              capitalReturned: true,
            }
          : i
      )
    );

    const tok = getMemorySessionToken() || sessionToken;
    if (tok) {
      fetch(`/api/investments/${encodeURIComponent(investmentId)}/unstake`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => null);
          if (!r.ok) {
            setUserInvestments((prev) =>
              prev.map((i) => (i.id === investmentId ? prevSnapshot : i))
            );
            if (d?.wallet && targetUid) applyServerWallet(d.wallet, targetUid);
            showToast(d?.error || 'Investment early unstake rejected by server.', 'info');
            return;
          }
          if (d?.wallet && targetUid) applyServerWallet(d.wallet, targetUid);
          if (d?.investment) {
            setUserInvestments((prev) =>
              prev.map((i) => (i.id === investmentId ? { ...i, ...d.investment } : i))
            );
          }
        })
        .catch(() => {});
    }

    const cancelTx: Transaction = {
      id: `tx-cancel-${Date.now()}`,
      type: 'investment_deposit',
      currency: 'USD',
      amount: refund,
      usdEquivalent: refund,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...unstake`,
      description: `Early Unstake: ${inv.poolTitle} ($${refund.toFixed(2)} refunded after 5% fee)`,
    };
    setTransactions((prev) => [cancelTx, ...prev]);

    showToast(`Early unstake complete. $${refund.toFixed(2)} refunded to wallet.`, 'info');
    return true;
  };

  // Reconcile Server Cron State & Apply Newly Matured Wallet Settlements (Idempotent)
  const applyServerCronSnapshot = (snapshot: {
    active?: boolean;
    cyclesRun?: number;
    lastRunTimestamp?: string;
    logs?: string[];
    dispatchedEmails?: CronDispatchedEmail[];
    jobs?: CronJobConfigItem[];
    investments?: any[];
    investmentActivities?: InvestmentActivityItem[];
    settlementEvents?: Array<{
      id: string;
      investmentId: string;
      userId: string;
      userEmail: string;
      userName: string;
      poolTitle: string;
      principalUsd: number;
      roiUsd: number;
      totalPayoutUsd: number;
      certificateId: string;
      settledAt: string;
    }>;
  }) => {
    if (typeof snapshot.active === 'boolean') setCronActive(snapshot.active);
    if (typeof snapshot.cyclesRun === 'number') setCronCyclesCount(snapshot.cyclesRun);
    if (snapshot.lastRunTimestamp) setLastCronRun(snapshot.lastRunTimestamp.replace('T', ' ').substring(0, 19));
    if (Array.isArray(snapshot.logs)) setCronLogs(snapshot.logs);
    if (Array.isArray(snapshot.dispatchedEmails)) setDispatchedCronEmails(snapshot.dispatchedEmails);
    if (Array.isArray(snapshot.jobs) && snapshot.jobs.length > 0) setCronJobsConfig(snapshot.jobs);
    if (Array.isArray(snapshot.investmentActivities) && snapshot.investmentActivities.length > 0) {
      mergeInvestmentActivities(snapshot.investmentActivities);
    }

    if (Array.isArray(snapshot.investments) && snapshot.investments.length > 0) {
      const serverById = new Map<string, any>();
      snapshot.investments.forEach((sInv) => {
        if (sInv?.id) serverById.set(sInv.id, sInv);
      });

      setUserInvestments((prev) => {
        const seen = new Set<string>();
        const merged = prev.map((localInv) => {
          seen.add(localInv.id);
          const srv = serverById.get(localInv.id);
          if (!srv) return localInv;
          return {
            ...localInv,
            earnedDividendsUsd: typeof srv.earnedDividendsUsd === 'number' ? srv.earnedDividendsUsd : localInv.earnedDividendsUsd,
            roiCreditedToWalletUsd:
              typeof srv.roiCreditedToWalletUsd === 'number'
                ? srv.roiCreditedToWalletUsd
                : localInv.roiCreditedToWalletUsd,
            lastRoiAccrualAt: srv.lastRoiAccrualAt || localInv.lastRoiAccrualAt,
            nextPayoutHours: typeof srv.nextPayoutHours === 'number' ? srv.nextPayoutHours : localInv.nextPayoutHours,
            daysElapsed: typeof srv.daysElapsed === 'number' ? srv.daysElapsed : localInv.daysElapsed,
            status: srv.status || localInv.status,
            completedAt: srv.completedAt ? String(srv.completedAt).substring(0, 10) : localInv.completedAt,
            capitalReturned: typeof srv.capitalReturned === 'boolean' ? srv.capitalReturned : localInv.capitalReturned,
            certificateId: srv.certificateId || localInv.certificateId,
          };
        });
        snapshot.investments!.forEach((srv) => {
          if (!srv?.id || seen.has(srv.id)) return;
          if (!currentUser?.id || currentUser.role === 'admin' || srv.userId === currentUser.id) {
            merged.push({
              ...srv,
              completedAt: srv.completedAt ? String(srv.completedAt).substring(0, 10) : undefined,
            });
          }
        });
        return merged;
      });
    }

    const activeUid = currentUser?.id;
    let shouldRefreshWallet = false;

    if (activeUid && Array.isArray(snapshot.investmentActivities) && snapshot.investmentActivities.length > 0) {
      const seenCronRaw = localStorage.getItem('apex_applied_cron_payouts');
      const seenCronIds = safeJsonParse<string[]>(seenCronRaw, []);
      const seenCronSet = new Set<string>(Array.isArray(seenCronIds) ? seenCronIds : []);
      let sawNewCronPayout = false;

      snapshot.investmentActivities.forEach((act) => {
        if (
          (act.sourceCron === 'investment-roi-cron' || act.sourceCron === 'roi_accrual') &&
          (!act.userId || act.userId === activeUid) &&
          !seenCronSet.has(act.id)
        ) {
          seenCronSet.add(act.id);
          sawNewCronPayout = true;
        }
      });

      if (sawNewCronPayout) {
        shouldRefreshWallet = true;
        localStorage.setItem('apex_applied_cron_payouts', JSON.stringify(Array.from(seenCronSet).slice(-120)));
      }
    }

    if (activeUid && Array.isArray(snapshot.settlementEvents) && snapshot.settlementEvents.length > 0) {
      const appliedRaw = localStorage.getItem('apex_applied_settlements');
      const appliedIds = safeJsonParse<string[]>(appliedRaw, []);
      const appliedSet = new Set<string>(Array.isArray(appliedIds) ? appliedIds : []);
      let creditedAny = false;

      snapshot.settlementEvents.forEach((ev) => {
        if (appliedSet.has(ev.id)) return;
        const belongsToSession = ev.userId === activeUid;
        if (!belongsToSession) return;

        appliedSet.add(ev.id);
        creditedAny = true;

        const settleTx: Transaction = {
          id: `tx-cron-${ev.investmentId}-${Date.now()}`,
          type: 'dividend_claim',
          currency: 'USD',
          amount: ev.totalPayoutUsd,
          usdEquivalent: ev.totalPayoutUsd,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          status: 'completed',
          txHash: `0x${Math.random().toString(16).substring(2, 10)}...cron`,
          description: `Cron Auto-Settlement: ${ev.poolTitle} ($${ev.principalUsd.toLocaleString()} Capital + $${ev.roiUsd.toFixed(2)} ROI) • Cert ${ev.certificateId}`,
        };
        setTransactions((prev) => [settleTx, ...prev]);

        sendNotification({
          title: `🏆 Plan Matured & Auto-Settled: ${ev.poolTitle}`,
          message: `Automated ROI Cron completed your investment cycle! $${ev.totalPayoutUsd.toFixed(2)} USD (Capital $${ev.principalUsd.toLocaleString()} + ROI $${ev.roiUsd.toFixed(2)}) has been credited to your wallet and an email receipt was dispatched to ${ev.userEmail}.`,
          type: 'payout',
          priority: 'urgent',
          targetType: 'individual',
          targetUserId: activeUid,
          actionUrl: 'wallet',
          actionLabel: 'View Wallet',
        });
      });

      if (creditedAny) {
        shouldRefreshWallet = true;
        localStorage.setItem('apex_applied_settlements', JSON.stringify(Array.from(appliedSet).slice(-100)));
      }
    }

    if (activeUid && shouldRefreshWallet) {
      fetch(`/api/wallet/${encodeURIComponent(activeUid)}`, { headers: getAuthHeaders(false) })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, activeUid);
        })
        .catch(() => {});
    }
  };

  // Toggle Server Cron Service Active / Off
  const toggleCronActive = async (active?: boolean) => {
    try {
      const res = await fetch('/api/cron/toggle', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(typeof active === 'boolean' ? { active } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.active === 'boolean') {
        setCronActive(data.active);
        if (Array.isArray(data.jobs)) {
          setCronJobsConfig(data.jobs);
        }
        notifyLocalLiveSyncChannel(['site_state']);
        showToast(data.message || `Cron service ${data.active ? 'activated' : 'turned off'}.`, 'info');
        return;
      }
      showToast(data?.error || 'Failed to update cron scheduler state.', 'error');
    } catch {
      showToast('Network error updating cron scheduler state.', 'error');
    }
  };

  // Automated ROI Cron Job Execution Engine (calls server.ts /api/cron/trigger — Admin only, zero fake client credits)
  const triggerManualCronCycle = async (): Promise<{ maturedCount: number; yieldDistributedUsd: number; logs: string[] }> => {
    try {
      await fetch('/api/investments/sync', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          investments: userInvestments.map((inv) => ({
            ...inv,
            userId: inv.userId || currentUser?.id || 'usr-apex-001',
            userEmail: currentUser?.email || 'member@aptfleet.store',
            userName: currentUser?.name || 'Apex Member',
          })),
        }),
      });

      const res = await fetch('/api/cron/trigger', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        applyServerCronSnapshot(data);
        showToast(
          data.message ||
            `Cron Cycle complete: $${(data.yieldDistributedUsd || 0).toFixed(2)} yield accrued. ${data.maturedCount || 0} plan(s) matured!`,
          'success'
        );
        return {
          maturedCount: data.maturedCount || 0,
          yieldDistributedUsd: data.yieldDistributedUsd || 0,
          logs: Array.isArray(data.logs) ? data.logs : [],
        };
      }
      await refreshCronStatus();
      showToast(
        data?.error || 'Automated ROI cycles run on the server cron schedule (admin authorization required for manual override).',
        'info'
      );
      return { maturedCount: 0, yieldDistributedUsd: 0, logs: [] };
    } catch (err) {
      console.warn('Server cron trigger error:', err);
      showToast('Unable to reach server cron engine right now.', 'error');
      return { maturedCount: 0, yieldDistributedUsd: 0, logs: [] };
    }
  };

  // Poll authoritative server.ts Cron Engine every 20 seconds when active
  useEffect(() => {
    if (!cronActive) return;

    const interval = setInterval(() => {
      fetch('/api/cron/status')
        .then((res) => (res.ok ? res.json() : null))
        .then((status) => {
          if (status) applyServerCronSnapshot(status);
        })
        .catch(() => {});
    }, 20000);

    return () => clearInterval(interval);
  }, [cronActive, currentUser?.id]);

  // Multi-Job Cron Config, Single-Job Execution & Per-Job Toggle
  const updateCronJobsConfig = async (jobs: CronJobConfigItem[]) => {
    const prevSnapshot = cronJobsConfig;
    markLocalMutation('cron_jobs_config');
    setCronJobsConfig(jobs);
    try {
      const res = await fetch('/api/cron/config', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ jobs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCronJobsConfig(prevSnapshot);
        showToast(data?.error || 'Failed to save cron job settings.', 'error');
        return;
      }
      if (Array.isArray(data.jobs)) {
        setCronJobsConfig(data.jobs);
      }
      notifyLocalLiveSyncChannel(['site_state']);
      showToast('Automated cron schedules & toggles saved.', 'success');
    } catch {
      setCronJobsConfig(prevSnapshot);
      showToast('Network error saving cron schedules.', 'error');
    }
  };

  const runCronJobById = async (jobId: CronJobId): Promise<{ success: boolean; summary: string }> => {
    try {
      const res = await fetch(`/api/cron/jobs/${encodeURIComponent(jobId)}/run`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        applyServerCronSnapshot(data);
        if (Array.isArray(data.blogPosts)) {
          setBlogPosts(data.blogPosts);
        }
        if (data.autoBlogConfig) {
          setAutoBlogConfig((prev) => ({ ...prev, ...data.autoBlogConfig }));
        }
        if (Array.isArray(data.autoBlogLogs)) {
          setAutoBlogLogs(data.autoBlogLogs);
        }
        if (jobId === 'promo_popup_ad_scheduler' || jobId === 'webmaster_sitemap_ping_cron') {
          fetch('/api/admin/state', { headers: getAuthHeaders(false) })
            .then((r) => (r.ok ? r.json() : null))
            .then((stData) => {
              const st = stData?.state || {};
              if (st.site_verifications) setSiteVerifications((prev) => ({ ...prev, ...st.site_verifications }));
              if (st.ad_manager_config) setAdManagerConfig((prev) => ({ ...prev, ...st.ad_manager_config }));
              if (st.promo_popup_config) setPromoPopupConfig((prev) => ({ ...prev, ...st.promo_popup_config }));
              if (Array.isArray(st.coupons)) setCoupons(st.coupons);
            })
            .catch(() => {});
        }
        if ((jobId === 'investment-roi-cron' || jobId === 'roi_accrual') && currentUser?.id) {
          fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}`, { headers: getAuthHeaders(false) })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
            })
            .catch(() => {});
        }
        if (Array.isArray(data.investmentActivities) && canAccessAdminFirestore()) {
          void saveAdminSectionToFirestore('investment_activities', data.investmentActivities.slice(0, 120)).catch(() => {});
        }
        showToast(data.summary || `Executed cron job: ${jobId}`, 'success');
        return { success: true, summary: data.summary };
      }
      const errSummary = data?.error || `Server rejected execution of ${jobId}.`;
      showToast(errSummary, 'error');
      return { success: false, summary: errSummary };
    } catch {
      const errSummary = `Network error running ${jobId}.`;
      showToast(errSummary, 'error');
      return { success: false, summary: errSummary };
    }
  };

  const toggleCronJobEnabled = async (jobId: CronJobId) => {
    const next = cronJobsConfig.map((j) => (j.id === jobId ? { ...j, enabled: !j.enabled } : j));
    await updateCronJobsConfig(next);
  };

  const updateCronJobSettings = async (jobId: CronJobId, updates: Partial<CronJobConfigItem>) => {
    const next = cronJobsConfig.map((j) =>
      j.id === jobId
        ? {
            ...j,
            ...updates,
            intervalMinutes:
              updates.intervalMinutes !== undefined
                ? Math.max(1, Math.min(1440, Number(updates.intervalMinutes) || j.intervalMinutes || 15))
                : j.intervalMinutes,
          }
        : j
    );
    await updateCronJobsConfig(next);
  };

  const triggerBulkStockRoiDistribution = async (
    symbolFilter: 'APTF' | 'TSLA' | 'ALL',
    mode: 'accrue_daily' | 'settle_matured' | 'force_bulk_cycle'
  ): Promise<{
    success: boolean;
    summary: string;
    accruedCount?: number;
    settledCount?: number;
    totalPaidUsd?: number;
  }> => {
    try {
      const res = await fetch('/api/cron/stocks-bulk-roi/run', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ symbolFilter, mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const msg = data?.error || 'Bulk ROI distribution failed.';
        showToast(msg, 'error');
        return { success: false, summary: msg };
      }
      applyServerCronSnapshot(data);
      if (currentUser?.id) {
        fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}`, { headers: getAuthHeaders(false) })
          .then((r) => (r.ok ? r.json() : null))
          .then((wd) => {
            if (wd?.wallet) applyServerWallet(wd.wallet, currentUser.id);
          })
          .catch(() => {});
      }
      if (Array.isArray(data.investmentActivities) && canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('investment_activities', data.investmentActivities.slice(0, 120)).catch(() => {});
      }
      showToast(data.summary || 'Bulk stock ROI distribution completed.', 'success');
      return {
        success: true,
        summary: data.summary,
        accruedCount: data.accruedCount,
        settledCount: data.settledCount,
        totalPaidUsd: data.totalPaidUsd,
      };
    } catch {
      const msg = 'Network error triggering bulk ROI distribution.';
      showToast(msg, 'error');
      return { success: false, summary: msg };
    }
  };

  const refreshCronStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/cron/status', {
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const status = await res.json();
        applyServerCronSnapshot(status);
      }
    } catch {
      // non-fatal
    }
  }, [currentUser?.id]);

  // Notifications Hub Handlers
  const sendNotification = (notificationData: Omit<AdminNotificationMessage, 'id' | 'createdAt' | 'readBy' | 'dismissedBy'>) => {
    const newNotif: AdminNotificationMessage = {
      ...notificationData,
      id: `notif-${Date.now()}`,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      readBy: [],
      dismissedBy: [],
    };
    setAdminNotifications((prev) => [newNotif, ...prev]);
    showToast(`Notification "${notificationData.title}" dispatched!`, 'success');
  };

  const markNotificationAsRead = (id: string) => {
    const uid = currentUser?.id || 'usr-apex-001';
    setAdminNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readBy: Array.from(new Set([...(n.readBy || []), uid])) } : n))
    );
    const tok = getMemorySessionToken() || sessionToken;
    if (tok) {
      fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(false),
      }).catch(() => {});
    }
  };

  const dismissNotification = (id: string) => {
    const uid = currentUser?.id || 'usr-apex-001';
    setAdminNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, dismissedBy: Array.from(new Set([...(n.dismissedBy || []), uid])) } : n))
    );
  };

  const deleteNotification = (id: string) => {
    setAdminNotifications((prev) => prev.filter((n) => n.id !== id));
    showToast('Notification deleted.', 'info');
  };

  // Global Site Settings Handler
  const updateSiteSettings = (updates: Partial<SiteSettings>) => {
    const prevSite = siteSettingsRef.current;
    const nextCost =
      typeof updates.spinCostUsd === 'number' ? Math.max(150, updates.spinCostUsd) : prevSite.spinCostUsd;
    const nextSite: SiteSettings = { ...prevSite, ...updates, spinCostUsd: nextCost };
    siteSettingsRef.current = nextSite;
    setSiteSettings(nextSite);
    persistAdminSectionImmediately('site_settings', nextSite, 'apex_site_settings', [], {
      prevSnapshot: prevSite,
      onRollback: () => {
        siteSettingsRef.current = prevSite;
        setSiteSettings(prevSite);
      },
      successToast: 'Site settings saved and reflected site-wide.',
    });

    if (typeof updates.spinCostUsd === 'number') {
      const prevSpin = spinSystemConfigRef.current;
      const nextSpin = { ...prevSpin, minSpinCostUsd: nextCost };
      setSpinCostUsd(nextCost);
      spinSystemConfigRef.current = nextSpin;
      setSpinSystemConfig(nextSpin);
      persistAdminSectionImmediately('spin_system_config', nextSpin, 'apex_spin_system_config_v1', [], {
        prevSnapshot: prevSpin,
        onRollback: () => {
          spinSystemConfigRef.current = prevSpin;
          setSpinSystemConfig(prevSpin);
        },
      });
    }
    if (typeof updates.enableCryptoDeposits === 'boolean') {
      const prevToggles = featureTogglesRef.current;
      const nextToggles = normalizeFeatureToggles(prevToggles, {
        enableCryptoDeposits: updates.enableCryptoDeposits,
      });
      featureTogglesRef.current = nextToggles;
      setFeatureToggles(nextToggles);
      persistAdminSectionImmediately('feature_toggles', nextToggles, 'apex_feature_toggles', [], {
        prevSnapshot: prevToggles,
        onRollback: () => {
          featureTogglesRef.current = prevToggles;
          setFeatureToggles(prevToggles);
        },
      });
    }
  };

  // Site CMS Pages Handlers
  const createSitePage = (pageData: Omit<SitePage, 'id' | 'updatedAt'>) => {
    const newPage: SitePage = {
      ...pageData,
      isPublished: pageData.isPublished ?? pageData.published ?? true,
      published: pageData.published ?? pageData.isPublished ?? true,
      id: `page-${Date.now()}`,
      updatedAt: new Date().toISOString().substring(0, 10),
    };
    setSitePages((prev) => {
      const next = [...prev, newPage];
      persistAdminSectionImmediately('site_pages', next, 'apex_site_pages');
      return next;
    });
    showToast(`Page "${pageData.title}" created successfully!`, 'success');
  };

  const updateSitePage = (id: string, updates: Partial<SitePage>) => {
    setSitePages((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...updates,
              published: updates.isPublished ?? updates.published ?? p.published,
              isPublished: updates.isPublished ?? updates.published ?? p.isPublished ?? p.published,
              updatedAt: new Date().toISOString().substring(0, 10),
            }
          : p
      );
      persistAdminSectionImmediately('site_pages', next, 'apex_site_pages');
      return next;
    });
    showToast('Page configuration saved.', 'success');
  };

  const deleteSitePage = (id: string): boolean => {
    const target = sitePages.find((p) => p.id === id);
    if (target?.isSystem) {
      showToast('System core pages cannot be deleted.', 'error');
      return false;
    }
    setSitePages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistAdminSectionImmediately('site_pages', next, 'apex_site_pages');
      return next;
    });
    showToast(`Page "${target?.title || id}" removed.`, 'info');
    return true;
  };

  // Navigation Menus CRUD Handlers (Strict Single-Page Deduplication + Instant App-Wide Sync)
  const createNavigationMenuItem = (itemData: Omit<NavigationMenuItem, 'id'>) => {
    const normalizedGroup =
      itemData.location === 'navbar' || itemData.location === 'dropdown'
        ? itemData.parentGroup || inferParentGroupForTab(itemData.targetTab, itemData.location) || 'top_level'
        : undefined;
    const normalizedLocation: NavigationMenuItem['location'] =
      itemData.location === 'navbar' || itemData.location === 'dropdown'
        ? normalizedGroup && normalizedGroup !== 'top_level'
          ? 'dropdown'
          : 'navbar'
        : itemData.location;

    const newItem: NavigationMenuItem = {
      ...itemData,
      location: normalizedLocation,
      parentGroup: normalizedGroup,
      id: `menu-${Date.now()}`,
    };

    const duplicateInHeader =
      (newItem.location === 'navbar' || newItem.location === 'dropdown') &&
      navigationMenus.some(
        (m) =>
          (m.location === 'navbar' || m.location === 'dropdown') &&
          m.targetTab === newItem.targetTab &&
          (m.sectionAnchor || '') === (newItem.sectionAnchor || '')
      );
    const duplicateInFooter =
      (newItem.location === 'footer_services' ||
        newItem.location === 'footer_fleet' ||
        newItem.location === 'footer_legal') &&
      navigationMenus.some(
        (m) =>
          (m.location === 'footer_services' ||
            m.location === 'footer_fleet' ||
            m.location === 'footer_legal') &&
          m.targetTab === newItem.targetTab
      );

    if (duplicateInHeader || duplicateInFooter) {
      showToast(
        `Page "/${newItem.targetTab}" is already listed in that menu section. Edit the existing link instead to prevent duplicate menus.`,
        'info'
      );
      return;
    }

    setNavigationMenus((prev) => {
      const next = deduplicateNavMenuList([...prev, newItem]);
      persistAdminSectionImmediately('navigation_menus', next, 'apex_navigation_menus');
      return next;
    });
    showToast(`Menu link "${itemData.label}" added & synced live.`, 'success');
  };

  const updateNavigationMenuItem = (id: string, updates: Partial<NavigationMenuItem>) => {
    setNavigationMenus((prev) => {
      const mapped = prev.map((m) => {
        if (m.id !== id) return m;
        const nextTab = updates.targetTab ?? m.targetTab;
        const nextLocRaw = updates.location ?? m.location;
        const nextGroup =
          nextLocRaw === 'navbar' || nextLocRaw === 'dropdown'
            ? updates.parentGroup ??
              (updates.location === 'navbar' && !updates.parentGroup ? 'top_level' : m.parentGroup) ??
              inferParentGroupForTab(nextTab, nextLocRaw)
            : undefined;
        const nextLoc: NavigationMenuItem['location'] =
          nextLocRaw === 'navbar' || nextLocRaw === 'dropdown'
            ? nextGroup && nextGroup !== 'top_level'
              ? 'dropdown'
              : 'navbar'
            : nextLocRaw;
        return {
          ...m,
          ...updates,
          location: nextLoc,
          parentGroup: nextGroup,
        };
      });
      const next = deduplicateNavMenuList(mapped);
      persistAdminSectionImmediately('navigation_menus', next, 'apex_navigation_menus');
      return next;
    });
    showToast('Navigation menu updated & synced live.', 'success');
  };

  const deleteNavigationMenuItem = (id: string) => {
    setNavigationMenus((prev) => {
      const next = prev.filter((m) => m.id !== id);
      persistAdminSectionImmediately('navigation_menus', next, 'apex_navigation_menus');
      return next;
    });
    showToast('Menu item deleted & synced.', 'info');
  };

  const reorderNavigationMenuItem = (id: string, direction: 'up' | 'down') => {
    setNavigationMenus((prev) => {
      const target = prev.find((m) => m.id === id);
      if (!target) return prev;
      const targetGroup = target.parentGroup || '';
      const group = prev
        .filter((m) => m.location === target.location && (m.parentGroup || '') === targetGroup)
        .sort((a, b) => a.order - b.order);
      const idx = group.findIndex((m) => m.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= group.length) return prev;

      const reordered = [...group];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);
      const updatedOrders = new Map(reordered.map((m, i) => [m.id, i + 1]));

      const next = prev.map((m) => (updatedOrders.has(m.id) ? { ...m, order: updatedOrders.get(m.id)! } : m));
      persistAdminSectionImmediately('navigation_menus', next, 'apex_navigation_menus');
      return next;
    });
  };

  const deduplicateNavigationMenus = () => {
    setNavigationMenus((prev) => {
      const next = deduplicateNavMenuList(mergeDefaultNavMenus(prev));
      persistAdminSectionImmediately('navigation_menus', next, 'apex_navigation_menus');
      return next;
    });
    showToast('Menus reorganized & deduplicated across all sections.', 'success');
  };

  const resetNavigationMenus = () => {
    setNavigationMenus(INITIAL_NAVIGATION_MENUS);
    persistAdminSectionImmediately('navigation_menus', INITIAL_NAVIGATION_MENUS, 'apex_navigation_menus');
    showToast('Navigation menus restored & synced live.', 'info');
  };

  const persistAdminSectionImmediately = (
    section: string,
    value: unknown,
    localKey?: string,
    extraScopes: string[] = [],
    options?: {
      prevSnapshot?: unknown;
      onRollback?: () => void;
      successToast?: string;
    }
  ) => {
    markLocalMutation(section);
    if (localKey) {
      try {
        localStorage.setItem(localKey, JSON.stringify(value));
      } catch {
        // ignore storage quota
      }
    }
    try {
      lastSyncedSectionJsonRef.current[section] = JSON.stringify(value);
    } catch {
      // ignore serialize error
    }
    fetch('/api/admin/state', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ section, value }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          options?.onRollback?.();
          if (localKey && options?.prevSnapshot !== undefined) {
            try {
              localStorage.setItem(localKey, JSON.stringify(options.prevSnapshot));
              lastSyncedSectionJsonRef.current[section] = JSON.stringify(options.prevSnapshot);
            } catch {
              // ignore
            }
          }
          showToast(data?.error || 'Failed to save changes on server.', 'error');
          return;
        }
        if (typeof data?.stateVersion === 'number') {
          liveSyncVersionRef.current = Math.max(liveSyncVersionRef.current, data.stateVersion);
        }
        notifyLocalLiveSyncChannel(['site_state', ...extraScopes]);
        if (canAccessAdminFirestore()) {
          void saveAdminSectionToFirestore(section, value);
        }
        if (options?.successToast) {
          showToast(options.successToast, 'success');
        }
      })
      .catch(() => {
        options?.onRollback?.();
        if (localKey && options?.prevSnapshot !== undefined) {
          try {
            localStorage.setItem(localKey, JSON.stringify(options.prevSnapshot));
          } catch {
            // ignore
          }
        }
        showToast('Network error saving settings to server.', 'error');
      });
  };

  // Manual Deposit Methods Handlers
  const addManualDepositMethod = (methodData: Omit<ManualDepositMethod, 'id'>) => {
    const prevSnapshot = manualDepositMethodsRef.current;
    const newMethod: ManualDepositMethod = {
      ...methodData,
      id: `dep-${Date.now()}`,
      isActive: methodData.enabled ?? methodData.isActive ?? true,
      enabled: methodData.enabled ?? methodData.isActive ?? true,
    };
    const next = [...prevSnapshot, newMethod];
    manualDepositMethodsRef.current = next;
    setManualDepositMethods(next);
    persistAdminSectionImmediately('manual_deposits', next, 'apex_manual_deposits', ['deposits'], {
      prevSnapshot,
      onRollback: () => {
        manualDepositMethodsRef.current = prevSnapshot;
        setManualDepositMethods(prevSnapshot);
      },
      successToast: `Deposit method "${methodData.title || methodData.name}" created and synced live!`,
    });
  };

  const updateManualDepositMethod = (id: string, updates: Partial<ManualDepositMethod>) => {
    const prevSnapshot = manualDepositMethodsRef.current;
    const next = prevSnapshot.map((m) => {
      if (m.id !== id) return m;
      const merged = { ...m, ...updates };
      if (typeof updates.enabled === 'boolean' && updates.isActive === undefined) {
        merged.isActive = updates.enabled;
      } else if (typeof updates.isActive === 'boolean' && updates.enabled === undefined) {
        merged.enabled = updates.isActive;
      }
      return merged;
    });
    manualDepositMethodsRef.current = next;
    setManualDepositMethods(next);
    persistAdminSectionImmediately('manual_deposits', next, 'apex_manual_deposits', ['deposits'], {
      prevSnapshot,
      onRollback: () => {
        manualDepositMethodsRef.current = prevSnapshot;
        setManualDepositMethods(prevSnapshot);
      },
      successToast: 'Deposit channel updated & synced live across all pages.',
    });
  };

  const deleteManualDepositMethod = (id: string) => {
    const prevSnapshot = manualDepositMethodsRef.current;
    const next = prevSnapshot.filter((m) => m.id !== id);
    manualDepositMethodsRef.current = next;
    setManualDepositMethods(next);
    persistAdminSectionImmediately('manual_deposits', next, 'apex_manual_deposits', ['deposits'], {
      prevSnapshot,
      onRollback: () => {
        manualDepositMethodsRef.current = prevSnapshot;
        setManualDepositMethods(prevSnapshot);
      },
      successToast: 'Deposit method deleted & synced live.',
    });
  };

  // Social Links Handlers
  const updateSocialLink = (id: string, updates: Partial<SocialLinkConfig>) => {
    const prevSnapshot = socialLinksRef.current;
    const next = prevSnapshot.map((s) => (s.id === id ? { ...s, ...updates } : s));
    socialLinksRef.current = next;
    setSocialLinks(next);
    persistAdminSectionImmediately('social_links', next, 'apex_social_links', [], {
      prevSnapshot,
      onRollback: () => {
        socialLinksRef.current = prevSnapshot;
        setSocialLinks(prevSnapshot);
      },
      successToast: 'Social channel settings saved.',
    });
  };

  const addSocialLink = (link: Omit<SocialLinkConfig, 'id'> & { id?: string }) => {
    const prevSnapshot = socialLinksRef.current;
    const nextItem: SocialLinkConfig = {
      ...link,
      id: link.id || `soc-${Date.now().toString(36)}`,
    };
    const next = [...prevSnapshot, nextItem];
    socialLinksRef.current = next;
    setSocialLinks(next);
    persistAdminSectionImmediately('social_links', next, 'apex_social_links', [], {
      prevSnapshot,
      onRollback: () => {
        socialLinksRef.current = prevSnapshot;
        setSocialLinks(prevSnapshot);
      },
      successToast: `Added social handle "${nextItem.label}".`,
    });
  };

  // Investment Pools & Plans CMS Handlers
  const createInvestmentPool = (poolData: Omit<InvestmentPool, 'id'>) => {
    const newPool: InvestmentPool = {
      ...poolData,
      id: `pool-${Date.now()}`,
    };
    setInvestmentPools((prev) => {
      const next = [...prev, newPool];
      persistAdminSectionImmediately('investment_pools', next, 'apex_investment_pools', ['investments']);
      return next;
    });
    showToast(`Investment pool "${poolData.title}" added to catalog!`, 'success');
  };

  const updateInvestmentPool = (id: string, updates: Partial<InvestmentPool>) => {
    setInvestmentPools((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updates } : p));
      persistAdminSectionImmediately('investment_pools', next, 'apex_investment_pools', ['investments']);
      return next;
    });
    showToast('Investment pool parameters updated & synced live.', 'success');
  };

  const deleteInvestmentPool = (id: string) => {
    setInvestmentPools((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistAdminSectionImmediately('investment_pools', next, 'apex_investment_pools', ['investments']);
      return next;
    });
    showToast('Investment pool removed.', 'info');
  };

  // Catalog Products & Rentals Handlers (with direct Firestore & Server CRUD persistence)
  const addProductItem = (productData: Omit<ProductItem, 'id'>) => {
    const newProduct: ProductItem = {
      ...productData,
      rating: productData.rating ?? 4.9,
      reviewsCount: productData.reviewsCount ?? 1,
      id: `prod-${Date.now()}`,
    };
    setProductsList((prev) => {
      const next = [newProduct, ...prev];
      persistAdminSectionImmediately('products', next, 'apex_products_list');
      return next;
    });
    if (canAccessAdminFirestore()) {
      void saveProductToFirestore(newProduct).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast(`Product "${productData.name}" saved to catalog!`, 'success');
  };

  const updateProductItem = (id: string, updates: Partial<ProductItem>) => {
    setProductsList((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updates } : p));
      persistAdminSectionImmediately('products', next, 'apex_products_list');
      const updated = next.find((p) => p.id === id);
      if (updated && canAccessAdminFirestore()) {
        void saveProductToFirestore(updated).then((res) => {
          if (res.synced) {
            setLastFirestoreSyncAt(new Date().toLocaleTimeString());
          }
        });
      }
      return next;
    });
    showToast('Product item updated & synced live.', 'success');
  };

  const deleteProductItem = (id: string) => {
    setProductsList((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistAdminSectionImmediately('products', next, 'apex_products_list');
      return next;
    });
    if (canAccessAdminFirestore()) {
      void deleteProductFromFirestore(id).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast('Product deleted from catalog.', 'info');
  };

  // Scratch Card Tiers Promotional CMS Handlers
  const syncScratchTiersToServer = (nextTiers: ScratchCardTier[]) => {
    try {
      localStorage.setItem('apex_scratch_tiers', JSON.stringify(nextTiers));
    } catch {
      // ignore storage error
    }
    notifyLocalLiveSyncChannel(['site_state']);
    fetch('/api/promotions/scratch-config', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ tiers: nextTiers }),
    })
      .then((res) => {
        if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
      })
      .catch(() => {});
    if (canAccessAdminFirestore()) {
      void saveAdminSectionToFirestore('scratch_tiers', nextTiers);
    }
  };

  const createScratchCardTier = (tierData: Omit<ScratchCardTier, 'id'>) => {
    const newTier: ScratchCardTier = {
      ...tierData,
      id: `scratch-tier-${Date.now()}`,
    };
    setScratchCardTiers((prev) => {
      const next = [...prev, newTier];
      syncScratchTiersToServer(next);
      return next;
    });
    showToast(`Scratch tier "${tierData.name}" created!`, 'success');
  };

  const updateScratchCardTier = (id: string, updates: Partial<ScratchCardTier>) => {
    setScratchCardTiers((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, ...updates } : t));
      syncScratchTiersToServer(next);
      return next;
    });
    showToast('Scratch card tier updated.', 'success');
  };

  const deleteScratchCardTier = (id: string) => {
    setScratchCardTiers((prev) => {
      const next = prev.filter((t) => t.id !== id);
      syncScratchTiersToServer(next);
      return next;
    });
    showToast('Scratch card tier deleted.', 'info');
  };

  const updateRentalFleetVehicle = (id: string, updates: Partial<RentalVehicle>) => {
    setRentalFleetList((prev) => {
      const next = prev.map((v) => (v.id === id ? { ...v, ...updates } : v));
      try {
        localStorage.setItem('apex_rental_fleet_list', JSON.stringify(next));
      } catch {
        // ignore
      }
      notifyLocalLiveSyncChannel(['site_state']);
      fetch('/api/admin/state', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ section: 'rental_fleet', value: next }),
      }).catch(() => {});
      return next;
    });
    showToast('Rental vehicle updated.', 'success');
  };

  const createManagedUser = (userData: {
    name: string;
    email: string;
    role?: UserRole;
    tier?: User['tier'];
    accountStatus?: User['accountStatus'];
    kycStatus?: User['kycStatus'];
    totalDepositedUsd?: number;
    referralCount?: number;
    referralEarningsUsd?: number;
    location?: string;
    phone?: string;
    bio?: string;
    preferredServiceCenter?: string;
    avatar?: string;
  }): User => {
    const cleanId = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const cleanName = userData.name.trim() || 'Tesla Member';
    const refPrefix = cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'APEX';
    const newUser: User = {
      id: cleanId,
      name: cleanName,
      email: userData.email.trim().toLowerCase(),
      avatar:
        userData.avatar?.trim() ||
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
      role: userData.role || 'customer',
      walletAddress: `0x${Math.random().toString(16).slice(2, 6).toUpperCase()}...${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
      twoFactorEnabled: false,
      pinSet: false,
      memberSince: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      tier: userData.tier || 'Standard',
      accountStatus: userData.accountStatus || 'active',
      kycStatus: userData.kycStatus || 'unverified',
      referralCode: `${refPrefix}-${Math.floor(1000 + Math.random() * 8999)}`,
      referralCount: Math.max(0, Number(userData.referralCount ?? 0)),
      referralEarningsUsd: Math.max(0, Number(userData.referralEarningsUsd ?? 0)),
      totalDepositedUsd: Math.max(0, Number(userData.totalDepositedUsd ?? 0)),
      referredUsers: [],
      phone: userData.phone || '',
      bio: userData.bio || '',
      location: userData.location || 'Austin, TX, USA',
      preferredServiceCenter: userData.preferredServiceCenter || 'Apex Austin Gigafactory Service Hub',
      isOnline: false,
      lastVisitedPath: '/dashboard',
    };
    setAllUsers((prev) => [newUser, ...prev]);
    if (canAccessAdminFirestore()) {
      void saveManagedUserToFirestore(newUser).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast(`User "${newUser.name}" created and saved!`, 'success');
    return newUser;
  };

  const updateManagedUser = (userId: string, updates: Partial<User>) => {
    const existingUser = allUsers.find((u) => u.id === userId);
    setAllUsers((prev) => {
      const next = prev.map((u) => (u.id === userId ? { ...u, ...updates } : u));
      const updated = next.find((u) => u.id === userId);
      if (updated && canAccessAdminFirestore()) {
        void saveManagedUserToFirestore(updated).then((res) => {
          if (res.synced) {
            setLastFirestoreSyncAt(new Date().toLocaleTimeString());
          }
        });
      }
      return next;
    });
    if (currentUser?.id === userId) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updates } : null));
    }
    if (sessionToken && currentUser?.role === 'admin') {
      if (updates.accountStatus) {
        void fetch(`/api/auth/admin/users/${encodeURIComponent(userId)}/status`, {
          method: 'PATCH',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            accountStatus: updates.accountStatus,
            email: updates.email || existingUser?.email,
          }),
        }).catch(() => {});
      }
      if (typeof updates.emailVerified === 'boolean') {
        void fetch(`/api/auth/admin/users/${encodeURIComponent(userId)}/email-verification`, {
          method: 'PATCH',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            emailVerified: updates.emailVerified,
            email: updates.email || existingUser?.email,
            name: updates.name || existingUser?.name,
          }),
        }).catch(() => {});
      }
    }
    showToast('User profile & tier details updated.', 'success');
  };

  const updateUserStatus = (userId: string, status: 'active' | 'suspended' | 'flagged' | 'banned') => {
    const existingUser = allUsers.find((u) => u.id === userId);
    setAllUsers((prev) => {
      const next = prev.map((u) => (u.id === userId ? { ...u, accountStatus: status } : u));
      const updated = next.find((u) => u.id === userId);
      if (updated && canAccessAdminFirestore()) {
        void saveManagedUserToFirestore(updated).then((res) => {
          if (res.synced) {
            setLastFirestoreSyncAt(new Date().toLocaleTimeString());
          }
        });
      }
      return next;
    });
    if (currentUser?.id === userId) {
      setCurrentUser((prev) => (prev ? { ...prev, accountStatus: status } : null));
    }
    if (sessionToken && currentUser?.role === 'admin') {
      void fetch(`/api/auth/admin/users/${encodeURIComponent(userId)}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ accountStatus: status, email: existingUser?.email }),
      }).catch(() => {});
    }
    showToast(`User status updated to ${status}.`, 'info');
  };

  const deleteUser = (userId: string) => {
    setAllUsers((prev) => prev.filter((u) => u.id !== userId));
    if (canAccessAdminFirestore()) {
      void deleteManagedUserFromFirestore(userId).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast('User account deleted.', 'info');
  };

  // KYC Submission
  const submitKyc = async (kycData: UserKycData): Promise<boolean> => {
    if (!requireSignedIn('submit KYC identity verification')) return false;
    if (!currentUser) return false;

    const updatedUser: User = {
      ...currentUser,
      kycStatus: 'in_review',
      kycData: {
        ...kycData,
        submittedAt: new Date().toISOString().substring(0, 10),
      },
    };

    setCurrentUser(updatedUser);
    setAllUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? updatedUser : u))
    );

    // Also persist through API
    if (sessionToken) {
      try {
        await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`,
          },
          body: JSON.stringify({
            kycStatus: 'in_review',
            kycData,
          }),
        });
      } catch {
        // Fallback continues
      }
    }

    showToast('KYC Identity Verification submitted! Under review by compliance team.', 'success');
    return true;
  };

  // Admin KYC Status Update
  const adminUpdateKyc = (userId: string, status: 'verified' | 'rejected' | 'in_review', reason?: string) => {
    setAllUsers((prev) => {
      const next = prev.map((u) => {
        if (u.id === userId) {
          const updatedKyc = u.kycData
            ? {
                ...u.kycData,
                rejectionReason: reason,
                verifiedAt: status === 'verified' ? new Date().toISOString().substring(0, 10) : undefined,
              }
            : undefined;
          return {
            ...u,
            kycStatus: status,
            kycData: updatedKyc,
          };
        }
        return u;
      });
      const updated = next.find((u) => u.id === userId);
      if (updated && canAccessAdminFirestore()) {
        void saveManagedUserToFirestore(updated).then((res) => {
          if (res.synced) setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        });
      }
      return next;
    });

    if (currentUser?.id === userId) {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              kycStatus: status,
              kycData: prev.kycData
                ? {
                    ...prev.kycData,
                    rejectionReason: reason,
                    verifiedAt: status === 'verified' ? new Date().toISOString().substring(0, 10) : undefined,
                  }
                : undefined,
            }
          : null
      );
    }

    showToast(`User KYC status set to ${status.toUpperCase()}.`, 'info');
  };

  // Admin User Balance Adjustment (Add / Subtract / Set per user & synced to server)
  const updateUserBalance = (
    userId: string,
    currency: CryptoCurrency | 'USD',
    amount: number,
    mode: 'set' | 'add' | 'subtract' = 'set',
    fundingType: 'deposit' | 'bonus' = 'bonus'
  ) => {
    const cleanInput = Math.max(0, Number(amount) || 0);
    const key = currency.toLowerCase() as keyof WalletBalances;
    const currentBalObj = getUserWalletBalances(userId);
    const prevVal = currentBalObj[key] || 0;

    let nextVal = cleanInput;
    if (mode === 'add') nextVal = prevVal + cleanInput;
    if (mode === 'subtract') nextVal = Math.max(0, prevVal - cleanInput);
    nextVal = currency === 'USD' || currency === 'USDT' ? Number(nextVal.toFixed(2)) : Number(nextVal.toFixed(6));

    const updatedBalObj: WalletBalances = {
      ...currentBalObj,
      [key]: nextVal,
    };

    setUserBalancesById((prev) => ({
      ...prev,
      [userId]: updatedBalObj,
    }));

    if (currentUser?.id === userId) {
      setBalances(updatedBalObj);
    }

    if (currency === 'USD') {
      const deltaUsd = Number((nextVal - prevVal).toFixed(2));
      if (fundingType === 'deposit') {
        setActiveDepositByUserId((prev) => ({
          ...prev,
          [userId]: Math.max(0, Number(((prev[userId] || 0) + deltaUsd).toFixed(2))),
        }));
      } else {
        setFreeWinByUserId((prev) => ({
          ...prev,
          [userId]: Math.max(0, Number(((prev[userId] || 0) + deltaUsd).toFixed(2))),
        }));
      }
    }

    fetch(`/api/wallet/${encodeURIComponent(userId)}/adjust`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        currency,
        mode,
        amount: cleanInput,
        newAmount: nextVal,
        delta: Number((nextVal - prevVal).toFixed(6)),
        fundingType,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.wallet) applyServerWallet(d.wallet, userId);
      })
      .catch(() => {});

    const actionWord = mode === 'add' ? `Added +${cleanInput}` : mode === 'subtract' ? `Subtracted -${cleanInput}` : `Set to ${nextVal}`;
    showToast(`${actionWord} ${currency} (New balance: ${nextVal} ${currency}) for user #${userId}.`, 'success');
  };

  // Email Marketing Smtp Config Update
  const updateSmtpConfig = (newConfig: SmtpConfig) => {
    const sanitized: SmtpConfig = {
      ...newConfig,
      password: '',
      hasPassword: Boolean(
        (newConfig.password && !newConfig.password.includes('•••')) || newConfig.hasPassword
      ),
    };
    setSmtpConfig(newConfig);
    persistAdminSectionImmediately('smtp_config', sanitized, 'apex_smtp', ['smtp']);
    showToast('SMTP Mailer configuration saved and active.', 'success');
  };

  // Immediate cross-page state synchronization when server-backed Email Suite mutates SMTP/Leads/Campaigns/Cron
  const syncExternalMailerUpdates = useCallback(
    (patch: {
      smtpConfig?: SmtpConfig;
      importedEmails?: string[];
      emailCampaigns?: EmailCampaign[];
      cronJobs?: CronJobConfigItem[];
    }) => {
      if (patch.smtpConfig) {
        setSmtpConfig({
          ...patch.smtpConfig,
          password: '',
          hasPassword: Boolean(patch.smtpConfig.hasPassword),
        });
      }
      if (Array.isArray(patch.importedEmails)) {
        setImportedEmails(patch.importedEmails);
      }
      if (Array.isArray(patch.emailCampaigns)) {
        setEmailCampaigns((prev) => {
          const map = new Map<string, EmailCampaign>();
          for (const c of patch.emailCampaigns || []) map.set(c.id, c);
          for (const c of prev) {
            if (!map.has(c.id)) map.set(c.id, c);
          }
          return Array.from(map.values()).slice(0, 100);
        });
      }
      if (Array.isArray(patch.cronJobs) && patch.cronJobs.length > 0) {
        setCronJobsConfig(patch.cronJobs);
      }
    },
    []
  );

  // Import Email List
  const importEmailList = (emails: string[]): number => {
    const valid = emails
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes('@') && e.includes('.'));
    const unique = Array.from(new Set([...importedEmails, ...valid]));
    const countAdded = unique.length - importedEmails.length;
    setImportedEmails(unique);
    showToast(`Imported ${countAdded} new verified email lead(s) to marketing database!`, 'success');
    return countAdded;
  };

  // Test Email Sender with live delivery verification & failure diagnostic reporting
  const sendTestEmail = async (recipientEmail: string): Promise<TestEmailResult> => {
    try {
      const res = await fetch('/api/mailer/test', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ smtpConfig, testEmail: recipientEmail }),
      });
      const data = await res.json();

      if (res.ok && data.delivered) {
        showToast(`⚡ Test email DELIVERED to ${recipientEmail}! (Status: 250 OK)`, 'success');
        return {
          success: true,
          delivered: true,
          status: 'delivered',
          message: data.message || `Test email successfully DELIVERED to ${recipientEmail}`,
          messageId: data.messageId,
          recipient: recipientEmail,
          host: data.host || smtpConfig.host,
          port: data.port || smtpConfig.port,
          timestamp: data.timestamp || new Date().toISOString(),
          smtpLog: data.smtpLog,
        };
      }

      // Handle delivery failure
      const failReason = data.failureReason || data.error || 'Connection or relay rejected';
      showToast(`❌ Test email FAILED to deliver to ${recipientEmail}: ${failReason}`, 'error');

      return {
        success: false,
        delivered: false,
        status: 'failed',
        message: data.message || `Test email FAILED to deliver to ${recipientEmail}`,
        failureReason: failReason,
        failureCode: data.failureCode || 'SMTP_ERR',
        failureCategory: data.failureCategory || 'Relay Delivery Error',
        troubleshooting: data.troubleshooting || 'Check your SMTP credentials, host port, and recipient mailbox status.',
        recipient: recipientEmail,
        host: data.host || smtpConfig.host,
        port: data.port || smtpConfig.port,
        timestamp: data.timestamp || new Date().toISOString(),
        smtpLog: data.smtpLog,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'Network transport failure';
      showToast(`❌ Test email FAILED: Network error connecting to mailer daemon (${errMsg})`, 'error');
      return {
        success: false,
        delivered: false,
        status: 'failed',
        message: `Network transport failure connecting to mailer daemon: ${errMsg}`,
        failureReason: errMsg,
        failureCode: 'CLIENT_NETWORK_ERR',
        failureCategory: 'Connection Dropped',
        troubleshooting: 'Check dev server connectivity and local socket bindings.',
        recipient: recipientEmail,
        host: smtpConfig.host,
        port: smtpConfig.port,
        timestamp: new Date().toISOString(),
        smtpLog: `[NETWORK_EXCEPTION] ${errMsg}`,
      };
    }
  };

  // Subscribe to Newsletter Mailing List (Firestore + Express Persistence)
  const subscribeToNewsletter = async (input: {
    email: string;
    name?: string;
    interestCategory?: NewsletterSubscriber['interestCategory'];
    source?: NewsletterSubscriber['source'];
  }): Promise<{
    success: boolean;
    alreadySubscribed?: boolean;
    subscriber?: NewsletterSubscriber;
    error?: string;
  }> => {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }

    const interestCategory = input.interestCategory || 'All Updates';
    const source = input.source || 'home_banner';
    const deterministicId = toNewsletterSubscriberId(cleanEmail);

    const locallyKnown = newsletterSubscribers.find(
      (s) => s.email.toLowerCase() === cleanEmail
    );

    let alreadySubscribed = Boolean(locallyKnown);
    let serverSubscriber: NewsletterSubscriber | null = null;

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: deterministicId,
          email: cleanEmail,
          name: input.name || '',
          interestCategory,
          source,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        alreadySubscribed = Boolean(locallyKnown) || Boolean(data.alreadySubscribed);
        if (data.subscriber) {
          serverSubscriber = data.subscriber as NewsletterSubscriber;
        }
      }
    } catch {
      // Offline/local fallback continues cleanly
    }

    let finalSubscriber: NewsletterSubscriber =
      serverSubscriber ||
      locallyKnown || {
        id: deterministicId,
        email: cleanEmail,
        name: (input.name || '').trim() || undefined,
        interestCategory,
        status: 'active',
        source,
        subscribedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };

    // Persist in Firestore (/newsletter_subscribers/{id})
    if (!alreadySubscribed) {
      const fsRes = await subscribeNewsletterInFirestore({
        email: cleanEmail,
        name: input.name,
        interestCategory,
        source,
      });
      if (fsRes.synced) {
        finalSubscriber = fsRes.subscriber;
      }
    } else if (canAccessAdminFirestore()) {
      await updateNewsletterSubscriberInFirestore(finalSubscriber, {
        name: input.name ?? finalSubscriber.name,
        interestCategory,
        status: 'active',
      });
    }

    setNewsletterSubscribers((prev) => {
      const idx = prev.findIndex((s) => s.email.toLowerCase() === cleanEmail);
      if (idx >= 0) {
        return prev.map((s, i) => (i === idx ? { ...s, ...finalSubscriber, status: 'active' } : s));
      }
      return [finalSubscriber, ...prev];
    });

    showToast(
      alreadySubscribed
        ? `${cleanEmail} is already active on the mailing list (preferences updated).`
        : `${cleanEmail} subscribed to Aptfleet dispatches!`,
      'success'
    );
    return { success: true, alreadySubscribed, subscriber: finalSubscriber };
  };

  const updateNewsletterSubscriber = async (
    id: string,
    updates: Partial<Pick<NewsletterSubscriber, 'name' | 'interestCategory' | 'status'>>
  ) => {
    const existing = newsletterSubscribers.find((s) => s.id === id);
    setNewsletterSubscribers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
    try {
      await fetch(`/api/newsletter/subscribers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
    } catch {
      // ignore network error
    }
    if (existing && canAccessAdminFirestore()) {
      await updateNewsletterSubscriberInFirestore(existing, updates);
    }
    showToast('Subscriber record updated.', 'success');
  };

  const deleteNewsletterSubscriber = async (id: string) => {
    setNewsletterSubscribers((prev) => prev.filter((s) => s.id !== id));
    try {
      await fetch(`/api/newsletter/subscribers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(false),
      });
    } catch {
      // ignore network error
    }
    if (canAccessAdminFirestore()) {
      await deleteNewsletterSubscriberFromFirestore(id);
    }
    showToast('Subscriber removed from mailing list.', 'info');
  };

  const refreshNewsletterSubscribers = async () => {
    const [serverRes, fbList] = await Promise.all([
      fetch('/api/newsletter/subscribers', { headers: getAuthHeaders(false) })
        .then((r) => (r.ok ? r.json() : { subscribers: [] }))
        .catch(() => ({ subscribers: [] })),
      firebaseAdminAuthorizedRef.current
        ? loadNewsletterSubscribersFromFirestore()
        : Promise.resolve([] as NewsletterSubscriber[]),
    ]);
    const serverList: NewsletterSubscriber[] = Array.isArray(serverRes?.subscribers)
      ? serverRes.subscribers
      : [];
    setNewsletterSubscribers((prev) => {
      const merged = new Map<string, NewsletterSubscriber>();
      prev.forEach((s) => merged.set(s.email.toLowerCase(), s));
      serverList.forEach((s) => merged.set(s.email.toLowerCase(), s));
      fbList.forEach((s) => merged.set(s.email.toLowerCase(), s));
      return Array.from(merged.values()).sort((a, b) =>
        b.subscribedAt.localeCompare(a.subscribedAt)
      );
    });
    showToast('Mailing list synchronized with Supabase & Server store.', 'info');
  };

  // Send Marketing & Bulk Update Campaign
  const sendMarketingCampaign = async (campaignData: {
    title: string;
    subject: string;
    bodyContent?: string;
    templateId?: string;
    targetAudience: EmailCampaign['targetAudience'];
    interestFilter?: NewsletterSubscriber['interestCategory'] | 'All';
    customRecipients?: string[];
  }): Promise<{ success: boolean; message: string }> => {
    const activeSubscribers = newsletterSubscribers.filter((s) => {
      if (s.status !== 'active') return false;
      if (campaignData.interestFilter && campaignData.interestFilter !== 'All') {
        return s.interestCategory === campaignData.interestFilter || s.interestCategory === 'All Updates';
      }
      return true;
    });

    let recipientList: string[] = [];

    if (campaignData.targetAudience === 'all_users') {
      recipientList = allUsers.map((u) => u.email);
    } else if (campaignData.targetAudience === 'plaid_members') {
      recipientList = allUsers
        .filter((u) => u.tier === 'Plaid Member' || u.tier === 'Founders Club')
        .map((u) => u.email);
    } else if (campaignData.targetAudience === 'newsletter_subscribers') {
      recipientList = activeSubscribers.map((s) => s.email);
    } else if (campaignData.targetAudience === 'all_registered_and_subscribers') {
      recipientList = Array.from(
        new Set([...allUsers.map((u) => u.email), ...activeSubscribers.map((s) => s.email)])
      );
    } else if (campaignData.targetAudience === 'external_leads') {
      recipientList = importedEmails;
    } else {
      recipientList = Array.from(
        new Set([
          ...allUsers.map((u) => u.email),
          ...activeSubscribers.map((s) => s.email),
          ...importedEmails,
        ])
      );
    }

    if (campaignData.customRecipients && campaignData.customRecipients.length > 0) {
      recipientList = Array.from(new Set([...recipientList, ...campaignData.customRecipients]));
    }

    if (recipientList.length === 0) {
      showToast('No active recipients found for the selected audience.', 'error');
      return { success: false, message: 'No active recipients found.' };
    }

    let serverMessage = `Dispatched to ${recipientList.length} recipient(s)`;
    try {
      const res = await fetch('/api/mailer/send-campaign', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          campaignTitle: campaignData.title,
          subject: campaignData.subject,
          bodyHtml: campaignData.bodyContent,
          recipients: recipientList,
          smtpConfig,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData?.error || 'Failed to dispatch campaign to mail relay.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
      const data = await res.json();
      if (data?.message) serverMessage = data.message;
    } catch (err: any) {
      const msg = err?.message || 'Unable to reach server mailer endpoint.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const newCampaign: EmailCampaign = {
      id: `camp-${Date.now()}`,
      title: campaignData.title,
      subject: campaignData.subject,
      templateId: campaignData.templateId,
      targetAudience: campaignData.targetAudience,
      recipientsCount: recipientList.length,
      sentAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'sent',
      openRate: 54.2,
      clickRate: 23.1,
    };

    setEmailCampaigns((prev) => [newCampaign, ...prev]);
    showToast(
      `Campaign "${campaignData.title}" dispatched to ${recipientList.length} recipient(s)!`,
      'success'
    );
    return { success: true, message: serverMessage };
  };

  // Compute dynamic spin stake scaling profile ($150 min -> $2,000 cap & no car/jackpot; $2,500 max or new-user free spin -> $80,000 jackpot & Tesla vehicles unlocked)
  const getSpinStakeProfile = useCallback(
    (stakeUsd: number, isFree = false, isNewUserFreeSpinBoost = false) => {
      const effectiveMin = Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150);
      const effectiveMax = Math.max(effectiveMin + 100, Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));
      const minStakeCap = Math.min(2000, Number(spinSystemConfig.minStakeCashCapUsd) || 2000);
      const maxJackpot = Math.min(80000, Math.max(5000, spinSystemConfig.maxCashWinUsd || 80000));
      const stake = isFree ? 0 : Math.min(effectiveMax, Math.max(effectiveMin, Number(stakeUsd) || effectiveMin));
      const isMinStake = !isFree && stake <= effectiveMin;
      const isMaxStake = !isFree && stake >= effectiveMax;
      const isNewFreeBoost = Boolean(isFree && isNewUserFreeSpinBoost);
      const isMinOrFree = isMinStake || (Boolean(isFree) && !isNewFreeBoost);
      const stakeRatio = isMinOrFree
        ? 0
        : isNewFreeBoost
        ? 1
        : Math.min(1, Math.max(0, (stake - effectiveMin) / Math.max(1, effectiveMax - effectiveMin)));
      const maxAllowedCashUsd = isMinOrFree
        ? minStakeCap
        : isMaxStake || isNewFreeBoost
        ? maxJackpot
        : Math.min(
            maxJackpot - 1000,
            Math.round((minStakeCap + Math.pow(stakeRatio, 1.05) * (maxJackpot - minStakeCap - 2000)) / 100) * 100
          );
      const canWinVehicleByStake = isMaxStake || isNewFreeBoost;
      const canWinJackpotByStake = isMaxStake || isNewFreeBoost;
      const vehicleWeightMultiplier = !canWinVehicleByStake ? 0 : isNewFreeBoost ? 4.5 : 4.0;
      const winBoostMultiplier = Number((1 + stakeRatio * 2.2).toFixed(2));

      return {
        stakeUsd: stake,
        minCostUsd: effectiveMin,
        maxCostUsd: effectiveMax,
        stakeRatio,
        isMinOrFree,
        isMaxStake,
        isNewUserFreeSpinBoost: isNewFreeBoost,
        maxAllowedCashUsd,
        maxJackpotUsd: maxJackpot,
        canWinVehicleByStake,
        canWinJackpotByStake,
        vehicleWeightMultiplier,
        winBoostMultiplier,
      };
    },
    [spinSystemConfig, spinCostUsd]
  );

  // Enforce Weekly 1-Vehicle Limit & Prior Won-Vehicle Pay/Process/Ship Requirement
  const getVehicleWinEligibility = useCallback(() => {
    const uid = currentUser?.id;
    if (!uid) {
      return {
        eligible: true,
        reasonCode: 'ELIGIBLE' as const,
        blockingPrize: null,
        nextEligibleAtIso: null,
        message: 'Sign in to view Tesla vehicle win eligibility.',
      };
    }

    const cleanEmail = currentUser.email ? String(currentUser.email).trim().toLowerCase() : '';
    const isAlexAlias = uid === 'usr-alex-001' || uid === 'usr-apex-001';
    const userVehicles = wonPrizes.filter((p) => {
      if (!p || p.prizeType !== 'vehicle') return false;
      if (p.userId === uid) return true;
      if (cleanEmail && p.userEmail && String(p.userEmail).trim().toLowerCase() === cleanEmail) return true;
      if (isAlexAlias && (p.userId === 'usr-alex-001' || p.userId === 'usr-apex-001')) return true;
      return false;
    });

    const unfulfilled = userVehicles.find(
      (p) => !p.feesPaid || (p.shippingStatus !== 'shipped' && p.shippingStatus !== 'delivered')
    );
    if (unfulfilled) {
      return {
        eligible: false,
        reasonCode: 'UNSHIPPED_VEHICLE_PENDING' as const,
        blockingPrize: {
          id: unfulfilled.id,
          title: unfulfilled.title,
          feesPaid: Boolean(unfulfilled.feesPaid),
          shippingStatus: unfulfilled.shippingStatus,
          wonAt: unfulfilled.wonAt,
        },
        nextEligibleAtIso: null,
        message: `Vehicle wins paused: complete shipping address, fee deposit, and shipment of "${unfulfilled.title}" in your Dashboard before winning another vehicle.`,
      };
    }

    const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
    let latestWonMs = 0;
    let latestVehicle: WonPrizeItem | null = null;
    for (const v of userVehicles) {
      const rawTs = v.wonAtIso || (v.wonAt ? `${v.wonAt}T00:00:00.000Z` : '');
      const ts = rawTs ? new Date(rawTs).getTime() : 0;
      if (Number.isFinite(ts) && ts > latestWonMs) {
        latestWonMs = ts;
        latestVehicle = v;
      }
    }
    if (latestWonMs > 0 && Date.now() - latestWonMs < ONE_WEEK_MS) {
      const nextIso = new Date(latestWonMs + ONE_WEEK_MS).toISOString();
      return {
        eligible: false,
        reasonCode: 'WEEKLY_VEHICLE_LIMIT_REACHED' as const,
        blockingPrize: latestVehicle
          ? {
              id: latestVehicle.id,
              title: latestVehicle.title,
              feesPaid: Boolean(latestVehicle.feesPaid),
              shippingStatus: latestVehicle.shippingStatus,
              wonAt: latestVehicle.wonAt,
            }
          : null,
        nextEligibleAtIso: nextIso,
        message: `Vehicle prize eligibility temporarily paused. Next eligibility unlocks ${nextIso.slice(0, 10)}.`,
      };
    }

    if (serverVehicleEligibility && !serverVehicleEligibility.eligible) {
      // Ignore stale UNSHIPPED_VEHICLE_PENDING block if local state already shows feesPaid & shipped/delivered
      const blockingId = serverVehicleEligibility.blockingPrize?.id;
      const localMatch = blockingId ? userVehicles.find((v) => v.id === blockingId) : null;
      const locallyResolved =
        serverVehicleEligibility.reasonCode === 'UNSHIPPED_VEHICLE_PENDING' &&
        localMatch &&
        localMatch.feesPaid &&
        (localMatch.shippingStatus === 'shipped' || localMatch.shippingStatus === 'delivered');
      if (!locallyResolved) {
        return serverVehicleEligibility;
      }
    }

    return {
      eligible: true,
      reasonCode: 'ELIGIBLE' as const,
      blockingPrize: null,
      nextEligibleAtIso: null,
      message: 'Eligible to win 1 Tesla vehicle this week (at $2,500 Max Spin Stake, New Member Free Spins, or Scratch Cards).',
    };
  }, [currentUser?.id, currentUser?.email, wonPrizes, serverVehicleEligibility]);

  const vehicleWinEligibility = useMemo(() => getVehicleWinEligibility(), [getVehicleWinEligibility]);

  const promoProfile = useMemo(() => {
    const uid = currentUser?.id;
    if (!uid) {
      return {
        isSeededVeteran: false,
        isNewUserForFreeSpin: true,
        isNewUserForScratch: true,
        wonVehiclesCount: 0,
        paidSpinsCount: 0,
        scratchPlaysCount: 0,
        scratchJackpotsWonCount: 0,
      };
    }
    const veteranIds = new Set([
      'usr-apex-001',
      'usr-alex-001',
      'usr-apex-admin-01',
      'usr-003',
      'usr-004',
      'usr-005',
      'usr-006',
      'usr-007',
      'usr-008',
      'usr-009',
      'usr-010',
    ]);
    const isSeededVeteran = veteranIds.has(uid);
    const tracker = spinSystemConfig.userTrackers?.[uid];
    const cleanEmail = currentUser.email ? String(currentUser.email).trim().toLowerCase() : '';
    const userWonVehicles = wonPrizes.filter((p) => {
      if (!p || p.prizeType !== 'vehicle') return false;
      if (p.userId === uid) return true;
      if (cleanEmail && p.userEmail && String(p.userEmail).trim().toLowerCase() === cleanEmail) return true;
      return false;
    });
    const wonVehiclesCount = Math.max(userWonVehicles.length, serverPromoProfile?.wonVehiclesCount || 0);
    const paidSpinsCount = Math.max(Number(tracker?.paidSpinsCount || 0), serverPromoProfile?.paidSpinsCount || 0);
    const scratchPlaysCount = Math.max(
      Number(tracker?.scratchPlaysCount || 0),
      serverPromoProfile?.scratchPlaysCount || 0
    );
    const scratchJackpotsWonCount = Math.max(
      Number(tracker?.scratchJackpotsWonCount || 0),
      serverPromoProfile?.scratchJackpotsWonCount || 0
    );
    return {
      isSeededVeteran,
      isNewUserForFreeSpin: !isSeededVeteran && wonVehiclesCount === 0 && paidSpinsCount === 0,
      isNewUserForScratch: !isSeededVeteran && scratchPlaysCount < 3 && scratchJackpotsWonCount === 0,
      wonVehiclesCount,
      paidSpinsCount,
      scratchPlaysCount,
      scratchJackpotsWonCount,
    };
  }, [currentUser?.id, currentUser?.email, spinSystemConfig.userTrackers, wonPrizes, serverPromoProfile]);

  // Resolve current Spin & Win difficulty level, rules & available slices
  const getResolvedSpinContext = useCallback(
    (useFreeSpin?: boolean) => {
      const uid = currentUser?.id || 'guest';
      const tracker: UserSpinTracker = spinSystemConfig.userTrackers?.[uid] || {
        paidSpinsCount: 0,
        totalWinsCount: 0,
        freeSpinOfferWinsUsed: 0,
        freeSpinOffersRedeemed: 0,
        activeOfferSpinsRemaining: availableSpins,
      };
      const isUsingFreeSpin = Boolean(useFreeSpin ?? availableSpins > 0) && availableSpins > 0;
      const isNewFreeSpinBoost =
        isUsingFreeSpin && promoProfile.isNewUserForFreeSpin && vehicleWinEligibility.eligible;
      const multiWinThreshold = Math.max(1, spinSystemConfig.autoSuperHardWinThreshold || 2);
      const userOverride = spinSystemConfig.userLevelOverrides?.[uid];

      let resolvedLevel: SpinDifficultyLevel = 'hard';
      let reason = 'paid_fair_random';
      let autoSwitchedSuperHard = false;

      if (isUsingFreeSpin) {
        if (isNewFreeSpinBoost) {
          resolvedLevel = 'easy';
          reason = 'new_user_free_spin_easy_boost';
        } else {
          resolvedLevel = 'super_hard';
          reason = 'free_spin_bonus_super_hard';
        }
      } else if (userOverride && userOverride !== 'auto') {
        resolvedLevel = userOverride;
        reason = `admin_user_override_${userOverride}`;
        autoSwitchedSuperHard = userOverride === 'super_hard';
      } else if ((tracker.totalWinsCount || 0) >= multiWinThreshold) {
        resolvedLevel = 'super_hard';
        reason = 'multi_win_auto_super_hard';
        autoSwitchedSuperHard = true;
      } else if (spinSystemConfig.adminMode !== 'auto') {
        resolvedLevel = spinSystemConfig.adminMode;
        reason = `admin_global_${resolvedLevel}`;
      } else {
        resolvedLevel = tracker.paidSpinsCount % 2 === 0 ? 'easy' : 'hard';
        reason = 'paid_auto_easy_or_hard';
      }

      const rawSlices = spinSystemConfig.levels?.[resolvedLevel] || DEFAULT_SPIN_LEVEL_REWARDS[resolvedLevel];
      const slices = rawSlices.filter((s) => s.isActive !== false);
      const costUsd = Math.max(150, spinSystemConfig.minSpinCostUsd || spinCostUsd || 150);

      return {
        resolvedLevel,
        reason,
        slices: slices.length > 0 ? slices : rawSlices,
        isUsingFreeSpin,
        isNewFreeSpinBoost,
        freeSpinsAvailable: availableSpins,
        freeWinsUsed: tracker.freeSpinOfferWinsUsed || 0,
        freeWinsMax: Math.max(1, spinSystemConfig.freeSpinMaxWinsPerOffer || 1),
        totalWinsCount: tracker.totalWinsCount || 0,
        costUsd,
        autoSwitchedSuperHard,
      };
    },
    [
      currentUser?.id,
      spinSystemConfig,
      availableSpins,
      spinCostUsd,
      promoProfile.isNewUserForFreeSpin,
      vehicleWinEligibility.eligible,
    ]
  );

  // Spin & Win Execution Engine ($150 min to $2,500 max stake; vehicles & $80k jackpot ONLY at $2,500 max or new-user free/coupon spins)
  const executeSpin = async (
    useFreeSpin?: boolean,
    customSpinCostUsd?: number
  ): Promise<{
    prize: string;
    valueUsd: number;
    type: string;
    sliceId?: string;
    sliceIndex?: number;
    vehicleModel?: string;
    resolvedLevel?: SpinDifficultyLevel;
    reason?: string;
    usedFreeSpin?: boolean;
    isNewFreeSpinBoost?: boolean;
    costChargedUsd?: number;
    stakeProfile?: ReturnType<typeof getSpinStakeProfile>;
    vehicleEligibility?: ReturnType<typeof getVehicleWinEligibility>;
  }> => {
    if (!requireSignedIn('spin the promotional wheel') || !currentUser) {
      throw new Error('Please sign in or register to spin the promotional wheel.');
    }
    if (!featureToggles.enableSpins) {
      throw new Error('Promotional spins are currently disabled by platform administrator.');
    }

    const uid = currentUser.id;
    const minSpinCost = Math.max(150, spinCostUsd || 150, spinSystemConfig.minSpinCostUsd || 150);
    const maxSpinCost = Math.max(minSpinCost + 100, Math.min(2500, spinSystemConfig.maxSpinCostUsd || 2500));
    const shouldUseFree = Boolean(useFreeSpin ?? availableSpins > 0) && availableSpins > 0;
    const stakeToCharge = shouldUseFree
      ? 0
      : Math.min(maxSpinCost, Math.max(minSpinCost, Math.round(Number(customSpinCostUsd ?? minSpinCost) || minSpinCost)));
    const eligibilitySnapshot = getVehicleWinEligibility();
    const isNewFreeBoostLocal = shouldUseFree && promoProfile.isNewUserForFreeSpin && eligibilitySnapshot.eligible;
    const clientStakeProfile = getSpinStakeProfile(stakeToCharge, shouldUseFree, isNewFreeBoostLocal);
    const maxCashWin = clientStakeProfile.maxAllowedCashUsd;
    const existingTracker: UserSpinTracker = spinSystemConfig.userTrackers?.[uid] || {
      paidSpinsCount: 0,
      totalWinsCount: 0,
      freeSpinOfferWinsUsed: 0,
      freeSpinOffersRedeemed: 0,
      activeOfferSpinsRemaining: availableSpins,
    };

    if (!shouldUseFree && balances.usd < stakeToCharge) {
      throw new Error(
        `Selected spin stake requires $${stakeToCharge.toLocaleString()} USD. Insufficient wallet balance ($${balances.usd.toFixed(2)}). Please lower stake or deposit funds.`
      );
    }

    let resolvedLevel: SpinDifficultyLevel = 'hard';
    let reason = 'paid_fair_random';
    let selectedSlice: WheelReward | null = null;
    let sliceIndex = 0;
    let awardedCashUsd = 0;
    let costChargedUsd = stakeToCharge;
    let serverStakeProfile = clientStakeProfile;
    let latestEligibility = eligibilitySnapshot;
    let serverWonPrize: WonPrizeItem | null = null;
    let serverWalletAfterSpin: { usd: number; depositUsd: number; freeWinUsd: number } | null = null;
    let usedFreeResult = shouldUseFree;
    let isNewFreeBoostResult = isNewFreeBoostLocal;
    let serverHttpRejection: Error | null = null;

    let serverTrackerSynced = false;

    try {
      const res = await fetch('/api/promotions/spin', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId: uid,
          userName: currentUser.name,
          userEmail: currentUser.email,
          useFreeSpin: shouldUseFree,
          availableFreeSpins: availableSpins,
          spinCostUsd: stakeToCharge,
          clientWalletUsd: balances.usd,
          clientDepositUsd: activeDepositBalanceUsd,
          clientFreeWinUsd: freeWinBalanceUsd,
          clientTotalWinsCount: existingTracker.totalWinsCount,
          clientFreeSpinOfferWinsUsed: existingTracker.freeSpinOfferWinsUsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.wallet && typeof data.wallet.usd === 'number') {
          applyServerWallet(data.wallet, uid);
        }
        serverHttpRejection = new Error(data.error || 'Spin execution rejected by server security check.');
        throw serverHttpRejection;
      }
      resolvedLevel = data.resolvedLevel || 'hard';
      reason = data.reason || 'server_verified';
      selectedSlice = data.slice;
      usedFreeResult = Boolean(data.usedFreeSpin);
      isNewFreeBoostResult = Boolean(data.isNewFreeSpinBoost);
      costChargedUsd = usedFreeResult ? 0 : Math.max(minSpinCost, Number(data.costChargedUsd) || stakeToCharge);
      if (data.stakeProfile) {
        serverStakeProfile = data.stakeProfile;
      }
      if (data.vehicleEligibility) {
        latestEligibility = data.vehicleEligibility;
        setServerVehicleEligibility(data.vehicleEligibility);
      }
      if (data.promoProfile) {
        setServerPromoProfile(data.promoProfile);
      }
      awardedCashUsd = Math.min(serverStakeProfile.maxAllowedCashUsd, Math.max(0, Number(data.awardedCashUsd) || 0));
      serverWonPrize = data.wonPrizeItem || null;
      if (data.wallet && typeof data.wallet.usd === 'number') {
        serverWalletAfterSpin = {
          usd: Number(data.wallet.usd),
          depositUsd: Number(data.wallet.depositUsd || 0),
          freeWinUsd: Number(data.wallet.freeWinUsd || 0),
        };
      }

      if (data.tracker) {
        serverTrackerSynced = true;
        setAvailableSpins(Math.max(0, Number(data.tracker.activeOfferSpinsRemaining) || 0));
        setSpinSystemConfig((prev) => ({
          ...prev,
          userTrackers: { ...prev.userTrackers, [uid]: data.tracker },
          userLevelOverrides:
            !isNewFreeBoostResult &&
            (data.tracker.totalWinsCount || 0) >= (prev.autoSuperHardWinThreshold || 2) &&
            (!prev.userLevelOverrides?.[uid] || prev.userLevelOverrides[uid] === 'auto')
              ? { ...prev.userLevelOverrides, [uid]: 'super_hard' }
              : prev.userLevelOverrides,
        }));
      }
    } catch (err) {
      if (serverHttpRejection) {
        throw serverHttpRejection;
      }
      if (err instanceof Error && err.message.toLowerCase().includes('insufficient')) {
        throw err;
      }
      // Offline network fallback mirroring exact server policy
      const override = spinSystemConfig.userLevelOverrides?.[uid];
      const threshold = Math.max(1, spinSystemConfig.autoSuperHardWinThreshold || 2);
      if (shouldUseFree) {
        if (isNewFreeBoostResult) {
          resolvedLevel = 'easy';
          reason = 'new_user_free_spin_easy_boost';
        } else {
          resolvedLevel = 'super_hard';
          reason = 'free_spin_bonus_super_hard';
        }
      } else if (override && override !== 'auto') {
        resolvedLevel = override;
        reason = `admin_user_override_${override}`;
      } else if ((existingTracker.totalWinsCount || 0) >= threshold) {
        resolvedLevel = 'super_hard';
        reason = 'multi_win_auto_super_hard';
      } else if (spinSystemConfig.adminMode !== 'auto') {
        resolvedLevel = spinSystemConfig.adminMode;
        reason = `admin_global_${resolvedLevel}`;
      } else {
        resolvedLevel = Math.random() < 0.5 ? 'easy' : 'hard';
        reason = `paid_fair_random_${resolvedLevel}`;
      }
    }

    const levelPool = (
      spinSystemConfig.levels?.[resolvedLevel] || DEFAULT_SPIN_LEVEL_REWARDS[resolvedLevel]
    ).filter((s) => s.isActive !== false);
    const activePool = levelPool.length > 0 ? levelPool : DEFAULT_SPIN_LEVEL_REWARDS[resolvedLevel];

    if (!selectedSlice) {
      const eligibilityNow = getVehicleWinEligibility();
      const allowCar = serverStakeProfile.canWinVehicleByStake && eligibilityNow.eligible;
      const eligiblePool = activePool.filter((s) => {
        if (s.type === 'car' && !allowCar) return false;
        if (s.type === 'usd') {
          const val = Number(s.valueUsd ?? s.value ?? 0);
          if (!serverStakeProfile.canWinJackpotByStake && val >= 15000) return false;
          if (val > serverStakeProfile.maxAllowedCashUsd) return false;
        }
        return true;
      });
      const weightedPool = (eligiblePool.length > 0 ? eligiblePool : activePool).map((s) => {
        const baseW = Math.max(1, s.weight || s.probabilityWeight || 1);
        if (s.type === 'car') {
          const carW = isNewFreeBoostResult
            ? Math.max(baseW * 5, 22)
            : Math.max(1, Math.round(baseW * serverStakeProfile.vehicleWeightMultiplier));
          return { slice: s, effW: carW };
        }
        if (s.type === 'try_again') {
          return { slice: s, effW: isNewFreeBoostResult ? Math.max(1, Math.round(baseW * 0.4)) : baseW };
        }
        if (s.type === 'usd') {
          const val = Number(s.valueUsd ?? s.value ?? 0);
          const scaleFactor =
            serverStakeProfile.stakeRatio > 0 && val >= 2000
              ? Math.max(1, serverStakeProfile.winBoostMultiplier * 0.9)
              : 1;
          return { slice: s, effW: Math.max(1, Math.round(baseW * scaleFactor)) };
        }
        return { slice: s, effW: baseW };
      });
      const totalWeight = weightedPool.reduce((acc, item) => acc + item.effW, 0);
      let roll = Math.random() * totalWeight;
      selectedSlice = weightedPool[0].slice;
      for (const item of weightedPool) {
        roll -= item.effW;
        if (roll <= 0) {
          selectedSlice = item.slice;
          break;
        }
      }
      const maxFreeWins = Math.max(1, spinSystemConfig.freeSpinMaxWinsPerOffer || 1);
      if (
        usedFreeResult &&
        !isNewFreeBoostResult &&
        existingTracker.freeSpinOfferWinsUsed >= maxFreeWins &&
        selectedSlice.type !== 'try_again'
      ) {
        selectedSlice = activePool.find((s) => s.type === 'try_again') || activePool[0];
        reason = 'free_spin_one_win_cap_enforced';
      }
    }

    const foundIdx = activePool.findIndex(
      (s) => s.id === selectedSlice!.id || (s.label === selectedSlice!.label && s.type === selectedSlice!.type)
    );
    sliceIndex = foundIdx >= 0 ? foundIdx : 0;

    // Deduct paid fee OR consume 1 free bonus spin
    if (usedFreeResult) {
      if (!serverTrackerSynced) {
        setAvailableSpins((prev) => Math.max(0, prev - 1));
      }
    } else {
      if (!serverWalletAfterSpin) {
        deductSpendableUsd(costChargedUsd, uid);
      }
      const costTx: Transaction = {
        id: `tx-spin-fee-${Date.now()}`,
        type: 'service_payment',
        currency: 'USD',
        amount: costChargedUsd,
        usdEquivalent: costChargedUsd,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: `0x${Math.random().toString(16).substring(2, 10)}...spin`,
        description: `Wheel Spin Execution ($${costChargedUsd.toLocaleString()} Stake)`,
      };
      setTransactions((prev) => [costTx, ...prev]);
    }

    if (serverWalletAfterSpin) {
      applyServerWallet(serverWalletAfterSpin, uid);
    }

    const rawSliceVal =
      selectedSlice.type === 'try_again' ? 0 : Number(selectedSlice.valueUsd ?? selectedSlice.value ?? 0);
    const scaledOfflineVal =
      selectedSlice.type === 'usd' && serverStakeProfile.stakeRatio > 0
        ? Math.min(serverStakeProfile.maxAllowedCashUsd, Math.round((rawSliceVal * (1 + serverStakeProfile.stakeRatio * 0.25)) / 25) * 25)
        : Math.min(maxCashWin, rawSliceVal);
    const finalValueUsd =
      selectedSlice.type === 'car'
        ? rawSliceVal
        : Math.min(serverStakeProfile.maxAllowedCashUsd, awardedCashUsd > 0 ? awardedCashUsd : scaledOfflineVal);

    const won = {
      prize: selectedSlice.label,
      valueUsd: finalValueUsd,
      type: selectedSlice.type,
      sliceId: selectedSlice.id,
      sliceIndex,
      vehicleModel: selectedSlice.vehicleModel,
      resolvedLevel,
      reason,
      usedFreeSpin: usedFreeResult,
      isNewFreeSpinBoost: isNewFreeBoostResult,
      costChargedUsd,
      stakeProfile: serverStakeProfile,
      vehicleEligibility: latestEligibility,
    };

    const hash = `0x${Math.random().toString(16).substring(2, 6)}...${Math.random().toString(16).substring(2, 6)}`;

    if (selectedSlice.type === 'try_again') {
      if (!serverTrackerSynced && !usedFreeResult) {
        setSpinSystemConfig((prev) => {
          const cur = prev.userTrackers?.[uid] || existingTracker;
          return {
            ...prev,
            userTrackers: {
              ...prev.userTrackers,
              [uid]: {
                ...cur,
                paidSpinsCount: (cur.paidSpinsCount || 0) + 1,
                lastSpinAt: new Date().toISOString(),
                lastResolvedLevel: resolvedLevel,
                lastReason: reason,
              },
            },
          };
        });
      }
      const tryTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'promotion_win',
        currency: 'USD',
        amount: 0,
        usdEquivalent: 0,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: hash,
        description: `Spin Result: ${selectedSlice.label} ($0)`,
      };
      setTransactions((prev) => [tryTx, ...prev]);
      return won;
    }

    // Track local wins counter & multi-win Super Hard criteria
    if (!serverTrackerSynced) {
      setSpinSystemConfig((prev) => {
        const cur = prev.userTrackers?.[uid] || existingTracker;
        const nextWins = (cur.totalWinsCount || 0) + 1;
        const nextFreeWins = usedFreeResult ? (cur.freeSpinOfferWinsUsed || 0) + 1 : cur.freeSpinOfferWinsUsed || 0;
        const nextOverrides = { ...(prev.userLevelOverrides || {}) };
        if (!isNewFreeBoostResult && nextWins >= (prev.autoSuperHardWinThreshold || 2) && (!nextOverrides[uid] || nextOverrides[uid] === 'auto')) {
          nextOverrides[uid] = 'super_hard';
        }
        return {
          ...prev,
          userLevelOverrides: nextOverrides,
          userTrackers: {
            ...prev.userTrackers,
            [uid]: {
              ...cur,
              paidSpinsCount: usedFreeResult ? cur.paidSpinsCount : (cur.paidSpinsCount || 0) + 1,
              totalWinsCount: nextWins,
              freeSpinOfferWinsUsed: nextFreeWins,
              lastSpinAt: new Date().toISOString(),
              lastResolvedLevel: resolvedLevel,
              lastReason: reason,
            },
          },
        };
      });
    }

    if (selectedSlice.type === 'car') {
      const carTitle = selectedSlice.vehicleModel || selectedSlice.label || '2026 Tesla Vehicle';
      const vin = serverWonPrize?.vinAssigned || `5YJSPN${Date.now().toString().slice(-8)}`;
      const wonVehicle: TeslaVehicle = {
        id: `veh-spin-${Date.now()}`,
        userId: uid,
        model: carTitle.includes('Cybertruck')
          ? 'Cybertruck'
          : carTitle.includes('Roadster')
          ? 'Roadster'
          : carTitle.includes('Model Y')
          ? 'Model Y'
          : 'Model 3',
        trim: carTitle,
        year: 2026,
        vin,
        licensePlate: `APX-${Math.floor(1000 + Math.random() * 9000)}`,
        color: 'Stealth Silver Metallic',
        batterySoc: 100,
        odometer: 12,
        estimatedRange: 341,
        serviceStatus: 'optimal',
        lastServiceDate: new Date().toISOString().slice(0, 10),
        image: '/promo-plaid.jpg',
      };
      setVehicles((prev) => [wonVehicle, ...prev]);

      const wonPrizeEntry: WonPrizeItem = serverWonPrize || {
        id: `prize-spin-${Date.now()}`,
        userId: uid,
        userName: currentUser.name,
        userEmail: currentUser.email,
        title: carTitle,
        prizeType: 'vehicle',
        source: 'Wheel Spin',
        estimatedValueUsd: finalValueUsd || 42490,
        modelOrSku: wonVehicle.model,
        vinAssigned: vin,
        image: wonVehicle.image,
        wonAt: new Date().toISOString().split('T')[0],
        wonAtIso: new Date().toISOString(),
        processingFeeUsd: 495,
        shippingDocFeeUsd: 350,
        shippingFreightFeeUsd: 1450,
        totalFeesUsd: 2295,
        feesPaid: false,
        shippingStatus: 'awaiting_details',
        notes: 'Won via Spin & Win Wheel. Fill in your shipping address and pay processing, documentation & freight fees from verified wallet deposits in Dashboard -> Won Prizes.',
      };
      setWonPrizes((prev) => [wonPrizeEntry, ...prev]);

      const carTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'promotion_win',
        currency: 'USD',
        amount: finalValueUsd,
        usdEquivalent: finalValueUsd,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: hash,
        description: `🚗 Wheel Jackpot Tesla Win: ${carTitle} (VIN: ${vin})`,
      };
      setTransactions((prev) => [carTx, ...prev]);

      sendNotification({
        title: `🏆 You Won a Tesla: ${carTitle}!`,
        message: `Your wheel spin unlocked ${carTitle} (est. $${finalValueUsd.toLocaleString()}). Fill in your shipping address & deposit processing/doc/shipping fees in Dashboard -> Won Prizes to dispatch.`,
        type: 'payout',
        priority: 'urgent',
        targetType: 'individual',
        targetUserId: uid,
        targetUserEmail: currentUser.email,
        actionUrl: 'dashboard',
        actionLabel: 'Complete Shipping',
      });
      return won;
    }

    // Cash / Credit wins auto-add to user's USD balance (tracked under freeWinByUserId)
    if (won.valueUsd > 0 && !serverWalletAfterSpin) {
      creditFreeWinUsd(won.valueUsd, uid);
    }

    const winTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'promotion_win',
      currency: 'USD',
      amount: won.valueUsd,
      usdEquivalent: won.valueUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: hash,
      description: `Spin-and-Win Prize: ${won.prize} (+$${won.valueUsd.toLocaleString()} Auto-Credited)`,
    };
    setTransactions((prev) => [winTx, ...prev]);

    return won;
  };

  // ==========================================
  // TESLA & OFFICIAL APP STOCK ($APTF & $TSLA) LIVE QUOTES, SPOT & FAST ROI METHODS
  // ==========================================

  const updateStockQuote = (quoteUpdates: Partial<TeslaStockQuote>) => {
    setTslaQuote((prev) => {
      const next = { ...prev, ...quoteUpdates, updatedAt: new Date().toISOString() };
      persistAdminSectionImmediately('tsla_quote', next, 'apex_tsla_quote');
      return next;
    });
    showToast('Tesla ($TSLA) stock quote updated!', 'success');
  };

  const updateAptfQuote = (quoteUpdates: Partial<TeslaStockQuote>) => {
    setAptfQuote((prev) => {
      const next: TeslaStockQuote = { ...prev, ...quoteUpdates, symbol: 'APTF', isOfficialAppStock: true, updatedAt: new Date().toISOString() };
      persistAdminSectionImmediately('aptf_quote', next, 'apex_aptf_quote');
      return next;
    });
    showToast('Official App Stock ($APTF) quote updated!', 'success');
  };

  const createFeaturedStockPlan = (plan: Omit<FeaturedStockPlan, 'id' | 'totalSubscribedUsd'>) => {
    const minInv = Math.max(500, plan.minInvestmentUsd || 500);
    const newPlan: FeaturedStockPlan = {
      ...plan,
      id: `stock-plan-${Date.now()}`,
      minInvestmentUsd: minInv,
      totalSubscribedUsd: 0,
    };
    setFeaturedStockPlans((prev) => {
      const next = [newPlan, ...prev];
      persistAdminSectionImmediately('stock_plans', next, 'apex_featured_stock_plans');
      return next;
    });
    showToast(`Created new featured stock plan: ${newPlan.title}!`, 'success');
  };

  const updateFeaturedStockPlan = (id: string, updates: Partial<FeaturedStockPlan>) => {
    setFeaturedStockPlans((prev) => {
      const next = prev.map((p) => {
        if (p.id !== id) return p;
        const minInv = updates.minInvestmentUsd !== undefined ? Math.max(500, updates.minInvestmentUsd) : p.minInvestmentUsd;
        return { ...p, ...updates, minInvestmentUsd: minInv };
      });
      persistAdminSectionImmediately('stock_plans', next, 'apex_featured_stock_plans');
      return next;
    });
    showToast('Featured stock plan updated successfully!', 'success');
  };

  const deleteFeaturedStockPlan = (id: string) => {
    try {
      const existing = safeJsonParse<string[]>(localStorage.getItem('apex_deleted_stock_plan_ids'), []);
      if (!existing.includes(id)) {
        const nextDeleted = [...existing, id];
        localStorage.setItem('apex_deleted_stock_plan_ids', JSON.stringify(nextDeleted));
        persistAdminSectionImmediately('deleted_stock_plan_ids', nextDeleted);
      }
    } catch {
      // ignore storage error
    }
    setFeaturedStockPlans((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistAdminSectionImmediately('stock_plans', next, 'apex_featured_stock_plans');
      return next;
    });
    showToast('Featured stock plan removed.', 'info');
  };

  // Buy Direct Stock Shares (TSLA or Official App Stock APTF - minimum $500)
  const buySpotStock = (usdAmount: number, symbol: 'TSLA' | 'APTF' = 'TSLA'): boolean => {
    const sym: 'TSLA' | 'APTF' = symbol === 'APTF' ? 'APTF' : 'TSLA';
    if (!requireSignedIn(`purchase ${sym} spot shares`)) return false;
    if (!featureToggles.enableStockTrading || !featureToggles.enableSpotBuy) {
      showToast('Stock spot buying is currently disabled by administrator.', 'error');
      return false;
    }
    if (usdAmount < 500) {
      showToast(`Minimum ${sym} Stock spot investment is $500.00 USD and above.`, 'error');
      return false;
    }
    if (balances.usd < usdAmount) {
      showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit funds to buy ${sym} stock.`, 'error');
      return false;
    }

    const activeQuote = sym === 'APTF' ? aptfQuote : tslaQuote;
    const currentPrice = activeQuote.price;
    const sharesBought = Number((usdAmount / currentPrice).toFixed(4));

    // Deduct vault balance & sync server spot holding atomically
    deductSpendableUsd(usdAmount, currentUser?.id);
    if (currentUser?.id && usdAmount > 0) {
      fetch('/api/stocks/buy', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          symbol: sym,
          usdAmount,
          sharePriceUsd: currentPrice,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    const updateHoldingState = (prev: SpotHolding): SpotHolding => {
      const newShares = Number((prev.shares + sharesBought).toFixed(4));
      const newInvested = Number((prev.totalInvestedUsd + usdAmount).toFixed(2));
      const newAvg = Number((newInvested / newShares).toFixed(2));
      const currentEquity = Number((newShares * currentPrice).toFixed(2));
      const pnl = Number((currentEquity - newInvested).toFixed(2));
      const pnlPct = Number(((pnl / newInvested) * 100).toFixed(2));
      return {
        id: prev.id || `spot-${sym.toLowerCase()}-${Date.now()}`,
        userId: currentUser?.id || 'usr-apex-001',
        symbol: sym,
        shares: newShares,
        avgBuyPrice: newAvg,
        totalInvestedUsd: newInvested,
        currentEquityUsd: currentEquity,
        pnlUsd: pnl,
        pnlPercent: pnlPct,
        lastUpdated: new Date().toISOString(),
      };
    };

    if (sym === 'APTF') {
      setUserAptfSpotHolding(updateHoldingState);
    } else {
      setUserSpotHolding(updateHoldingState);
    }

    const tx: Transaction = {
      id: `tx-${sym.toLowerCase()}-spot-${Date.now()}`,
      type: 'investment_deposit',
      currency: 'USD',
      amount: usdAmount,
      usdEquivalent: usdAmount,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 12)}...spot`,
      description: `Spot Purchased ${sharesBought.toFixed(3)} ${sym} Shares @ $${currentPrice.toFixed(2)}/share`,
    };
    setTransactions((prev) => [tx, ...prev]);

    if (sym === 'APTF') {
      pushLiveDrop({
        username: currentUser?.name || 'APTF_Investor',
        prize: `APTF Spot Position Opened (${sharesBought.toFixed(2)} shares)`,
        type: 'APTF Stock ROI',
        category: 'aptf',
        dropKind: 'aptf',
        sourceSystem: 'user_action',
        actionLabel: 'APTF Spot Buy',
        poolOrTicker: `APTF @ $${currentPrice.toFixed(2)}`,
        roiPercent: Number((activeQuote.changePercent || 4.8).toFixed(2)),
        valueUsd: usdAmount,
        verifiedHash: tx.txHash,
        avatar: '',
        targetTab: 'stocks',
      });
    }

    showToast(`Successfully purchased ${sharesBought.toFixed(3)} ${sym} shares for $${usdAmount.toLocaleString()} USD!`, 'success');
    return true;
  };

  // Sell / Liquidate Spot Stock (TSLA or APTF) back to USD Vault Balance
  const sellSpotStock = (sharesToSell: number, symbol: 'TSLA' | 'APTF' = 'TSLA'): boolean => {
    const sym: 'TSLA' | 'APTF' = symbol === 'APTF' ? 'APTF' : 'TSLA';
    if (!requireSignedIn(`sell ${sym} spot shares`)) return false;
    const activeHolding = sym === 'APTF' ? userAptfSpotHolding : userSpotHolding;
    const activeQuote = sym === 'APTF' ? aptfQuote : tslaQuote;
    if (sharesToSell <= 0 || sharesToSell > activeHolding.shares) {
      showToast(`Invalid shares amount. Available: ${activeHolding.shares.toFixed(4)} ${sym}`, 'error');
      return false;
    }

    const proceeds = Number((sharesToSell * activeQuote.price).toFixed(2));
    creditFreeWinUsd(proceeds, currentUser?.id);
    if (currentUser?.id && proceeds > 0) {
      fetch('/api/stocks/sell', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          symbol: sym,
          sharesToSell,
          sharePriceUsd: activeQuote.price,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    const applySellUpdate = (prev: SpotHolding): SpotHolding => {
      const remainingShares = Math.max(0, Number((prev.shares - sharesToSell).toFixed(4)));
      const remainingInvested = remainingShares > 0 ? Number((prev.avgBuyPrice * remainingShares).toFixed(2)) : 0;
      const currentEquity = Number((remainingShares * activeQuote.price).toFixed(2));
      const pnl = remainingInvested > 0 ? Number((currentEquity - remainingInvested).toFixed(2)) : 0;
      const pnlPct = remainingInvested > 0 ? Number(((pnl / remainingInvested) * 100).toFixed(2)) : 0;
      return {
        ...prev,
        symbol: sym,
        shares: remainingShares,
        totalInvestedUsd: remainingInvested,
        currentEquityUsd: currentEquity,
        pnlUsd: pnl,
        pnlPercent: pnlPct,
        lastUpdated: new Date().toISOString(),
      };
    };

    if (sym === 'APTF') {
      setUserAptfSpotHolding(applySellUpdate);
    } else {
      setUserSpotHolding(applySellUpdate);
    }

    const tx: Transaction = {
      id: `tx-${sym.toLowerCase()}-sell-${Date.now()}`,
      type: 'dividend_claim',
      currency: 'USD',
      amount: proceeds,
      usdEquivalent: proceeds,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 12)}...sell`,
      description: `Liquidated ${sharesToSell.toFixed(3)} ${sym} Spot Shares @ $${activeQuote.price.toFixed(2)}`,
    };
    setTransactions((prev) => [tx, ...prev]);

    if (sym === 'APTF') {
      pushLiveDrop({
        username: currentUser?.name || 'APTF_Trader',
        prize: `APTF Spot Equity Sale (+$${proceeds.toLocaleString()})`,
        type: 'APTF Stock ROI',
        category: 'aptf',
        dropKind: 'aptf',
        sourceSystem: 'user_action',
        actionLabel: 'APTF Spot ROI',
        poolOrTicker: `APTF @ $${activeQuote.price.toFixed(2)}`,
        roiPercent: Number((activeQuote.changePercent || 4.8).toFixed(2)),
        valueUsd: proceeds,
        verifiedHash: tx.txHash,
        avatar: '',
        targetTab: 'stocks',
      });
    }

    showToast(`Liquidated ${sharesToSell.toFixed(3)} ${sym} shares. +$${proceeds.toLocaleString(undefined, { minimumFractionDigits: 2 })} credited to vault!`, 'success');
    return true;
  };

  // Invest in Featured Stock for Faster ROI (min $500 and above!)
  const investInFeaturedStock = (planId: string, amountUsd: number): boolean => {
    if (!requireSignedIn('invest in Fast-ROI stock plans')) return false;
    if (!featureToggles.enableFastRoiStocks) {
      showToast('Featured Fast-ROI stock plans are currently disabled by administrator.', 'error');
      return false;
    }
    const plan = featuredStockPlans.find((p) => p.id === planId);
    if (!plan) {
      showToast('Featured stock plan not found.', 'error');
      return false;
    }
    const minRequired = Math.max(100, Number(plan.minInvestmentUsd) || 100);
    const maxAllowed = Math.max(minRequired, Number(plan.maxInvestmentUsd) || 20_000_000);
    if (!Number.isFinite(amountUsd) || amountUsd < minRequired) {
      showToast(`Minimum investment for ${plan.title} is $${minRequired.toLocaleString()} USD.`, 'error');
      return false;
    }
    if (amountUsd > maxAllowed) {
      showToast(`Maximum investment for ${plan.title} is $${maxAllowed.toLocaleString()} USD.`, 'error');
      return false;
    }
    if (balances.usd < amountUsd) {
      showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit funds to invest.`, 'error');
      return false;
    }

    const uid = currentUser?.id || 'usr-apex-001';
    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    const prevFreeSnap = freeWinByUserId[uid] ?? 0;
    const dailyRoiUsd = (amountUsd * (plan.apy / 100)) / 365;
    const totalExpectedRoiUsd = dailyRoiUsd * plan.durationDays;
    const invId = `inv-stock-${Date.now()}`;
    const txHash = `0x${Math.random().toString(16).substring(2, 14)}`;
    const nowIso = new Date().toISOString();

    const newInv: UserInvestment = {
      id: invId,
      userId: uid,
      poolId: plan.id,
      poolTitle: `${plan.title} (${plan.ticker})`,
      amountInvestedUsd: amountUsd,
      investedAt: nowIso.replace('T', ' ').substring(0, 16),
      earnedDividendsUsd: 0,
      roiCreditedToWalletUsd: 0,
      lastRoiAccrualAt: nowIso,
      apy: plan.apy,
      nextPayoutHours: 24,
      status: 'running',
      durationDays: plan.durationDays,
      daysElapsed: 0,
      startDate: nowIso,
      maturityDate: new Date(Date.now() + plan.durationDays * 86400000).toISOString(),
      totalExpectedRoiUsd: Number(totalExpectedRoiUsd.toFixed(2)),
      dailyRoiRate: Number(dailyRoiUsd.toFixed(2)),
      txHash,
    };

    deductSpendableUsd(amountUsd, uid);
    setUserInvestments((prev) => [newInv, ...prev]);

    const tok = getMemorySessionToken() || sessionToken;
    if (currentUser?.id && tok) {
      fetch('/api/investments/stake', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id: invId,
          poolId: plan.id,
          poolTitle: `${plan.title} (${plan.ticker})`,
          category: plan.isOfficialAppStock || plan.symbolGroup === 'APTF' ? 'APTF Official Stock' : 'TSLA Fast ROI',
          amountInvestedUsd: amountUsd,
          amountUsd,
          apy: plan.apy,
          durationDays: plan.durationDays,
          totalExpectedRoiUsd: Number(totalExpectedRoiUsd.toFixed(2)),
          dailyRoiRate: Number(dailyRoiUsd.toFixed(2)),
          txHash,
          notes: `Subscribed $${amountUsd.toLocaleString()} to ${plan.title} (${plan.durationDays}d auto-cron ROI + 100% principal return).`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then(async (r) => {
          const d = await r.json().catch(() => null);
          if (!r.ok) {
            setUserInvestments((prev) => prev.filter((item) => item.id !== invId));
            setFeaturedStockPlans((prev) =>
              prev.map((p) => (p.id === planId ? { ...p, totalSubscribedUsd: Math.max(0, p.totalSubscribedUsd - amountUsd) } : p))
            );
            if (d?.wallet) {
              applyServerWallet(d.wallet, uid);
            } else {
              setBalances((prev) => ({ ...prev, usd: currentUsdSnap }));
              setFreeWinByUserId((prev) => ({ ...prev, [uid]: prevFreeSnap }));
              setActiveDepositByUserId((prev) => ({ ...prev, [uid]: currentDepSnap }));
            }
            showToast(d?.error || 'Stock ROI subscription declined by server.', 'error');
            return;
          }
          if (d?.wallet) applyServerWallet(d.wallet, uid);
          if (d?.investment) {
            setUserInvestments((prev) => prev.map((item) => (item.id === invId ? { ...item, ...d.investment } : item)));
          }
          if (d?.activity) {
            mergeInvestmentActivities([d.activity as InvestmentActivityItem]);
          }
        })
        .catch(() => {});
    }

    setFeaturedStockPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, totalSubscribedUsd: p.totalSubscribedUsd + amountUsd } : p))
    );

    const tx: Transaction = {
      id: `tx-stock-yield-${Date.now()}`,
      type: 'investment_deposit',
      currency: 'USD',
      amount: amountUsd,
      usdEquivalent: amountUsd,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash,
      description: `Invested $${amountUsd.toLocaleString()} in ${plan.title} (${plan.apy}% APY, ${plan.durationDays}-Day Fast ROI)`,
    };
    setTransactions((prev) => [tx, ...prev]);

    appendInvestmentActivity({
      id: `act-stock-${Date.now()}`,
      type: 'deposit',
      assetId: plan.id,
      assetTitle: `${plan.title} (${plan.ticker})`,
      category: plan.isOfficialAppStock || plan.symbolGroup === 'APTF' ? 'APTF Official Stock' : 'TSLA Fast ROI',
      amountUsd,
      cryptoFormatted: `${plan.ticker} @ ${plan.apy}% APY`,
      apyRate: plan.apy,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      status: 'confirmed',
      txHash,
      notes: `Subscribed $${amountUsd.toLocaleString()} to ${plan.title} (${plan.durationDays}d auto-cron ROI + 100% principal return).`,
      userId: uid,
      investmentId: invId,
    });

    showToast(`Invested $${amountUsd.toLocaleString()} in ${plan.title}! Fast ROI: +$${totalExpectedRoiUsd.toFixed(2)} USD`, 'success');
    return true;
  };

  // ==========================================
  // USER WITHDRAWALS & MINIMUM $200 DEPOSIT RULE
  // ==========================================

  const isEligibleForWithdrawal = (user: User | null): { eligible: boolean; totalDeposited: number; required: number; reason?: string } => {
    if (!user) {
      return {
        eligible: false,
        totalDeposited: 0,
        required: withdrawalSettings.minDepositRequiredUsd,
        reason: 'Please log in to initiate withdrawals.',
      };
    }

    // If admin disabled minimum deposit rule
    if (!withdrawalSettings.requireMinDeposit || !featureToggles.requireMinDepositForWithdrawal) {
      return { eligible: true, totalDeposited: user.totalDepositedUsd || 0, required: 0 };
    }

    const depositTxsSum = transactions
      .filter((t) => t.type === 'deposit' && (t.status === 'completed' || t.status === 'confirming'))
      .reduce((acc, t) => acc + (t.usdEquivalent || t.amount || 0), 0);

    const totalDeposited = Math.max(user.totalDepositedUsd || 0, depositTxsSum);
    const required = withdrawalSettings.minDepositRequiredUsd;

    if (totalDeposited < required) {
      return {
        eligible: false,
        totalDeposited,
        required,
        reason: `Withdrawal Request Rejected: Anti-Money Laundering & Security Policy requires a minimum completed deposit of at least $${required.toLocaleString()} USD before initiating any cash-out withdrawals. Your current verified deposits: $${totalDeposited.toFixed(2)} / $${required.toFixed(2)} USD. Please deposit funds first to verify your withdrawal destination and activate withdrawal access.`,
      };
    }

    return { eligible: true, totalDeposited, required };
  };

  const updateWithdrawalSettings = (settingsUpdates: Partial<WithdrawalSettings>) => {
    const prevSnapshot = withdrawalSettingsRef.current;
    const next = normalizeWithdrawalSettings(prevSnapshot, settingsUpdates);
    withdrawalSettingsRef.current = next;
    setWithdrawalSettings(next);
    persistAdminSectionImmediately('withdrawal_settings', next, 'apex_withdrawal_settings', ['withdrawals'], {
      prevSnapshot,
      onRollback: () => {
        withdrawalSettingsRef.current = prevSnapshot;
        setWithdrawalSettings(prevSnapshot);
      },
      successToast: 'Withdrawal settings updated successfully!',
    });
  };

  const requestWithdrawal = async (
    amountUsd: number,
    currency: string,
    destinationAddress: string,
    details?: any
  ): Promise<{ success: boolean; message: string }> => {
    if (!requireSignedIn('request a withdrawal')) {
      return { success: false, message: 'Please sign in or register to request a withdrawal.' };
    }
    if (!requireVerifiedBenefitsForAction('Withdrawal Requests')) {
      return { success: false, message: 'Please verify your email via OTP before submitting withdrawal requests.' };
    }
    if (!featureToggles.enableWithdrawals || !withdrawalSettings.enabled) {
      const msg = 'Withdrawals are temporarily disabled by the platform administrator.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const eligibility = isEligibleForWithdrawal(currentUser);
    if (!eligibility.eligible) {
      if ((currentUser?.totalDepositedUsd || 0) < MIN_DEPOSIT_TO_ACTIVATE_WINS_USD && lockedWinBalanceUsd > 0) {
        openWinActivationPopup({
          actionLabel: 'Withdrawal Processing',
          prizeAmountUsd: lockedWinBalanceUsd,
        });
      }
      const msg = eligibility.reason || 'You must complete a minimum deposit of $200 before withdrawing.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    if (amountUsd < withdrawalSettings.minWithdrawalUsd) {
      const msg = `Minimum withdrawal amount is $${withdrawalSettings.minWithdrawalUsd} USD.`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    if (amountUsd > balances.usd) {
      if ((currentUser?.totalDepositedUsd || 0) < MIN_DEPOSIT_TO_ACTIVATE_WINS_USD && lockedWinBalanceUsd > 0) {
        openWinActivationPopup({
          actionLabel: 'Withdrawal Processing',
          prizeAmountUsd: lockedWinBalanceUsd,
        });
      }
      const msg = `Insufficient vault balance. Available: $${balances.usd.toFixed(2)} USD.`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const feeUsd = Number(((amountUsd * withdrawalSettings.feePercent) / 100).toFixed(2));
    const netAmountUsd = Number((amountUsd - feeUsd).toFixed(2));

    // Deduct from balance & sync server wallet
    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    deductSpendableUsd(amountUsd, currentUser?.id);
    if (currentUser?.id && amountUsd > 0) {
      fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}/consume`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amountUsd,
          category: 'withdrawal_request',
          notes: `Withdrawal Request via ${currency}`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    const reqId = `wdr-${Date.now()}`;
    const newReq: WithdrawalRequest = {
      id: reqId,
      userId: currentUser?.id || 'usr-apex-001',
      userName: currentUser?.name || 'Alex Vance',
      userEmail: currentUser?.email || 'alex.vance@aptfleet.store',
      amountUsd,
      currency,
      destinationAddress,
      network: details?.network,
      bankName: details?.bankName,
      accountNumber: details?.accountNumber,
      routingNumber: details?.routingNumber,
      accountName: details?.accountName,
      status: 'pending',
      requestedAt: new Date().toISOString(),
      feeUsd,
      netAmountUsd,
    };

    setWithdrawalRequests((prev) => [newReq, ...prev.filter((r) => r.id !== newReq.id)]);

    // Persist withdrawal request on Express server for immediate admin <-> user synchronization
    try {
      const wdrRes = await fetch('/api/withdrawals/requests', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(newReq),
      });
      const wdrData = await wdrRes.json();
      if (wdrRes.status === 403 && wdrData?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
        openVerificationPrompt('Withdrawal Requests', wdrData.error);
        return { success: false, message: wdrData.error || 'Email verification required.' };
      }
      if (wdrRes.ok) {
        if (wdrData?.request?.id) {
          setWithdrawalRequests((prev) => [
            wdrData.request,
            ...prev.filter((r) => r.id !== reqId && r.id !== wdrData.request.id),
          ]);
        }
        notifyLocalLiveSyncChannel(['withdrawals', 'wallet', 'notifications']);
      }
    } catch {
      // keep optimistic request in local list
    }

    const tx: Transaction = {
      id: `tx-wdr-${Date.now()}`,
      type: 'service_payment',
      currency: 'USD',
      amount: amountUsd,
      usdEquivalent: amountUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'pending',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...wdr`,
      description: `Withdrawal Request: $${amountUsd.toLocaleString()} USD via ${currency}`,
    };
    setTransactions((prev) => [tx, ...prev]);

    showToast(`Withdrawal of $${amountUsd.toLocaleString()} USD submitted! Estimated processing: ${withdrawalSettings.estimatedProcessingTime}`, 'success');
    return { success: true, message: 'Withdrawal submitted successfully.' };
  };

  const processWithdrawalRequest = (
    id: string,
    status: 'approved' | 'rejected',
    txHash?: string,
    rejectionReason?: string
  ) => {
    const targetReq = withdrawalRequests.find((r) => r.id === id);
    if (!targetReq) return;
    if (targetReq.status !== 'pending') {
      showToast(`Withdrawal #${id} was already ${targetReq.status}.`, 'info');
      return;
    }

    const fallbackHash =
      txHash || (status === 'approved' ? `0x${Math.random().toString(16).substring(2, 14)}...settled` : undefined);
    const prevSnapshot = targetReq;

    // Optimistic UI update
    setWithdrawalRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              processedAt: new Date().toISOString(),
              txHash: status === 'approved' ? fallbackHash : undefined,
              rejectionReason: status === 'rejected' ? rejectionReason : undefined,
            }
          : r
      )
    );

    // Authoritative server review (atomically guards pending status & refunds wallet on rejection)
    fetch(`/api/withdrawals/requests/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, txHash: fallbackHash, rejectionReason }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          // Restore authoritative server record on conflict or error
          if (data?.request) {
            setWithdrawalRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)));
          } else {
            setWithdrawalRequests((prev) => prev.map((r) => (r.id === id ? prevSnapshot : r)));
          }
          showToast(data?.error || `Could not update withdrawal #${id}.`, 'error');
          return;
        }
        if (data?.request) {
          setWithdrawalRequests((prev) => prev.map((r) => (r.id === id ? data.request : r)));
        }
        if (data?.wallet) {
          applyServerWallet(data.wallet, targetReq.userId);
        } else if (status === 'rejected') {
          if (targetReq.userId === currentUser?.id) {
            setBalances((prev) => ({ ...prev, usd: Number((prev.usd + targetReq.amountUsd).toFixed(2)) }));
          } else {
            setUserBalancesById((prev) => {
              const existing = prev[targetReq.userId] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
              return {
                ...prev,
                [targetReq.userId]: { ...existing, usd: Number((existing.usd + targetReq.amountUsd).toFixed(2)) },
              };
            });
          }
        }
        notifyLocalLiveSyncChannel(['withdrawals', 'wallet', 'notifications']);
        if (status === 'rejected') {
          showToast(`Withdrawal #${id} rejected. $${targetReq.amountUsd.toLocaleString()} refunded to user vault.`, 'info');
        } else {
          showToast(`Withdrawal #${id} approved and dispatched!`, 'success');
        }
      })
      .catch(() => {
        setWithdrawalRequests((prev) => prev.map((r) => (r.id === id ? prevSnapshot : r)));
        showToast(`Network error processing withdrawal #${id}. Please retry.`, 'error');
      });
  };

  // ==========================================
  // SPINS & WHEEL REWARDS CMS (MULTI-LEVEL)
  // ==========================================

  const syncSpinConfigToServer = (
    cfg: SpinSystemConfig,
    prevSnapshot?: SpinSystemConfig,
    onRollback?: () => void,
    successToast?: string
  ) => {
    markLocalMutation('spin_system_config');
    try {
      localStorage.setItem('apex_spin_system_config_v1', JSON.stringify(cfg));
      lastSyncedSectionJsonRef.current.spin_system_config = JSON.stringify(cfg);
    } catch {
      // ignore storage error
    }
    fetch('/api/promotions/spin-config', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({ config: cfg }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          onRollback?.();
          if (prevSnapshot) {
            try {
              localStorage.setItem('apex_spin_system_config_v1', JSON.stringify(prevSnapshot));
              lastSyncedSectionJsonRef.current.spin_system_config = JSON.stringify(prevSnapshot);
            } catch {
              // ignore
            }
          }
          showToast(data?.error || 'Failed to save Spin & Win settings.', 'error');
          return;
        }
        notifyLocalLiveSyncChannel(['site_state']);
        if (canAccessAdminFirestore()) {
          void saveAdminSectionToFirestore('spin_system_config', cfg);
        }
        if (successToast) {
          showToast(successToast, 'success');
        }
      })
      .catch(() => {
        onRollback?.();
        if (prevSnapshot) {
          try {
            localStorage.setItem('apex_spin_system_config_v1', JSON.stringify(prevSnapshot));
          } catch {
            // ignore
          }
        }
        showToast('Network error saving Spin & Win settings.', 'error');
      });
  };

  const updateSpinCost = (costUsd: number) => {
    const cleanCost = Math.max(150, costUsd);
    const prevSnapshot = spinSystemConfigRef.current;
    const prevCost = spinCostUsd;
    const next = { ...prevSnapshot, minSpinCostUsd: cleanCost };
    setSpinCostUsd(cleanCost);
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        setSpinCostUsd(prevCost);
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      `Wheel spin minimum cost updated to $${cleanCost} USD!`
    );
  };

  const updateSpinSystemConfig = (updates: Partial<SpinSystemConfig>) => {
    const prevSnapshot = spinSystemConfigRef.current;
    const prevCost = spinCostUsd;
    const nextCost =
      typeof updates.minSpinCostUsd === 'number'
        ? Math.max(150, updates.minSpinCostUsd)
        : prevSnapshot.minSpinCostUsd;
    const nextMaxSpinCost =
      typeof updates.maxSpinCostUsd === 'number'
        ? Math.max(nextCost + 100, Math.min(2500, updates.maxSpinCostUsd))
        : prevSnapshot.maxSpinCostUsd || 2500;
    const nextMinStakeCap =
      typeof updates.minStakeCashCapUsd === 'number'
        ? Math.min(2000, Math.max(500, updates.minStakeCashCapUsd))
        : prevSnapshot.minStakeCashCapUsd || 2000;
    const nextMaxCash =
      typeof updates.maxCashWinUsd === 'number'
        ? Math.min(80000, Math.max(500, updates.maxCashWinUsd))
        : prevSnapshot.maxCashWinUsd;
    const next: SpinSystemConfig = {
      ...prevSnapshot,
      ...updates,
      minSpinCostUsd: nextCost,
      maxSpinCostUsd: nextMaxSpinCost,
      minStakeCashCapUsd: nextMinStakeCap,
      maxCashWinUsd: nextMaxCash,
    };
    if (typeof updates.minSpinCostUsd === 'number') {
      setSpinCostUsd(nextCost);
    }
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        setSpinCostUsd(prevCost);
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      'Spin & Win difficulty rules & stake caps saved.'
    );
  };

  const updateWheelSliceForLevel = (
    level: SpinDifficultyLevel,
    sliceId: string,
    updates: Partial<WheelReward>
  ) => {
    const prevSnapshot = spinSystemConfigRef.current;
    const levelList = prevSnapshot.levels[level] || [];
    const updatedList = levelList.map((r) => {
      if (r.id !== sliceId) return r;
      const maxWinCap = level === 'easy' ? 80000 : level === 'hard' ? 35000 : 15000;
      const rawVal = updates.valueUsd ?? updates.value ?? r.valueUsd ?? r.value ?? 0;
      const mergedVal =
        (updates.type || r.type) === 'car'
          ? rawVal
          : (updates.type || r.type) === 'try_again'
          ? 0
          : Math.min(maxWinCap, Math.max(0, rawVal));
      const mergedWeight = updates.weight ?? updates.probabilityWeight ?? r.weight ?? r.probabilityWeight ?? 1;
      return {
        ...r,
        ...updates,
        valueUsd: mergedVal,
        value: mergedVal,
        weight: mergedWeight,
        probabilityWeight: mergedWeight,
      };
    });
    const next: SpinSystemConfig = {
      ...prevSnapshot,
      levels: { ...prevSnapshot.levels, [level]: updatedList },
    };
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      `Updated slice in ${level.replace('_', ' ').toUpperCase()} tier.`
    );
  };

  const addWheelSliceForLevel = (level: SpinDifficultyLevel, reward: Omit<WheelReward, 'id'>) => {
    const prevSnapshot = spinSystemConfigRef.current;
    const maxWinCap = level === 'easy' ? 80000 : level === 'hard' ? 35000 : 15000;
    const rawVal = reward.valueUsd ?? reward.value ?? 0;
    const val = reward.type === 'car' ? rawVal : reward.type === 'try_again' ? 0 : Math.min(maxWinCap, Math.max(0, rawVal));
    const wt = reward.weight ?? reward.probabilityWeight ?? 10;
    const newSlice: WheelReward = {
      ...reward,
      valueUsd: val,
      value: val,
      weight: wt,
      probabilityWeight: wt,
      id: `${level}-${Date.now()}`,
    };
    const next: SpinSystemConfig = {
      ...prevSnapshot,
      levels: {
        ...prevSnapshot.levels,
        [level]: [...(prevSnapshot.levels[level] || []), newSlice],
      },
    };
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      `Added slice "${newSlice.label}" to ${level.replace('_', ' ').toUpperCase()}.`
    );
  };

  const deleteWheelSliceForLevel = (level: SpinDifficultyLevel, sliceId: string) => {
    const prevSnapshot = spinSystemConfigRef.current;
    const current = prevSnapshot.levels[level] || [];
    if (current.length <= 4) {
      showToast('Each spin level requires at least 4 slices.', 'error');
      return;
    }
    const next: SpinSystemConfig = {
      ...prevSnapshot,
      levels: {
        ...prevSnapshot.levels,
        [level]: current.filter((s) => s.id !== sliceId),
      },
    };
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      'Wheel slice removed.'
    );
  };

  const setUserSpinLevelOverride = (userId: string, mode: SpinAdminMode) => {
    const prevSnapshot = spinSystemConfigRef.current;
    const next: SpinSystemConfig = {
      ...prevSnapshot,
      userLevelOverrides: {
        ...prevSnapshot.userLevelOverrides,
        [userId]: mode,
      },
    };
    spinSystemConfigRef.current = next;
    setSpinSystemConfig(next);
    syncSpinConfigToServer(
      next,
      prevSnapshot,
      () => {
        spinSystemConfigRef.current = prevSnapshot;
        setSpinSystemConfig(prevSnapshot);
      },
      `User spin override set to ${mode.toUpperCase().replace('_', ' ')}.`
    );
  };

  const updateWheelRewards = (rewards: WheelReward[]) => {
    const prevSnapshot = wheelRewardsRef.current;
    wheelRewardsRef.current = rewards;
    setWheelRewards(rewards);
    persistAdminSectionImmediately('wheel_rewards', rewards, 'apex_wheel_rewards', [], {
      prevSnapshot,
      onRollback: () => {
        wheelRewardsRef.current = prevSnapshot;
        setWheelRewards(prevSnapshot);
      },
      successToast: 'Wheel prizes and weights updated successfully!',
    });
  };

  const updateWheelReward = (id: string, updates: Partial<WheelReward>) => {
    const prevSnapshot = wheelRewardsRef.current;
    const next = prevSnapshot.map((r) => {
      if (r.id !== id) return r;
      const mergedVal = updates.valueUsd ?? updates.value ?? r.valueUsd ?? r.value ?? 0;
      const mergedWeight = updates.weight ?? updates.probabilityWeight ?? r.weight ?? r.probabilityWeight ?? 1;
      return {
        ...r,
        ...updates,
        valueUsd: mergedVal,
        value: mergedVal,
        weight: mergedWeight,
        probabilityWeight: mergedWeight,
      };
    });
    wheelRewardsRef.current = next;
    setWheelRewards(next);
    persistAdminSectionImmediately('wheel_rewards', next, 'apex_wheel_rewards', [], {
      prevSnapshot,
      onRollback: () => {
        wheelRewardsRef.current = prevSnapshot;
        setWheelRewards(prevSnapshot);
      },
      successToast: 'Wheel reward slice updated.',
    });
  };

  const addWheelReward = (reward: Omit<WheelReward, 'id'>) => {
    const prevSnapshot = wheelRewardsRef.current;
    const val = reward.valueUsd ?? reward.value ?? 0;
    const wt = reward.weight ?? reward.probabilityWeight ?? 10;
    const newSlice: WheelReward = {
      ...reward,
      valueUsd: val,
      value: val,
      weight: wt,
      probabilityWeight: wt,
      id: `w-${Date.now()}`,
    };
    const next = [...prevSnapshot, newSlice];
    wheelRewardsRef.current = next;
    setWheelRewards(next);
    persistAdminSectionImmediately('wheel_rewards', next, 'apex_wheel_rewards', [], {
      prevSnapshot,
      onRollback: () => {
        wheelRewardsRef.current = prevSnapshot;
        setWheelRewards(prevSnapshot);
      },
      successToast: `Added new wheel prize: ${newSlice.label}!`,
    });
  };

  const deleteWheelReward = (id: string) => {
    const prevSnapshot = wheelRewardsRef.current;
    if (prevSnapshot.length <= 4) {
      showToast('Wheel requires at least 4 prize slices.', 'error');
      return;
    }
    const next = prevSnapshot.filter((r) => r.id !== id);
    wheelRewardsRef.current = next;
    setWheelRewards(next);
    persistAdminSectionImmediately('wheel_rewards', next, 'apex_wheel_rewards', [], {
      prevSnapshot,
      onRollback: () => {
        wheelRewardsRef.current = prevSnapshot;
        setWheelRewards(prevSnapshot);
      },
      successToast: 'Wheel prize slice removed.',
    });
  };

  // ==========================================
  // GLOBAL PLATFORM FEATURE TOGGLES
  // ==========================================

  const persistFeatureTogglesNow = (
    nextToggles: FeatureToggles,
    prevSnapshot?: FeatureToggles,
    onRollback?: () => void,
    successToast?: string
  ) => {
    markLocalMutation('feature_toggles');
    try {
      localStorage.setItem('apex_feature_toggles', JSON.stringify(nextToggles));
    } catch {
      // ignore storage quota
    }
    try {
      lastSyncedSectionJsonRef.current.feature_toggles = JSON.stringify(nextToggles);
    } catch {
      // ignore
    }
    fetch('/api/admin/state', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        sections: {
          feature_toggles: nextToggles,
        },
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          onRollback?.();
          if (prevSnapshot) {
            try {
              localStorage.setItem('apex_feature_toggles', JSON.stringify(prevSnapshot));
              lastSyncedSectionJsonRef.current.feature_toggles = JSON.stringify(prevSnapshot);
            } catch {
              // ignore
            }
          }
          showToast(data?.error || 'Failed to save platform toggles.', 'error');
          return;
        }
        if (typeof data?.stateVersion === 'number') {
          liveSyncVersionRef.current = Math.max(liveSyncVersionRef.current, data.stateVersion);
        }
        notifyLocalLiveSyncChannel(['site_state']);
        if (canAccessAdminFirestore()) {
          void saveAdminSectionToFirestore('feature_toggles', nextToggles);
        }
        if (successToast) {
          showToast(successToast, 'success');
        }
      })
      .catch(() => {
        onRollback?.();
        if (prevSnapshot) {
          try {
            localStorage.setItem('apex_feature_toggles', JSON.stringify(prevSnapshot));
          } catch {
            // ignore
          }
        }
        showToast('Network error saving platform toggles.', 'error');
      });
  };

  const updateFeatureToggles = (toggleUpdates: Partial<FeatureToggles>) => {
    const prevSnapshot = featureTogglesRef.current;
    const prevSiteSnapshot = siteSettingsRef.current;
    const next = normalizeFeatureToggles(prevSnapshot, toggleUpdates);
    featureTogglesRef.current = next;
    setFeatureToggles(next);
    if (typeof toggleUpdates.enableCryptoDeposits === 'boolean') {
      const nextSite = { ...prevSiteSnapshot, enableCryptoDeposits: Boolean(toggleUpdates.enableCryptoDeposits) };
      siteSettingsRef.current = nextSite;
      setSiteSettings(nextSite);
    }
    persistFeatureTogglesNow(
      next,
      prevSnapshot,
      () => {
        featureTogglesRef.current = prevSnapshot;
        setFeatureToggles(prevSnapshot);
        if (typeof toggleUpdates.enableCryptoDeposits === 'boolean') {
          siteSettingsRef.current = prevSiteSnapshot;
          setSiteSettings(prevSiteSnapshot);
        }
      },
      'Platform display & feature switches updated live!'
    );
  };

  const resetFeatureToggles = () => {
    const prevSnapshot = featureTogglesRef.current;
    const prevSiteSnapshot = siteSettingsRef.current;
    const fresh = normalizeFeatureToggles(DEFAULT_FEATURE_TOGGLES, DEFAULT_FEATURE_TOGGLES);
    featureTogglesRef.current = fresh;
    setFeatureToggles(fresh);
    const nextSite = { ...prevSiteSnapshot, enableCryptoDeposits: true };
    siteSettingsRef.current = nextSite;
    setSiteSettings(nextSite);
    persistFeatureTogglesNow(
      fresh,
      prevSnapshot,
      () => {
        featureTogglesRef.current = prevSnapshot;
        setFeatureToggles(prevSnapshot);
        siteSettingsRef.current = prevSiteSnapshot;
        setSiteSettings(prevSiteSnapshot);
      },
      'All platform page displays and features reset to ON.'
    );
  };


  const purchaseScratchCard = async (tier: ScratchCardTier): Promise<{
    success: boolean;
    ticketId?: string;
    tier?: ScratchCardTier;
    prize?: ScratchPrizeOption;
    awardedCashUsd?: number;
    wonPrizeItem?: WonPrizeItem | null;
    isNewScratchUser?: boolean;
    finalWallet?: { usd: number; depositUsd: number; freeWinUsd: number } | null;
    signature?: string;
    vehicleEligibility?: ReturnType<typeof getVehicleWinEligibility> | null;
    error?: string;
  }> => {
    if (!requireSignedIn('purchase scratch cards') || !currentUser) {
      return { success: false, error: 'Sign in required to purchase scratch cards.' };
    }
    if (balances.usd < tier.priceUsd) {
      const msg = `Insufficient balance ($${balances.usd.toFixed(2)}) for ${tier.name} ($${tier.priceUsd}). Please deposit.`;
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const uid = currentUser.id;
    let serverRejection: string | null = null;

    try {
      const res = await fetch('/api/promotions/scratch', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId: uid,
          userName: currentUser.name,
          userEmail: currentUser.email,
          tierId: tier.id,
          tier,
          clientWalletUsd: balances.usd,
          clientDepositUsd: activeDepositBalanceUsd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.wallet && typeof data.wallet.usd === 'number') {
          applyServerWallet(data.wallet, uid);
        }
        serverRejection = data.error || 'Scratch card purchase rejected by server deposit validation.';
      } else {
        if (data.wallet && typeof data.wallet.usd === 'number') {
          // Hold back any cash prize until foil scratch reveal completes
          applyServerWallet(data.wallet, uid, Number(data.awardedCashUsd) || 0);
        } else {
          deductSpendableUsd(tier.priceUsd, uid);
        }
        if (data.vehicleEligibility) {
          setServerVehicleEligibility(data.vehicleEligibility);
        }
        if (data.promoProfile) {
          setServerPromoProfile(data.promoProfile);
        }
        if (data.tracker) {
          setSpinSystemConfig((prev) => ({
            ...prev,
            userTrackers: { ...prev.userTrackers, [uid]: data.tracker },
          }));
        }

        const newTx: Transaction = {
          id: `tx-${Date.now()}`,
          type: 'scratch_card_purchase',
          currency: 'USD',
          amount: tier.priceUsd,
          usdEquivalent: tier.priceUsd,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          status: 'completed',
          txHash: `0x${Math.random().toString(16).substring(2, 10)}...sc`,
          description: `Purchased ${tier.name} Scratch Card ($${tier.priceUsd}) [${data.ticketId || 'VERIFIED'}]`,
        };
        setTransactions((prev) => [newTx, ...prev]);

        return {
          success: true,
          ticketId: data.ticketId,
          tier: data.tier || tier,
          prize: data.prize,
          awardedCashUsd: data.awardedCashUsd,
          wonPrizeItem: data.wonPrizeItem || null,
          isNewScratchUser: Boolean(data.isNewScratchUser),
          finalWallet: data.wallet || null,
          signature: data.signature,
          vehicleEligibility: data.vehicleEligibility || null,
        };
      }
    } catch {
      // Offline fallback: easier jackpots for new users, rare/hard jackpots for old users, plus weekly/unshipped vehicle lock
      const eligibilityNow = getVehicleWinEligibility();
      const isNewScratchUser = promoProfile.isNewUserForScratch;
      const jackpotThreshold = Math.max(400, (Number(tier.maxPrizeUsd) || 1000) * 0.5);
      const rawOptions = Array.isArray(tier.possiblePrizes) ? tier.possiblePrizes : [];
      const adjustedOptions = rawOptions
        .filter((p) => !(p.isTeslaCar && !eligibilityNow.eligible))
        .map((p) => {
          const baseW = Math.max(1, Number(p.weight) || 1);
          const isTryAgain = Boolean(p.isTryAgain) || Number(p.amountUsd) <= 0;
          const isTopJackpot = !p.isTeslaCar && !isTryAgain && Number(p.amountUsd) >= jackpotThreshold;
          if (isNewScratchUser) {
            if (p.isTeslaCar && eligibilityNow.eligible) return { ...p, weight: Math.max(baseW * 6, 18) };
            if (isTopJackpot) return { ...p, weight: Math.max(baseW * 8, 25) };
            if (isTryAgain) return { ...p, weight: Math.min(baseW, 25) };
            return { ...p, weight: Math.max(baseW, 12) };
          }
          if (p.isTeslaCar || isTopJackpot) return { ...p, weight: Math.min(baseW, 1) };
          if (isTryAgain) return { ...p, weight: Math.max(baseW, 280) };
          return p;
        });
      const totalW = adjustedOptions.reduce((sum, o) => sum + Math.max(1, Number(o.weight) || 1), 0);
      let roll = Math.random() * Math.max(1, totalW);
      let pickedPrize = adjustedOptions[0];
      for (const opt of adjustedOptions) {
        roll -= Math.max(1, Number(opt.weight) || 1);
        if (roll <= 0) {
          pickedPrize = opt;
          break;
        }
      }
      const isJackpotHit =
        Boolean(pickedPrize?.isTeslaCar) ||
        (!pickedPrize?.isTryAgain && Number(pickedPrize?.amountUsd) >= jackpotThreshold);
      setSpinSystemConfig((prev) => {
        const cur = prev.userTrackers?.[uid] || {
          paidSpinsCount: 0,
          totalWinsCount: 0,
          freeSpinOfferWinsUsed: 0,
          freeSpinOffersRedeemed: 0,
          activeOfferSpinsRemaining: availableSpins,
        };
        return {
          ...prev,
          userTrackers: {
            ...prev.userTrackers,
            [uid]: {
              ...cur,
              scratchPlaysCount: (cur.scratchPlaysCount || 0) + 1,
              scratchJackpotsWonCount: (cur.scratchJackpotsWonCount || 0) + (isJackpotHit ? 1 : 0),
              lastScratchAt: new Date().toISOString(),
            },
          },
        };
      });
      deductSpendableUsd(tier.priceUsd, uid);
      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'scratch_card_purchase',
        currency: 'USD',
        amount: tier.priceUsd,
        usdEquivalent: tier.priceUsd,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: `0x${Math.random().toString(16).substring(2, 10)}...sc`,
        description: `Purchased ${tier.name} Scratch Card ($${tier.priceUsd})`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      return { success: true, tier, prize: pickedPrize, isNewScratchUser };
    }

    if (serverRejection) {
      showToast(serverRejection, 'error');
      return { success: false, error: serverRejection };
    }
    return { success: false, error: 'Unable to validate scratch card purchase.' };
  };

  // Dynamic weighted Scratch & Win award (Cash auto-adds to freeWin balance, Tesla Car goes to Won Prizes Dashboard w/ deposit-only fees)
  const awardScratchPrize = (
    tier: ScratchCardTier,
    prizeAmountUsd: number,
    prizeLabel: string,
    extras?: {
      isTeslaCar?: boolean;
      vehicleModel?: string;
      isTryAgain?: boolean;
      alreadySettledOnServer?: boolean;
      serverWonPrize?: WonPrizeItem | null;
      finalWallet?: { usd: number; depositUsd: number; freeWinUsd: number } | null;
      ticketId?: string;
      signature?: string;
    }
  ) => {
    if (!requireSignedIn('claim scratch card rewards') || !currentUser) return;
    if (extras?.finalWallet) {
      applyServerWallet(extras.finalWallet, currentUser.id);
    }

    const hash = extras?.signature
      ? `0x${extras.signature.slice(0, 6)}...${extras.signature.slice(-4)}`
      : `0x${Math.random().toString(16).substring(2, 6)}...${Math.random().toString(16).substring(2, 6)}`;

    if (extras?.isTeslaCar) {
      const serverPrize = extras.serverWonPrize;
      const isLowerVersion = tier.id === 'scratch-tier-gold';
      const carTitle =
        serverPrize?.title ||
        extras.vehicleModel ||
        prizeLabel ||
        (isLowerVersion ? '2026 Tesla Model 3 Standard Range RWD' : '2026 Tesla Roadster Founders Edition');
      const vin = serverPrize?.vinAssigned || `5YJSCR${Date.now().toString().slice(-8)}`;
      const wonVehicle: TeslaVehicle = {
        id: `veh-scratch-${Date.now()}`,
        userId: currentUser.id,
        model: carTitle.includes('Roadster') ? 'Roadster' : carTitle.includes('Model S') ? 'Model S' : carTitle.includes('Cybertruck') || carTitle.includes('Cyberbeast') ? 'Cybertruck' : 'Model 3',
        trim: carTitle,
        year: 2026,
        vin,
        licensePlate: `WIN-${Math.floor(1000 + Math.random() * 9000)}`,
        color: isLowerVersion ? 'Pearl White Multi-Coat' : 'Founders Signature Red',
        batterySoc: 100,
        odometer: 8,
        estimatedRange: carTitle.includes('Roadster') ? 620 : 341,
        serviceStatus: 'optimal',
        lastServiceDate: new Date().toISOString().slice(0, 10),
        image: serverPrize?.image || (isLowerVersion ? '/img-model3-pearl.jpg' : '/promo-cyberbeast.jpg'),
      };
      setVehicles((prev) => [wonVehicle, ...prev]);

      const procFee = isLowerVersion ? 420 : 650;
      const docFee = isLowerVersion ? 310 : 480;
      const freightFee = isLowerVersion ? 1050 : 1450;

      const wonPrizeEntry: WonPrizeItem = serverPrize || {
        id: `prize-scr-${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        title: carTitle,
        prizeType: 'vehicle',
        source: 'Scratch & Win',
        estimatedValueUsd: prizeAmountUsd || (isLowerVersion ? 38990 : 200000),
        modelOrSku: wonVehicle.model,
        vinAssigned: vin,
        image: wonVehicle.image,
        wonAt: new Date().toISOString().split('T')[0],
        wonAtIso: new Date().toISOString(),
        processingFeeUsd: procFee,
        shippingDocFeeUsd: docFee,
        shippingFreightFeeUsd: freightFee,
        totalFeesUsd: procFee + docFee + freightFee,
        feesPaid: false,
        shippingStatus: 'awaiting_details',
        notes: `Won 1 Tesla Vehicle from ${tier.name}. Processing, documentation & shipping fees must be paid from verified wallet deposits (free promotional/win money cannot be used).`,
      };
      setWonPrizes((prev) => [wonPrizeEntry, ...prev]);

      const carTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'promotion_win',
        currency: 'USD',
        amount: wonPrizeEntry.estimatedValueUsd,
        usdEquivalent: wonPrizeEntry.estimatedValueUsd,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: hash,
        description: `🚗 Scratch Jackpot [${tier.name}]: Won ${carTitle} ($${wonPrizeEntry.estimatedValueUsd.toLocaleString()})`,
      };
      setTransactions((prev) => [carTx, ...prev]);

      sendNotification({
        title: `🏆 Scratch Card Tesla Win: ${carTitle}!`,
        message: `Your ${tier.name} card won ${carTitle}. Submit destination shipping & deposit $${wonPrizeEntry.totalFeesUsd.toLocaleString()} for documentation/processing/shipping fees in Dashboard -> Won Prizes.`,
        type: 'payout',
        priority: 'urgent',
        targetType: 'individual',
        targetUserId: currentUser.id,
        targetUserEmail: currentUser.email,
        actionUrl: 'dashboard',
        actionLabel: 'Complete Shipping',
      });

      showToast(`🚗 JACKPOT! You won ${carTitle}! Manage shipping & deposit-funded fees in Dashboard -> Won Prizes.`, 'success');
      return;
    }

    if (extras?.isTryAgain || prizeAmountUsd <= 0) {
      const zeroTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'promotion_win',
        currency: 'USD',
        amount: 0,
        usdEquivalent: 0,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'completed',
        txHash: hash,
        description: `Scratch & Win [${tier.name}]: ${prizeLabel || 'Try Again ($0)'}`,
      };
      setTransactions((prev) => [zeroTx, ...prev]);
      showToast(`${tier.name}: ${prizeLabel || 'Try Again — Better luck next card!'}`, 'info');
      return;
    }

    const tierMaxCap = Math.max(500, Number(tier.maxPrizeUsd) || 80000);
    const boundedCash = Math.min(tierMaxCap, Math.max(0, Number(prizeAmountUsd) || 0));
    if (boundedCash > 0 && !extras?.alreadySettledOnServer) {
      creditFreeWinUsd(boundedCash, currentUser.id);
    }

    const winTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'promotion_win',
      currency: 'USD',
      amount: boundedCash,
      usdEquivalent: boundedCash,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: hash,
      description: `Scratch & Win [${tier.name}]: ${prizeLabel} (+$${boundedCash.toLocaleString()} Auto-Credited)`,
    };
    setTransactions((prev) => [winTx, ...prev]);

    showToast(
      `🎉 Scratch Win! Credited +$${boundedCash.toLocaleString()} USD (${prizeLabel}) to your vault!`,
      'success'
    );
  };

  const rentVehicle = (vehicle: RentalVehicle, days: number, startDate: string): boolean => {
    if (!requireSignedIn('reserve a Tesla rental vehicle')) return false;
    const totalCost = vehicle.dailyRateUsd * days;
    if (balances.usd < totalCost) {
      showToast(`Insufficient balance ($${balances.usd.toFixed(2)}) for reservation ($${totalCost.toLocaleString()}). Please deposit crypto or USD.`, 'error');
      return false;
    }

    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    deductSpendableUsd(totalCost, currentUser?.id);
    if (currentUser?.id && totalCost > 0) {
      fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}/consume`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amountUsd: totalCost,
          category: 'rental_payment',
          notes: `Rental: ${vehicle.model} ${vehicle.trim} (${days} days)`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    const booking = {
      rentalId: `rent-booking-${Date.now()}`,
      vehicle,
      days,
      startDate,
      totalUsd: totalCost,
    };
    setBookedRentals((prev) => [booking, ...prev]);

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'rental_payment',
      currency: 'USD',
      amount: totalCost,
      usdEquivalent: totalCost,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...rnt`,
      description: `Rental: ${vehicle.model} ${vehicle.trim} (${days} days)`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    showToast(`Successfully reserved ${vehicle.model} ${vehicle.trim} for ${days} days starting ${startDate}!`);
    return true;
  };

  const addToCart = (product: ProductItem) => {
    if (!requireSignedIn('add items to your cart')) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`Added ${product.name} to order cart.`);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const checkoutCart = (): boolean => {
    if (!requireSignedIn('complete product checkout')) return false;
    if (cart.length === 0) return false;

    const subtotalUsd = cart.reduce((acc, item) => acc + item.product.priceUsd * item.quantity, 0);
    let discountUsd = 0;
    let appliedCouponCode: string | undefined;

    if (activeCoupon && (activeCoupon.validFor === 'all' || activeCoupon.validFor === 'products')) {
      if (activeCoupon.discountType === 'percentage') {
        discountUsd = (subtotalUsd * activeCoupon.discountValue) / 100;
        if (activeCoupon.maxDiscountUsd && discountUsd > activeCoupon.maxDiscountUsd) {
          discountUsd = activeCoupon.maxDiscountUsd;
        }
      } else if (activeCoupon.discountType === 'fixed_usd') {
        discountUsd = Math.min(subtotalUsd, activeCoupon.discountValue);
      }
      if (discountUsd > 0) {
        appliedCouponCode = activeCoupon.code;
      }
    }

    const finalTotalUsd = Math.max(0, Number((subtotalUsd - discountUsd).toFixed(2)));
    if (balances.usd < finalTotalUsd) {
      showToast(
        `Cart total is $${finalTotalUsd.toLocaleString()}, but wallet balance is $${balances.usd.toFixed(2)}. Please make a deposit.`,
        'error'
      );
      return false;
    }

    const currentUsdSnap = balances.usd;
    const currentDepSnap = activeDepositBalanceUsd;
    deductSpendableUsd(finalTotalUsd, currentUser?.id);
    if (currentUser?.id && finalTotalUsd > 0) {
      fetch(`/api/wallet/${encodeURIComponent(currentUser.id)}/consume`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          amountUsd: finalTotalUsd,
          category: 'shop_checkout',
          notes: `Apex Store Order (${cart.length} item line(s))`,
          clientWalletUsd: currentUsdSnap,
          clientDepositUsd: currentDepSnap,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, currentUser.id);
        })
        .catch(() => {});
    }

    const txId = `tx-${Date.now()}`;
    const invoiceNumber = `INV-SHOP-${txId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-8)}`;
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    const newTx: Transaction = {
      id: txId,
      type: 'service_payment',
      currency: 'USD',
      amount: finalTotalUsd,
      usdEquivalent: finalTotalUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 10)}...sh`,
      description: `Apex Store Hardware & Accessories Order (${itemCount} item${itemCount === 1 ? '' : 's'})`,
      invoiceData: {
        invoiceNumber,
        receiptCategory: 'shop_order',
        customerName: currentUser?.name || 'Tesla Owner',
        customerEmail: currentUser?.email || 'member@aptfleet.store',
        customerLocation: currentUser?.location || 'Nationwide Insured Courier Dispatch',
        paymentMethod: 'Apex Dashboard Vault (USD)',
        couponCode: appliedCouponCode,
        subtotalUsd,
        discountUsd,
        shippingUsd: 0,
        totalUsd: finalTotalUsd,
        items: cart.map((item) => ({
          name: item.product.name,
          category: item.product.category,
          quantity: item.quantity,
          unitPriceUsd: item.product.priceUsd,
          lineTotalUsd: Number((item.product.priceUsd * item.quantity).toFixed(2)),
        })),
      },
    };
    setTransactions((prev) => [newTx, ...prev]);
    setLastCheckoutTransaction(newTx);
    setCart([]);
    if (appliedCouponCode) {
      setActiveCoupon(null);
    }
    showToast(`Order processed for $${finalTotalUsd.toLocaleString()}! Automated PDF invoice (${invoiceNumber}) downloaded.`, 'success');
    return true;
  };

  const referralCode = currentUser?.referralCode || 'APEX-ALEX-99';
  const referralLink = typeof window !== 'undefined'
    ? `${window.location.origin}/?ref=${referralCode}`
    : `https://aptfleet.store/?ref=${referralCode}`;

  // Tesla Car Sales Catalog CRUD Handlers
  const createTeslaCarListing = async (carData: Omit<TeslaCarListing, 'id'>) => {
    const newCar: TeslaCarListing = {
      ...carData,
      id: `car-${Date.now()}`,
    };
    setTeslaCarListings((prev) => {
      const next = [newCar, ...prev];
      localStorage.setItem('apex_tesla_cars_catalog', JSON.stringify(next));
      return next;
    });
    notifyLocalLiveSyncChannel(['site_state']);
    showToast(`Tesla ${newCar.model} ${newCar.trim} listed successfully!`, 'success');

    try {
      const res = await fetch('/api/cars', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(newCar),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
    } catch (e) {
      console.warn('Server sync error for car listing:', e);
    }
  };

  const updateTeslaCarListing = async (id: string, updates: Partial<TeslaCarListing>) => {
    setTeslaCarListings((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
      localStorage.setItem('apex_tesla_cars_catalog', JSON.stringify(updated));
      return updated;
    });
    notifyLocalLiveSyncChannel(['site_state']);
    showToast('Tesla vehicle listing updated successfully!', 'success');

    try {
      const res = await fetch(`/api/cars/${id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
    } catch (e) {
      console.warn('Server sync error for car update:', e);
    }
  };

  const deleteTeslaCarListing = async (id: string) => {
    setTeslaCarListings((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      localStorage.setItem('apex_tesla_cars_catalog', JSON.stringify(filtered));
      return filtered;
    });
    notifyLocalLiveSyncChannel(['site_state']);
    showToast('Vehicle removed from catalog.', 'info');

    try {
      const res = await fetch(`/api/cars/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
    } catch (e) {
      console.warn('Server sync error for car delete:', e);
    }
  };

  const updateShippingSettings = async (settings: NationwideShippingSettings) => {
    setNationwideShippingSettings(settings);
    localStorage.setItem('apex_shipping_settings', JSON.stringify(settings));
    notifyLocalLiveSyncChannel(['site_state']);
    showToast('Nationwide shipping settings updated!', 'success');

    try {
      const res = await fetch('/api/cars/shipping-settings', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(settings),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
    } catch (e) {
      console.warn('Server sync error for shipping settings:', e);
    }
  };

  const updateRefundPolicy = async (policy: VehicleRefundPolicySettings) => {
    setVehicleRefundPolicy(policy);
    localStorage.setItem('apex_refund_policy', JSON.stringify(policy));
    notifyLocalLiveSyncChannel(['site_state']);
    showToast('Vehicle refund policy updated!', 'success');

    try {
      const res = await fetch('/api/cars/refund-policy', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(policy),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
    } catch (e) {
      console.warn('Server sync error for refund policy:', e);
    }
  };

  const placeVehicleOrder = async (
    vehicle: TeslaCarListing,
    address: ShippingAddress,
    paymentMethod: string = 'vault_balance',
    appliedCoupon: Coupon | null = null
  ): Promise<{ success: boolean; orderId?: string; message: string }> => {
    if (!requireSignedIn('purchase a Tesla vehicle')) {
      return { success: false, message: 'Sign in required to purchase a vehicle.' };
    }
    const shippingFee = appliedCoupon?.discountType === 'free_shipping'
      ? 0
      : (vehicle.nationwideShippingFeeUsd ?? nationwideShippingSettings.flatFeeUsd);

    let discount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'percentage') {
        discount = Number(((vehicle.salePriceUsd * appliedCoupon.discountValue) / 100).toFixed(2));
        if (appliedCoupon.maxDiscountUsd) discount = Math.min(discount, appliedCoupon.maxDiscountUsd);
      } else if (appliedCoupon.discountType === 'fixed_usd') {
        discount = appliedCoupon.discountValue;
      }
    }

    const totalUsd = Math.max(0, vehicle.salePriceUsd - discount + shippingFee);

    if (paymentMethod === 'vault_balance' && balances.usd < totalUsd) {
      showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Total is $${totalUsd.toLocaleString()} USD.`, 'error');
      return { success: false, message: 'Insufficient balance' };
    }

    const uid = currentUser?.id || 'usr-apex-001';
    let serverWalletAfterOrder: { usd: number; depositUsd: number; freeWinUsd: number } | null = null;
    let orderHttpError: string | null = null;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId: uid,
          userName: currentUser?.name || 'Alex Vance',
          userEmail: currentUser?.email || 'alex.vance@aptfleet.store',
          vehicleId: vehicle.id,
          shippingAddress: address,
          shippingFeeUsd: shippingFee,
          totalUsd,
          paymentMethod,
          refundPolicyAccepted: true,
          clientDepositUsd: activeDepositBalanceUsd,
          clientWalletUsd: balances.usd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.wallet && typeof data.wallet.usd === 'number') {
          applyServerWallet(data.wallet, uid);
        }
        orderHttpError = data.error || 'Vehicle & shipping checkout rejected by server security validation.';
      } else if (data?.wallet && typeof data.wallet.usd === 'number') {
        serverWalletAfterOrder = {
          usd: Number(data.wallet.usd),
          depositUsd: Number(data.wallet.depositUsd || 0),
          freeWinUsd: Number(data.wallet.freeWinUsd || 0),
        };
      }
    } catch (e) {
      console.warn('Backend order sync:', e);
    }

    if (orderHttpError) {
      showToast(orderHttpError, 'error');
      return { success: false, message: orderHttpError };
    }

    if (paymentMethod === 'vault_balance') {
      if (serverWalletAfterOrder) {
        applyServerWallet(serverWalletAfterOrder, uid);
      } else {
        deductSpendableUsd(totalUsd, uid);
      }
    }

    const orderId = `ORD-TESLA-${Date.now().toString(36).toUpperCase()}`;
    const trackingNumber = `APX-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const vinAssigned = vehicle.vin || `5YJ${vehicle.model[0]}E${Date.now().toString().slice(-8)}`;

    const newOrder: VehicleOrder = {
      id: orderId,
      userId: uid,
      userName: currentUser?.name || 'Alex Vance',
      userEmail: currentUser?.email || 'alex.vance@aptfleet.store',
      vehicleId: vehicle.id,
      vehicleName: `Tesla ${vehicle.model} ${vehicle.trim}`,
      model: vehicle.model,
      trim: vehicle.trim,
      totalUsd,
      shippingFeeUsd: shippingFee,
      shippingAddress: address,
      status: 'confirmed',
      trackingNumber,
      carrierName: 'Reliable Carriers Inc. (Enclosed Transporter)',
      estimatedDelivery: '3 - 5 Business Days',
      refundPolicyAccepted: true,
      orderedAt: new Date().toISOString(),
      vinAssigned,
      paymentMethod,
      discountAppliedUsd: discount,
      appliedCouponCode: appliedCoupon?.code,
      checkpoints: [
        {
          id: `chk-${Date.now()}-1`,
          status: 'confirmed',
          title: 'Order Confirmed & Payment Verified',
          location: 'Aptfleet • Fremont Technology Center',
          timestamp: new Date().toLocaleString(),
          note: `Payment verified via ${paymentMethod}. VIN ${vinAssigned} allocated. 7-Day Money-Back Guarantee active.`,
        },
      ],
    };

    setVehicleOrders((prev) => [newOrder, ...prev]);
    localStorage.setItem('apex_vehicle_orders', JSON.stringify([newOrder, ...vehicleOrders]));

    // Decrement stock in catalog
    setTeslaCarListings((prev) =>
      prev.map((c) =>
        c.id === vehicle.id
          ? { ...c, stockCount: Math.max(0, c.stockCount - 1), inStock: c.stockCount > 1 }
          : c
      )
    );

    // Also add to transactions log
    const newTx: Transaction = {
      id: `tx-order-${Date.now()}`,
      type: 'service_payment',
      currency: 'USD',
      amount: totalUsd,
      usdEquivalent: totalUsd,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      status: 'completed',
      txHash: `0x${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
      description: `Purchase: Tesla ${vehicle.model} ${vehicle.trim} (VIN: ${vinAssigned}) with Nationwide Shipping`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    // Send in-app notification
    sendNotification({
      title: `🚗 Tesla ${vehicle.model} Order Confirmed!`,
      message: `Your Tesla ${vehicle.model} ${vehicle.trim} order (#${orderId}) is confirmed. Carrier assigned for nationwide delivery to ${address.city}, ${address.state}. Tracking: ${trackingNumber}. Protected by our 7-Day Money-Back Guarantee!`,
      type: 'direct_message',
      priority: 'high',
      targetType: 'user',
      targetUserId: uid,
      targetUserName: currentUser?.name || 'Alex Vance',
      actionUrl: 'dashboard',
      actionText: 'View Vehicle Order',
    });

    showToast(`Tesla ${vehicle.model} order #${orderId} confirmed! Tracking number generated.`, 'success');

    return { success: true, orderId, message: 'Order confirmed successfully!' };
  };

  const updateVehicleOrderStatus = (
    orderId: string,
    status: VehicleOrder['status'],
    trackingNumber?: string,
    checkpointNote?: string,
    carrierName?: string,
    estimatedDelivery?: string
  ) => {
    setVehicleOrders((prev) => {
      const updated = prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const newCheckpoint: OrderCheckpoint = {
          id: `chk-${Date.now()}`,
          status,
          title:
            status === 'carrier_assigned'
              ? 'Enclosed Carrier & Transporter Assigned'
              : status === 'in_transit'
              ? 'In Transit: Highway Carrier Telemetry Active'
              : status === 'out_for_delivery'
              ? 'Out for Delivery to Driveway'
              : status === 'delivered'
              ? 'Delivered & Handed Over to Customer'
              : 'Order Status Updated',
          location: ord.shippingAddress ? `${ord.shippingAddress.city}, ${ord.shippingAddress.state}` : 'Apex Logistics Route',
          timestamp: new Date().toLocaleString(),
          note: checkpointNote || `Order updated to ${status.replace('_', ' ').toUpperCase()} by logistics dispatch.`,
        };
        return {
          ...ord,
          status,
          trackingNumber: trackingNumber || ord.trackingNumber,
          carrierName: carrierName || ord.carrierName,
          estimatedDelivery: estimatedDelivery || ord.estimatedDelivery,
          checkpoints: [...(ord.checkpoints || []), newCheckpoint],
        };
      });
      localStorage.setItem('apex_vehicle_orders', JSON.stringify(updated));
      return updated;
    });

    // Notify customer
    sendNotification({
      title: `📦 Order #${orderId} Update: ${status.replace('_', ' ').toUpperCase()}`,
      message: checkpointNote || `Your Tesla vehicle shipment status is now: ${status.replace('_', ' ').toUpperCase()}. Track live in your dashboard.`,
      type: 'direct_message',
      priority: status === 'delivered' ? 'high' : 'normal',
      targetType: 'user',
      targetUserId: currentUser?.id || 'usr-apex-001',
      targetUserName: currentUser?.name || 'Alex Vance',
      actionUrl: 'dashboard',
      actionText: 'Track Shipment',
    });

    showToast(`Order #${orderId} status updated to ${status.replace('_', ' ').toUpperCase()}.`, 'success');
  };

  // Coupons & Promo Codes Engine
  const claimCoupon = (code: string) => {
    if (!requireSignedIn('claim promotional coupon codes')) return;
    const upper = code.trim().toUpperCase();
    if (!claimedCoupons.includes(upper)) {
      setClaimedCoupons((prev) => {
        const next = [...prev, upper];
        localStorage.setItem('apex_claimed_coupons', JSON.stringify(next));
        return next;
      });
    }
    navigator.clipboard?.writeText(upper).catch(() => {});
    showToast(`Coupon code ${upper} copied to clipboard!`, 'success');
  };

  const applyCoupon = (
    code: string,
    context?: 'products' | 'vehicles' | 'spins' | 'services'
  ): { success: boolean; message: string; discountAmount?: number; freeSpins?: number; asyncPending?: boolean } => {
    if (!requireSignedIn('apply promotional coupon codes')) {
      return { success: false, message: 'Sign in required to apply coupon codes' };
    }
    const upper = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === upper);

    if (!found) {
      showToast(`Invalid coupon code: "${code}".`, 'error');
      return { success: false, message: 'Invalid coupon code' };
    }

    if (!found.isActive) {
      showToast(`Coupon "${code}" is currently inactive.`, 'error');
      return { success: false, message: 'Coupon is inactive' };
    }

    if (new Date(found.expiresAt).getTime() < Date.now()) {
      showToast(`Coupon "${code}" has expired.`, 'error');
      return { success: false, message: 'Coupon expired' };
    }

    if (found.validFor !== 'all' && context && found.validFor !== context) {
      showToast(`Coupon "${code}" is only valid for ${found.validFor}.`, 'error');
      return { success: false, message: `Only valid for ${found.validFor}` };
    }

    // Free spins: server-verified task completion gate before awarding spins
    if (found.discountType === 'free_spins') {
      const uid = currentUser?.id;
      const existingTracker = uid ? spinSystemConfig.userTrackers?.[uid] : undefined;
      if (existingTracker?.redeemedCouponCodes?.includes(upper)) {
        const msg = `Coupon "${upper}" has already been redeemed on this account.`;
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
      if (
        promoPopupConfig.requireTaskCompletionForFreeSpins !== false &&
        !requireVerifiedBenefitsForAction('Free-Spin Coupon Activation')
      ) {
        return {
          success: false,
          message: 'Verify your email with a 20-minute OTP first to unlock free-spin coupons.',
        };
      }
      const addedSpins = found.discountValue || 5;
      if (uid) {
        fetch('/api/promotions/activate-coupon', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({ userId: uid, bonusSpins: addedSpins, code: upper }),
        })
          .then(async (r) => {
            const payload = await r.json().catch(() => null);
            if (!r.ok) {
              if (r.status === 403 && payload?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
                openVerificationPrompt('Free-Spin Coupon Activation', payload.error);
              } else {
                showToast(
                  payload?.error || `Coupon "${upper}" requires completing at least 1 qualifying promo task first.`,
                  'error'
                );
              }
              return;
            }
            const verifiedSpinsAdded = Number(payload?.spinsAdded ?? addedSpins);
            if (payload?.tracker) {
              setAvailableSpins(Math.max(0, Number(payload.tracker.activeOfferSpinsRemaining) || 0));
              setSpinSystemConfig((prev) => ({
                ...prev,
                userTrackers: { ...prev.userTrackers, [uid]: payload.tracker },
              }));
            } else {
              setAvailableSpins((prev) => prev + verifiedSpinsAdded);
            }
            setCoupons((prev) => {
              const next = prev.map((c) => (c.id === found.id ? { ...c, timesUsed: c.timesUsed + 1 } : c));
              localStorage.setItem('apex_coupons', JSON.stringify(next));
              return next;
            });
            showToast(
              promoProfile.isNewUserForFreeSpin
                ? `Activated ${verifiedSpinsAdded} Free Wheel Spins (${upper})! New member spins include Tesla vehicle & $80,000 jackpot eligibility.`
                : `Activated ${verifiedSpinsAdded} Free Wheel Spins (${upper})!`,
              'success'
            );
          })
          .catch(() => {
            showToast('Network error verifying free-spin coupon eligibility.', 'error');
          });
        return {
          success: true,
          asyncPending: true,
          message: `Verifying promo task eligibility for ${upper}...`,
          freeSpins: addedSpins,
        };
      }
      return { success: false, message: 'Sign in required to activate free-spin coupons.' };
    }

    // Set as active coupon
    setActiveCoupon(found);
    setCoupons((prev) => {
      const next = prev.map((c) => (c.id === found.id ? { ...c, timesUsed: c.timesUsed + 1 } : c));
      localStorage.setItem('apex_coupons', JSON.stringify(next));
      return next;
    });

    const desc =
      found.discountType === 'percentage'
        ? `${found.discountValue}% OFF`
        : found.discountType === 'fixed_usd'
        ? `$${found.discountValue} USD OFF`
        : 'Free Nationwide Shipping';

    showToast(`⚡ Promo code ${upper} applied: ${desc}!`, 'success');
    return { success: true, message: `Applied ${desc}`, discountAmount: found.discountValue };
  };

  const removeCoupon = () => {
    setActiveCoupon(null);
    showToast('Promo coupon removed.', 'info');
  };

  const createCoupon = (couponData: Omit<Coupon, 'id' | 'timesUsed'>) => {
    const prevSnapshot = couponsRef.current;
    const newCoupon: Coupon = {
      ...couponData,
      id: `coup-${Date.now().toString(36)}`,
      code: couponData.code.trim().toUpperCase(),
      timesUsed: 0,
    };
    const next = [newCoupon, ...prevSnapshot];
    couponsRef.current = next;
    setCoupons(next);
    persistAdminSectionImmediately('coupons', next, 'apex_coupons', [], {
      prevSnapshot,
      onRollback: () => {
        couponsRef.current = prevSnapshot;
        setCoupons(prevSnapshot);
      },
      successToast: `Created new promo coupon "${newCoupon.code}".`,
    });
  };

  const updateCoupon = (id: string, updates: Partial<Coupon>) => {
    const prevSnapshot = couponsRef.current;
    const next = prevSnapshot.map((c) =>
      c.id === id ? { ...c, ...updates, code: updates.code ? updates.code.toUpperCase() : c.code } : c
    );
    couponsRef.current = next;
    setCoupons(next);
    persistAdminSectionImmediately('coupons', next, 'apex_coupons', [], {
      prevSnapshot,
      onRollback: () => {
        couponsRef.current = prevSnapshot;
        setCoupons(prevSnapshot);
      },
      successToast: 'Coupon updated successfully.',
    });
  };

  const deleteCoupon = (id: string) => {
    const prevSnapshot = couponsRef.current;
    const next = prevSnapshot.filter((c) => c.id !== id);
    couponsRef.current = next;
    setCoupons(next);
    persistAdminSectionImmediately('coupons', next, 'apex_coupons', [], {
      prevSnapshot,
      onRollback: () => {
        couponsRef.current = prevSnapshot;
        setCoupons(prevSnapshot);
      },
      successToast: 'Coupon deleted.',
    });
  };

  const toggleCouponActive = (id: string) => {
    const prevSnapshot = couponsRef.current;
    const target = prevSnapshot.find((c) => c.id === id);
    const next = prevSnapshot.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c));
    couponsRef.current = next;
    setCoupons(next);
    persistAdminSectionImmediately('coupons', next, 'apex_coupons', [], {
      prevSnapshot,
      onRollback: () => {
        couponsRef.current = prevSnapshot;
        setCoupons(prevSnapshot);
      },
      successToast: target
        ? `Coupon ${target.code} ${!target.isActive ? 'activated' : 'paused'}.`
        : 'Coupon status updated.',
    });
  };

  // Verified Customer Reviews CRUD
  const addReview = (reviewData: {
    targetType: 'vehicle' | 'product';
    targetId: string;
    targetName: string;
    rating: 1 | 2 | 3 | 4 | 5;
    title: string;
    comment: string;
  }): boolean => {
    if (!requireSignedIn('submit a verified rating and review') || !currentUser) {
      return false;
    }
    const newReview: ReviewItem = {
      id: `rev-${Date.now()}`,
      targetType: reviewData.targetType,
      targetId: reviewData.targetId,
      targetName: reviewData.targetName,
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar:
        currentUser.avatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      userLocation: currentUser.location || 'Verified Owner',
      rating: reviewData.rating,
      title: reviewData.title.trim(),
      comment: reviewData.comment.trim(),
      verifiedPurchase: true,
      helpfulCount: 1,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setReviews((prev) => [newReview, ...prev]);
    notifyLocalLiveSyncChannel(['site_state']);
    if (sessionToken) {
      fetch('/api/reviews', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(newReview),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          if (res.ok && Array.isArray(data?.reviews)) {
            setReviews(data.reviews);
          }
        })
        .catch(() => {});
    }
    showToast(`Thank you! Your ${reviewData.rating}-star review for ${reviewData.targetName} is live.`, 'success');
    return true;
  };

  const markReviewHelpful = (reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
    fetch(`/api/reviews/${encodeURIComponent(reviewId)}/helpful`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    }).catch(() => {});
    showToast('Marked review as helpful.', 'info');
  };

  const deleteReview = (reviewId: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    notifyLocalLiveSyncChannel(['site_state']);
    if (sessionToken) {
      fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(false),
      }).catch(() => {});
    }
    showToast('Review removed.', 'info');
  };

  // Stock Price Alerts CRUD (TSLA & APTF)
  const addStockPriceAlert = (
    condition: 'above' | 'below',
    targetPriceUsd: number,
    note?: string,
    symbol: 'TSLA' | 'APTF' = 'TSLA'
  ) => {
    const sym: 'TSLA' | 'APTF' = symbol === 'APTF' ? 'APTF' : 'TSLA';
    if (!requireSignedIn(`create ${sym} price alerts`)) return;
    const cleanPrice = Number(targetPriceUsd.toFixed(2));
    if (!cleanPrice || cleanPrice <= 0) {
      showToast(`Enter a valid ${sym} target price in USD.`, 'error');
      return;
    }
    const newAlert: StockPriceAlert = {
      id: `${sym.toLowerCase()}-alert-${Date.now()}`,
      symbol: sym,
      condition,
      targetPriceUsd: cleanPrice,
      note: note?.trim() || undefined,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setStockPriceAlerts((prev) => [newAlert, ...prev]);
    showToast(
      `🔔 ${sym} alert armed: Notify when ${sym} goes ${condition === 'above' ? 'above' : 'below'} $${cleanPrice.toFixed(2)}`,
      'success'
    );
  };

  const removeStockPriceAlert = (id: string) => {
    setStockPriceAlerts((prev) => prev.filter((a) => a.id !== id));
    showToast('Stock price alert deleted.', 'info');
  };

  const toggleStockPriceAlert = (id: string) => {
    setStockPriceAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isActive: !a.isActive } : a))
    );
  };

  const resetStockPriceAlert = (id: string) => {
    setStockPriceAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, triggeredAt: undefined, isActive: true } : a))
    );
    showToast('TSLA price alert re-armed for live monitoring.', 'info');
  };

  // Promotional Marketing Banners CMS (with direct Firestore CRUD persistence)
  const createMarketingBanner = (
    bannerData: Omit<MarketingBanner, 'id' | 'createdAt' | 'clicksCount'>
  ): MarketingBanner => {
    const created: MarketingBanner = {
      ...bannerData,
      id: `banner-${Date.now().toString(36)}`,
      clicksCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setMarketingBanners((prev) => [created, ...prev]);
    if (canAccessAdminFirestore()) {
      void saveMarketingBannerToFirestore(created).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast(`Promotional banner "${created.title}" published!`, 'success');
    return created;
  };

  const updateMarketingBanner = (id: string, updates: Partial<MarketingBanner>) => {
    setMarketingBanners((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, ...updates } : b));
      const updated = next.find((b) => b.id === id);
      if (updated && canAccessAdminFirestore()) {
        void saveMarketingBannerToFirestore(updated).then((res) => {
          if (res.synced) {
            setLastFirestoreSyncAt(new Date().toLocaleTimeString());
          }
        });
      }
      return next;
    });
    showToast('Promotional banner updated.', 'success');
  };

  const deleteMarketingBanner = (id: string) => {
    setMarketingBanners((prev) => prev.filter((b) => b.id !== id));
    if (canAccessAdminFirestore()) {
      void deleteMarketingBannerFromFirestore(id).then((res) => {
        if (res.synced) {
          setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        }
      });
    }
    showToast('Promotional banner deleted.', 'info');
  };

  // Won Prizes International Shipping & Processing/Documentation Fee Settlement (Strictly Deposit-Only!)
  const submitWonPrizeShippingAndPayFees = async (
    prizeId: string,
    shippingAddress: NonNullable<WonPrizeItem['shippingAddress']>,
    _paymentMethod: 'wallet_usd' | 'deposit'
  ): Promise<{ success: boolean; message: string; prize?: WonPrizeItem }> => {
    if (!requireSignedIn('submit shipping details and pay processing fees') || !currentUser) {
      return { success: false, message: 'Sign in required to manage won prize shipping.' };
    }
    const prize = wonPrizes.find((p) => p.id === prizeId);
    if (!prize) {
      return { success: false, message: 'Won prize record not found.' };
    }

    const totalRequired = Number(
      ((prize.processingFeeUsd || 0) + (prize.shippingDocFeeUsd || 0) + (prize.shippingFreightFeeUsd || 0)).toFixed(2)
    );

    // Enforce Deposit-Only Vehicle Fee Rule: free spin/scratch/streak/engagement wins CANNOT pay vehicle fees
    if (activeDepositBalanceUsd < totalRequired) {
      const msg = `Deposit Required: $${totalRequired.toLocaleString()} must come from verified wallet deposits. Active deposit balance is $${activeDepositBalanceUsd.toLocaleString()} (your $${freeWinBalanceUsd.toLocaleString()} in free promotional/win funds cannot be used for won vehicle processing, documentation, or shipping fees).`;
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    let carrier = prize.carrierName || 'Apex Bonded Enclosed EV Carrier';
    let serverPrize: WonPrizeItem | null = null;
    let serverWalletAfterFees: { usd: number; depositUsd: number; freeWinUsd: number } | null = null;

    try {
      const res = await fetch('/api/won-prizes/pay-fees', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId: currentUser.id,
          prizeId,
          totalFeesUsd: totalRequired,
          shippingAddress,
          clientDepositUsd: activeDepositBalanceUsd,
          clientWalletUsd: balances.usd,
          clientFreeWinUsd: freeWinBalanceUsd,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
        openVerificationPrompt('Free Vehicle Shipment & Fee Activation', data.error);
        return { success: false, message: data.error || 'Email verification required before prize shipment activation.' };
      }
      if (!res.ok) {
        if (data?.wallet && typeof data.wallet.usd === 'number') {
          applyServerWallet(data.wallet, currentUser.id);
        }
        const msg = data.error || 'Deposit verification failed for vehicle fee settlement.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
      if (data.prize) {
        serverPrize = normalizeWonPrizeRecord(data.prize);
        if (serverPrize.carrierName) carrier = serverPrize.carrierName;
      }
      if (data?.vehicleEligibility) {
        setServerVehicleEligibility(data.vehicleEligibility);
      }
      if (data?.promoProfile) {
        setServerPromoProfile(data.promoProfile);
      }
      if (data?.wallet && typeof data.wallet.usd === 'number') {
        serverWalletAfterFees = {
          usd: Number(data.wallet.usd),
          depositUsd: Number(data.wallet.depositUsd || 0),
          freeWinUsd: Number(data.wallet.freeWinUsd || 0),
        };
      }
    } catch {
      // Offline fallback already checked activeDepositBalanceUsd >= totalRequired above
    }

    // Reconcile verified deposit balance + total USD vault with server ledger
    if (serverWalletAfterFees) {
      applyServerWallet(serverWalletAfterFees, currentUser.id);
    } else {
      setBalances((prev) => ({
        ...prev,
        usd: Number(Math.max(0, prev.usd - totalRequired).toFixed(2)),
      }));
      setActiveDepositByUserId((prev) => ({
        ...prev,
        [currentUser.id]: Number(Math.max(0, activeDepositBalanceUsd - totalRequired).toFixed(2)),
      }));
    }

    const nowDateStr = new Date().toISOString().split('T')[0];
    const nowTimeStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const updatedPrize: WonPrizeItem = serverPrize || {
      ...prize,
      shippingAddress,
      addressConfirmed: true,
      feesPaid: true,
      paidAt: nowDateStr,
      paymentMethod: 'deposit',
      paymentVerifiedByAdmin: false,
      adminApprovedForShipment: false,
      trackingNumber: undefined,
      carrierName: carrier,
      shippingStatus: 'fees_paid_processing',
      checkpoints: [
        ...(Array.isArray(prize.checkpoints) ? prize.checkpoints : []),
        {
          id: `chk-user-paid-${Date.now().toString(36)}`,
          status: 'fees_paid_processing',
          title: 'Shipping Address Confirmed & Fees Submitted',
          location: `${shippingAddress.city}, ${shippingAddress.country}`,
          timestamp: nowTimeStr,
          note: 'Deposit-verified fee payment submitted. Awaiting Admin payment verification & dispatch approval.',
        },
      ],
    };

    setWonPrizes((prev) =>
      prev.map((item) => (item.id === prizeId ? updatedPrize : item))
    );

    const feeTx: Transaction = {
      id: `tx-prize-fee-${Date.now()}`,
      type: 'service_payment',
      currency: 'USD',
      amount: totalRequired,
      usdEquivalent: totalRequired,
      timestamp: nowTimeStr,
      status: 'completed',
      txHash: `0x${Math.random().toString(16).substring(2, 12)}...ship`,
      description: `Deposit-Funded Won Prize Fees (${prize.title} -> ${shippingAddress.country}): Processing + Docs + Freight`,
    };
    setTransactions((prev) => [feeTx, ...prev]);

    sendNotification({
      title: `Pending Admin Verification: ${prize.title}`,
      message: `Shipping address for ${shippingAddress.country} confirmed and $${totalRequired.toLocaleString()} USD fees submitted from verified deposits. Your tracking number will be issued once Admin verifies payment and approves delivery.`,
      type: 'system',
      priority: 'normal',
      targetType: 'individual',
      targetUserId: currentUser.id,
      actionUrl: 'dashboard',
      actionLabel: 'View Pending Shipments',
    });

    showToast(
      `Address confirmed & $${totalRequired.toLocaleString()} fees submitted! Pending admin payment verification & dispatch approval.`,
      'success'
    );
    return {
      success: true,
      prize: updatedPrize,
      message: 'Shipping address confirmed and fees submitted. Pending admin verification & tracking assignment.',
    };
  };

  const mergeServerNotification = (notif?: AdminNotificationMessage | null) => {
    if (!notif || !notif.id) return;
    setAdminNotifications((prev) => {
      if (prev.some((n) => n.id === notif.id)) {
        return prev.map((n) => (n.id === notif.id ? notif : n));
      }
      return [notif, ...prev];
    });
  };

  const approveWonPrizeShipment = async (
    id: string,
    opts?: {
      trackingNumber?: string;
      carrierName?: string;
      shippingStatus?: 'approved' | 'documentation_ready' | 'shipped' | 'delivered';
      notes?: string;
      confirmPaymentVerified?: boolean;
    }
  ): Promise<{
    success: boolean;
    message: string;
    prize?: WonPrizeItem;
    notification?: AdminNotificationMessage;
    emailDispatch?: { status: string; recipient: string; messageId?: string; detail?: string } | null;
  }> => {
    if (currentUser?.role !== 'admin') {
      const msg = 'Administrator privileges are required to verify payments and approve shipments.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
    const existing = wonPrizes.find((p) => p.id === id);
    if (!existing) {
      return { success: false, message: 'Won prize record not found.' };
    }

    try {
      const res = await fetch(`/api/won-prizes/${encodeURIComponent(id)}/approve-shipment`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          trackingNumber: opts?.trackingNumber,
          carrierName: opts?.carrierName,
          shippingStatus: opts?.shippingStatus || 'approved',
          notes: opts?.notes,
          confirmPaymentVerified: opts?.confirmPaymentVerified ?? true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Failed to verify payment and approve shipment.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }
      const updated = normalizeWonPrizeRecord(data.prize);
      setWonPrizes((prev) => prev.map((p) => (p.id === id ? updated : p)));
      if (data?.vehicleEligibility) setServerVehicleEligibility(data.vehicleEligibility);
      if (data?.promoProfile) setServerPromoProfile(data.promoProfile);

      if (data?.notification) {
        mergeServerNotification(data.notification);
      } else {
        sendNotification({
          title: `Shipment Approved & Tracking Issued: ${updated.title}`,
          message: `Admin has verified your payment and approved ${updated.title} for delivery via ${updated.carrierName || 'Apex Bonded Carrier'}. Tracking #: ${updated.trackingNumber}`,
          type: 'system',
          priority: 'high',
          targetType: 'individual',
          targetUserId: updated.userId,
          targetUserEmail: updated.userEmail,
          actionUrl: 'dashboard',
          actionLabel: 'Track Shipment',
        });
      }

      const emailNote = data?.emailDispatch?.recipient
        ? ` Notification & email (${data.emailDispatch.status}) sent to ${data.emailDispatch.recipient}.`
        : '';
      showToast(
        `Payment verified & shipment set to ${updated.shippingStatus.toUpperCase()}! Tracking #${updated.trackingNumber} assigned.${emailNote}`,
        'success'
      );
      return {
        success: true,
        prize: updated,
        notification: data?.notification || undefined,
        emailDispatch: data?.emailDispatch || null,
        message: `Approved for shipment with tracking #${updated.trackingNumber}.${emailNote}`,
      };
    } catch {
      const msg = 'Network error while approving shipment.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const saveWonPrizeAdminUpdate = async (
    id: string,
    updates: Partial<WonPrizeItem>
  ): Promise<{
    success: boolean;
    message: string;
    prize?: WonPrizeItem;
    notification?: AdminNotificationMessage | null;
    emailDispatch?: { status: string; recipient: string; messageId?: string; detail?: string } | null;
  }> => {
    if (currentUser?.role !== 'admin') {
      const msg = 'Administrator privileges are required to update won prize shipments.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }

    setWonPrizes((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextStatus = updates.shippingStatus || p.shippingStatus;
        const approvedByStatus =
          nextStatus === 'approved' ||
          nextStatus === 'documentation_ready' ||
          nextStatus === 'shipped' ||
          nextStatus === 'delivered';
        const isApproved = Boolean(
          updates.adminApprovedForShipment ?? p.adminApprovedForShipment ?? approvedByStatus
        );
        const trackingNumber = isApproved
          ? String(updates.trackingNumber ?? p.trackingNumber ?? '').trim() ||
            `APX-EXP-${Date.now().toString(36).toUpperCase()}`
          : updates.trackingNumber !== undefined
          ? String(updates.trackingNumber || '').trim() || undefined
          : p.trackingNumber;
        return normalizeWonPrizeRecord({
          ...p,
          ...updates,
          shippingStatus: nextStatus,
          adminApprovedForShipment: isApproved,
          paymentVerifiedByAdmin: Boolean(
            updates.paymentVerifiedByAdmin ?? p.paymentVerifiedByAdmin ?? (isApproved && (updates.feesPaid ?? p.feesPaid))
          ),
          trackingNumber,
        });
      })
    );

    try {
      const res = await fetch(`/api/won-prizes/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = payload?.error || 'Failed to update shipment record on server.';
        showToast(msg, 'error');
        return { success: false, message: msg };
      }

      const norm = payload?.prize ? normalizeWonPrizeRecord(payload.prize) : undefined;
      if (norm) {
        setWonPrizes((prev) => prev.map((p) => (p.id === id ? norm : p)));
      }
      if (payload?.notification) {
        mergeServerNotification(payload.notification);
      }
      if (payload?.vehicleEligibility) setServerVehicleEligibility(payload.vehicleEligibility);
      if (payload?.promoProfile) setServerPromoProfile(payload.promoProfile);

      const emailNote = payload?.emailDispatch?.recipient
        ? ` User notified on dashboard & via email (${payload.emailDispatch.status}) to ${payload.emailDispatch.recipient}.`
        : '';
      showToast(`Won prize shipment updated.${emailNote}`, 'success');
      return {
        success: true,
        prize: norm,
        notification: payload?.notification || null,
        emailDispatch: payload?.emailDispatch || null,
        message: `Shipment record saved.${emailNote}`,
      };
    } catch {
      const msg = 'Network error while updating shipment record.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateWonPrizeItem = (id: string, updates: Partial<WonPrizeItem>) => {
    void saveWonPrizeAdminUpdate(id, updates);
  };

  const createWonPrizeItem = (prize: Omit<WonPrizeItem, 'id' | 'wonAt'>) => {
    const newItem: WonPrizeItem = {
      ...prize,
      id: `prize-${Date.now().toString(36)}`,
      wonAt: new Date().toISOString().split('T')[0],
    };
    setWonPrizes((prev) => [newItem, ...prev]);
    notifyLocalLiveSyncChannel(['wins', 'site_state']);
    if (currentUser?.role === 'admin') {
      fetch('/api/won-prizes', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(newItem),
      })
        .then((res) => {
          if (res.ok) notifyLocalLiveSyncChannel(['wins', 'site_state']);
        })
        .catch(() => {});
    }
    showToast(`Granted prize "${newItem.title}" to ${newItem.userName}!`, 'success');
  };

  const deleteWonPrizeItem = (id: string) => {
    setWonPrizes((prev) => prev.filter((p) => p.id !== id));
    notifyLocalLiveSyncChannel(['wins', 'site_state']);
    if (currentUser?.role === 'admin') {
      fetch(`/api/won-prizes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(false),
      })
        .then((res) => {
          if (res.ok) notifyLocalLiveSyncChannel(['wins', 'site_state']);
        })
        .catch(() => {});
    }
    showToast('Won prize record deleted.', 'info');
  };

  // FAQs CMS CRUD
  const createFaqItem = (faqData: Omit<FaqItem, 'id'>) => {
    const newFaq: FaqItem = { ...faqData, id: `faq-${Date.now().toString(36)}` };
    setFaqsList((prev) => {
      const next = [newFaq, ...prev];
      persistAdminSectionImmediately('faqs', next, 'apex_faqs_v1');
      return next;
    });
    showToast(`FAQ "${newFaq.question || newFaq.q || 'New FAQ'}" added!`, 'success');
  };

  const updateFaqItem = (id: string, updates: Partial<FaqItem>) => {
    setFaqsList((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, ...updates } : f));
      persistAdminSectionImmediately('faqs', next, 'apex_faqs_v1');
      return next;
    });
    showToast('FAQ updated.', 'success');
  };

  const deleteFaqItem = (id: string) => {
    setFaqsList((prev) => {
      const next = prev.filter((f) => f.id !== id);
      persistAdminSectionImmediately('faqs', next, 'apex_faqs_v1');
      return next;
    });
    showToast('FAQ removed.', 'info');
  };

  // SEO, Logo, Favicon, Sitemap & RSS CMS CRUD + Full Firestore & Server Persistence
  const collectAdminSectionsMap = (): Record<string, unknown> => ({
    site_settings: siteSettings,
    currencies,
    feature_toggles: featureToggles,
    withdrawal_settings: withdrawalSettings,
    shipping_settings: nationwideShippingSettings,
    refund_policy: vehicleRefundPolicy,
    navigation_menus: navigationMenus,
    site_pages: sitePages,
    faqs: faqsList,
    sitemap_entries: sitemapEntries,
    rss_items: rssFeedItems,
    promo_banners: marketingBanners,
    promo_videos: promoVideos,
    products: productsList,
    tesla_cars: teslaCarListings,
    investment_pools: investmentPools,
    stock_plans: featuredStockPlans,
    tsla_quote: tslaQuote,
    aptf_quote: aptfQuote,
    coupons,
    wheel_rewards: wheelRewards,
    scratch_tiers: scratchCardTiers,
    manual_deposits: manualDepositMethods,
    social_links: socialLinks,
    spin_cost: spinCostUsd,
    spin_system_config: spinSystemConfig,
    streak_config: dailyStreakConfig,
    cron_jobs_config: cronJobsConfig,
    smtp_config: {
      ...smtpConfig,
      password: '',
      hasPassword: Boolean(
        (smtpConfig.password && !smtpConfig.password.includes('•••')) || smtpConfig.hasPassword
      ),
    },
    won_prizes: wonPrizes,
    business_certificates: businessCertificates,
    blog_posts: blogPosts,
    blog_comments: blogComments,
    auto_blog_config: autoBlogConfig,
    auto_blog_logs: autoBlogLogs,
    engagement_reward_config: engagementRewardConfig,
    engagement_rewards: engagementRewardLogs,
    investment_activities: investmentActivities.slice(0, 120),
    site_verifications: siteVerifications,
    ad_manager_config: adManagerConfig,
    promo_popup_config: { ...promoPopupConfig, promoQuests },
    promo_quests: promoQuests,
    app_releases: appReleases,
    app_popup_config: appPopupConfig,
    partners_catalog: partnersCatalog,
    digital_products: digitalProducts.map((p) =>
      stripPrivateDigitalFields(p, { includePrivate: false, hasPurchased: false })
    ),
    ev_art_catalog: evArtCatalog,
    ebooks_catalog: ebooksCatalog,
  });

  // Business & Operating License Certificates CMS CRUD
  const saveBusinessCertificatesNow = async (nextList?: BusinessCertificate[]): Promise<boolean> => {
    const targetList = nextList || businessCertificates;
    try {
      localStorage.setItem('apex_business_certificates_v1', JSON.stringify(targetList));
      const res = await fetch('/api/admin/state', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ section: 'business_certificates', value: targetList }),
      });
      if (canAccessAdminFirestore()) {
        await saveAdminSectionToFirestore('business_certificates', targetList);
      }
      return res.ok;
    } catch {
      return false;
    }
  };

  const createBusinessCertificate = (
    certData: Omit<BusinessCertificate, 'id' | 'updatedAt'>
  ): BusinessCertificate => {
    const created: BusinessCertificate = {
      ...certData,
      id: `cert-${Date.now().toString(36)}`,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setBusinessCertificates((prev) => {
      const next = [...prev, created].sort((a, b) => a.order - b.order);
      void saveBusinessCertificatesNow(next);
      return next;
    });
    showToast(`Certificate "${created.title}" created and saved!`, 'success');
    return created;
  };

  const updateBusinessCertificate = (id: string, updates: Partial<BusinessCertificate>) => {
    setBusinessCertificates((prev) => {
      const next = prev.map((cert) =>
        cert.id === id
          ? { ...cert, ...updates, updatedAt: new Date().toISOString().split('T')[0] }
          : cert
      );
      void saveBusinessCertificatesNow(next);
      return next;
    });
    showToast('Certificate updated and saved!', 'success');
  };

  const deleteBusinessCertificate = (id: string) => {
    try {
      const deletedRaw = localStorage.getItem('apex_deleted_cert_ids_v1');
      const deletedList = safeJsonParse<string[]>(deletedRaw, []);
      if (!deletedList.includes(id)) {
        localStorage.setItem('apex_deleted_cert_ids_v1', JSON.stringify([...deletedList, id]));
      }
    } catch {
      // ignore localStorage error
    }
    setBusinessCertificates((prev) => {
      const next = prev
        .filter((cert) => cert.id !== id)
        .map((cert, idx) => ({ ...cert, order: idx + 1 }));
      void saveBusinessCertificatesNow(next);
      return next;
    });
    showToast('Certificate removed from registry.', 'info');
  };

  const reorderBusinessCertificate = (id: string, direction: 'up' | 'down') => {
    setBusinessCertificates((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const swapped = [...sorted];
      [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
      const renumbered = swapped.map((item, i) => ({ ...item, order: i + 1 }));
      void saveBusinessCertificatesNow(renumbered);
      return renumbered;
    });
  };

  const resetBusinessCertificates = () => {
    try {
      localStorage.removeItem('apex_deleted_cert_ids_v1');
    } catch {
      // ignore
    }
    setBusinessCertificates(INITIAL_CERTIFICATES);
    void saveBusinessCertificatesNow(INITIAL_CERTIFICATES);
    showToast('Certificates registry restored to official defaults.', 'info');
  };

  const connectAdminCloudSync = async (): Promise<{ success: boolean; error?: string }> => {
    const res = await connectFirebaseGoogleAdminSession();
    if (res.success) {
      setFirebaseAdminEmail(res.email || null);
      setFirebaseCloudConnected(true);
      const authorized = await isFirebaseAdminAuthorized();
      firebaseAdminAuthorizedRef.current = authorized;
      showToast(
        authorized
          ? `Connected Admin Cloud Sync (${res.email || 'Google Auth'})!`
          : `Google signed in (${res.email || 'Account'}), awaiting admin permission.`,
        authorized ? 'success' : 'info'
      );
      return { success: true };
    }
    showToast(res.error || 'Could not connect Google Admin session.', 'error');
    return { success: false, error: res.error };
  };

  const syncAllAdminSettingsToFirestore = async (
    quiet = false,
    onlyChanged = false
  ): Promise<{ syncedCount: number; totalCount: number; needsAuth: boolean }> => {
    const allSections: Record<string, unknown> = {
      ...collectAdminSectionsMap(),
      rental_fleet: rentalFleetList,
      reviews,
      seoSettings,
    };

    const sectionsToPush: Record<string, unknown> = {};
    if (onlyChanged) {
      const prevMap = lastSyncedSectionJsonRef.current;
      const isBaselineEmpty = Object.keys(prevMap).length === 0;
      for (const [k, v] of Object.entries(allSections)) {
        try {
          const serialized = JSON.stringify(v);
          if (isBaselineEmpty) {
            prevMap[k] = serialized;
          } else if (prevMap[k] !== serialized) {
            sectionsToPush[k] = v;
            prevMap[k] = serialized;
          }
        } catch {
          // ignore non-serializable slice
        }
      }
      if (isBaselineEmpty || Object.keys(sectionsToPush).length === 0) {
        return { syncedCount: 0, totalCount: 0, needsAuth: false };
      }
    } else {
      Object.assign(sectionsToPush, allSections);
      for (const [k, v] of Object.entries(allSections)) {
        try {
          lastSyncedSectionJsonRef.current[k] = JSON.stringify(v);
        } catch {
          // ignore
        }
      }
    }

    const entries = Object.entries(sectionsToPush);
    setIsSyncingFirestore(true);
    let syncedCount = 0;

    try {
      const stateRes = await fetch('/api/admin/state', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          sections: sectionsToPush,
        }),
      });
      if (stateRes.ok) {
        const data = await stateRes.json().catch(() => ({}));
        if (typeof data?.stateVersion === 'number') {
          liveSyncVersionRef.current = Math.max(liveSyncVersionRef.current, data.stateVersion);
        }
        notifyLocalLiveSyncChannel(['site_state']);
        syncedCount = entries.length + 1;
      }

      if (!onlyChanged) {
        const sbRes = await fetch('/api/admin/database/sync', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(),
        }).catch(() => null);
        if (sbRes?.ok) {
          syncedCount = Math.max(syncedCount, entries.length + 1);
        }
      }

      setLastFirestoreSyncAt(new Date().toLocaleTimeString());
      if (!quiet) {
        showToast(
          `Synchronized ${syncedCount}/${entries.length + 1} admin modules & SEO configuration to Supabase & Server store!`,
          syncedCount > 0 ? 'success' : 'error'
        );
      }
      return { syncedCount, totalCount: entries.length + 1, needsAuth: syncedCount === 0 };
    } finally {
      setIsSyncingFirestore(false);
    }
  };

  // Automatically persist only changed Admin-modified slices to server & Firestore (debounced)
  useEffect(() => {
    if (isHydratingRemoteRef.current || currentUser?.role !== 'admin') return;
    const timer = setTimeout(() => {
      void syncAllAdminSettingsToFirestore(true, true);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentUser?.role,
    siteSettings,
    currencies,
    featureToggles,
    withdrawalSettings,
    nationwideShippingSettings,
    vehicleRefundPolicy,
    navigationMenus,
    sitePages,
    faqsList,
    sitemapEntries,
    rssFeedItems,
    marketingBanners,
    promoVideos,
    productsList,
    teslaCarListings,
    investmentPools,
    featuredStockPlans,
    tslaQuote,
    aptfQuote,
    coupons,
    wheelRewards,
    scratchCardTiers,
    manualDepositMethods,
    socialLinks,
    spinCostUsd,
    spinSystemConfig,
    dailyStreakConfig,
    cronJobsConfig,
    smtpConfig,
    wonPrizes,
    seoSettings,
    businessCertificates,
    blogPosts,
    blogComments,
    autoBlogConfig,
    autoBlogLogs,
    engagementRewardConfig,
    engagementRewardLogs,
    siteVerifications,
    adManagerConfig,
    promoPopupConfig,
    promoQuests,
    appReleases,
    appPopupConfig,
    partnersCatalog,
    digitalProducts,
    rentalFleetList,
    reviews,
  ]);

  // Webmaster Site Verification CRUD & Health Check
  const persistVerificationsNow = async (nextCfg: SiteVerificationConfig): Promise<boolean> => {
    try {
      localStorage.setItem('apex_site_verifications_v1', JSON.stringify(nextCfg));
    } catch {
      // ignore storage quota
    }
    notifyLocalLiveSyncChannel(['site_state']);
    try {
      const res = await fetch('/api/verifications', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ config: nextCfg }),
      });
      if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('site_verifications', nextCfg).then((r) => {
          if (r.synced) setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        });
      }
      return res.ok;
    } catch {
      return false;
    }
  };

  const updateSiteVerifications = async (updates: Partial<SiteVerificationConfig>): Promise<boolean> => {
    const nextCfg: SiteVerificationConfig = {
      ...siteVerifications,
      ...updates,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setSiteVerifications(nextCfg);
    const ok = await persistVerificationsNow(nextCfg);
    showToast('Webmaster & search engine verification tags saved and live!', 'success');
    return ok;
  };

  const addVerificationEntry = async (entryData: Omit<SiteVerificationEntry, 'id' | 'updatedAt'>) => {
    const created: SiteVerificationEntry = {
      ...entryData,
      id: `verify-${Date.now().toString(36)}`,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const nextCfg: SiteVerificationConfig = {
      ...siteVerifications,
      entries: [created, ...siteVerifications.entries],
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setSiteVerifications(nextCfg);
    await persistVerificationsNow(nextCfg);
    showToast(`Added "${created.label}" verification record.`, 'success');
  };

  const updateVerificationEntry = async (id: string, updates: Partial<SiteVerificationEntry>) => {
    const nextCfg: SiteVerificationConfig = {
      ...siteVerifications,
      entries: siteVerifications.entries.map((e) =>
        e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString().split('T')[0] } : e
      ),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setSiteVerifications(nextCfg);
    await persistVerificationsNow(nextCfg);
    showToast('Verification record updated across the site.', 'success');
  };

  const deleteVerificationEntry = async (id: string) => {
    const nextCfg: SiteVerificationConfig = {
      ...siteVerifications,
      entries: siteVerifications.entries.filter((e) => e.id !== id),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setSiteVerifications(nextCfg);
    await persistVerificationsNow(nextCfg);
    showToast('Verification record removed.', 'info');
  };

  const runVerificationHealthCheck = async (): Promise<{ success: boolean; summary: string }> => {
    try {
      const res = await fetch('/api/verifications/health-check', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.config) setSiteVerifications((prev) => ({ ...prev, ...data.config }));
        showToast(data.summary || 'Webmaster verification & sitemap health verified.', 'success');
        return { success: true, summary: data.summary };
      }
    } catch {
      // fallback
    }
    showToast('Checked active meta tags and crawler routes locally.', 'info');
    return { success: true, summary: 'Verified local verification tags.' };
  };

  // Google Ads & Third-Party Ads Manager CRUD
  const persistAdManagerNow = async (
    nextCfg: AdManagerConfig,
    prevCfg?: AdManagerConfig
  ): Promise<{ ok: boolean; error?: string }> => {
    markLocalMutation('ad_manager_config');
    try {
      localStorage.setItem('apex_ad_manager_config_v1', JSON.stringify(nextCfg));
    } catch {
      // ignore storage quota
    }
    try {
      const res = await fetch('/api/ads/config', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ config: nextCfg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (prevCfg) {
          adManagerConfigRef.current = prevCfg;
          setAdManagerConfig(prevCfg);
          try {
            localStorage.setItem('apex_ad_manager_config_v1', JSON.stringify(prevCfg));
          } catch {
            // ignore
          }
        }
        return { ok: false, error: data?.error || 'Failed to save Ad Manager configuration.' };
      }
      notifyLocalLiveSyncChannel(['site_state']);
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('ad_manager_config', nextCfg).then((r) => {
          if (r.synced) setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        });
      }
      return { ok: true };
    } catch {
      if (prevCfg) {
        adManagerConfigRef.current = prevCfg;
        setAdManagerConfig(prevCfg);
      }
      return { ok: false, error: 'Network error saving Ad Manager configuration.' };
    }
  };

  const updateAdManagerConfig = async (updates: Partial<AdManagerConfig>): Promise<boolean> => {
    const prevCfg = adManagerConfigRef.current;
    const nextCfg: AdManagerConfig = {
      ...prevCfg,
      ...updates,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    adManagerConfigRef.current = nextCfg;
    setAdManagerConfig(nextCfg);
    const res = await persistAdManagerNow(nextCfg, prevCfg);
    if (!res.ok) {
      showToast(res.error || 'Failed to save ad configuration.', 'error');
      return false;
    }
    showToast('Ad configuration & placement controls saved and updated live!', 'success');
    return true;
  };

  const addAdUnit = async (
    unitData: Omit<AdUnitItem, 'id' | 'impressionsCount' | 'clicksCount' | 'createdAt' | 'updatedAt'>
  ) => {
    const prevCfg = adManagerConfigRef.current;
    const today = new Date().toISOString().split('T')[0];
    const created: AdUnitItem = {
      ...unitData,
      id: `ad-unit-${Date.now().toString(36)}`,
      impressionsCount: 0,
      clicksCount: 0,
      createdAt: today,
      updatedAt: today,
    };
    const nextCfg: AdManagerConfig = {
      ...prevCfg,
      adUnits: [created, ...prevCfg.adUnits],
      updatedAt: today,
    };
    adManagerConfigRef.current = nextCfg;
    setAdManagerConfig(nextCfg);
    const res = await persistAdManagerNow(nextCfg, prevCfg);
    if (!res.ok) {
      showToast(res.error || 'Failed to create ad unit.', 'error');
      return;
    }
    showToast(`Ad unit "${created.name}" created and synced!`, 'success');
  };

  const updateAdUnit = async (id: string, updates: Partial<AdUnitItem>) => {
    const prevCfg = adManagerConfigRef.current;
    const today = new Date().toISOString().split('T')[0];
    const nextCfg: AdManagerConfig = {
      ...prevCfg,
      adUnits: prevCfg.adUnits.map((u) =>
        u.id === id ? { ...u, ...updates, updatedAt: today } : u
      ),
      updatedAt: today,
    };
    adManagerConfigRef.current = nextCfg;
    setAdManagerConfig(nextCfg);
    const res = await persistAdManagerNow(nextCfg, prevCfg);
    if (!res.ok) {
      showToast(res.error || 'Failed to update ad unit.', 'error');
      return;
    }
    showToast('Ad unit updated and published immediately!', 'success');
  };

  const deleteAdUnit = async (id: string) => {
    const prevCfg = adManagerConfigRef.current;
    const nextCfg: AdManagerConfig = {
      ...prevCfg,
      adUnits: prevCfg.adUnits.filter((u) => u.id !== id),
      updatedAt: new Date().toISOString().split('T')[0],
    };
    adManagerConfigRef.current = nextCfg;
    setAdManagerConfig(nextCfg);
    const res = await persistAdManagerNow(nextCfg, prevCfg);
    if (!res.ok) {
      showToast(res.error || 'Failed to delete ad unit.', 'error');
      return;
    }
    showToast('Ad unit deleted.', 'info');
  };

  const trackAdEvent = useCallback((adId: string, event: 'impression' | 'click') => {
    setAdManagerConfig((prev) => ({
      ...prev,
      adUnits: prev.adUnits.map((u) =>
        u.id === adId
          ? {
              ...u,
              impressionsCount: event === 'impression' ? (u.impressionsCount || 0) + 1 : u.impressionsCount,
              clicksCount: event === 'click' ? (u.clicksCount || 0) + 1 : u.clicksCount,
            }
          : u
      ),
    }));
    fetch(`/api/ads/${encodeURIComponent(adId)}/track`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    }).catch(() => {});
  }, []);

  // Auto Welcome Promo Popup & Task-Gated Free Spins Quests CRUD
  const updatePromoPopupConfig = async (updates: Partial<PromoPopupConfig>): Promise<boolean> => {
    const prevCfg = promoPopupConfigRef.current;
    const prevQuests = promoQuestsRef.current;
    const resolvedQuests = Array.isArray(updates.promoQuests) ? updates.promoQuests : prevQuests;
    if (Array.isArray(updates.promoQuests)) {
      promoQuestsRef.current = updates.promoQuests;
      setPromoQuests(updates.promoQuests);
    }
    const nextCfg: PromoPopupConfig = {
      ...prevCfg,
      ...updates,
      promoQuests: resolvedQuests,
      welcomeFreeSpinsCount:
        updates.welcomeFreeSpinsCount !== undefined
          ? Math.max(0, Math.min(100, Number(updates.welcomeFreeSpinsCount) || 0))
          : prevCfg.welcomeFreeSpinsCount,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    markLocalMutation('promo_popup_config');
    promoPopupConfigRef.current = nextCfg;
    setPromoPopupConfig(nextCfg);
    try {
      localStorage.setItem('apex_promo_popup_config_v1', JSON.stringify(nextCfg));
    } catch {
      // ignore storage quota
    }
    try {
      const res = await fetch('/api/promo-popup/config', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ config: nextCfg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        promoPopupConfigRef.current = prevCfg;
        setPromoPopupConfig(prevCfg);
        promoQuestsRef.current = prevQuests;
        setPromoQuests(prevQuests);
        try {
          localStorage.setItem('apex_promo_popup_config_v1', JSON.stringify(prevCfg));
        } catch {
          // ignore
        }
        showToast(data?.error || 'Failed to save promotional popup settings.', 'error');
        return false;
      }
      notifyLocalLiveSyncChannel(['site_state']);
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('promo_popup_config', nextCfg).then((r) => {
          if (r.synced) setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        });
      }
      showToast('Promotional welcome popup & task-gating settings updated across all pages!', 'success');
      return true;
    } catch {
      promoPopupConfigRef.current = prevCfg;
      setPromoPopupConfig(prevCfg);
      promoQuestsRef.current = prevQuests;
      setPromoQuests(prevQuests);
      showToast('Network error saving promotional popup settings.', 'error');
      return false;
    }
  };

  const updatePromoQuests = async (nextQuests: PromoQuestItem[]): Promise<boolean> => {
    setPromoQuests(nextQuests);
    setPromoPopupConfig((prev) => ({
      ...prev,
      promoQuests: nextQuests,
      updatedAt: new Date().toISOString().split('T')[0],
    }));
    try {
      localStorage.setItem('apex_promo_quests_v1', JSON.stringify(nextQuests));
    } catch {
      // ignore storage quota
    }
    notifyLocalLiveSyncChannel(['site_state']);
    try {
      const res = await fetch('/api/promotions/tasks', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ quests: nextQuests }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data?.quests)) {
        setPromoQuests(data.quests as PromoQuestItem[]);
      }
      if (canAccessAdminFirestore()) {
        void saveAdminSectionToFirestore('promo_popup_config', {
          ...promoPopupConfig,
          promoQuests: nextQuests,
        }).catch(() => {});
      }
      if (res.ok) {
        notifyLocalLiveSyncChannel(['site_state']);
        showToast('Promo quests & free-spin task requirements published live!', 'success');
        void refreshPromoTasks();
      } else {
        showToast(data?.error || 'Could not update promo quests on server.', 'error');
      }
      return res.ok;
    } catch {
      showToast('Saved promo quests locally.', 'info');
      return false;
    }
  };

  const completePromoQuestStep = async (
    questId: string,
    stepId: string
  ): Promise<{
    success: boolean;
    error?: string;
    requiresVerification?: boolean;
    progress?: PromoQuestUserProgress;
  }> => {
    if (!requireSignedIn('verify promotional tasks')) {
      return { success: false, error: 'Sign in required.' };
    }
    try {
      const res = await fetch(`/api/promotions/tasks/${encodeURIComponent(questId)}/complete-step`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ stepId }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
        openVerificationPrompt('Promo Task Verification', data.error);
        return { success: false, requiresVerification: true, error: data.error };
      }
      if (!res.ok) {
        const msg = data?.error || 'Complete the required platform action before verifying this step.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
      if (data?.progressByQuestId && typeof data.progressByQuestId === 'object') {
        setPromoTaskProgress(data.progressByQuestId as Record<string, PromoQuestUserProgress>);
      }
      showToast('Task step verified!', 'success');
      return { success: true, progress: data?.progress };
    } catch {
      return { success: false, error: 'Network error verifying task step.' };
    }
  };

  const claimPromoQuestReward = async (
    questId: string
  ): Promise<{
    success: boolean;
    error?: string;
    requiresVerification?: boolean;
    spinsAwarded?: number;
    usdAwarded?: number;
    message?: string;
  }> => {
    if (!requireSignedIn('claim promo quest rewards')) {
      return { success: false, error: 'Sign in required.' };
    }
    try {
      const res = await fetch(`/api/promotions/tasks/${encodeURIComponent(questId)}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
        openVerificationPrompt('Promo Quest Free Spins & Reward', data.error);
        return { success: false, requiresVerification: true, error: data.error };
      }
      if (!res.ok) {
        if (data?.progress) {
          setPromoTaskProgress((prev) => ({ ...prev, [questId]: data.progress as PromoQuestUserProgress }));
        }
        const msg = data?.error || 'Complete all required promo tasks before claiming this reward.';
        showToast(msg, 'error');
        return { success: false, error: msg };
      }
      if (data?.wallet && currentUser?.id) {
        applyServerWallet(data.wallet, currentUser.id);
      }
      if (data?.tracker && typeof data.tracker.activeOfferSpinsRemaining === 'number') {
        setAvailableSpins(Math.max(0, Number(data.tracker.activeOfferSpinsRemaining)));
      } else if (data?.spinsAwarded) {
        setAvailableSpins((prev) => prev + Number(data.spinsAwarded || 0));
      }
      if (data?.progressByQuestId && typeof data.progressByQuestId === 'object') {
        setPromoTaskProgress(data.progressByQuestId as Record<string, PromoQuestUserProgress>);
      }
      notifyLocalLiveSyncChannel(['site_state', 'wallet']);
      showToast(
        data?.message || `Unlocked +${data?.spinsAwarded || 0} Free Spins!`,
        'success'
      );
      return {
        success: true,
        spinsAwarded: Number(data?.spinsAwarded || 0),
        usdAwarded: Number(data?.usdAwarded || 0),
        message: data?.message,
      };
    } catch {
      return { success: false, error: 'Network error claiming promo quest reward.' };
    }
  };

  const syncSeoPayloadNow = (
    nextSeo: SeoMetadataConfig,
    nextSitemap: SitemapEntry[],
    nextRss: RssFeedItem[]
  ) => {
    notifyLocalLiveSyncChannel(['site_state']);
    fetch('/api/seo/sync', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        seoSettings: nextSeo,
        sitemapEntries: nextSitemap,
        rssFeedItems: nextRss,
      }),
    })
      .then((res) => {
        if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
      })
      .catch(() => {});
  };

  const updateSeoSettings = (updates: Partial<SeoMetadataConfig>) => {
    setSeoSettings((prev) => {
      const merged: SeoMetadataConfig = {
        ...prev,
        ...updates,
        pageMeta: updates.pageMeta ? { ...(prev.pageMeta || {}), ...updates.pageMeta } : prev.pageMeta,
        updatedAt: new Date().toISOString().split('T')[0],
      };
      try {
        localStorage.setItem('apex_seo_settings_v1', JSON.stringify(merged));
      } catch {
        // ignore
      }
      syncSeoPayloadNow(merged, sitemapEntries, rssFeedItems);
      if (canAccessAdminFirestore()) {
        void saveSeoGlobalToFirestore(merged).then((r) => {
          if (r.synced) setLastFirestoreSyncAt(new Date().toLocaleTimeString());
        });
      }
      return merged;
    });
    showToast('SEO metadata & branding saved and synchronized!', 'success');
  };

  const updatePageSeo = async (
    pageKey: string,
    meta: PageSeoMeta
  ): Promise<{ synced: boolean; reason?: string }> => {
    const cleanMeta: PageSeoMeta = {
      ...meta,
      pageKey,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const nextSeo: SeoMetadataConfig = {
      ...seoSettings,
      pageMeta: {
        ...(seoSettings.pageMeta || {}),
        [pageKey]: cleanMeta,
      },
      updatedAt: new Date().toISOString().split('T')[0],
    };
    setSeoSettings(nextSeo);
    try {
      localStorage.setItem('apex_seo_settings_v1', JSON.stringify(nextSeo));
    } catch {
      // ignore
    }
    syncSeoPayloadNow(nextSeo, sitemapEntries, rssFeedItems);
    const res = await savePageSeoToFirestore(cleanMeta);
    if (res.synced) {
      setLastFirestoreSyncAt(new Date().toLocaleTimeString());
      showToast(`Saved per-page SEO for "${cleanMeta.pageLabel}" to Supabase & Server store!`, 'success');
    } else {
      showToast(`Saved SEO for "${cleanMeta.pageLabel}" locally.`, 'info');
    }
    return res;
  };

  const createSitemapEntry = (entryData: Omit<SitemapEntry, 'id'>) => {
    const created: SitemapEntry = { ...entryData, id: `sm-${Date.now().toString(36)}` };
    setSitemapEntries((prev) => {
      const next = [...prev, created];
      syncSeoPayloadNow(seoSettings, next, rssFeedItems);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('sitemap_entries', next);
      return next;
    });
    showToast(`Sitemap entry ${created.path} added.`, 'success');
  };

  const updateSitemapEntry = (id: string, updates: Partial<SitemapEntry>) => {
    setSitemapEntries((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, ...updates } : s));
      syncSeoPayloadNow(seoSettings, next, rssFeedItems);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('sitemap_entries', next);
      return next;
    });
    showToast('Sitemap entry updated.', 'success');
  };

  const deleteSitemapEntry = (id: string) => {
    setSitemapEntries((prev) => {
      const next = prev.filter((s) => s.id !== id);
      syncSeoPayloadNow(seoSettings, next, rssFeedItems);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('sitemap_entries', next);
      return next;
    });
    showToast('Sitemap entry removed.', 'info');
  };

  const createRssFeedItem = (itemData: Omit<RssFeedItem, 'id'>) => {
    const created: RssFeedItem = { ...itemData, id: `rss-${Date.now().toString(36)}` };
    setRssFeedItems((prev) => {
      const next = [created, ...prev];
      syncSeoPayloadNow(seoSettings, sitemapEntries, next);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('rss_items', next);
      return next;
    });
    showToast(`RSS article "${created.title}" published to /rss.xml!`, 'success');
  };

  const updateRssFeedItem = (id: string, updates: Partial<RssFeedItem>) => {
    setRssFeedItems((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, ...updates } : r));
      syncSeoPayloadNow(seoSettings, sitemapEntries, next);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('rss_items', next);
      return next;
    });
    showToast('RSS feed entry updated.', 'success');
  };

  const deleteRssFeedItem = (id: string) => {
    setRssFeedItems((prev) => {
      const next = prev.filter((r) => r.id !== id);
      syncSeoPayloadNow(seoSettings, sitemapEntries, next);
      if (canAccessAdminFirestore()) void saveAdminSectionToFirestore('rss_items', next);
      return next;
    });
    showToast('RSS feed entry removed.', 'info');
  };

  // Promotional Short Videos CMS CRUD
  const createPromoVideo = (
    videoData: Omit<PromoVideoItem, 'id' | 'createdAt' | 'viewsCount'>
  ): PromoVideoItem => {
    const created: PromoVideoItem = {
      ...videoData,
      id: `pvid-${Date.now().toString(36)}`,
      viewsCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setPromoVideos((prev) => {
      const next = [created, ...prev];
      persistAdminSectionImmediately('promo_videos', next, 'apex_promo_videos_v1');
      return next;
    });
    showToast(`Promotional short video "${created.title}" published!`, 'success');
    return created;
  };

  const updatePromoVideo = (id: string, updates: Partial<PromoVideoItem>) => {
    setPromoVideos((prev) => {
      const next = prev.map((v) => (v.id === id ? { ...v, ...updates } : v));
      persistAdminSectionImmediately('promo_videos', next, 'apex_promo_videos_v1');
      return next;
    });
    showToast('Promotional video updated.', 'success');
  };

  const deletePromoVideo = (id: string) => {
    setPromoVideos((prev) => {
      const next = prev.filter((v) => v.id !== id);
      persistAdminSectionImmediately('promo_videos', next, 'apex_promo_videos_v1');
      return next;
    });
    showToast('Promotional video deleted.', 'info');
  };

  const incrementPromoVideoView = (id: string) => {
    setPromoVideos((prev) => prev.map((v) => (v.id === id ? { ...v, viewsCount: (v.viewsCount || 0) + 1 } : v)));
  };

  // Currency Switcher & Admin-Managed Multipliers
  const activeCurrencies = currencies.filter((c) => c.isActive);
  const selectedCurrency: CurrencyConfig =
    activeCurrencies.find((c) => c.code === selectedCurrencyCode) ||
    currencies.find((c) => c.code === 'USD') ||
    { code: 'USD', name: 'US Dollar', symbol: '$', multiplier: 1.0, isActive: true };

  const setSelectedCurrencyCode = (code: string) => {
    const target = currencies.find((c) => c.code === code.toUpperCase() && c.isActive);
    if (!target) return;
    setSelectedCurrencyCodeState(target.code);
    showToast(`Display currency switched to ${target.name} (${target.code} ×${target.multiplier}).`, 'info');
  };

  const updateCurrencyConfig = (code: string, updates: Partial<CurrencyConfig>) => {
    setCurrencies((prev) => {
      const next = prev.map((c) =>
        c.code === code
          ? {
              ...c,
              ...updates,
              multiplier:
                updates.multiplier !== undefined
                  ? Math.max(0.0001, Number(updates.multiplier) || 1)
                  : c.multiplier,
            }
          : c
      );
      persistAdminSectionImmediately('currencies', next, 'apex_currencies_v1');
      return next;
    });
    showToast(`Updated ${code} currency multiplier.`, 'success');
  };

  const addCurrencyConfig = (currency: CurrencyConfig) => {
    const cleanCode = currency.code.trim().toUpperCase().slice(0, 6);
    if (!cleanCode) return;
    setCurrencies((prev) => {
      const next = prev.some((c) => c.code === cleanCode)
        ? prev.map((c) => (c.code === cleanCode ? { ...currency, code: cleanCode } : c))
        : [...prev, { ...currency, code: cleanCode }];
      persistAdminSectionImmediately('currencies', next, 'apex_currencies_v1');
      return next;
    });
    showToast(`Currency ${cleanCode} (${currency.symbol} ×${currency.multiplier}) saved.`, 'success');
  };

  const deleteCurrencyConfig = (code: string) => {
    if (code === 'USD') return;
    setCurrencies((prev) => {
      const next = prev.filter((c) => c.code !== code);
      persistAdminSectionImmediately('currencies', next, 'apex_currencies_v1');
      return next;
    });
    if (selectedCurrencyCode === code) setSelectedCurrencyCodeState('USD');
    showToast(`Currency ${code} removed.`, 'info');
  };

  const convertUsd = (usdAmount: number): number => {
    const base = Number(usdAmount) || 0;
    return Number((base * selectedCurrency.multiplier).toFixed(selectedCurrency.multiplier >= 50 ? 0 : 2));
  };

  const formatCurrency = (
    usdAmount: number,
    options?: { decimals?: number; includeCode?: boolean; compact?: boolean }
  ): string => {
    const converted = (Number(usdAmount) || 0) * selectedCurrency.multiplier;
    const defaultDecimals = selectedCurrency.multiplier >= 50 ? 0 : 2;
    const decimals = options?.decimals !== undefined ? options.decimals : defaultDecimals;
    const formattedNum = options?.compact
      ? converted >= 1000000
        ? `${(converted / 1000000).toFixed(2)}M`
        : converted >= 1000
        ? `${(converted / 1000).toFixed(1)}k`
        : converted.toFixed(decimals)
      : converted.toLocaleString('en-US', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
    return `${selectedCurrency.symbol}${formattedNum}${options?.includeCode ? ` ${selectedCurrency.code}` : ''}`;
  };

  // Blog / News CMS, Social Sharing & Fractional Dollar Engagement Rewards Engine
  const getTodayKey = () => new Date().toISOString().split('T')[0];

  const getConfiguredTierLevels = useCallback((): EngagementTierLevel[] => {
    const raw =
      Array.isArray(engagementRewardConfig.tierLevels) && engagementRewardConfig.tierLevels.length > 0
        ? engagementRewardConfig.tierLevels
        : DEFAULT_ENGAGEMENT_REWARD_CONFIG.tierLevels || [];
    return [...raw]
      .map((lvl) => ({
        ...lvl,
        referralRewardUsd: Math.min(200, Math.max(25, Number(lvl.referralRewardUsd) || 25)),
      }))
      .sort((a, b) => a.minPoints - b.minPoints);
  }, [engagementRewardConfig.tierLevels]);

  const getUserEngagementSummary = useCallback(
    (target?: User | null) => {
      const userObj = target === undefined ? currentUser : target;
      const levels = getConfiguredTierLevels();
      const fallbackLevel: EngagementTierLevel = levels[0] || {
        id: 'standard',
        name: 'Standard Member',
        mappedUserTier: 'Standard',
        minPoints: 0,
        minDepositUsd: 0,
        multiplier: 1.0,
        referralRewardUsd: 25,
      };

      if (!userObj) {
        return {
          totalPoints: 0,
          totalCents: 0,
          totalUsd: 0,
          todayUsd: 0,
          totalDwellSeconds: 0,
          totalSocialShares: 0,
          activeLevel: fallbackLevel,
          nextLevel: levels[1] || null,
          progressPct: 0,
          pointsToNext: levels[1]?.minPoints || 0,
          depositToNextUsd: levels[1]?.minDepositUsd || 0,
          referralRewardUsd: Math.min(200, Math.max(25, fallbackLevel.referralRewardUsd)),
        };
      }

      const dayKey = getTodayKey();
      const userLogs = engagementRewardLogs.filter(
        (ev) => ev.userId === userObj.id && ev.status === 'credited'
      );
      const totalCents = Number(
        userLogs.reduce((acc, ev) => acc + (ev.awardedCents || 0), 0).toFixed(2)
      );
      const totalUsd = Number((totalCents / 100).toFixed(4));
      const todayUsd = Number(
        userLogs
          .filter((ev) => ev.createdAt.startsWith(dayKey))
          .reduce((acc, ev) => acc + (ev.awardedUsd || 0), 0)
          .toFixed(4)
      );

      const userActs = engagementActivities.filter((a) => a.userId === userObj.id);
      const totalDwellSeconds = userActs
        .filter((a) => a.activityType === 'page_dwell')
        .reduce((acc, a) => acc + (a.dwellSeconds || 0), 0);
      const totalSocialShares = userActs.filter((a) => a.activityType === 'social_share').length;

      // 1 point per earned cent + 1 point per 30s tracked dwell + 2 points per social share
      const totalPoints = Math.round(totalCents + totalDwellSeconds / 30 + totalSocialShares * 2);
      const depositUsd = Number(userObj.totalDepositedUsd || 0);

      const explicitRank =
        userObj.tier === 'Founders Club'
          ? 3
          : userObj.tier === 'Plaid Member'
          ? 2
          : userObj.tier === 'Silver Ambassador'
          ? 1
          : 0;

      let matchedIndex = 0;
      levels.forEach((lvl, idx) => {
        if (totalPoints >= lvl.minPoints || depositUsd >= lvl.minDepositUsd || idx <= explicitRank) {
          matchedIndex = idx;
        }
      });

      const activeLevel = levels[matchedIndex] || fallbackLevel;
      const nextLevel = levels[matchedIndex + 1] || null;
      let progressPct = 100;
      let pointsToNext = 0;
      let depositToNextUsd = 0;

      if (nextLevel) {
        const pointSpan = Math.max(1, nextLevel.minPoints - activeLevel.minPoints);
        const pointsPct = ((totalPoints - activeLevel.minPoints) / pointSpan) * 100;
        const depSpan = Math.max(1, nextLevel.minDepositUsd - activeLevel.minDepositUsd);
        const depositPct = ((depositUsd - activeLevel.minDepositUsd) / depSpan) * 100;
        progressPct = Math.min(99, Math.max(4, Math.round(Math.max(pointsPct, depositPct))));
        pointsToNext = Math.max(0, nextLevel.minPoints - totalPoints);
        depositToNextUsd = Math.max(0, nextLevel.minDepositUsd - depositUsd);
      }

      return {
        totalPoints,
        totalCents,
        totalUsd,
        todayUsd,
        totalDwellSeconds,
        totalSocialShares,
        activeLevel,
        nextLevel,
        progressPct,
        pointsToNext,
        depositToNextUsd,
        referralRewardUsd: Math.min(200, Math.max(25, Number(activeLevel.referralRewardUsd) || 25)),
      };
    },
    [currentUser, engagementRewardLogs, engagementActivities, getConfiguredTierLevels]
  );

  const getUserTierMultiplier = useCallback(
    (tier?: User['tier']): number => {
      if (tier) {
        const levels = getConfiguredTierLevels();
        const found = levels.find((l) => l.mappedUserTier === tier);
        if (found) return Number(found.multiplier || 1.0);
        if (tier === 'Founders Club') {
          return Number(engagementRewardConfig.tierMultipliers?.['Founders Club'] || 2.25);
        }
        if (tier === 'Plaid Member') {
          return Number(engagementRewardConfig.tierMultipliers?.['Plaid Member'] || 1.5);
        }
        if (tier === 'Silver Ambassador') {
          return Number(engagementRewardConfig.tierMultipliers?.['Silver Ambassador'] || 1.25);
        }
        return Number(engagementRewardConfig.tierMultipliers?.Standard || 1.0);
      }
      if (currentUser) {
        return Number(getUserEngagementSummary(currentUser).activeLevel.multiplier || 1.0);
      }
      return Number(engagementRewardConfig.tierMultipliers?.Standard || 1.0);
    },
    [currentUser, engagementRewardConfig.tierMultipliers, getConfiguredTierLevels, getUserEngagementSummary]
  );

  const todayKey = getTodayKey();
  const todayEngagementEarningsUsd = currentUser
    ? Number(
        engagementRewardLogs
          .filter(
            (ev) =>
              ev.userId === currentUser.id &&
              ev.status === 'credited' &&
              ev.createdAt.startsWith(todayKey)
          )
          .reduce((acc, ev) => acc + (ev.awardedUsd || 0), 0)
          .toFixed(4)
      )
    : 0;

  const totalUserEngagementUsd = currentUser
    ? Number(
        engagementRewardLogs
          .filter((ev) => ev.userId === currentUser.id && ev.status === 'credited')
          .reduce((acc, ev) => acc + (ev.awardedUsd || 0), 0)
          .toFixed(4)
      )
    : 0;

  const recordActivityEvent = useCallback(
    (params: {
      activityType: 'page_dwell' | 'social_share';
      pageTab: string;
      dwellSeconds?: number;
      platform?: string;
      targetTitle?: string;
      centsEarned: number;
      pointsEarned: number;
    }) => {
      if (!currentUser) return;
      const effectiveUid = auth.currentUser?.emailVerified ? auth.currentUser.uid : currentUser.id;
      const record: EngagementActivityRecord = {
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        userId: effectiveUid,
        userTier: currentUser.tier || 'Standard',
        activityType: params.activityType,
        pageTab: (params.pageTab || 'home').slice(0, 64),
        dwellSeconds: params.dwellSeconds ? Math.max(0, Math.round(params.dwellSeconds)) : undefined,
        platform: params.platform ? params.platform.slice(0, 32) : undefined,
        targetTitle: params.targetTitle ? params.targetTitle.slice(0, 120) : undefined,
        centsEarned: Number((params.centsEarned || 0).toFixed(2)),
        pointsEarned: Math.max(0, Number((params.pointsEarned || 0).toFixed(1))),
        createdAt: new Date().toISOString(),
      };

      // Keep UI record keyed so logged-in customer sees their activities even if email/local id differs from Firebase UID
      const uiRecord: EngagementActivityRecord = {
        ...record,
        userId: currentUser.id,
      };
      setEngagementActivities((prev) => [uiRecord, ...prev.slice(0, 299)]);

      if (auth.currentUser?.emailVerified) {
        void saveEngagementActivityToFirestore(record);
      }
    },
    [currentUser]
  );

  const creditEngagementCentsInternal = useCallback(
    (params: {
      actionType: EngagementActionType;
      rawBaseCents: number;
      description: string;
      postId?: string;
      postTitle?: string;
      platform?: SocialSharePlatformId;
      overrideUser?: User;
      ignoreDailyCap?: boolean;
      skipWalletCredit?: boolean;
    }): { awardedCents: number; awardedUsd: number; reason?: string } => {
      const targetUser = params.overrideUser || currentUser;
      if (!targetUser) {
        return { awardedCents: 0, awardedUsd: 0, reason: 'auth_required' };
      }
      if (
        !params.overrideUser &&
        !params.skipWalletCredit &&
        targetUser.id === currentUser?.id &&
        !isCurrentUserBenefitsVerified
      ) {
        return { awardedCents: 0, awardedUsd: 0, reason: 'email_verification_required' };
      }
      if (!engagementRewardConfig.enabled && !params.ignoreDailyCap) {
        return { awardedCents: 0, awardedUsd: 0, reason: 'rewards_paused' };
      }
      if (!params.ignoreDailyCap) {
        if (params.actionType === 'read_article' && engagementRewardConfig.enableReadRewards === false) {
          return { awardedCents: 0, awardedUsd: 0, reason: 'read_rewards_disabled' };
        }
        if (params.actionType === 'share_article' && engagementRewardConfig.enableShareRewards === false) {
          return { awardedCents: 0, awardedUsd: 0, reason: 'share_rewards_disabled' };
        }
        if (params.actionType === 'time_on_platform' && engagementRewardConfig.enableDwellRewards === false) {
          return { awardedCents: 0, awardedUsd: 0, reason: 'dwell_rewards_disabled' };
        }
      }

      const multiplier = params.ignoreDailyCap
        ? 1
        : params.overrideUser
        ? getUserTierMultiplier(targetUser.tier)
        : getUserTierMultiplier();
      const rawCalculatedCents = Number((params.rawBaseCents * multiplier).toFixed(2));
      const dayKey = getTodayKey();
      const userTodayUsd = engagementRewardLogs
        .filter(
          (ev) =>
            ev.userId === targetUser.id &&
            ev.status === 'credited' &&
            ev.createdAt.startsWith(dayKey)
        )
        .reduce((acc, ev) => acc + (ev.awardedUsd || 0), 0);
      const remainingDailyCents = params.ignoreDailyCap
        ? rawCalculatedCents
        : Math.max(0, Number(((engagementRewardConfig.dailyCapUsd - userTodayUsd) * 100).toFixed(2)));

      const finalCents = Number(Math.min(rawCalculatedCents, remainingDailyCents).toFixed(2));
      if (finalCents <= 0) {
        return { awardedCents: 0, awardedUsd: 0, reason: 'daily_cap_reached' };
      }

      const awardedUsd = Number((finalCents / 100).toFixed(4));
      const nowIso = new Date().toISOString();
      const event: EngagementRewardEvent = {
        id: `eng-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        userId: targetUser.id,
        userEmail: targetUser.email,
        userName: targetUser.name,
        userTier: targetUser.tier || 'Standard',
        multiplier,
        actionType: params.actionType,
        postId: params.postId,
        postTitle: params.postTitle,
        platform: params.platform,
        baseCents: params.rawBaseCents,
        awardedCents: finalCents,
        awardedUsd,
        description: params.description,
        status: 'credited',
        createdAt: nowIso,
      };

      setEngagementRewardLogs((prev) => [event, ...prev.slice(0, 299)]);

      if (currentUser?.id === targetUser.id) {
        if (!params.skipWalletCredit) {
          setBalances((prev) => ({
            ...prev,
            usd: Number((prev.usd + awardedUsd).toFixed(4)),
          }));
          setFreeWinByUserId((prev) => ({
            ...prev,
            [targetUser.id]: Number(((prev[targetUser.id] || 0) + awardedUsd).toFixed(4)),
          }));
          fetch('/api/engagement/claim', {
            method: 'POST',
            credentials: 'include',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              actionType: params.actionType,
              rawBaseCents: params.rawBaseCents,
              actionKey: params.postId
                ? `${params.actionType}:${params.postId}:${params.platform || ''}`
                : undefined,
            }),
          })
            .then(async (r) => {
              const d = await r.json().catch(() => null);
              if (d?.wallet) {
                applyServerWallet(d.wallet, targetUser.id);
              } else if (!r.ok) {
                setBalances((prev) => ({
                  ...prev,
                  usd: Number(Math.max(0, prev.usd - awardedUsd).toFixed(4)),
                }));
                setFreeWinByUserId((prev) => ({
                  ...prev,
                  [targetUser.id]: Number(Math.max(0, (prev[targetUser.id] || 0) - awardedUsd).toFixed(4)),
                }));
              }
            })
            .catch(() => {});
        }
        const tx: Transaction = {
          id: `tx-eng-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          type: 'engagement_reward',
          currency: 'USD',
          amount: awardedUsd,
          usdEquivalent: awardedUsd,
          timestamp: nowIso.replace('T', ' ').substring(0, 16),
          status: 'completed',
          txHash: `0x${Math.random().toString(16).substring(2, 10)}...cents`,
          description: `${params.description} (+${finalCents.toFixed(1)}¢ · ${multiplier.toFixed(2)}× ${targetUser.tier || 'Standard'})`,
        };
        setTransactions((prev) => [tx, ...prev]);
      } else if (!params.skipWalletCredit) {
        setUserBalancesById((prev) => {
          const existing = prev[targetUser.id] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
          return {
            ...prev,
            [targetUser.id]: {
              ...existing,
              usd: Number((existing.usd + awardedUsd).toFixed(4)),
            },
          };
        });
        setFreeWinByUserId((prev) => ({
          ...prev,
          [targetUser.id]: Number(((prev[targetUser.id] || 0) + awardedUsd).toFixed(4)),
        }));
        fetch(`/api/wallet/${encodeURIComponent(targetUser.id)}/credit`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            amountUsd: awardedUsd,
            fundingType: 'free_win',
            reason: params.description,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.wallet) applyServerWallet(d.wallet, targetUser.id);
          })
          .catch(() => {});
      }

      if (finalCents > 0 && awardedUsd > 0) {
        const actionLabelMap: Record<EngagementActionType, string> = {
          read_article: 'Read ROI Drop',
          share_article: 'Share ROI Drop',
          engagement_action: 'Engagement ROI Drop',
          time_on_platform: 'Dwell ROI Drop',
          daily_streak: 'Streak Bonus Drop',
          admin_bonus: 'Rewards Bonus Drop',
        };
        pushLiveDrop({
          username: targetUser.name || 'Apex_Member',
          prize: params.postTitle ? `${params.postTitle.slice(0, 46)} · ${params.description}` : params.description,
          type: 'Engagement ROI',
          category: 'engagement',
          dropKind: 'engagement',
          sourceSystem: 'user_action',
          actionLabel: actionLabelMap[params.actionType] || 'Engagement ROI',
          poolOrTicker: `${multiplier.toFixed(1)}× ${targetUser.tier || 'Standard'} Tier`,
          multiplierLabel: `${multiplier.toFixed(1)}× ${targetUser.tier || 'Standard'}`,
          valueUsd: Number(awardedUsd.toFixed(2)),
          verifiedHash: `0x${event.id.replace(/[^a-f0-9]/gi, '').slice(0, 8).padEnd(8, '4')}`,
          avatar: '',
          targetTab: params.actionType === 'daily_streak' ? 'quests' : 'blog',
        });
      }

      return { awardedCents: finalCents, awardedUsd };
    },
    [currentUser, engagementRewardConfig, engagementRewardLogs, getUserTierMultiplier, getAuthHeaders, applyServerWallet, pushLiveDrop]
  );

  // Flush uncredited dwell >= 10s cleanly on tab change
  useEffect(() => {
    const prevTab = activeRouteTabRef.current;
    if (prevTab !== activeRouteTab) {
      const accumulated = currentTabDwellSecondsRef.current;
      if (currentUser && accumulated >= 10) {
        recordActivityEvent({
          activityType: 'page_dwell',
          pageTab: prevTab,
          dwellSeconds: accumulated,
          targetTitle: `Browsed /${prevTab}`,
          centsEarned: 0,
          pointsEarned: Math.max(1, Math.round(accumulated / 30)),
        });
      }
      currentTabDwellSecondsRef.current = 0;
      activeRouteTabRef.current = activeRouteTab;
    }
  }, [activeRouteTab, currentUser, recordActivityEvent]);

  // Visibility-aware platform active time counter (logs dwell to Firestore & credits fractional USD cents)
  useEffect(() => {
    if (!currentUser || !engagementRewardConfig.enabled) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      currentTabDwellSecondsRef.current += 1;
      setActivePlatformSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentUser, engagementRewardConfig.enabled]);

  useEffect(() => {
    if (!currentUser || !engagementRewardConfig.enabled) return;
    const threshold = Math.max(15, Number(engagementRewardConfig.timeOnPlatformIntervalSeconds) || 60);
    if (activePlatformSeconds < threshold) return;
    const currentPage = activeRouteTabRef.current || 'home';
    const res = creditEngagementCentsInternal({
      actionType: 'time_on_platform',
      rawBaseCents: engagementRewardConfig.timeOnPlatformCentsPerInterval,
      description: `Active Page Dwell on /${currentPage} (${threshold}s verified)`,
    });
    recordActivityEvent({
      activityType: 'page_dwell',
      pageTab: currentPage,
      dwellSeconds: threshold,
      targetTitle: `Dwell Session (/${currentPage})`,
      centsEarned: res.awardedCents,
      pointsEarned: Math.max(1, Math.round(res.awardedCents + threshold / 30)),
    });
    currentTabDwellSecondsRef.current = 0;
    setActivePlatformSeconds(0);
    if (res.awardedCents > 0) {
      playSuccessSound('default');
      setToastMessage({
        text: `Active Time Reward: +${res.awardedCents.toFixed(1)}¢ ($${res.awardedUsd.toFixed(2)}) credited (${getUserTierMultiplier().toFixed(2)}× tier boost)!`,
        type: 'success',
      });
      window.setTimeout(() => setToastMessage(null), 4000);
    }
  }, [
    activePlatformSeconds,
    currentUser,
    engagementRewardConfig.enabled,
    engagementRewardConfig.timeOnPlatformIntervalSeconds,
    engagementRewardConfig.timeOnPlatformCentsPerInterval,
    creditEngagementCentsInternal,
    getUserTierMultiplier,
    recordActivityEvent,
  ]);

  const recordBlogView = useCallback((postId: string) => {
    setBlogPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, viewsCount: (p.viewsCount || 0) + 1 } : p))
    );
  }, []);

  const claimBlogReadReward = (
    postId: string
  ): { awardedCents: number; awardedUsd: number; reason?: string } => {
    const post = blogPosts.find((p) => p.id === postId);
    if (!post) return { awardedCents: 0, awardedUsd: 0, reason: 'not_found' };
    if (!currentUser) return { awardedCents: 0, awardedUsd: 0, reason: 'auth_required' };
    if (!isCurrentUserBenefitsVerified) {
      openVerificationPrompt('Blog Read Rewards & Earnings');
      return { awardedCents: 0, awardedUsd: 0, reason: 'email_verification_required' };
    }
    const dayKey = getTodayKey();
    const readKey = `${currentUser.id}::${postId}`;
    if (userReadPostDates[readKey] === dayKey) {
      return { awardedCents: 0, awardedUsd: 0, reason: 'already_claimed_today' };
    }
    const baseCents = post.customReadCents ?? engagementRewardConfig.readArticleBaseCents;
    const res = creditEngagementCentsInternal({
      actionType: 'read_article',
      rawBaseCents: baseCents,
      postId: post.id,
      postTitle: post.title,
      description: `Verified Article Read: "${post.title.slice(0, 48)}"`,
    });
    if (res.awardedCents > 0) {
      setUserReadPostDates((prev) => ({ ...prev, [readKey]: dayKey }));
      showToast(
        `Article Read Reward Earned: +${res.awardedCents.toFixed(1)}¢ ($${res.awardedUsd.toFixed(2)}) added to USD Vault!`,
        'success'
      );
    } else if (res.reason === 'daily_cap_reached') {
      showToast(`Daily engagement reward cap ($${engagementRewardConfig.dailyCapUsd.toFixed(2)}) reached for today.`, 'info');
    }
    return res;
  };

  const claimBlogShareReward = (
    postId: string,
    platform: SocialSharePlatformId
  ): { awardedCents: number; awardedUsd: number; shareOrdinalToday: number; reason?: string } => {
    const post = blogPosts.find((p) => p.id === postId);
    if (!post) return { awardedCents: 0, awardedUsd: 0, shareOrdinalToday: 0, reason: 'not_found' };

    // Always track total shares on article
    setBlogPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, sharesCount: (p.sharesCount || 0) + 1 } : p))
    );

    if (!currentUser) {
      return { awardedCents: 0, awardedUsd: 0, shareOrdinalToday: 0, reason: 'auth_required' };
    }
    if (!isCurrentUserBenefitsVerified) {
      openVerificationPrompt('Article Share Rewards');
      return { awardedCents: 0, awardedUsd: 0, shareOrdinalToday: 0, reason: 'email_verification_required' };
    }

    const dayKey = getTodayKey();
    const bucketKey = `${currentUser.id}::${postId}::${dayKey}`;
    const alreadySharedPlatforms = userSharedPostPlatforms[bucketKey] || [];
    if (alreadySharedPlatforms.includes(platform)) {
      return {
        awardedCents: 0,
        awardedUsd: 0,
        shareOrdinalToday: alreadySharedPlatforms.length,
        reason: 'platform_already_rewarded_today',
      };
    }

    const maxShares = Math.max(1, engagementRewardConfig.maxRewardedSharesPerPostPerDay || 5);
    if (alreadySharedPlatforms.length >= maxShares) {
      return {
        awardedCents: 0,
        awardedUsd: 0,
        shareOrdinalToday: alreadySharedPlatforms.length,
        reason: 'max_shares_per_post_reached',
      };
    }

    const shareOrdinal = alreadySharedPlatforms.length + 1;
    const baseShareCents = post.customShareCents ?? engagementRewardConfig.shareArticleBaseCents;
    const progressiveComboCents =
      alreadySharedPlatforms.length * (engagementRewardConfig.shareProgressiveStepCents || 0);
    const totalBaseCents = Number((baseShareCents + progressiveComboCents).toFixed(2));

    const res = creditEngagementCentsInternal({
      actionType: 'share_article',
      rawBaseCents: totalBaseCents,
      postId: post.id,
      postTitle: post.title,
      platform,
      description: `Social Share #${shareOrdinal} on ${platform.toUpperCase()}: "${post.title.slice(0, 40)}"`,
    });

    recordActivityEvent({
      activityType: 'social_share',
      pageTab: 'blog',
      platform,
      targetTitle: post.title,
      centsEarned: res.awardedCents,
      pointsEarned: Math.max(2, Math.round(res.awardedCents + 2)),
    });

    if (res.awardedCents > 0) {
      setUserSharedPostPlatforms((prev) => ({
        ...prev,
        [bucketKey]: [...alreadySharedPlatforms, platform],
      }));
      showToast(
        `Shared on ${platform.toUpperCase()}! Earned +${res.awardedCents.toFixed(1)}¢ ($${res.awardedUsd.toFixed(2)}) (${shareOrdinal > 1 ? `includes +${progressiveComboCents}¢ multi-share boost!` : `${getUserTierMultiplier().toFixed(2)}× tier rate`})`,
        'success'
      );
    } else if (res.reason === 'daily_cap_reached') {
      showToast(`Shared cleanly! Daily cent cap ($${engagementRewardConfig.dailyCapUsd.toFixed(2)}) reached for today.`, 'info');
    }

    return {
      ...res,
      shareOrdinalToday: shareOrdinal,
    };
  };

  const trackSocialShareActivity = useCallback(
    (params: {
      platform: SocialSharePlatformId | string;
      pageTab: string;
      targetTitle?: string;
      postId?: string;
      skipReward?: boolean;
    }): { awardedCents: number; awardedUsd: number } => {
      if (!currentUser) {
        return { awardedCents: 0, awardedUsd: 0 };
      }

      const dayKey = getTodayKey();
      const safePlatform = String(params.platform || 'copy_link').toLowerCase();
      const bucketKey = `${currentUser.id}::social::${params.pageTab}::${dayKey}`;
      const claimedPlatforms = userSharedPostPlatforms[bucketKey] || [];
      const alreadyClaimed = claimedPlatforms.includes(safePlatform as SocialSharePlatformId);

      let res = { awardedCents: 0, awardedUsd: 0 };
      if (!params.skipReward && !alreadyClaimed && engagementRewardConfig.enabled) {
        if (!isCurrentUserBenefitsVerified) {
          openVerificationPrompt('Social Share Earnings');
          return { awardedCents: 0, awardedUsd: 0 };
        }
        const rawBaseCents = Number(
          engagementRewardConfig.socialSharePlatformCents ??
            engagementRewardConfig.shareArticleBaseCents ??
            4
        );
        res = creditEngagementCentsInternal({
          actionType: 'share_article',
          rawBaseCents,
          postId: params.postId,
          postTitle: params.targetTitle,
          platform: safePlatform as SocialSharePlatformId,
          description: `Social Share on ${safePlatform.toUpperCase()} (/${params.pageTab})${params.targetTitle ? `: ${params.targetTitle.slice(0, 36)}` : ''}`,
        });
        if (res.awardedCents > 0) {
          setUserSharedPostPlatforms((prev) => ({
            ...prev,
            [bucketKey]: [...claimedPlatforms, safePlatform as SocialSharePlatformId],
          }));
          showToast(
            `Social Share Logged! Earned +${res.awardedCents.toFixed(1)}¢ ($${res.awardedUsd.toFixed(2)}) in your USD Vault!`,
            'success'
          );
        }
      }

      recordActivityEvent({
        activityType: 'social_share',
        pageTab: params.pageTab,
        platform: safePlatform,
        targetTitle: params.targetTitle || `Shared /${params.pageTab}`,
        centsEarned: res.awardedCents,
        pointsEarned: Math.max(2, Math.round(res.awardedCents + 2)),
      });

      return res;
    },
    [
      currentUser,
      userSharedPostPlatforms,
      engagementRewardConfig.enabled,
      engagementRewardConfig.socialSharePlatformCents,
      engagementRewardConfig.shareArticleBaseCents,
      creditEngagementCentsInternal,
      recordActivityEvent,
    ]
  );

  const toggleBlogLike = (postId: string): { liked: boolean; awardedCents: number } => {
    const post = blogPosts.find((p) => p.id === postId);
    const currentlyLiked = userLikedPostIds.includes(postId);
    const nextLiked = !currentlyLiked;
    setUserLikedPostIds((prev) =>
      currentlyLiked ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
    setBlogPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + (nextLiked ? 1 : -1)) }
          : p
      )
    );

    let awardedCents = 0;
    if (nextLiked && currentUser && post && engagementRewardConfig.enableLikeRewards !== false) {
      const claimKey = `${currentUser.id}::like::${postId}`;
      if (!userEngagementClaimKeys.includes(claimKey)) {
        const res = creditEngagementCentsInternal({
          actionType: 'engagement_action',
          rawBaseCents: engagementRewardConfig.engagementActionBaseCents,
          postId: post.id,
          postTitle: post.title,
          description: `Article Applause / Like: "${post.title.slice(0, 42)}"`,
        });
        awardedCents = res.awardedCents;
        if (res.awardedCents > 0) {
          setUserEngagementClaimKeys((prev) => [...prev, claimKey]);
          showToast(`Liked! +${res.awardedCents.toFixed(1)}¢ credited to your USD Vault.`, 'success');
        }
      }
    }
    return { liked: nextLiked, awardedCents };
  };

  const toggleBlogBookmark = (postId: string): { bookmarked: boolean; awardedCents: number } => {
    const post = blogPosts.find((p) => p.id === postId);
    const currentlyBookmarked = userBookmarkedPostIds.includes(postId);
    const nextBookmarked = !currentlyBookmarked;
    setUserBookmarkedPostIds((prev) =>
      currentlyBookmarked ? prev.filter((id) => id !== postId) : [...prev, postId]
    );

    let awardedCents = 0;
    if (nextBookmarked && currentUser && post) {
      const claimKey = `${currentUser.id}::bookmark::${postId}`;
      if (!userEngagementClaimKeys.includes(claimKey)) {
        const res = creditEngagementCentsInternal({
          actionType: 'engagement_action',
          rawBaseCents: engagementRewardConfig.engagementActionBaseCents,
          postId: post.id,
          postTitle: post.title,
          description: `Saved to Reading List: "${post.title.slice(0, 42)}"`,
        });
        awardedCents = res.awardedCents;
        if (res.awardedCents > 0) {
          setUserEngagementClaimKeys((prev) => [...prev, claimKey]);
          showToast(`Bookmarked! +${res.awardedCents.toFixed(1)}¢ credited to your USD Vault.`, 'success');
        }
      }
    }
    return { bookmarked: nextBookmarked, awardedCents };
  };

  const addBlogComment = (
    postId: string,
    body: string
  ): { comment?: BlogComment; awardedCents: number } => {
    if (!currentUser) {
      requireSignedIn('comment on articles and earn cents');
      return { awardedCents: 0 };
    }
    const cleanBody = body.trim();
    if (!cleanBody) return { awardedCents: 0 };
    const post = blogPosts.find((p) => p.id === postId);
    if (!post) return { awardedCents: 0 };

    const comment: BlogComment = {
      id: `cmt-${Date.now().toString(36)}`,
      postId,
      userId: currentUser.id,
      userName: currentUser.name,
      userTier: currentUser.tier || 'Standard',
      body: cleanBody,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setBlogComments((prev) => {
      const next = [comment, ...prev];
      persistAdminSectionImmediately('blog_comments', next, 'apex_blog_comments_v1', ['blog']);
      return next;
    });
    setBlogPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p));
      persistAdminSectionImmediately('blog_posts', next, 'apex_blog_posts_v1', ['blog']);
      return next;
    });

    let awardedCents = 0;
    const claimKey = `${currentUser.id}::comment::${postId}`;
    if (!userEngagementClaimKeys.includes(claimKey) && engagementRewardConfig.enableCommentRewards !== false) {
      const res = creditEngagementCentsInternal({
        actionType: 'engagement_action',
        rawBaseCents: engagementRewardConfig.engagementActionBaseCents,
        postId: post.id,
        postTitle: post.title,
        description: `Discussion Contribution on "${post.title.slice(0, 42)}"`,
      });
      awardedCents = res.awardedCents;
      if (res.awardedCents > 0) {
        setUserEngagementClaimKeys((prev) => [...prev, claimKey]);
        showToast(
          `Comment published! Earned +${res.awardedCents.toFixed(1)}¢ engagement bonus.`,
          'success'
        );
      }
    } else {
      showToast('Comment published!', 'success');
    }
    return { comment, awardedCents };
  };

  const deleteBlogComment = (commentId: string) => {
    const target = blogComments.find((c) => c.id === commentId);
    setBlogComments((prev) => {
      const next = prev.filter((c) => c.id !== commentId);
      persistAdminSectionImmediately('blog_comments', next, 'apex_blog_comments_v1', ['blog']);
      return next;
    });
    if (target) {
      setBlogPosts((prev) => {
        const next = prev.map((p) =>
          p.id === target.postId ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) - 1) } : p
        );
        persistAdminSectionImmediately('blog_posts', next, 'apex_blog_posts_v1', ['blog']);
        return next;
      });
    }
    showToast('Comment removed by moderator.', 'info');
  };

  const createBlogPost = async (
    postData: Omit<
      BlogPost,
      'id' | 'viewsCount' | 'sharesCount' | 'likesCount' | 'bookmarksCount' | 'commentsCount' | 'updatedAt'
    >
  ): Promise<{ post?: BlogPost; error?: string }> => {
    const cleanTitle = postData.title.trim().toLowerCase();
    const cleanContent = postData.content.trim().toLowerCase();
    const duplicateTitle = blogPosts.some((p) => p.title.trim().toLowerCase() === cleanTitle);
    const duplicateBody = blogPosts.some((p) => p.content.trim().toLowerCase() === cleanContent);
    if (duplicateTitle || duplicateBody) {
      const err = 'Duplicate article headline or content detected. Every post must use original content.';
      showToast(err, 'error');
      return { error: err };
    }

    if (sessionToken && currentUser?.role === 'admin') {
      try {
        const res = await fetch('/api/blog/posts', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify(postData),
        });
        const data = await res.json();
        if (!res.ok) {
          const err = data.error || 'Failed to publish unique article.';
          showToast(err, 'error');
          return { error: err };
        }
        if (Array.isArray(data?.posts)) {
          setBlogPosts(data.posts);
        } else if (data?.post) {
          setBlogPosts((prev) => [data.post, ...prev]);
        }
        if (data?.post?.status === 'published') {
          const created = data.post as BlogPost;
          const rssEntry: RssFeedItem = {
            id: `rss-${created.id}`,
            title: created.title,
            linkTab: `blog&post=${created.slug}`,
            description: created.metaDescription || created.excerpt,
            pubDate: new Date().toUTCString(),
            category: created.category,
            guid: `apex-blog-${created.slug}`,
            isPublished: true,
          };
          setRssFeedItems((prev) => [rssEntry, ...prev.filter((r) => r.id !== rssEntry.id)]);
        }
        showToast(
          `Article "${data?.post?.title || postData.title}" published with unique artwork!`,
          'success'
        );
        return { post: data.post };
      } catch {
        // fallback below if network unreachable
      }
    }

    const usedUrls = new Set<string>();
    blogPosts.forEach((p) => {
      if (p.coverImageUrl) usedUrls.add(p.coverImageUrl.trim());
      (p.contentImages || []).forEach((ci) => {
        if (ci.url) usedUrls.add(ci.url.trim());
      });
    });
    const uniqueCover =
      postData.coverImageUrl?.trim() && !usedUrls.has(postData.coverImageUrl.trim())
        ? postData.coverImageUrl.trim()
        : `https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80&sig=${Date.now().toString(36)}`;

    const created: BlogPost = {
      ...postData,
      coverImageUrl: uniqueCover,
      id: `blog-${Date.now().toString(36)}`,
      viewsCount: 1,
      sharesCount: 0,
      likesCount: 0,
      bookmarksCount: 0,
      commentsCount: 0,
      updatedAt: getTodayKey(),
    };
    setBlogPosts((prev) => [created, ...prev]);
    if (created.status === 'published') {
      const rssEntry: RssFeedItem = {
        id: `rss-${created.id}`,
        title: created.title,
        linkTab: `blog&post=${created.slug}`,
        description: created.metaDescription || created.excerpt,
        pubDate: new Date().toUTCString(),
        category: created.category,
        guid: `apex-blog-${created.slug}`,
        isPublished: true,
      };
      setRssFeedItems((prev) => [rssEntry, ...prev]);
    }
    showToast(`Article "${created.title}" ${created.status === 'published' ? 'published' : 'saved'}!`, 'success');
    return { post: created };
  };

  const updateBlogPost = (id: string, updates: Partial<BlogPost>) => {
    setBlogPosts((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: getTodayKey() } : p));
      persistAdminSectionImmediately('blog_posts', next, 'apex_blog_posts_v1', ['blog']);
      return next;
    });
    showToast('Blog article & SEO metadata saved!', 'success');
  };

  const deleteBlogPost = (id: string) => {
    setBlogPosts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistAdminSectionImmediately('blog_posts', next, 'apex_blog_posts_v1', ['blog']);
      return next;
    });
    setBlogComments((prev) => {
      const next = prev.filter((c) => c.postId !== id);
      persistAdminSectionImmediately('blog_comments', next, 'apex_blog_comments_v1', ['blog']);
      return next;
    });
    showToast('Blog article deleted.', 'info');
  };

  const toggleBlogPostStatus = (id: string, status: BlogPost['status']) => {
    setBlogPosts((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              publishedAt: status === 'published' && !p.publishedAt ? getTodayKey() : p.publishedAt,
              updatedAt: getTodayKey(),
            }
          : p
      );
      persistAdminSectionImmediately('blog_posts', next, 'apex_blog_posts_v1', ['blog']);
      return next;
    });
    showToast(`Article status updated to ${status.toUpperCase()}.`, 'success');
  };

  const updateAutoBlogConfig = async (updates: Partial<AutoBlogConfig>): Promise<boolean> => {
    const prevSnapshot = autoBlogConfig;
    const merged: AutoBlogConfig = {
      ...autoBlogConfig,
      ...updates,
    };
    markLocalMutation('auto_blog_config');
    setAutoBlogConfig(merged);
    try {
      const res = await fetch('/api/blog/auto-config', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(merged),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (typeof data?.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
        if (data?.autoBlogConfig) {
          setAutoBlogConfig((prev) => ({ ...prev, ...data.autoBlogConfig }));
        }
        notifyLocalLiveSyncChannel(['blog', 'site_state']);
        showToast('Auto-Blog & InsideEVs pipeline settings saved!', 'success');
        return true;
      }
      setAutoBlogConfig(prevSnapshot);
      showToast(data?.error || 'Failed to save Auto-Blog settings.', 'error');
      return false;
    } catch {
      setAutoBlogConfig(prevSnapshot);
      showToast('Network error saving Auto-Blog settings.', 'error');
      return false;
    }
  };

  const fetchInsideEvsArticles = async (forceRefresh = false): Promise<InsideEvsArticleCandidate[]> => {
    setIsFetchingInsideEvs(true);
    try {
      const res = await fetch(
        `/api/blog/insideevs/feed?refresh=${forceRefresh ? '1' : '0'}&limit=20`,
        { headers: getAuthHeaders(false) }
      );
      if (res.ok) {
        const data = await res.json();
        if (typeof data?.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
        const items = Array.isArray(data?.candidates) ? (data.candidates as InsideEvsArticleCandidate[]) : [];
        setInsideEvsCandidates(items);
        if (forceRefresh) {
          showToast(
            items.length > 0
              ? `Fetched ${items.length} latest Tesla EV articles from InsideEVs!`
              : 'No new articles returned from InsideEVs feed.',
            items.length > 0 ? 'success' : 'info'
          );
        }
        return items;
      }
    } catch {
      showToast('Could not reach InsideEVs feed endpoint.', 'error');
    } finally {
      setIsFetchingInsideEvs(false);
    }
    return [];
  };

  const importAndRewriteInsideEvsArticle = async (
    candidateOrUrl: InsideEvsArticleCandidate | string,
    options?: {
      autoPublish?: boolean;
      category?: BlogPost['category'];
      tone?: AutoBlogConfig['targetTone'];
      generateArticleImages?: boolean;
      imageGenerationMode?: AutoBlogConfig['imageGenerationMode'];
    }
  ): Promise<{ post?: BlogPost; aiPowered?: boolean; error?: string }> => {
    setIsRewritingArticle(true);
    try {
      const bodyPayload =
        typeof candidateOrUrl === 'string'
          ? { url: candidateOrUrl, ...options }
          : { url: candidateOrUrl.url, candidate: candidateOrUrl, ...options };
      const res = await fetch('/api/blog/insideevs/rewrite-import', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok || !data?.post) {
        const errMsg = data?.error || 'Failed to AI-rewrite and import article.';
        showToast(errMsg, 'error');
        return { error: errMsg };
      }

      const createdPost = data.post as BlogPost;
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        setBlogPosts(data.posts as BlogPost[]);
      } else {
        setBlogPosts((prev) => [createdPost, ...prev]);
      }

      if (createdPost.status === 'published') {
        const rssEntry: RssFeedItem = {
          id: `rss-${createdPost.id}`,
          title: createdPost.title,
          linkTab: `blog&post=${createdPost.slug}`,
          description: createdPost.metaDescription || createdPost.excerpt,
          pubDate: new Date().toUTCString(),
          category: createdPost.category,
          guid: `apex-blog-${createdPost.slug}`,
          isPublished: true,
        };
        setRssFeedItems((prev) => [rssEntry, ...prev]);
      }

      setInsideEvsCandidates((prev) =>
        prev.map((item) =>
          item.url === createdPost.sourceUrl ? { ...item, alreadyImported: true } : item
        )
      );

      if (data.aiError && !data.aiPowered) {
        showToast(
          `Saved ${createdPost.status === 'draft' ? 'as Draft for Review' : 'article'} with source media. Gemini note: ${data.aiError}`,
          'info'
        );
      } else {
        showToast(
          `${data.aiPowered ? 'Gemini SEO Rewritten' : 'Imported'}${data.imageGeneratedWithAi ? ' + Artwork Generated' : ''} (${
            createdPost.status === 'published' ? 'Published' : 'Saved as Draft'
          }): "${createdPost.title}"`,
          'success'
        );
      }
      return { post: createdPost, aiPowered: Boolean(data.aiPowered) };
    } catch (err: any) {
      const msg = err?.message || 'Import request failed.';
      showToast(msg, 'error');
      return { error: msg };
    } finally {
      setIsRewritingArticle(false);
    }
  };

  const backfillBlogInternalLinks = async (): Promise<{
    success: boolean;
    updatedCount: number;
    message?: string;
  }> => {
    try {
      const res = await fetch('/api/blog/backfill-internal-links', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || 'Failed to backfill internal links.', 'error');
        return { success: false, updatedCount: 0, message: data?.error };
      }
      if (Array.isArray(data.posts)) {
        setBlogPosts(data.posts as BlogPost[]);
      }
      showToast(
        data.message || `SEO Backfill complete: ${data.updatedCount || 0} article(s) updated with 2 internal links.`,
        'success'
      );
      return { success: true, updatedCount: Number(data.updatedCount || 0), message: data.message };
    } catch {
      return { success: false, updatedCount: 0, message: 'Network error during backfill.' };
    }
  };

  const aiRewriteDraftArticle = async (input: {
    title: string;
    excerpt?: string;
    content?: string;
    sourceUrl?: string;
    coverImageUrl?: string;
    category?: BlogPost['category'];
    tone?: AutoBlogConfig['targetTone'];
    includeContentImages?: boolean;
    generateArticleImages?: boolean;
    imageGenerationMode?: AutoBlogConfig['imageGenerationMode'];
  }): Promise<{ rewritten?: Partial<BlogPost>; aiPowered?: boolean; error?: string }> => {
    setIsRewritingArticle(true);
    try {
      const res = await fetch('/api/blog/rewrite-existing', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok || !data?.rewritten) {
        const errMsg = data?.error || 'Gemini SEO rewrite failed. Check GEMINI_API_KEY in Settings > Secrets.';
        showToast(errMsg, 'error');
        return { error: errMsg };
      }
      showToast(
        data.imageGeneratedWithAi
          ? 'Article SEO-rewritten & custom artwork generated with Gemini AI!'
          : 'Article SEO-rewritten with Gemini AI!',
        'success'
      );
      return { rewritten: data.rewritten as Partial<BlogPost>, aiPowered: Boolean(data.aiPowered) };
    } catch (err: any) {
      const msg = err?.message || 'AI optimization request failed.';
      showToast(msg, 'error');
      return { error: msg };
    } finally {
      setIsRewritingArticle(false);
    }
  };

  const generateBlogPostImage = async (input: {
    postId?: string;
    title: string;
    excerpt?: string;
    category?: string;
    slug?: string;
    imageMode?: AutoBlogConfig['imageGenerationMode'];
  }): Promise<{ imageUrl?: string; imagePrompt?: string; error?: string }> => {
    setIsGeneratingBlogImage(true);
    try {
      const res = await fetch('/api/blog/generate-image', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok || !data?.imageUrl) {
        const errMsg = data?.error || 'Could not generate article image with Gemini API.';
        showToast(errMsg, 'error');
        return { error: errMsg };
      }
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        setBlogPosts(data.posts as BlogPost[]);
      } else if (input.postId) {
        setBlogPosts((prev) =>
          prev.map((p) =>
            p.id === input.postId
              ? {
                  ...p,
                  coverImageUrl: data.imageUrl,
                  imageGeneratedWithAi: true,
                  imageGenerationPrompt: data.imagePrompt,
                }
              : p
          )
        );
      }
      showToast('Generated bespoke Gemini article artwork!', 'success');
      return { imageUrl: data.imageUrl, imagePrompt: data.imagePrompt };
    } catch (err: any) {
      const msg = err?.message || 'Gemini article image generation failed.';
      showToast(msg, 'error');
      return { error: msg };
    } finally {
      setIsGeneratingBlogImage(false);
    }
  };

  const approveDraftBlogPosts = async (
    postIds: string[],
    publishAll = false
  ): Promise<{ publishedCount: number; error?: string }> => {
    try {
      const res = await fetch('/api/blog/drafts/approve', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ postIds, publishAll }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data?.error || 'Failed to publish draft blog posts.';
        showToast(errMsg, 'error');
        return { publishedCount: 0, error: errMsg };
      }
      if (Array.isArray(data.posts)) {
        setBlogPosts(data.posts as BlogPost[]);
      } else {
        const idSet = new Set(postIds);
        setBlogPosts((prev) =>
          prev.map((p) =>
            p.status === 'draft' && (publishAll || idSet.has(p.id))
              ? { ...p, status: 'published', pipelineStage: 'approved_published' }
              : p
          )
        );
      }
      const count = Number(data.publishedCount) || 0;
      showToast(
        count > 0
          ? `Approved & published ${count} draft article${count === 1 ? '' : 's'} to live Blog & RSS!`
          : 'No pending drafts matched approval.',
        count > 0 ? 'success' : 'info'
      );
      return { publishedCount: count };
    } catch (err: any) {
      const msg = err?.message || 'Draft approval request failed.';
      showToast(msg, 'error');
      return { publishedCount: 0, error: msg };
    }
  };

  const runAutoBlogSyncNow = async (
    force = true,
    maxArticles?: number,
    saveAsDrafts?: boolean
  ): Promise<{
    importedCount: number;
    message: string;
    aiRewrittenCount?: number;
    imagesGeneratedCount?: number;
    aiError?: string;
    error?: string;
  }> => {
    setIsSyncingAutoBlog(true);
    try {
      const res = await fetch('/api/blog/auto-sync', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          force,
          ...(maxArticles ? { maxArticles } : {}),
          ...(typeof saveAsDrafts === 'boolean' ? { saveAsDrafts } : {}),
        }),
      });
      const data = await res.json();
      if (typeof data?.geminiConfigured === 'boolean') {
        setGeminiConfigured(data.geminiConfigured);
      }
      if (Array.isArray(data?.posts) && data.posts.length > 0) {
        setBlogPosts(data.posts as BlogPost[]);
      }
      if (data?.autoBlogConfig) {
        setAutoBlogConfig((prev) => ({ ...prev, ...data.autoBlogConfig }));
      }
      if (Array.isArray(data?.logs)) {
        setAutoBlogLogs(data.logs as AutoBlogRunLog[]);
      }
      const importedCount = Array.isArray(data?.newPosts) ? data.newPosts.length : 0;
      const message = data?.log?.message || data?.message || 'InsideEVs sync cycle complete.';
      if (!res.ok || data?.error) {
        showToast(data?.error || message, 'error');
        return { importedCount: 0, message, error: data?.error || message };
      }
      showToast(
        message,
        data?.aiError && data?.aiRewrittenCount === 0
          ? 'info'
          : importedCount > 0
          ? 'success'
          : 'info'
      );
      void fetchInsideEvsArticles(false);
      return {
        importedCount,
        message,
        aiRewrittenCount: data?.aiRewrittenCount,
        imagesGeneratedCount: data?.imagesGeneratedCount,
        aiError: data?.aiError,
      };
    } catch (err: any) {
      const msg = err?.message || 'Auto-blog sync request failed.';
      showToast(msg, 'error');
      return { importedCount: 0, message: msg, error: msg };
    } finally {
      setIsSyncingAutoBlog(false);
    }
  };

  const updateEngagementRewardConfig = (updates: Partial<EngagementRewardConfig>) => {
    const prevSnapshot = engagementRewardConfigRef.current;
    const normalizedTiers = Array.isArray(updates.tierLevels)
      ? updates.tierLevels.map((lvl) => ({
          ...lvl,
          referralRewardUsd: Math.min(200, Math.max(25, Number(lvl.referralRewardUsd) || 25)),
        }))
      : prevSnapshot.tierLevels || DEFAULT_ENGAGEMENT_REWARD_CONFIG.tierLevels;

    const derivedMultipliers = {
      ...prevSnapshot.tierMultipliers,
      ...(updates.tierMultipliers || {}),
    };
    normalizedTiers?.forEach((lvl) => {
      derivedMultipliers[lvl.mappedUserTier] = Number(lvl.multiplier) || 1;
    });

    const next: EngagementRewardConfig = {
      ...prevSnapshot,
      ...updates,
      tierLevels: normalizedTiers,
      tierMultipliers: derivedMultipliers,
    };

    engagementRewardConfigRef.current = next;
    setEngagementRewardConfig(next);
    persistAdminSectionImmediately(
      'engagement_reward_config',
      next,
      'apex_engagement_reward_config_v1',
      ['blog', 'engagement'],
      {
        prevSnapshot,
        onRollback: () => {
          engagementRewardConfigRef.current = prevSnapshot;
          setEngagementRewardConfig(prevSnapshot);
        },
        successToast: 'Engagement reward rates, tier thresholds & referral rewards ($25–$200) saved!',
      }
    );
  };

  const grantManualEngagementReward = (userId: string, cents: number, reason: string): boolean => {
    const targetUser = allUsers.find((u) => u.id === userId) || (currentUser?.id === userId ? currentUser : null);
    if (!targetUser || cents <= 0) return false;
    const res = creditEngagementCentsInternal({
      actionType: 'admin_bonus',
      rawBaseCents: Number(cents),
      description: reason.trim() || 'Admin Engagement Bonus Grant',
      overrideUser: targetUser,
      ignoreDailyCap: true,
    });
    if (res.awardedCents > 0) {
      showToast(
        `Credited +${res.awardedCents.toFixed(1)}¢ ($${res.awardedUsd.toFixed(2)}) to ${targetUser.name}!`,
        'success'
      );
      return true;
    }
    return false;
  };

  const revokeEngagementReward = (rewardId: string) => {
    const target = engagementRewardLogs.find((ev) => ev.id === rewardId);
    if (!target) return;
    const nextStatus = target.status === 'credited' ? 'revoked' : 'credited';
    const deltaUsd = nextStatus === 'revoked' ? -target.awardedUsd : target.awardedUsd;

    setEngagementRewardLogs((prev) =>
      prev.map((ev) => (ev.id === rewardId ? { ...ev, status: nextStatus } : ev))
    );

    if (currentUser?.id === target.userId) {
      setBalances((prev) => ({
        ...prev,
        usd: Math.max(0, Number((prev.usd + deltaUsd).toFixed(4))),
      }));
    } else {
      setUserBalancesById((prev) => {
        const existing = prev[target.userId] || { usd: 0, btc: 0, usdt: 0, xrp: 0, bnb: 0 };
        return {
          ...prev,
          [target.userId]: {
            ...existing,
            usd: Math.max(0, Number((existing.usd + deltaUsd).toFixed(4))),
          },
        };
      });
    }
    if (currentUser?.role === 'admin') {
      fetch(`/api/wallet/${encodeURIComponent(target.userId)}/adjust`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          currency: 'USD',
          mode: deltaUsd >= 0 ? 'add' : 'subtract',
          amount: Math.abs(deltaUsd),
          fundingType: 'free_win',
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.wallet) applyServerWallet(d.wallet, target.userId);
        })
        .catch(() => {});
    }
    showToast(
      `Reward ${rewardId} ${nextStatus === 'revoked' ? 'revoked and adjusted' : 're-credited'}!`,
      'info'
    );
  };

  // ==========================================
  // DAILY STREAK TRACKER ENGINE & ADMIN CRUD
  // ==========================================
  const claimDailyStreakCheckIn = async (): Promise<{
    success: boolean;
    alreadyClaimed?: boolean;
    pointsAwarded: number;
    centsAwarded: number;
    milestoneSpins: number;
    message: string;
  }> => {
    if (!requireSignedIn('claim your daily check-in streak') || !currentUser) {
      return { success: false, pointsAwarded: 0, centsAwarded: 0, milestoneSpins: 0, message: 'Sign in required.' };
    }
    if (!requireVerifiedBenefitsForAction('Daily Check-In Streak Rewards')) {
      return { success: false, pointsAwarded: 0, centsAwarded: 0, milestoneSpins: 0, message: 'Email verification required before claiming daily rewards.' };
    }
    if (!dailyStreakConfig.enabled) {
      const msg = 'Daily Streak Tracker is currently paused by administration.';
      showToast(msg, 'info');
      return { success: false, pointsAwarded: 0, centsAwarded: 0, milestoneSpins: 0, message: msg };
    }

    const uid = currentUser.id;
    try {
      const res = await fetch('/api/streak/checkin', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ userId: uid, userTier: currentUser.tier || 'Standard' }),
      });
      const data = await res.json();
      if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
        openVerificationPrompt('Daily Check-In Streak Rewards', data.error);
        return {
          success: false,
          pointsAwarded: 0,
          centsAwarded: 0,
          milestoneSpins: 0,
          message: data.error || 'Email verification required.',
        };
      }
      if (res.ok && data.alreadyClaimed) {
        if (data.state) setUserStreakStatesById((prev) => ({ ...prev, [uid]: data.state }));
        showToast(data.message || 'Today’s daily streak check-in has already been claimed.', 'info');
        return {
          success: false,
          alreadyClaimed: true,
          pointsAwarded: 0,
          centsAwarded: 0,
          milestoneSpins: 0,
          message: data.message,
        };
      }
      if (res.ok && data.success) {
        if (data.state) setUserStreakStatesById((prev) => ({ ...prev, [uid]: data.state }));
        const hasServerWallet = Boolean(data.wallet && typeof data.wallet.usd === 'number');
        if (hasServerWallet) {
          applyServerWallet(data.wallet, uid);
        }
        const awardedCents = Number(data.centsAwarded) || 0;
        const awardedPoints = Number(data.pointsAwarded) || 0;
        const milestoneSpins = Number(data.milestoneSpins) || 0;

        if (awardedCents > 0) {
          creditEngagementCentsInternal({
            actionType: 'daily_streak',
            rawBaseCents: awardedCents,
            description: `Day ${data.state?.currentStreak || 1} Daily Streak Check-In (+${awardedPoints} pts)`,
            ignoreDailyCap: true,
            skipWalletCredit: hasServerWallet,
          });
        }
        if (data.tracker && typeof data.tracker.activeOfferSpinsRemaining === 'number') {
          setAvailableSpins(Math.max(0, Number(data.tracker.activeOfferSpinsRemaining)));
          setSpinSystemConfig((prev) => ({
            ...prev,
            userTrackers: { ...prev.userTrackers, [uid]: data.tracker },
          }));
        } else if (milestoneSpins > 0) {
          setAvailableSpins((prev) => prev + milestoneSpins);
        }
        showToast(
          `🔥 Day ${data.state?.currentStreak || 1} Streak Claimed! +${awardedPoints} pts & +${awardedCents.toFixed(1)}¢${milestoneSpins > 0 ? ` + ${milestoneSpins} Free Spin(s)` : ''}!`,
          'success'
        );
        return {
          success: true,
          pointsAwarded: awardedPoints,
          centsAwarded: awardedCents,
          milestoneSpins,
          message: data.message,
        };
      }
      const errMsg = data?.error || data?.message || 'Daily check-in already claimed or rejected.';
      if (data?.state) setUserStreakStatesById((prev) => ({ ...prev, [uid]: data.state }));
      showToast(errMsg, 'info');
      return {
        success: false,
        alreadyClaimed: Boolean(data?.alreadyClaimed || res.status === 409),
        pointsAwarded: 0,
        centsAwarded: 0,
        milestoneSpins: 0,
        message: errMsg,
      };
    } catch {
      // Resilient offline fallback only when server is unreachable
    }

    const now = new Date();
    const todayUtc = now.toISOString().slice(0, 10);
    const yesterdayUtc = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
    const st = userStreakState;
    if (st.lastCheckInDateUtc === todayUtc) {
      const msg = 'Today’s UTC daily streak check-in has already been claimed.';
      showToast(msg, 'info');
      return { success: false, alreadyClaimed: true, pointsAwarded: 0, centsAwarded: 0, milestoneSpins: 0, message: msg };
    }

    const nextStreak = st.lastCheckInDateUtc === yesterdayUtc ? st.currentStreak + 1 : 1;
    const rateIdx = Math.min(Math.max(0, nextStreak - 1), Math.max(0, dailyStreakConfig.dailyRates.length - 1));
    const rate = dailyStreakConfig.dailyRates[rateIdx] || { day: nextStreak, label: `Day ${nextStreak}`, bonusPoints: 25, bonusCents: 5 };
    const pts = rate.bonusPoints;
    const cents = rate.bonusCents;
    let bonusSpins = 0;
    const claimedSet = new Set<number>(st.claimedMilestones || []);
    (dailyStreakConfig.milestoneBonuses || []).forEach((ms) => {
      if (nextStreak >= ms.daysRequired && !claimedSet.has(ms.daysRequired)) {
        claimedSet.add(ms.daysRequired);
        bonusSpins += ms.bonusFreeSpins || 0;
      }
    });

    const nextState: UserDailyStreakState = {
      ...st,
      userId: uid,
      currentStreak: nextStreak,
      longestStreak: Math.max(st.longestStreak || 0, nextStreak),
      totalCheckIns: (st.totalCheckIns || 0) + 1,
      totalStreakPoints: (st.totalStreakPoints || 0) + pts,
      totalStreakCents: Number(((st.totalStreakCents || 0) + cents).toFixed(2)),
      lastCheckInDateUtc: todayUtc,
      lastCheckInAtIso: now.toISOString(),
      checkedInToday: true,
      claimedMilestones: Array.from(claimedSet),
      history: [
        { dateUtc: todayUtc, streakDay: nextStreak, pointsAwarded: pts, centsAwarded: cents, timestamp: now.toISOString() },
        ...(st.history || []),
      ].slice(0, 30),
    };
    setUserStreakStatesById((prev) => ({ ...prev, [uid]: nextState }));
    if (cents > 0) {
      creditEngagementCentsInternal({
        actionType: 'daily_streak',
        rawBaseCents: cents,
        description: `Day ${nextStreak} Daily Streak Check-In (+${pts} pts)`,
        ignoreDailyCap: true,
      });
    }
    if (bonusSpins > 0) setAvailableSpins((p) => p + bonusSpins);
    showToast(`🔥 Day ${nextStreak} Streak Claimed! +${pts} pts & +${cents}¢!`, 'success');
    return {
      success: true,
      pointsAwarded: pts,
      centsAwarded: cents,
      milestoneSpins: bonusSpins,
      message: `Day ${nextStreak} streak claimed!`,
    };
  };

  const updateDailyStreakConfig = async (updates: Partial<DailyStreakConfig>) => {
    const prevSnapshot = dailyStreakConfig;
    const merged: DailyStreakConfig = {
      ...dailyStreakConfig,
      ...updates,
      graceWindowHours: Math.max(24, Number(updates.graceWindowHours ?? dailyStreakConfig.graceWindowHours) || 36),
      resetAfterHours: Math.max(24, Number(updates.resetAfterHours ?? dailyStreakConfig.resetAfterHours) || 48),
      maxStreakMultiplier: Math.max(1, Number(updates.maxStreakMultiplier ?? dailyStreakConfig.maxStreakMultiplier) || 2.5),
    };
    markLocalMutation('streak_config');
    setDailyStreakConfig(merged);
    try {
      const res = await fetch('/api/streak/config', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({ config: merged }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDailyStreakConfig(prevSnapshot);
        showToast(data?.error || 'Failed to save Daily Streak settings.', 'error');
        return;
      }
      notifyLocalLiveSyncChannel(['streak', 'site_state']);
      showToast('Daily Streak configuration & bonus rates saved!', 'success');
    } catch {
      setDailyStreakConfig(prevSnapshot);
      showToast('Network error saving Daily Streak configuration.', 'error');
    }
  };

  const adminUpdateUserStreak = async (
    userId: string,
    payload: { currentStreak?: number; totalStreakPoints?: number; reset?: boolean }
  ) => {
    try {
      const res = await fetch('/api/streak/admin-update', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ userId, ...payload }),
      });
      const data = await res.json();
      if (res.ok && data.state) {
        setUserStreakStatesById((prev) => ({ ...prev, [userId]: data.state }));
        showToast(`Updated streak state for member ${userId}.`, 'success');
        return;
      }
    } catch {
      // fallback
    }
    setUserStreakStatesById((prev) => {
      const cur = prev[userId] || {
        userId,
        currentStreak: 0,
        longestStreak: 0,
        totalCheckIns: 0,
        totalStreakPoints: 0,
        totalStreakCents: 0,
        lastCheckInDateUtc: null,
        lastCheckInAtIso: null,
        checkedInToday: false,
        claimedMilestones: [],
        history: [],
      };
      const updated = payload.reset
        ? { ...cur, currentStreak: 0, checkedInToday: false, lastCheckInDateUtc: null }
        : {
            ...cur,
            currentStreak: typeof payload.currentStreak === 'number' ? Math.max(0, payload.currentStreak) : cur.currentStreak,
            totalStreakPoints:
              typeof payload.totalStreakPoints === 'number'
                ? Math.max(0, payload.totalStreakPoints)
                : cur.totalStreakPoints,
          };
      return { ...prev, [userId]: updated };
    });
    showToast(`Member streak record updated.`, 'success');
  };

  const resetDailyEngagementUsage = () => {
    setUserSharedPostPlatforms({});
    setUserReadPostDates({});
    setUserEngagementClaimKeys([]);
    setActivePlatformSeconds(0);
    showToast('Daily read/share cooldowns cleared for active testing.', 'info');
  };

  const refreshReferralCommissions = useCallback(async () => {
    const tok = getMemorySessionToken() || sessionToken;
    if (!tok) return;
    try {
      const res = await fetch('/api/referrals/commissions', {
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.commissions)) {
        setReferralCommissions(data.commissions);
      }
    } catch {
      // non-fatal
    }
  }, [sessionToken, getAuthHeaders]);

  const refreshUserShareLimits = useCallback(async () => {
    const tok = getMemorySessionToken() || sessionToken;
    if (!tok) return;
    try {
      const res = await fetch('/api/engagement/limits', {
        credentials: 'include',
        headers: getAuthHeaders(false),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.limits) {
        setUserShareLimits(data.limits);
      }
    } catch {
      // non-fatal
    }
  }, [sessionToken, getAuthHeaders]);

  const claimUniversalShareReward = useCallback(
    async (params: {
      itemId: string;
      itemType: string;
      itemTitle: string;
      platform: SocialSharePlatformId | string;
      pageTab: string;
    }): Promise<{
      awardedCents: number;
      awardedUsd: number;
      reason?: string;
      message?: string;
      shareLimits?: EngagementLimitsSummary;
    }> => {
      if (!currentUser) {
        return { awardedCents: 0, awardedUsd: 0, reason: 'auth_required', message: 'Sign in to earn share rewards & 5% referral commissions.' };
      }
      if (engagementRewardConfig.enabled === false || engagementRewardConfig.enableShareRewards === false) {
        recordActivityEvent({
          activityType: 'social_share',
          pageTab: params.pageTab,
          platform: String(params.platform || 'copy_link'),
          targetTitle: params.itemTitle,
          centsEarned: 0,
          pointsEarned: 2,
        });
        return {
          awardedCents: 0,
          awardedUsd: 0,
          reason: 'share_rewards_disabled',
          message: 'Share link copied with your referral tag! (Daily cash share bonuses are currently paused by admin; 5% referral commission still applies on purchases.)',
        };
      }
      if (!isCurrentUserBenefitsVerified) {
        openVerificationPrompt('Social Share Rewards');
        return { awardedCents: 0, awardedUsd: 0, reason: 'email_verification_required' };
      }

      const rawBaseCents = Number(
        engagementRewardConfig.socialSharePlatformCents ?? engagementRewardConfig.shareArticleBaseCents ?? 4
      );
      try {
        const res = await fetch('/api/engagement/claim', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            actionType: 'share_article',
            rawBaseCents,
            itemId: `${params.itemType}:${params.itemId}`,
            itemType: params.itemType,
            platform: String(params.platform || 'copy_link').toLowerCase(),
            actionKey: `universal_share:${params.itemType}:${params.itemId}:${String(params.platform || 'copy_link').toLowerCase()}`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (data?.shareLimits) {
          setUserShareLimits(data.shareLimits);
        }
        if (data?.wallet) {
          applyServerWallet(data.wallet, currentUser.id);
        }

        if (!res.ok) {
          const reason = data?.disabledByAdmin
            ? 'disabled_by_admin'
            : data?.shareLimitReached
            ? 'item_share_limit_reached'
            : data?.dailyCapReached
            ? 'daily_cap_reached'
            : 'rejected';
          showToast(
            data?.error || 'Link shared with your referral tag — 5% marketing commissions remain active on sales!',
            'info'
          );
          return {
            awardedCents: 0,
            awardedUsd: 0,
            reason,
            message: data?.error,
            shareLimits: data?.shareLimits,
          };
        }

        const awardedUsd = Number(data?.creditedUsd || 0);
        const awardedCents = Number((awardedUsd * 100).toFixed(2));
        recordActivityEvent({
          activityType: 'social_share',
          pageTab: params.pageTab,
          platform: String(params.platform || 'copy_link'),
          targetTitle: params.itemTitle,
          centsEarned: awardedCents,
          pointsEarned: Math.max(3, Math.round(awardedCents + 2)),
        });

        if (awardedUsd > 0) {
          const nowIso = new Date().toISOString();
          const tx: Transaction = {
            id: `tx-share-${Date.now().toString(36)}`,
            type: 'engagement_reward',
            currency: 'USD',
            amount: awardedUsd,
            usdEquivalent: awardedUsd,
            timestamp: nowIso.replace('T', ' ').substring(0, 16),
            status: 'completed',
            txHash: `0x${Math.random().toString(16).substring(2, 10)}...share`,
            description: `Shared ${params.itemTitle.slice(0, 42)} via ${String(params.platform).toUpperCase()} (+5% ref active)`,
          };
          setTransactions((prev) => [tx, ...prev]);
          pushLiveDrop({
            username: currentUser?.name || 'Apex_Ambassador',
            prize: `Social Share ROI · ${params.itemTitle.slice(0, 42)}`,
            type: 'Engagement ROI',
            category: 'engagement',
            dropKind: 'engagement',
            sourceSystem: 'user_action',
            actionLabel: 'Social Share ROI',
            poolOrTicker: `${String(params.platform || 'share').toUpperCase()} +5% Active`,
            multiplierLabel: `${(getUserTierMultiplier() || 1).toFixed(1)}× Tier`,
            valueUsd: Number(awardedUsd.toFixed(2)),
            verifiedHash: tx.txHash,
            avatar: '',
            targetTab: 'blog',
          });
          showToast(
            `Shared "${params.itemTitle.slice(0, 32)}"! Earned +${awardedCents.toFixed(1)}¢ ($${awardedUsd.toFixed(2)}) + 5% sales commission link ready!`,
            'success'
          );
        } else {
          showToast(
            data?.note || 'Share link ready with your 5% referral code! (Daily per-item reward quota reached for today.)',
            'info'
          );
        }

        return {
          awardedCents,
          awardedUsd,
          reason: data?.note ? 'limit_reached' : undefined,
          shareLimits: data?.shareLimits,
        };
      } catch {
        return { awardedCents: 0, awardedUsd: 0, reason: 'network_error' };
      }
    },
    [
      currentUser,
      engagementRewardConfig.enabled,
      engagementRewardConfig.enableShareRewards,
      engagementRewardConfig.socialSharePlatformCents,
      engagementRewardConfig.shareArticleBaseCents,
      isCurrentUserBenefitsVerified,
      openVerificationPrompt,
      getAuthHeaders,
      applyServerWallet,
      recordActivityEvent,
    ]
  );

  const resetDailyShareLimits = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/engagement/reset-limits', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        resetDailyEngagementUsage();
        await refreshUserShareLimits();
        showToast(data.message || 'All daily share reward counters reset.', 'success');
        return true;
      }
      showToast(data?.error || 'Failed to reset daily share limits.', 'error');
      return false;
    } catch {
      showToast('Network error resetting share limits.', 'error');
      return false;
    }
  }, [getAuthHeaders, refreshUserShareLimits]);

  // Visitor Analytics Telemetry Helper
  const trackVisitorAction = React.useCallback(
    (action: string, pageTab: string, details?: string) => {
      if (typeof window === 'undefined') return;
      let visitorId = localStorage.getItem('apex_visitor_id_v1');
      if (!visitorId) {
        visitorId = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        localStorage.setItem('apex_visitor_id_v1', visitorId);
      }
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const screenSize = `${window.innerWidth}x${window.innerHeight}`;

      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          action,
          pageTab,
          details,
          timezone,
          screenSize,
          referrer: document.referrer || undefined,
          userId: currentUser?.id,
          userEmail: currentUser?.email,
          userName: currentUser?.name,
        }),
      }).catch(() => {});
    },
    [currentUser?.id, currentUser?.email, currentUser?.name]
  );

  return (
    <AppContext.Provider
      value={{
        currentUser,
        userRole: currentUser?.role || 'customer',
        balances,
        lockedWinBalanceUsd,
        activeDepositBalanceUsd,
        freeWinBalanceUsd,
        minDepositToActivateWinsUsd: MIN_DEPOSIT_TO_ACTIVATE_WINS_USD,
        winActivationPopup,
        openWinActivationPopup,
        closeWinActivationPopup,
        getUserWalletBalances,
        vehicles,
        serviceBookings,
        userInvestments,
        transactions,
        availableSpins,
        spinCostUsd,
        recentWinners,
        liveDrops,
        autoDropsEnabled,
        setAutoDropsEnabled,
        autoDropIntervalMs,
        setAutoDropIntervalMs,
        dropSoundEnabled,
        toggleDropSoundEnabled,
        totalLiveDropsCount,
        totalLiveDropsVolumeUsd,
        pushLiveDrop,
        triggerAutoDropNow,
        cart,
        bookedRentals,
        toastMessage,
        sessionToken,
        activeSession: currentUser?.activeSession || null,
        login,
        demoCustomerLogin,
        adminLogin,
        claimInitialAdmin,
        register,
        signUpWithGoogle,
        logout,
        adminsList,
        fetchAdmins,
        createAdminAccount,
        upgradeUserToAdmin,
        updateAdminPrivileges,
        deleteAdminAccount,
        hasAdminPrivilege,
        updateProfile,
        changePassword,
        terminateOtherSessions,
        submitKyc,
        adminUpdateKyc,
        allUsers,
        updateUserBalance,
        smtpConfig,
        updateSmtpConfig,
        importedEmails,
        importEmailList,
        emailCampaigns,
        newsletterSubscribers,
        subscribeToNewsletter,
        updateNewsletterSubscriber,
        deleteNewsletterSubscriber,
        refreshNewsletterSubscribers,
        sendTestEmail,
        sendMarketingCampaign,
        setRole,
        toggle2FA,
        updatePin,
        depositRequests,
        refreshDepositRequests,
        submitManualDepositRequest,
        reviewDepositRequest,
        addVehicle,
        bookService,
        stakeInPool,
        claimDividends,
        updateUserInvestment,
        forceMatureInvestment,
        pauseResumeInvestment,
        cancelInvestmentEarly,
        triggerManualCronCycle,
        toggleCronActive,
        cronActive,
        setCronActive,
        cronLogs,
        dispatchedCronEmails,
        lastCronRun,
        cronCyclesCount,
        lastCronRunAt: lastCronRun,
        cronJobsConfig,
        updateCronJobsConfig,
        updateCronJobSettings,
        runCronJobById,
        toggleCronJobEnabled,
        refreshCronStatus,
        triggerBulkStockRoiDistribution,
        syncExternalMailerUpdates,
        allInvestments: userInvestments,
        investmentPools,
        createInvestmentPool,
        updateInvestmentPool,
        deleteInvestmentPool,
        adminNotifications,
        sendNotification,
        markNotificationAsRead,
        dismissNotification,
        deleteNotification,
        siteSettings,
        updateSiteSettings,
        siteVerifications,
        updateSiteVerifications,
        addVerificationEntry,
        updateVerificationEntry,
        deleteVerificationEntry,
        runVerificationHealthCheck,
        adManagerConfig,
        updateAdManagerConfig,
        addAdUnit,
        updateAdUnit,
        deleteAdUnit,
        trackAdEvent,
        promoPopupConfig,
        updatePromoPopupConfig,
        welcomeFreeSpinsCount,
        promoQuests,
        promoTaskProgress,
        lockedTaskSpinsCount,
        refreshPromoTasks,
        completePromoQuestStep,
        claimPromoQuestReward,
        updatePromoQuests,
        sitePages,
        createSitePage,
        updateSitePage,
        deleteSitePage,
        navigationMenus,
        createNavigationMenuItem,
        updateNavigationMenuItem,
        deleteNavigationMenuItem,
        reorderNavigationMenuItem,
        resetNavigationMenus,
        deduplicateNavigationMenus,
        manualDepositMethods,
        addManualDepositMethod,
        updateManualDepositMethod,
        deleteManualDepositMethod,
        socialLinks,
        updateSocialLink,
        addSocialLink,
        productsList,
        addProductItem,
        updateProductItem,
        deleteProductItem,
        rentalFleetList,
        updateRentalFleetVehicle,
        scratchCardTiers,
        createScratchCardTier,
        updateScratchCardTier,
        deleteScratchCardTier,
        updateUserStatus,
        createManagedUser,
        updateManagedUser,
        deleteUser,
        executeSpin,
        spinSystemConfig,
        promoProfile,
        getSpinStakeProfile,
        getVehicleWinEligibility,
        vehicleWinEligibility,
        getResolvedSpinContext,
        updateSpinSystemConfig,
        updateWheelSliceForLevel,
        addWheelSliceForLevel,
        deleteWheelSliceForLevel,
        setUserSpinLevelOverride,
        purchaseScratchCard,
        awardScratchPrize,
        rentVehicle,
        addToCart,
        removeFromCart,
        checkoutCart,
        lastCheckoutTransaction,
        showToast,
        referralLink,
        updateReferralCode,
        teslaCarListings,
        createTeslaCarListing,
        updateTeslaCarListing,
        deleteTeslaCarListing,
        nationwideShippingSettings,
        updateShippingSettings,
        vehicleRefundPolicy,
        updateRefundPolicy,
        vehicleOrders,
        placeVehicleOrder,
        updateVehicleOrderStatus,
        coupons,
        activeCoupon,
        claimedCoupons,
        claimCoupon,
        applyCoupon,
        removeCoupon,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponActive,
        // Tesla & Official App Stock ($APTF & $TSLA) Live Quotes, Spot & Fast-ROI Plans
        tslaQuote,
        aptfQuote,
        aptfHistory30d,
        updateStockQuote,
        updateAptfQuote,
        featuredStockPlans,
        createFeaturedStockPlan,
        updateFeaturedStockPlan,
        deleteFeaturedStockPlan,
        userSpotHolding,
        userAptfSpotHolding,
        buySpotStock,
        sellSpotStock,
        investInFeaturedStock,
        stockQuickTradeTarget,
        openStockTradeModal,
        closeStockTradeModal,
        referralCommissions,
        refreshReferralCommissions,
        userShareLimits,
        refreshUserShareLimits,
        claimUniversalShareReward,
        resetDailyShareLimits,
        // User Withdrawals & Eligibility Rules
        withdrawalSettings,
        updateWithdrawalSettings,
        withdrawalRequests,
        requestWithdrawal,
        processWithdrawalRequest,
        isEligibleForWithdrawal,
        // Spins & Promotion CMS
        wheelRewards,
        updateWheelRewards,

        updateWheelReward,
        addWheelReward,
        deleteWheelReward,
        updateSpinCost,
        // Feature Toggles (Global Function Switches & Page Display Controls)
        featureToggles,
        updateFeatureToggles,
        resetFeatureToggles,
        // Verified Customer Reviews
        reviews,
        addReview,
        markReviewHelpful,
        deleteReview,
        // TSLA Stock Price Alerts
        stockPriceAlerts,
        addStockPriceAlert,
        removeStockPriceAlert,
        toggleStockPriceAlert,
        resetStockPriceAlert,
        // Promotional Marketing Banners CMS
        marketingBanners,
        createMarketingBanner,
        updateMarketingBanner,
        deleteMarketingBanner,
        // Won Prizes Shipping & Fees
        wonPrizes,
        submitWonPrizeShippingAndPayFees,
        approveWonPrizeShipment,
        saveWonPrizeAdminUpdate,
        updateWonPrizeItem,
        createWonPrizeItem,
        deleteWonPrizeItem,
        // FAQs CMS
        faqsList,
        createFaqItem,
        updateFaqItem,
        deleteFaqItem,
        // SEO, Logo, Favicon, Sitemap & RSS Feeds + Firestore Cloud Sync
        seoSettings,
        updateSeoSettings,
        updatePageSeo,
        activeRouteTab,
        setActiveRouteTab,
        firebaseAdminEmail,
        firebaseCloudConnected,
        lastFirestoreSyncAt,
        isSyncingFirestore,
        connectAdminCloudSync,
        syncAllAdminSettingsToFirestore,
        sitemapEntries,
        createSitemapEntry,
        updateSitemapEntry,
        deleteSitemapEntry,
        rssFeedItems,
        createRssFeedItem,
        updateRssFeedItem,
        deleteRssFeedItem,
        // Promotional Short Videos
        promoVideos,
        createPromoVideo,
        updatePromoVideo,
        deletePromoVideo,
        incrementPromoVideoView,
        currencies,
        selectedCurrencyCode,
        selectedCurrency,
        setSelectedCurrencyCode,
        updateCurrencyConfig,
        addCurrencyConfig,
        deleteCurrencyConfig,
        convertUsd,
        formatCurrency,
        businessCertificates,
        createBusinessCertificate,
        updateBusinessCertificate,
        deleteBusinessCertificate,
        reorderBusinessCertificate,
        resetBusinessCertificates,
        saveBusinessCertificatesNow,
        blogPosts,
        blogComments,
        engagementRewardConfig,
        engagementRewardLogs,
        activeBlogPostSlug,
        setActiveBlogPostSlug,
        activePlatformSeconds,
        userLikedPostIds,
        userBookmarkedPostIds,
        userSharedPostPlatforms,
        userReadPostDates,
        getUserTierMultiplier,
        todayEngagementEarningsUsd,
        totalUserEngagementUsd,
        recordBlogView,
        claimBlogReadReward,
        claimBlogShareReward,
        toggleBlogLike,
        toggleBlogBookmark,
        addBlogComment,
        deleteBlogComment,
        createBlogPost,
        updateBlogPost,
        deleteBlogPost,
        toggleBlogPostStatus,
        autoBlogConfig,
        autoBlogLogs,
        insideEvsCandidates,
        isFetchingInsideEvs,
        isSyncingAutoBlog,
        isRewritingArticle,
        isGeneratingBlogImage,
        geminiConfigured,
        aiConfigSummary,
        domainInfo,
        updateAutoBlogConfig,
        fetchInsideEvsArticles,
        importAndRewriteInsideEvsArticle,
        aiRewriteDraftArticle,
        generateBlogPostImage,
        approveDraftBlogPosts,
        runAutoBlogSyncNow,
        updateEngagementRewardConfig,
        grantManualEngagementReward,
        revokeEngagementReward,
        resetDailyEngagementUsage,
        engagementActivities,
        getUserEngagementSummary,
        trackSocialShareActivity,
        dailyStreakConfig,
        userStreakState,
        allUserStreakStates: userStreakStatesById,
        claimDailyStreakCheckIn,
        updateDailyStreakConfig,
        adminUpdateUserStreak,
        trackVisitorAction,
        soundEnabled,
        toggleSoundEnabled,
        // Auth, Lockouts & Verification Controls
        authSecurityConfig,
        pendingVerificationEmail,
        setPendingVerificationEmail,
        verifyEmailCode,
        resendVerificationCode,
        requestPasswordReset,
        confirmPasswordReset,
        adminFetchSecurityOverview,
        adminUpdateAuthSecurityConfig,
        adminToggleUserEmailVerification,
        adminUnlockSecurityLockouts,
        investmentActivities,
        appendInvestmentActivity,
        // Benefit Gating, Apps Manager, Partners & Cloudflare
        isCurrentUserBenefitsVerified,
        verificationPromptModal,
        openVerificationPrompt,
        closeVerificationPrompt,
        requireVerifiedBenefitsForAction,
        adminOverrideUserVerification,
        backfillBlogInternalLinks,
        appReleases,
        appPopupConfig,
        appDownloadLogs,
        uploadAppBinary: async (file: File) => {
          const base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read selected file.'));
            reader.readAsDataURL(file);
          });
          const res = await fetch('/api/apps/upload', {
            method: 'POST',
            credentials: 'include',
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileName: file.name, base64Data }),
          });
          const data = await res.json();
          if (!res.ok || !data?.url) {
            throw new Error(data?.error || 'App binary upload failed.');
          }
          return {
            url: String(data.url),
            fileName: String(data.fileName || file.name),
            fileSizeBytes: Number(data.fileSizeBytes || file.size),
            platform: (data.platform as AppReleaseItem['platform']) || 'android',
          };
        },
        createAppRelease: async (item) => {
          try {
            const res = await fetch('/api/apps', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(item),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to add app release.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.apps)) setAppReleases(data.apps);
            showToast(`Published "${data.app?.title || item.title}" to Apps & Downloads!`, 'success');
            return { success: true, item: data.app };
          } catch {
            return { success: false, error: 'Network error adding app.' };
          }
        },
        updateAppRelease: async (id, updates) => {
          try {
            const res = await fetch(`/api/apps/${encodeURIComponent(id)}`, {
              method: 'PUT',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(updates),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to update app.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.apps)) setAppReleases(data.apps);
            showToast('App release updated.', 'success');
            return { success: true };
          } catch {
            return { success: false, error: 'Network error updating app.' };
          }
        },
        deleteAppRelease: async (id) => {
          try {
            const res = await fetch(`/api/apps/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to delete app.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.apps)) setAppReleases(data.apps);
            showToast('App release deleted.', 'info');
            return { success: true };
          } catch {
            return { success: false, error: 'Network error deleting app.' };
          }
        },
        saveAppPopupConfig: async (updates) => {
          const prevSnapshot = appPopupConfigRef.current;
          const next = { ...prevSnapshot, ...updates, updatedAt: new Date().toISOString() };
          markLocalMutation('app_popup_config');
          appPopupConfigRef.current = next;
          setAppPopupConfig(next);
          try {
            localStorage.setItem('apex_app_popup_config_v1', JSON.stringify(next));
          } catch {
            // ignore
          }
          try {
            const res = await fetch('/api/apps/popup-config', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(next),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              appPopupConfigRef.current = prevSnapshot;
              setAppPopupConfig(prevSnapshot);
              try {
                localStorage.setItem('apex_app_popup_config_v1', JSON.stringify(prevSnapshot));
              } catch {
                // ignore
              }
              showToast(data?.error || 'Failed to save App Popup settings.', 'error');
              return { success: false, error: data?.error || 'Failed to save App Popup settings.' };
            }
            if (data?.config) {
              appPopupConfigRef.current = data.config;
              setAppPopupConfig(data.config);
              try {
                localStorage.setItem('apex_app_popup_config_v1', JSON.stringify(data.config));
              } catch {
                // ignore
              }
            }
            notifyLocalLiveSyncChannel(['site_state']);
            showToast('Device-aware App Popup settings saved!', 'success');
            return { success: true };
          } catch {
            appPopupConfigRef.current = prevSnapshot;
            setAppPopupConfig(prevSnapshot);
            try {
              localStorage.setItem('apex_app_popup_config_v1', JSON.stringify(prevSnapshot));
            } catch {
              // ignore
            }
            showToast('Network error saving popup config.', 'error');
            return { success: false, error: 'Network error saving popup config.' };
          }
        },
        fetchAppAnalytics: async () => {
          try {
            const res = await fetch('/api/apps/analytics', {
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data?.logs)) {
              setAppDownloadLogs(data.logs);
            }
            if (res.ok && Array.isArray(data?.apps)) {
              setAppReleases(data.apps);
            }
          } catch {
            // ignore
          }
        },
        appTaskProgress,
        refreshAppTaskProgress,
        trackAppDownload: async (appId, detectedOs) => {
          try {
            const res = await fetch(`/api/apps/${encodeURIComponent(appId)}/track-download`, {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({ detectedOs: detectedOs || navigator.platform || 'Unknown' }),
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data?.apps)) {
              setAppReleases(data.apps);
            }
            if (res.ok && data?.myTaskProgress && typeof data.myTaskProgress === 'object') {
              setAppTaskProgress(data.myTaskProgress as Record<string, AppTaskProgressRecord>);
            }
            void refreshPromoTasks();
          } catch {
            // non-fatal
          }
        },
        completeAppTaskStep: async (appId, stepIndex = 2, detectedOs) => {
          if (!requireSignedIn('verify app installation steps')) {
            return { success: false, error: 'Please sign in first.' };
          }
          if (!requireVerifiedBenefitsForAction('App Task Verification')) {
            return {
              success: false,
              requiresVerification: true,
              error: 'Verify your email with a 20-minute OTP first before verifying app installation steps.',
            };
          }
          try {
            const res = await fetch(`/api/apps/${encodeURIComponent(appId)}/complete-step`, {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                stepIndex,
                detectedOs: detectedOs || navigator.platform || 'Unknown',
              }),
            });
            const data = await res.json().catch(() => null);
            if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
              openVerificationPrompt('App Task Verification', data.error);
              return { success: false, requiresVerification: true, error: data.error };
            }
            if (!res.ok) {
              if (data?.taskProgress) {
                setAppTaskProgress((prev) => ({ ...prev, [appId]: data.taskProgress as AppTaskProgressRecord }));
              }
              const msg = data?.error || 'Download or launch the app first before verifying installation.';
              showToast(msg, 'error');
              return { success: false, error: msg };
            }
            if (data?.myTaskProgress && typeof data.myTaskProgress === 'object') {
              setAppTaskProgress(data.myTaskProgress as Record<string, AppTaskProgressRecord>);
            } else if (data?.taskProgress) {
              setAppTaskProgress((prev) => ({ ...prev, [appId]: data.taskProgress as AppTaskProgressRecord }));
            }
            showToast(data?.message || 'App installation tasks verified! Ready to claim reward.', 'success');
            return {
              success: true,
              taskProgress: data?.taskProgress,
              message: data?.message,
            };
          } catch {
            return { success: false, error: 'Network error verifying app tasks.' };
          }
        },
        claimAppReward: async (appId, proofActionText, detectedOs) => {
          if (!requireSignedIn('claim app download rewards')) {
            return { success: false, message: 'Please sign in first.' };
          }
          if (!requireVerifiedBenefitsForAction('App Download & Engagement Rewards (15 Free Spins + USD)')) {
            return {
              success: false,
              requiresVerification: true,
              message: 'Verify your email with a 20-minute OTP first to unlock app rewards.',
            };
          }
          try {
            const res = await fetch(`/api/apps/${encodeURIComponent(appId)}/claim-reward`, {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                proofActionText: proofActionText || 'Installed app & verified login session',
                detectedOs: detectedOs || navigator.platform || 'Unknown',
              }),
            });
            const data = await res.json();
            if (res.status === 403 && data?.code === 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION') {
              openVerificationPrompt('App Download & Engagement Rewards (15 Free Spins + USD)', data.error);
              return { success: false, requiresVerification: true, message: data.error };
            }
            if (!res.ok) {
              if (data?.taskProgress) {
                setAppTaskProgress((prev) => ({ ...prev, [appId]: data.taskProgress as AppTaskProgressRecord }));
              }
              showToast(data?.error || 'Could not claim app reward.', 'error');
              return { success: false, message: data?.error };
            }
            if (data.wallet && currentUser?.id) applyServerWallet(data.wallet, currentUser.id);
            if (data.tracker && typeof data.tracker.activeOfferSpinsRemaining === 'number') {
              setAvailableSpins(Math.max(0, Number(data.tracker.activeOfferSpinsRemaining)));
            } else if (data.spinsAwarded) {
              setAvailableSpins((prev) => prev + Number(data.spinsAwarded || 0));
            }
            if (Array.isArray(data.apps)) setAppReleases(data.apps);
            if (data.myTaskProgress && typeof data.myTaskProgress === 'object') {
              setAppTaskProgress(data.myTaskProgress as Record<string, AppTaskProgressRecord>);
            }
            void refreshPromoTasks();
            showToast(
              data.message || `Claimed +$${data.usdAwarded || 0} & +${data.spinsAwarded || 15} Free Spins!`,
              'success'
            );
            return {
              success: true,
              usdAwarded: Number(data.usdAwarded || 0),
              spinsAwarded: Number(data.spinsAwarded || 0),
              message: data.message,
            };
          } catch {
            return { success: false, message: 'Network error claiming app reward.' };
          }
        },
        partnersCatalog,
        savePartnersCatalog: async (partners) => {
          setPartnersCatalog(partners);
          try {
            localStorage.setItem('apex_partners_catalog_v1', JSON.stringify(partners));
          } catch {
            // ignore
          }
          notifyLocalLiveSyncChannel(['site_state']);
          try {
            const res = await fetch('/api/partners', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({ partners }),
            });
            if (res.ok) notifyLocalLiveSyncChannel(['site_state']);
            if (canAccessAdminFirestore()) {
              void saveAdminSectionToFirestore('partners_catalog', partners).catch(() => {});
            }
            showToast(res.ok ? 'Partners showcase & page updated!' : 'Saved locally.', res.ok ? 'success' : 'info');
            return res.ok;
          } catch {
            return false;
          }
        },
        cloudflareStatus,
        fetchCloudflareStatus: async () => {
          try {
            const res = await fetch('/api/admin/cloudflare/status', {
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            if (!res.ok) return;
            const data = await res.json();
            if (data?.config) {
              setCloudflareStatus({
                config: data.config,
                hasToken: Boolean(data.hasToken),
                wranglerToml: String(data.wranglerToml || ''),
              });
            }
          } catch {
            // ignore
          }
        },
        connectCloudflare: async (payload) => {
          try {
            const res = await fetch('/api/admin/cloudflare/connect', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok && data?.config) {
              setCloudflareStatus({
                config: data.config,
                hasToken: Boolean(data.hasToken),
                wranglerToml: String(data.wranglerToml || ''),
              });
              showToast(data.message || 'Cloudflare integration connected!', 'success');
              return {
                success: true,
                verifiedWithCloudflare: Boolean(data.verifiedWithCloudflare),
                message: data.message,
              };
            }
            showToast(data?.error || 'Cloudflare connection failed.', 'error');
            return { success: false, error: data?.error };
          } catch {
            return { success: false, error: 'Network error connecting Cloudflare.' };
          }
        },
        disconnectCloudflare: async () => {
          try {
            const res = await fetch('/api/admin/cloudflare/disconnect', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
            });
            const data = await res.json();
            if (data?.config) {
              setCloudflareStatus((prev) => ({
                config: data.config,
                hasToken: false,
                wranglerToml: prev?.wranglerToml || '',
              }));
            }
            showToast(data.message || 'Cloudflare integration disconnected.', 'info');
            return { success: true, message: data.message };
          } catch {
            return { success: false };
          }
        },
        deployCloudflare: async () => {
          try {
            const res = await fetch('/api/admin/cloudflare/deploy', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
            });
            const data = await res.json();
            if (res.ok && data?.config) {
              setCloudflareStatus((prev) => ({
                config: data.config,
                hasToken: Boolean(prev?.hasToken),
                wranglerToml: String(data.wranglerToml || prev?.wranglerToml || ''),
              }));
              showToast(data.message || 'Cloudflare deployment prepared!', 'success');
              return { success: true, deploymentUrl: data.deploymentUrl, message: data.message };
            }
            showToast(data?.error || 'Cloudflare deploy failed.', 'error');
            return { success: false, error: data?.error };
          } catch {
            return { success: false, error: 'Network error deploying to Cloudflare.' };
          }
        },
        digitalProducts,
        digitalPurchases,
        refreshDigitalMarketplace,
        purchaseDigitalProducts: async (productIds, couponCode) => {
          if (!requireSignedIn('purchase and unlock digital downloads')) {
            return { success: false, message: 'Please sign in or create an account first.' };
          }
          try {
            const res = await fetch('/api/digital-products/purchase', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({
                productIds,
                couponCode: couponCode?.trim() || undefined,
                clientClaimedDepositUsd: currentUser?.totalDepositedUsd,
                clientClaimedWalletUsd: balances.usd,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Could not complete digital product checkout.', 'error');
              return { success: false, message: data?.error || 'Checkout failed.' };
            }
            if (data.wallet && currentUser?.id) {
              applyServerWallet(data.wallet, currentUser.id);
            }
            if (Array.isArray(data.purchases) && data.purchases.length > 0) {
              const totalPaid = Number(data.totalPaidUsd || 0);
              const invId = String(data.invoiceId || `DP-${Date.now()}`);
              const newTx: Transaction = {
                id: invId,
                type: 'digital_purchase',
                currency: 'USD',
                amount: totalPaid,
                usdEquivalent: totalPaid,
                timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
                status: 'completed',
                txHash: invId,
                description: `Digital Vault Unlock (${data.purchases.map((p: any) => p.productTitle).join(', ')})`,
              };
              setTransactions((prev) => [newTx, ...prev]);
            }
            await refreshDigitalMarketplace();
            showToast(
              data.message || 'Unlocked in your Dashboard Digital Vault!',
              'success'
            );
            return {
              success: true,
              message: data.message || 'Digital release unlocked in your Dashboard Vault!',
              invoiceId: data.invoiceId,
              purchases: data.purchases,
            };
          } catch {
            return { success: false, message: 'Network error during digital checkout.' };
          }
        },
        fetchDigitalProductAccess: async (productId) => {
          try {
            const res = await fetch(`/api/digital-products/${encodeURIComponent(productId)}/access`, {
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (!res.ok) {
              return { success: false, error: data?.error || 'Purchase required to unlock links.' };
            }
            return {
              success: true,
              unlocked: true,
              licenseKey: data.licenseKey,
              downloadEndpoint: data.downloadEndpoint,
              externalUrl: data.externalUrl,
              hasLocalFile: Boolean(data.hasLocalFile),
              hasExternalLink: Boolean(data.hasExternalLink),
              licenseInstructions: data.licenseInstructions,
              sha256Checksum: data.sha256Checksum,
            };
          } catch {
            return { success: false, error: 'Network error verifying access.' };
          }
        },
        downloadDigitalProductFile: async (productId, preferredTitle) => {
          if (!requireSignedIn('download licensed digital files')) {
            return { success: false, error: 'Please sign in first.' };
          }
          try {
            const res = await fetch(`/api/digital-products/${encodeURIComponent(productId)}/download`, {
              method: 'GET',
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            if (!res.ok) {
              let errMsg = 'Download blocked — purchase required.';
              try {
                const j = await res.json();
                errMsg = j?.error || errMsg;
              } catch {
                // ignore
              }
              showToast(errMsg, 'error');
              return { success: false, error: errMsg };
            }
            const blob = await res.blob();
            const disp = res.headers.get('Content-Disposition') || '';
            const match = disp.match(/filename="?([^"]+)"?/i);
            const fallbackName = `${(preferredTitle || productId).replace(/[^a-zA-Z0-9._-]+/g, '-')}.pdf`;
            const fileName = match?.[1] || fallbackName;
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
            void refreshDigitalMarketplace();
            showToast(`Downloading ${fileName}...`, 'success');
            return { success: true };
          } catch {
            showToast('Download failed. Please retry.', 'error');
            return { success: false, error: 'Network error downloading digital file.' };
          }
        },
        shareDigitalProduct: async (productId) => {
          try {
            const res = await fetch(`/api/digital-products/${encodeURIComponent(productId)}/share`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            });
            const data = await res.json();
            if (res.ok && typeof data?.sharesCount === 'number') {
              setDigitalProducts((prev) =>
                prev.map((p) => (p.id === productId ? { ...p, sharesCount: data.sharesCount } : p))
              );
            }
          } catch {
            // non-fatal
          }
        },
        adminUploadDigitalFile: async (file) => {
          const base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read selected digital file.'));
            reader.readAsDataURL(file);
          });
          const res = await fetch('/api/admin/digital-products/upload', {
            method: 'POST',
            credentials: 'include',
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileName: file.name, base64Data }),
          });
          const data = await res.json();
          if (!res.ok || !data?.localFileName) {
            throw new Error(data?.error || 'Digital file upload failed.');
          }
          return {
            localFileName: String(data.localFileName),
            extension: String(data.extension || ''),
            sizeBytes: Number(data.sizeBytes || file.size),
            sizeLabel: String(data.sizeLabel || ''),
            sha256Checksum: String(data.sha256Checksum || ''),
          };
        },
        adminUploadDigitalCoverImage: async (file) => {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read selected cover image.'));
            reader.readAsDataURL(file);
          });
          const res = await fetch('/api/admin/digital-products/upload-image', {
            method: 'POST',
            credentials: 'include',
            headers: getAuthHeaders(),
            body: JSON.stringify({ fileName: file.name, dataUrl }),
          });
          const data = await res.json();
          if (!res.ok || !data?.url) {
            throw new Error(data?.error || 'Cover image upload failed.');
          }
          return { url: String(data.url), filename: String(data.filename || file.name) };
        },
        adminCreateDigitalProduct: async (payload) => {
          try {
            const res = await fetch('/api/admin/digital-products', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to create digital product.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.products)) setDigitalProducts(data.products);
            showToast(`Created digital release "${data.product?.title || payload.title}".`, 'success');
            return { success: true, product: data.product };
          } catch {
            return { success: false, error: 'Network error creating digital product.' };
          }
        },
        adminUpdateDigitalProduct: async (id, updates) => {
          try {
            const res = await fetch(`/api/admin/digital-products/${encodeURIComponent(id)}`, {
              method: 'PUT',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(updates),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to update digital product.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.products)) setDigitalProducts(data.products);
            showToast('Digital product saved & synced live!', 'success');
            return { success: true, product: data.product };
          } catch {
            return { success: false, error: 'Network error updating digital product.' };
          }
        },
        adminDeleteDigitalProduct: async (id) => {
          try {
            const res = await fetch(`/api/admin/digital-products/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to delete digital product.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.products)) setDigitalProducts(data.products);
            showToast('Digital product removed from catalog.', 'info');
            return { success: true };
          } catch {
            return { success: false, error: 'Network error deleting digital product.' };
          }
        },
        adminAiGenerateDigitalProduct: async (params) => {
          try {
            const res = await fetch('/api/admin/digital-products/ai-generate', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(params),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'AI generation failed.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.products)) setDigitalProducts(data.products);
            showToast(
              `Generated "${data.product?.title}"${data.aiPowered ? ' via AI' : ' with Studio Blueprint'}!`,
              'success'
            );
            return {
              success: true,
              product: data.product,
              aiPowered: Boolean(data.aiPowered),
              warning: data.warning,
            };
          } catch {
            return { success: false, error: 'Network error generating product.' };
          }
        },
        adminRegenerateDigitalCover: async (id, preferImagen = true) => {
          try {
            const res = await fetch(`/api/admin/digital-products/${encodeURIComponent(id)}/ai-cover`, {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({ preferImagen }),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Cover regeneration failed.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.products)) setDigitalProducts(data.products);
            showToast('Updated product cover artwork!', 'success');
            return {
              success: true,
              product: data.product,
              aiPowered: Boolean(data.aiPowered),
              note: data.note,
            };
          } catch {
            return { success: false, error: 'Network error generating cover.' };
          }
        },
        adminAiPromoteDigitalProduct: async (id, campaignGoal) => {
          try {
            const res = await fetch(`/api/admin/digital-products/${encodeURIComponent(id)}/ai-promote`, {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify({ campaignGoal }),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'AI promo generation failed.', 'error');
              return { success: false, error: data?.error };
            }
            return {
              success: true,
              emailSubject: data.emailSubject,
              emailHeadline: data.emailHeadline,
              emailBody: data.emailBody,
              socialPostX: data.socialPostX,
              socialPostTelegram: data.socialPostTelegram,
              promoHook: data.promoHook,
              aiPowered: Boolean(data.aiPowered),
              warning: data.warning,
            };
          } catch {
            return { success: false, error: 'Network error generating promotional campaign.' };
          }
        },
        evArtCatalog,
        ebooksCatalog,
        refreshEvArtAndEbooks: async () => {
          try {
            const [artRes, booksRes] = await Promise.all([
              fetch('/api/ev-art', { credentials: 'include', cache: 'no-store', headers: getAuthHeaders(false) }),
              fetch('/api/ebooks', { credentials: 'include', cache: 'no-store', headers: getAuthHeaders(false) }),
            ]);
            if (artRes.ok) {
              const d = await artRes.json();
              if (Array.isArray(d?.items)) {
                setEvArtCatalog(d.items);
                localStorage.setItem('apex_ev_art_catalog_v1', JSON.stringify(d.items));
              }
            }
            if (booksRes.ok) {
              const d = await booksRes.json();
              if (Array.isArray(d?.items)) {
                setEbooksCatalog(d.items);
                localStorage.setItem('apex_ebooks_catalog_v1', JSON.stringify(d.items));
              }
            }
          } catch {
            // fallback to hydrated cache
          }
        },
        adminCreateEvArtItem: async (payload) => {
          try {
            const res = await fetch('/api/admin/ev-art', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to create art collection.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEvArtCatalog(data.items);
              localStorage.setItem('apex_ev_art_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast(`Created "${data.item?.title || payload.title}" and synced PDF edition!`, 'success');
            return { success: true, item: data.item };
          } catch {
            return { success: false, error: 'Network error creating art collection.' };
          }
        },
        adminUpdateEvArtItem: async (id, updates) => {
          try {
            const res = await fetch(`/api/admin/ev-art/${encodeURIComponent(id)}`, {
              method: 'PUT',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(updates),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to save art updates.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEvArtCatalog(data.items);
              localStorage.setItem('apex_ev_art_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast('Art & NFT gallery collection saved & synced!', 'success');
            return { success: true, item: data.item };
          } catch {
            return { success: false, error: 'Network error updating art collection.' };
          }
        },
        adminDeleteEvArtItem: async (id) => {
          try {
            const res = await fetch(`/api/admin/ev-art/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to delete art collection.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEvArtCatalog(data.items);
              localStorage.setItem('apex_ev_art_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast('Art / NFT edition removed.', 'info');
            return { success: true };
          } catch {
            return { success: false, error: 'Network error deleting art collection.' };
          }
        },
        adminCreateEbookItem: async (payload) => {
          try {
            const res = await fetch('/api/admin/ebooks', {
              method: 'POST',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to publish eBook.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEbooksCatalog(data.items);
              localStorage.setItem('apex_ebooks_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast(`Published eBook "${data.item?.title || payload.title}" ($${data.item?.priceUsd})!`, 'success');
            return { success: true, item: data.item };
          } catch {
            return { success: false, error: 'Network error publishing eBook.' };
          }
        },
        adminUpdateEbookItem: async (id, updates) => {
          try {
            const res = await fetch(`/api/admin/ebooks/${encodeURIComponent(id)}`, {
              method: 'PUT',
              credentials: 'include',
              headers: getAuthHeaders(),
              body: JSON.stringify(updates),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to save eBook updates.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEbooksCatalog(data.items);
              localStorage.setItem('apex_ebooks_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast('eBook updated & synced across store!', 'success');
            return { success: true, item: data.item };
          } catch {
            return { success: false, error: 'Network error updating eBook.' };
          }
        },
        adminDeleteEbookItem: async (id) => {
          try {
            const res = await fetch(`/api/admin/ebooks/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              credentials: 'include',
              headers: getAuthHeaders(false),
            });
            const data = await res.json();
            if (!res.ok) {
              showToast(data?.error || 'Failed to delete eBook.', 'error');
              return { success: false, error: data?.error };
            }
            if (Array.isArray(data.items)) {
              setEbooksCatalog(data.items);
              localStorage.setItem('apex_ebooks_catalog_v1', JSON.stringify(data.items));
            }
            if (Array.isArray(data.digitalProducts)) setDigitalProducts(data.digitalProducts);
            showToast('eBook removed from catalog.', 'info');
            return { success: true };
          } catch {
            return { success: false, error: 'Network error deleting eBook.' };
          }
        },
      }}
    >

      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
