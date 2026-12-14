import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Wrench,
  Wallet,
  Shield,
  Car,
  Plus,
  Lock,
  Smartphone,
  ArrowUpRight,
  ArrowDownLeft,
  Zap,
  Users,
  MapPin,
  Calendar,
  FileText,
  Edit3,
  Server,
  LogOut,
  X,
  History,
  ShieldCheck,
  Building,
  CheckCircle,
  Camera,
  Upload,
  BadgeCheck,
  AlertCircle,
  FileCheck,
  Image as ImageIcon,
  TrendingUp,
  Bell,
  BellRing,
  Activity,
  Flame,
  DollarSign,
  Clock,
  Trophy,
  Globe,
  Maximize2,
  Crown,
  Download,
  Coins,
  Share2,
  Mail,
  KeyRound,
  Package,
  Laptop,
  ExternalLink,
  Gift,
  Sparkles,
  FileDown,
  Copy,
  Check,
  FolderLock,
} from 'lucide-react';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { TeslaVehicle, ServiceBooking, UserKycData, FeaturedStockPlan, EngagementActionType } from '../types';
import { ReferralHub } from './ReferralHub';
import { UserInvestmentBoard } from './UserInvestmentBoard';
import { NotificationInbox } from './NotificationInbox';
import { RoiGrowthChart } from './RoiGrowthChart';
import { UserWonPrizesTab } from './UserWonPrizesTab';
import { PendingShipmentsSection } from './PendingShipmentsSection';
import { LoyaltyHub, getLoyaltyTierSummary } from './LoyaltyHub';
import { DailyStreakCard } from './DailyStreakCard';
import { ImageLightbox } from './ImageLightbox';
import { StockCandlestickChart } from './StockCandlestickChart';
import { ShareEarnBar } from './ShareEarnBar';
import { downloadTransactionInvoicePdf, downloadServiceInvoicePdf } from '../lib/invoicePdf';

interface DashboardProps {
  onOpenDeposit: () => void;
  onOpenWithdraw?: () => void;
  onNavigateToServices: () => void;
  onOpenAuth: () => void;
  onOpenTracking?: (trackingNumber?: string) => void;
}


const PRESET_AVATARS = [
  {
    name: 'Cyber Driver Plaid',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Roadster Test Pilot',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Cybertruck Overland',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Founders Club Executive',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Plaid Track Racer',
    url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Stealth Matte Specialist',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Austin Gigafactory Lead',
    url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
  },
  {
    name: 'Supercharger Node Tech',
    url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=250&q=80',
  },
];

export const Dashboard: React.FC<DashboardProps> = ({
  onOpenDeposit,
  onOpenWithdraw,
  onNavigateToServices,
  onOpenAuth,
  onOpenTracking,
}) => {

  const {
    currentUser,
    balances,
    vehicles,
    serviceBookings,
    transactions,
    userInvestments,
    adminNotifications,
    addVehicle,
    toggle2FA,
    updatePin,
    updateProfile,
    changePassword,
    terminateOtherSessions,
    submitKyc,
    logout,
    showToast,
    tslaQuote,
    aptfQuote,
    userSpotHolding,
    userAptfSpotHolding,
    featuredStockPlans,
    buySpotStock,
    sellSpotStock,
    investInFeaturedStock,
    openStockTradeModal,
    featureToggles,
    wonPrizes,
    depositRequests,
    refreshDepositRequests,
    currencies,
    selectedCurrencyCode,
    selectedCurrency,
    setSelectedCurrencyCode,
    formatCurrency,
    engagementRewardConfig,
    engagementRewardLogs,
    engagementActivities,
    getUserEngagementSummary,
    activePlatformSeconds,
    authSecurityConfig,
    verifyEmailCode,
    resendVerificationCode,
    requestPasswordReset,
    appReleases,
    appDownloadLogs,
    appTaskProgress,
    trackAppDownload,
    completeAppTaskStep,
    refreshAppTaskProgress,
    claimAppReward,
    promoTaskProgress,
    promoPopupConfig,
    isCurrentUserBenefitsVerified,
    requireVerifiedBenefitsForAction,
    openVerificationPrompt,
    digitalProducts,
    digitalPurchases,
    downloadDigitalProductFile,
    fetchDigitalProductAccess,
    refreshDigitalMarketplace,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'garage' | 'digital_vault' | 'apps' | 'loyalty' | 'engagement' | 'won_prizes' | 'stocks' | 'services' | 'history' | 'wallet' | 'investments' | 'notifications' | 'kyc' | 'referrals' | 'security'
  >(() => {
    try {
      const target = sessionStorage.getItem('apex_dashboard_target_tab');
      if (target) {
        sessionStorage.removeItem('apex_dashboard_target_tab');
        return target as 'won_prizes';
      }
    } catch {
      // ignore storage access issues
    }
    return 'garage';
  });

  React.useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom?.detail) {
        setActiveTab(custom.detail as typeof activeTab);
        try {
          sessionStorage.removeItem('apex_dashboard_target_tab');
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('apex:dashboard-tab', handler);
    return () => window.removeEventListener('apex:dashboard-tab', handler);
  }, []);
  const [engHistoryFilter, setEngHistoryFilter] = useState<'all' | 'page_dwell' | 'social_share' | EngagementActionType>('all');

  const userWonPrizesCount = wonPrizes.filter((p) => {
    if (!currentUser) return false;
    return (
      p.userId === currentUser.id ||
      p.userEmail?.toLowerCase() === currentUser.email?.toLowerCase() ||
      (currentUser.id === 'usr-alex-001' && p.userId === 'usr-apex-001')
    );
  }).length;

  // Stock trading states in user dashboard
  const [dashboardStockSym, setDashboardStockSym] = useState<'APTF' | 'TSLA'>('APTF');
  const [spotBuyAmount, setSpotBuyAmount] = useState<string>('500');
  const [spotSellShares, setSpotSellShares] = useState<string>('1');
  const [selectedPlanForInvest, setSelectedPlanForInvest] = useState<FeaturedStockPlan | null>(null);
  const [investPlanAmount, setInvestPlanAmount] = useState<string>('500');

  const unreadNotificationsCount = adminNotifications.filter((n) => {
    const isTarget =
      n.targetType === 'all' ||
      n.targetUserId === currentUser?.id ||
      n.targetUserEmail?.toLowerCase() === currentUser?.email?.toLowerCase();
    return isTarget && !(n.readBy || []).includes(currentUser?.id || 'usr-apex-001');
  }).length;
  const [showAddVehicleModal, setShowAddVehicleModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState<ServiceBooking | null>(null);
  const [garageLightboxIndex, setGarageLightboxIndex] = useState<number | null>(null);
  const [vaultDownloadingId, setVaultDownloadingId] = useState<string | null>(null);
  const [copiedLicenseId, setCopiedLicenseId] = useState<string | null>(null);
  const [revealedAccessById, setRevealedAccessById] = useState<Record<string, { externalUrl?: string; sha256Checksum?: string; licenseInstructions?: string }>>({});

  // Avatar Editor state
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(currentUser?.avatar || PRESET_AVATARS[0].url);
  const [customAvatarInput, setCustomAvatarInput] = useState('');
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  // Edit profile state
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [editBio, setEditBio] = useState(currentUser?.bio || '');
  const [editLocation, setEditLocation] = useState(currentUser?.location || 'Fremont, CA');
  const [editCenter, setEditCenter] = useState(currentUser?.preferredServiceCenter || 'Apex Fremont Technology Center');

  // Change password & email verification state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [emailVerifyOtp, setEmailVerifyOtp] = useState('');
  const [isSendingVerifyOtp, setIsSendingVerifyOtp] = useState(false);
  const [isConfirmingVerifyOtp, setIsConfirmingVerifyOtp] = useState(false);
  const [securityOtpAlert, setSecurityOtpAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [verifyingAppId, setVerifyingAppId] = useState<string | null>(null);
  const [claimingAppId, setClaimingAppId] = useState<string | null>(null);
  const [downloadedAppIds, setDownloadedAppIds] = useState<Record<string, boolean>>({});

  // KYC Submission state
  const [kycForm, setKycForm] = useState<UserKycData>({
    legalName: currentUser?.kycData?.legalName || currentUser?.name || '',
    dob: currentUser?.kycData?.dob || '1992-04-15',
    nationality: currentUser?.kycData?.nationality || 'United States',
    residentialAddress: currentUser?.kycData?.residentialAddress || '3500 Deer Creek Rd, Palo Alto, CA 94304',
    idType: currentUser?.kycData?.idType || 'passport',
    idNumber: currentUser?.kycData?.idNumber || '',
    idFrontUrl: currentUser?.kycData?.idFrontUrl || '',
    proofOfAddressUrl: currentUser?.kycData?.proofOfAddressUrl || '',
    submittedAt: currentUser?.kycData?.submittedAt || '',
  });
  const [kycIdFrontFileName, setKycIdFrontFileName] = useState<string>('');
  const [kycProofAddressFileName, setKycProofAddressFileName] = useState<string>('');
  const [isSubmittingKyc, setIsSubmittingKyc] = useState(false);

  // Add vehicle state
  const [newVehicle, setNewVehicle] = useState({
    model: 'Model 3' as TeslaVehicle['model'],
    trim: 'Long Range AWD',
    year: 2024,
    vin: '5YJ3E1EB4PF' + Math.floor(100000 + Math.random() * 900000),
    licensePlate: 'TSLA-' + Math.floor(10 + Math.random() * 90),
    color: 'Midnight Silver Metallic',
    batterySoc: 90,
    odometer: 11200,
    estimatedRange: 335,
    serviceStatus: 'optimal' as TeslaVehicle['serviceStatus'],
    lastServiceDate: '2026-10-18',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80',
  });

  const [newPinInput, setNewPinInput] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);

  // Transaction filter
  const [txFilter, setTxFilter] = useState<
    'all' | 'deposit' | 'service_payment' | 'referral_credit' | 'promotion_win' | 'engagement_reward'
  >('all');

  // Safe preview identity so signed-out users can still explore the User Dashboard
  const isGuestView = !currentUser;
  const displayUser = currentUser || {
    id: 'usr-apex-001',
    name: 'Guest Explorer (Preview)',
    email: 'guest.preview@aptfleet.store',
    role: 'customer' as const,
    avatar: PRESET_AVATARS[0].url,
    bio: 'Previewing Aptfleet digital garage, fleet investments, service bays, TSLA stocks, and wallet analytics.',
    location: 'Fremont, CA',
    preferredServiceCenter: 'Aptfleet Fremont Technology Center',
    phone: '+1 (555) 837-5290',
    walletAddress: '0x9E218C4FaB06A4dD23c945b9E52aF3eA48972',
    twoFactorEnabled: false,
    pinSet: false,
    memberSince: 'Public Preview',
    tier: 'Plaid Member' as const,
    referralCode: 'APEX-ALEX-99',
    referralEarningsUsd: 350,
    referralCount: 3,
    referredUsers: [],
    kycStatus: 'unverified' as const,
    kycData: undefined,
    activeSession: undefined,
    totalDepositedUsd: 0,
  };

  const depositTransactionsTotalUsd = transactions
    .filter((t) => t.type === 'deposit')
    .reduce((sum, t) => sum + Math.max(0, Number(t.usdEquivalent) || 0), 0);
  const cumulativeDepositVolumeUsd = Math.max(
    Number(currentUser?.totalDepositedUsd ?? displayUser.totalDepositedUsd ?? 0),
    depositTransactionsTotalUsd
  );
  const loyaltySummary = getLoyaltyTierSummary(cumulativeDepositVolumeUsd);

  const handleCreateVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    addVehicle(newVehicle);
    setShowAddVehicleModal(false);
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to configure a transaction PIN.', 'info');
      onOpenAuth();
      return;
    }
    if (newPinInput.length !== 4) {
      showToast('PIN must be exactly 4 digits.', 'error');
      return;
    }
    updatePin(newPinInput);
    setShowPinModal(false);
    setNewPinInput('');
  };

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to save profile changes.', 'info');
      setShowEditProfileModal(false);
      onOpenAuth();
      return;
    }
    await updateProfile({
      name: editName,
      phone: editPhone,
      bio: editBio,
      location: editLocation,
      preferredServiceCenter: editCenter,
    });
    setShowEditProfileModal(false);
  };

  const handleSaveAvatar = async () => {
    if (!currentUser) {
      showToast('Please sign in to update your avatar.', 'info');
      setShowAvatarModal(false);
      onOpenAuth();
      return;
    }
    setIsSavingAvatar(true);
    await updateProfile({ avatar: selectedAvatarUrl });
    setIsSavingAvatar(false);
    setShowAvatarModal(false);
    showToast('Profile picture updated successfully!', 'success');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size must be under 5MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedAvatarUrl(reader.result);
        showToast('Photo loaded into preview. Click "Save Avatar" to apply.', 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleKycDocumentUpload = (
    field: 'idFrontUrl' | 'proofOfAddressUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Document size must be under 5MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setKycForm((prev) => ({ ...prev, [field]: reader.result as string }));
        if (field === 'idFrontUrl') {
          setKycIdFrontFileName(file.name);
        } else {
          setKycProofAddressFileName(file.name);
        }
        showToast(`${file.name} attached cleanly.`, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to submit KYC verification documents.', 'info');
      onOpenAuth();
      return;
    }
    if (!kycForm.legalName || !kycForm.idNumber) {
      showToast('Please provide your full legal name and government ID number.', 'error');
      return;
    }
    if (!kycForm.idFrontUrl || !kycForm.proofOfAddressUrl) {
      showToast('Please attach both your government ID scan and proof of address document.', 'error');
      return;
    }

    setIsSubmittingKyc(true);
    const success = await submitKyc(kycForm);
    setIsSubmittingKyc(false);
    if (success) {
      setActiveTab('kyc');
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('Please sign in to manage account password security.', 'info');
      onOpenAuth();
      return;
    }
    setPasswordStatus(null);
    if (!currentPassword || !newPassword) {
      setPasswordStatus('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordStatus('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus('New passwords do not match.');
      return;
    }

    setIsChangingPassword(true);
    const res = await changePassword(currentPassword, newPassword);
    setIsChangingPassword(false);
    if (res.success) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus('Password successfully updated and re-encrypted with scrypt.');
    } else {
      setPasswordStatus(res.message || 'Failed to update password.');
    }
  };

  // Helper for tracking stages
  const getStageIndex = (status: string) => {
    const stages = [
      'Scheduled',
      'Received & Queued',
      'Diagnostics',
      'Technician Working',
      'Quality Inspection',
      'Ready for Pickup / Complete',
    ];
    const idx = stages.indexOf(status);
    return idx >= 0 ? idx : 1;
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((tx) => {
    if (txFilter === 'all') return true;
    return tx.type === txFilter;
  });

  // Calculate Transaction Summary Stats
  const totalDepositsUsd = transactions
    .filter((tx) => tx.type === 'deposit')
    .reduce((acc, tx) => acc + tx.usdEquivalent, 0);

  const totalServicesUsd = transactions
    .filter((tx) => tx.type === 'service_payment' || tx.type === 'rental_payment')
    .reduce((acc, tx) => acc + tx.usdEquivalent, 0);

  const totalRewardsUsd = transactions
    .filter(
      (tx) =>
        tx.type === 'referral_credit' ||
        tx.type === 'promotion_win' ||
        tx.type === 'dividend_claim' ||
        tx.type === 'engagement_reward'
    )
    .reduce((acc, tx) => acc + tx.usdEquivalent, 0);

  // Active vs Past Service bookings
  const activeBookings = serviceBookings.filter(
    (b) => b.status !== 'Ready for Pickup / Complete'
  );
  const pastBookings = serviceBookings.filter(
    (b) => b.status === 'Ready for Pickup / Complete'
  );

  const kycStatus = displayUser.kycStatus || 'unverified';

  if (!currentUser) {
    return (
      <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <div className="p-8 sm:p-10 rounded-3xl bg-zinc-950 border border-red-500/30 shadow-2xl text-center space-y-6 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="w-16 h-16 rounded-2xl bg-red-600/15 border border-red-500/40 flex items-center justify-center mx-auto text-red-400">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-[11px] font-mono uppercase font-bold tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              Protected Member Area
            </span>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white tracking-tight">
              Sign In Required to Access Your Dashboard
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Your Tesla digital garage, multi-currency crypto vault, deposits, withdrawals, fleet yield stakes, and order tracking are restricted exclusively to signed-in members.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-sm shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Sign In / Create Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">

      {/* User Header Profile Card with Editable Avatar & Bio */}
      <div className="p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/5 rounded-full blur-3xl -z-10 pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          {/* Avatar with Click-to-Edit Overlay & Main Identity */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative group cursor-pointer" onClick={() => setShowAvatarModal(true)}>
              <img
                src={displayUser.avatar}
                alt={displayUser.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-red-500/50 shadow-xl group-hover:opacity-85 transition"
              />
              <div className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition text-[10px] text-white font-mono font-bold">
                <Camera className="w-5 h-5 text-red-400 mb-0.5" />
                <span>EDIT</span>
              </div>
              <span className={`absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full text-black text-[9px] font-mono font-bold shadow-md ${isGuestView ? 'bg-amber-400' : 'bg-emerald-500'}`}>
                {isGuestView ? 'PREVIEW' : 'ONLINE'}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-black text-2xl sm:text-3xl text-white tracking-tight">
                  {displayUser.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-mono uppercase font-bold">
                  {displayUser.tier}
                </span>

                {/* KYC Status Pill in Header */}
                <button
                  onClick={() => setActiveTab('kyc')}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border transition flex items-center gap-1 cursor-pointer ${
                    kycStatus === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : kycStatus === 'in_review'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    KYC: {kycStatus === 'verified' ? 'TIER 2 VERIFIED' : kycStatus === 'in_review' ? 'PENDING REVIEW' : 'UNVERIFIED'}
                  </span>
                </button>

                {/* Deposit Loyalty Tier & Multiplier Pill */}
                <button
                  type="button"
                  onClick={() => setActiveTab('loyalty')}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border transition flex items-center gap-1 cursor-pointer ${loyaltySummary.activeTier.accentBg} ${loyaltySummary.activeTier.accentBorder} ${loyaltySummary.activeTier.accentText}`}
                >
                  <Crown className="w-3 h-3" />
                  <span className="tabular-nums">
                    {loyaltySummary.activeTier.name.toUpperCase()} • {loyaltySummary.activeTier.multiplierLabel}
                  </span>
                </button>
              </div>

              <p className="text-xs text-zinc-400 font-mono">{displayUser.email}</p>

              {/* Bio Details */}
              <p className="text-xs text-zinc-300 max-w-xl pt-1 leading-relaxed">
                {displayUser.bio || 'Tesla owner & enthusiast. Passionate about zero-emission performance.'}
              </p>

              {/* Location, Service Center, Phone */}
              <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-[11px] text-zinc-400 pt-2 font-mono">
                <span className="flex items-center gap-1 text-zinc-300">
                  <MapPin className="w-3.5 h-3.5 text-red-400" />
                  {displayUser.location || 'Fremont, CA'}
                </span>
                <span className="flex items-center gap-1 text-zinc-300">
                  <Building className="w-3.5 h-3.5 text-red-400" />
                  {displayUser.preferredServiceCenter || 'Apex Fremont Technology Center'}
                </span>
                {displayUser.phone && (
                  <span className="flex items-center gap-1 text-zinc-400">
                    <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
                    {displayUser.phone}
                  </span>
                )}
                <span className="flex items-center gap-1 text-zinc-400">
                  <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                  Member since {displayUser.memberSince}
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons & Total Vault Balance */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-end gap-3 shrink-0 w-full lg:w-auto">
            <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-left sm:text-right w-full sm:w-auto space-y-1.5">
              <div className="flex items-center justify-between sm:justify-end gap-2">
                <span className="text-[10px] text-zinc-400 font-mono uppercase">Total Vault Assets</span>
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-zinc-950 border border-zinc-700">
                  <Globe className="w-3 h-3 text-cyan-400" />
                  <select
                    aria-label="Dashboard Display Currency"
                    value={selectedCurrencyCode ?? 'USD'}
                    onChange={(e) => setSelectedCurrencyCode(e.target.value)}
                    className="bg-transparent text-[10px] font-mono font-bold text-white focus:outline-none cursor-pointer"
                  >
                    {currencies
                      .filter((c) => c.isActive)
                      .map((c) => (
                        <option key={c.code} value={c.code} className="bg-zinc-950 text-white">
                          {c.code} ({c.symbol})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <span className="font-heading font-black text-2xl text-emerald-400 tabular-nums block">
                {formatCurrency(balances.usd, { includeCode: true })}
              </span>
              {selectedCurrencyCode !== 'USD' && (
                <span className="text-[10px] font-mono text-zinc-400 block tabular-nums">
                  ≈ ${balances.usd.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD (×{selectedCurrency.multiplier})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
              <button
                onClick={() => setShowAvatarModal(true)}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-red-400" />
                <span>Avatar</span>
              </button>

              <button
                onClick={() => {
                  setEditName(displayUser.name);
                  setEditPhone(displayUser.phone || '');
                  setEditBio(displayUser.bio || '');
                  setEditLocation(displayUser.location || 'Fremont, CA');
                  setEditCenter(displayUser.preferredServiceCenter || 'Apex Fremont Technology Center');
                  setShowEditProfileModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-red-400" />
                <span>Edit Bio</span>
              </button>

              <button
                onClick={() => setActiveTab('notifications')}
                title="Owner Notifications & Alerts"
                className="relative p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
              >
                <Bell className="w-4 h-4 text-zinc-300" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white font-bold text-[9px] flex items-center justify-center animate-pulse">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              <button
                onClick={onOpenDeposit}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-heading font-bold text-xs shadow-lg shadow-red-950/40 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Deposit</span>
              </button>

              {currentUser ? (
                <button
                  onClick={logout}
                  title="Log Out"
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={onOpenAuth}
                  title="Sign In"
                  className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Email Verification & Onboarding Task Gate Banner */}
      {currentUser && currentUser.role !== 'admin' && !isCurrentUserBenefitsVerified && (
        <div className="p-4 sm:p-5 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-zinc-950 to-zinc-950 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
              <Mail className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="font-heading font-bold text-sm text-white">
                  Verify Your Email to Unlock Free Spins, Earnings &amp; Payouts
                </span>
                <span className="text-amber-300 font-bold">
                  ·{' '}
                  {promoPopupConfig.requireTaskCompletionForFreeSpins !== false &&
                  !promoTaskProgress['quest-welcome-spins']?.claimed
                    ? '10 WELCOME SPINS LOCKED · TASKS REQUIRED'
                    : 'EMAIL VERIFICATION REQUIRED'}
                </span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Complete your 6-digit email OTP verification (expires in 20 minutes) and finish onboarding or app install tasks to unlock welcome free spins, daily check-in rewards, content earnings, app bonuses, withdrawals, and shipment tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              openVerificationPrompt(
                'Unlock Rewards, Withdrawals & Shipments',
                'Request a 6-digit verification code (valid for 20 minutes) to unlock all member rewards, payouts, app download bonuses, and shipment tracking.'
              )
            }
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition shadow-md"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify Email (20m OTP)</span>
          </button>
        </div>
      )}

      {/* Deposit-Based Loyalty Tier & Multipliers Overview Strip */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className={`p-2.5 rounded-xl border ${loyaltySummary.activeTier.accentBg} ${loyaltySummary.activeTier.accentBorder} ${loyaltySummary.activeTier.accentText}`}>
            <Crown className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-sm sm:text-base text-white">
                {loyaltySummary.activeTier.name} Loyalty Tier
              </span>
              <span className={`text-xs font-mono font-bold tabular-nums ${loyaltySummary.activeTier.accentText}`}>
                {loyaltySummary.activeTier.multiplierLabel} Multiplier
              </span>
            </div>
            <p className="text-xs text-zinc-400 tabular-nums">
              Cumulative Deposits:{' '}
              <strong className="text-zinc-200 font-mono">{formatCurrency(loyaltySummary.cumulativeDepositUsd)}</strong>
              {loyaltySummary.nextTier
                ? ` • ${formatCurrency(loyaltySummary.depositRemainingToNextUsd)} to ${loyaltySummary.nextTier.name} (${loyaltySummary.nextTier.multiplierLabel})`
                : ' • Top Platinum Tier Unlocked'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3 sm:gap-5 text-xs w-full lg:w-auto">
          <div>
            <span className="text-zinc-500 block text-[10px] font-mono uppercase">Store Cashback</span>
            <span className="font-mono font-bold text-emerald-400 tabular-nums">
              {loyaltySummary.activeTier.cashbackRatePct.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px] font-mono uppercase">Staking Boost</span>
            <span className="font-mono font-bold text-white tabular-nums">
              +{loyaltySummary.activeTier.stakingBonusPct.toFixed(1)}% APY
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px] font-mono uppercase">Referral Bonus</span>
            <span className="font-mono font-bold text-cyan-400 tabular-nums">
              +{loyaltySummary.activeTier.referralBonusPct}%
            </span>
          </div>
          <div>
            <span className="text-zinc-500 block text-[10px] font-mono uppercase">Fee Waiver</span>
            <span className="font-mono font-bold text-zinc-200 tabular-nums">
              {loyaltySummary.activeTier.feeDiscountPct}%
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('loyalty')}
            className="w-full sm:w-auto sm:col-span-2 lg:w-auto px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold transition cursor-pointer"
          >
            View LoyaltyHub
          </button>
        </div>
      </div>

      {/* Dashboard Subtabs Navigation */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2 overflow-x-auto flex-nowrap whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(() => {
          const engSum = getUserEngagementSummary(displayUser);
          const activeAppsCount = (appReleases || []).filter((a) => a.isActive).length;
          return [
          { id: 'garage', label: 'My Digital Garage', count: vehicles.length, icon: Car },
          {
            id: 'digital_vault',
            label: 'Digital Vault Downloads',
            count: digitalPurchases.length,
            icon: FileDown,
            badge: digitalPurchases.length > 0 ? `${digitalPurchases.length} PAID` : 'LOCKED',
          },
          { id: 'apps', label: 'Apps & Downloads', count: activeAppsCount, icon: Smartphone, badge: activeAppsCount > 0 ? '15⚡ + USD' : undefined },
          { id: 'loyalty', label: 'Loyalty & Tiers', icon: Crown, badge: `${loyaltySummary.activeTier.name.toUpperCase()} ${loyaltySummary.activeTier.multiplierLabel}` },
          { id: 'engagement', label: 'Engagement Rewards', icon: Coins, badge: `${engSum.totalCents.toFixed(0)}¢` },
          { id: 'won_prizes', label: 'Pending Shipments & Prizes', count: userWonPrizesCount, icon: Trophy, badge: userWonPrizesCount > 0 ? `${userWonPrizesCount} PRIZES` : undefined },
          { id: 'stocks', label: 'APTF & TSLA Stocks', icon: Activity, badge: `$${aptfQuote.price.toFixed(1)}` },
          { id: 'investments', label: 'Fleet Investments & ROI', count: userInvestments.filter(i => !i.userId || i.userId === displayUser.id).length, icon: TrendingUp, badge: 'ROI' },
          { id: 'notifications', label: 'Notifications', count: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined, icon: BellRing, badge: unreadNotificationsCount > 0 ? `${unreadNotificationsCount} NEW` : undefined },
          { id: 'services', label: 'Active Repairs', count: activeBookings.length, icon: Wrench },
          { id: 'history', label: 'Past Service History', count: pastBookings.length, icon: History },
          { id: 'wallet', label: 'Transaction Summary & Vault', count: transactions.length, icon: Wallet },
          { id: 'kyc', label: 'KYC & Limits', icon: BadgeCheck, badge: kycStatus === 'verified' ? 'TIER 2' : kycStatus === 'in_review' ? 'REVIEW' : 'VERIFY' },
          { id: 'referrals', label: 'Invite & Earn', count: displayUser.referralCount || 0, icon: Users, badge: `+$${engSum.referralRewardUsd}` },
          { id: 'security', label: 'Security & Sessions', icon: Shield },
        ];
        })().map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition shrink-0 cursor-pointer ${
                active
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold ${
                  tab.badge === 'TIER 2' ? 'bg-emerald-500 text-black' : 'bg-amber-500 text-black'
                }`}>
                  {tab.badge}
                </span>
              )}
              {tab.count !== undefined && !tab.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    active ? 'bg-white/20 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Digital Garage */}
      {activeTab === 'garage' && (
        <div className="space-y-6">
          <DailyStreakCard compact onOpenAuth={onOpenAuth} />

          {/* Visual Recharts ROI Growth & Compounding Chart */}
          <RoiGrowthChart
            onOpenDeposit={onOpenDeposit}
            onNavigateToStake={onNavigateToServices}
          />

          {/* Pending Shipments for Won Vehicles */}
          <PendingShipmentsSection
            onOpenDeposit={onOpenDeposit}
            onOpenTracking={(trackNo) => {
              if (!requireVerifiedBenefitsForAction('Order Tracking Access')) return;
              onOpenTracking?.(trackNo);
            }}
            onManageAllWonPrizes={() => setActiveTab('won_prizes')}
          />

          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="font-heading font-bold text-xl text-white">Registered Tesla Fleet</h3>
              <p className="text-xs text-zinc-400">Live telematics, battery state-of-charge, and maintenance logs</p>
            </div>
            <button
              onClick={() => setShowAddVehicleModal(true)}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Tesla to Garage</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-xl"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-black group">
                  <img
                    src={v.image}
                    alt={v.model}
                    onClick={() => setGarageLightboxIndex(vehicles.findIndex((item) => item.id === v.id))}
                    className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent pointer-events-none" />

                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-zinc-700 text-xs font-bold text-white pointer-events-none">
                    {v.licensePlate}
                  </div>

                  <div className="absolute top-4 right-4 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGarageLightboxIndex(vehicles.findIndex((item) => item.id === v.id))}
                      className="p-1.5 rounded-lg bg-black/75 hover:bg-red-600 border border-zinc-700 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                      title="Expand garage vehicle photo"
                      aria-label={`Inspect ${v.model} photo`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="px-3 py-1 rounded-full bg-emerald-600/80 backdrop-blur-md text-[11px] font-mono font-bold text-white pointer-events-none">
                      {v.batterySoc}% Charged
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-4 pointer-events-none">
                    <span className="text-[10px] uppercase font-mono text-zinc-400 font-bold block">
                      {v.year} {v.model}
                    </span>
                    <h4 className="font-heading font-bold text-xl text-white">{v.trim}</h4>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {/* Telematics Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-2xl bg-zinc-900/80 border border-zinc-800 text-center font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-zinc-500 block">EST. RANGE</span>
                      <span className="text-white font-bold">{v.estimatedRange} mi</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">ODOMETER</span>
                      <span className="text-white font-bold">{v.odometer.toLocaleString()} mi</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">COLOR / WRAP</span>
                      <span className="text-red-400 font-semibold truncate block">{v.color.split(' ')[0]}</span>
                    </div>
                  </div>

                  {v.wrapType && (
                    <div className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800/80 text-xs text-zinc-300">
                      <span className="text-[10px] text-zinc-500 font-mono block">INSTALLED WRAP SPEC</span>
                      <span className="font-medium text-white">{v.wrapType}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <div className="fleet-status-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/70 border border-zinc-800 text-xs">
                      <span
                        className={`fleet-status-dot w-2 h-2 rounded-full ${
                          v.serviceStatus === 'optimal'
                            ? 'bg-emerald-400'
                            : v.serviceStatus === 'in_service'
                            ? 'bg-yellow-400'
                            : 'bg-red-400'
                        }`}
                      />
                      <span className="text-zinc-200 capitalize font-medium">
                        Status: {v.serviceStatus.replace('_', ' ')}
                      </span>
                    </div>

                    <button
                      onClick={onNavigateToServices}
                      className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 text-red-400" />
                      <span>Book Service</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Pay-Gated Digital Downloads Vault (Only Unlocked Paid Purchases) */}
      {activeTab === 'digital_vault' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900/80 to-emerald-950/20 border border-zinc-800 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold uppercase text-emerald-400">
                <FolderLock className="w-3.5 h-3.5" />
                <span>Authenticated Buyer Vault · Pay-Gated Delivery</span>
              </div>
              <h3 className="font-heading font-black text-2xl text-white">
                Purchased Digital Downloads &amp; License Vault
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Download links, binary packages, PDF manuals, CAD vectors, and verified license keys are released here exclusively after verified payment on your account.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void refreshDigitalMarketplace()}
                className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                Refresh Vault
              </button>
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'shop' }));
                }}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                Browse 30+ Digital Releases →
              </button>
            </div>
          </div>

          {digitalPurchases.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3">
              <Lock className="w-12 h-12 text-zinc-600 mx-auto" />
              <h4 className="font-heading font-bold text-lg text-white">Your Digital Vault is Empty</h4>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Download links and license keys stay locked until you purchase a digital manual, diagnostics suite, PPF template, or tax kit in the store.
              </p>
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('apex:navigate', { detail: 'shop' }));
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                Explore Digital Storefront
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {digitalPurchases.map((rec) => {
                const matchedProd = digitalProducts.find((p) => p.id === rec.productId) || rec.product;
                const extraAccess = revealedAccessById[rec.productId];
                const externalMirror = extraAccess?.externalUrl || rec.externalUrl;
                const checksum = extraAccess?.sha256Checksum || rec.sha256Checksum;
                const instructions = extraAccess?.licenseInstructions || rec.licenseInstructions;

                return (
                  <div
                    key={rec.id}
                    className="rounded-3xl bg-zinc-950 border border-zinc-800 p-6 flex flex-col justify-between gap-4 shadow-xl"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start gap-4">
                        <img
                          src={sanitizeDisplayUrl(
                            matchedProd?.previewImageUrl,
                            `/digital-products/${rec.productId}.svg`
                          )}
                          alt={rec.productTitle}
                          className="w-20 h-16 rounded-2xl object-cover border border-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                            {rec.format} · {rec.version} · Invoice {rec.invoiceId}
                          </div>
                          <h4 className="font-heading font-bold text-base text-white mt-0.5">
                            {rec.productTitle}
                          </h4>
                          <div className="text-[11px] font-mono text-zinc-400 mt-1">
                            Paid {formatCurrency(rec.pricePaidUsd)} on {rec.purchasedAt.slice(0, 10)} · {rec.downloadsCount || 0} download(s)
                          </div>
                        </div>
                      </div>

                      {/* License Key Strip */}
                      <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-mono text-zinc-500 uppercase block">
                            Verified License Key
                          </span>
                          <code className="text-xs font-mono font-bold text-amber-300 truncate block">
                            {rec.licenseKey}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(rec.licenseKey);
                            setCopiedLicenseId(rec.id);
                            window.setTimeout(() => setCopiedLicenseId(null), 1600);
                            showToast('License key copied!', 'success');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedLicenseId === rec.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedLicenseId === rec.id ? 'Copied' : 'Copy Key'}</span>
                        </button>
                      </div>

                      {instructions && (
                        <p className="text-xs text-zinc-400 leading-relaxed">{instructions}</p>
                      )}

                      {checksum && (
                        <div className="text-[10px] font-mono text-zinc-500 break-all">
                          SHA-256: {checksum}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-3 border-t border-zinc-900">
                      <button
                        type="button"
                        disabled={vaultDownloadingId === rec.productId}
                        onClick={async () => {
                          setVaultDownloadingId(rec.productId);
                          try {
                            await downloadDigitalProductFile(rec.productId, rec.productTitle);
                          } finally {
                            setVaultDownloadingId(null);
                          }
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {vaultDownloadingId === rec.productId ? 'Downloading...' : 'Download File Now'}
                        </span>
                      </button>

                      {externalMirror ? (
                        <a
                          href={sanitizeDisplayUrl(externalMirror, '#')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                          <span>Cloud Mirror</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            const acc = await fetchDigitalProductAccess(rec.productId);
                            if (acc.success) {
                              setRevealedAccessById((prev) => ({
                                ...prev,
                                [rec.productId]: {
                                  externalUrl: acc.externalUrl,
                                  sha256Checksum: acc.sha256Checksum,
                                  licenseInstructions: acc.licenseInstructions,
                                },
                              }));
                              showToast('Verified server access token active for this license.', 'success');
                            } else if (acc.error) {
                              showToast(acc.error, 'error');
                            }
                          }}
                          className="py-2.5 px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                        >
                          Verify Link
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Official Apps, APK, iOS & Desktop Software Vault */}
      {activeTab === 'apps' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900/80 to-red-950/20 border border-zinc-800 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="text-emerald-300 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>TASK-GATED: UP TO 15 FREE SPINS + USD PER APP</span>
                </span>
                <span className="text-zinc-500">·</span>
                <span className="text-zinc-400">
                  Android APK · iOS · PC Software · Web APK
                </span>
              </div>
              <h3 className="font-heading font-black text-2xl text-white">
                Apex Official Apps &amp; Software Center
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Complete all 3 verification tasks for each official build — Email OTP check, binary download, and install/sign-in verification — before claiming your fixed USD credit and Free Spins.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 shrink-0 text-left lg:text-right space-y-1.5">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block">Your Completed App Quests</span>
              <span className="font-heading font-black text-xl text-emerald-400 tabular-nums">
                {Math.max(
                  Object.values(appTaskProgress).filter((t) => Boolean(t.claimedAt)).length,
                  appDownloadLogs.filter(
                    (l) =>
                      l.userId === currentUser.id &&
                      (l.rewardClaimed || l.eventType === 'completed_reward' || l.action === 'reward_claimed')
                  ).length
                )}{' '}
                / {(appReleases || []).filter((a) => a.isActive).length} Completed
              </span>
              <div className="flex flex-wrap items-center lg:justify-end gap-2 pt-1">
                {!isCurrentUserBenefitsVerified && (
                  <button
                    type="button"
                    onClick={() => openVerificationPrompt('App Download & Engagement Rewards (15 Free Spins + USD)')}
                    className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold cursor-pointer hover:bg-amber-500/30"
                  >
                    Verify Email (20m OTP) →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void refreshAppTaskProgress()}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-mono cursor-pointer"
                >
                  Sync Tasks
                </button>
              </div>
            </div>
          </div>

          {(appReleases || []).filter((a) => a.isActive).length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3">
              <Package className="w-12 h-12 text-zinc-600 mx-auto" />
              <p className="text-white font-bold text-base">No Apps Published Yet</p>
              <p className="text-xs text-zinc-400">Administrators have not published any downloadable apps or software packages yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(appReleases || [])
                .filter((a) => a.isActive)
                .map((app) => {
                  const tp = appTaskProgress[app.id];
                  const userLog = appDownloadLogs.find(
                    (l) =>
                      l.appId === app.id &&
                      (l.userId === currentUser.id ||
                        (currentUser.email && l.userEmail?.toLowerCase() === currentUser.email.toLowerCase()))
                  );
                  const alreadyClaimed = Boolean(
                    tp?.claimedAt ||
                      userLog?.rewardClaimed ||
                      userLog?.eventType === 'completed_reward' ||
                      userLog?.action === 'reward_claimed'
                  );
                  const emailOk = Boolean(tp ? tp.emailVerified : isCurrentUserBenefitsVerified);
                  const hasDownloaded = Boolean(tp?.downloadedAt || downloadedAppIds[app.id] || userLog);
                  const isLaunchVerified = Boolean(tp?.launchVerifiedAt || app.requireTaskCompletion === false);
                  const canClaim = Boolean(emailOk && hasDownloaded && isLaunchVerified && !alreadyClaimed);

                  const downloadHref =
                    app.fileUrl && !app.externalUrl
                      ? `/api/apps/${encodeURIComponent(app.id)}/download`
                      : app.externalUrl || app.fileUrl || '#';
                  const isPc = app.platform === 'pc' || app.platform === 'pc_exe';
                  const isWeb = app.platform === 'web_apk' || app.platform === 'web';
                  const platformLabel =
                    app.platform === 'android'
                      ? 'Android APK'
                      : app.platform === 'ios'
                      ? 'iOS Mobile'
                      : isPc
                      ? 'PC / Desktop Software'
                      : isWeb
                      ? 'Web App / PWA APK'
                      : 'Official Utility';
                  const appTitle = app.title || app.name || 'Apex Companion App';
                  const appSpins = Number(app.rewardSpins ?? app.rewardFreeSpins ?? 15);
                  const appDownloads = Number(app.downloadsCount ?? app.downloadCount ?? 0);
                  const appGuide = app.guideText || app.shortGuideText || app.description || '';
                  const stepsList =
                    Array.isArray(app.actionSteps) && app.actionSteps.length > 0
                      ? app.actionSteps.slice(0, 3)
                      : [
                          'Verify your member email via 6-digit OTP',
                          `Download & install ${appTitle}`,
                          'Confirm app launch & account sign-in to unlock reward',
                        ];

                  const stepCompletedStates = [emailOk, hasDownloaded, isLaunchVerified];
                  const completedStepsCount = stepCompletedStates.filter(Boolean).length;

                  return (
                    <div
                      key={app.id}
                      className="rounded-3xl bg-zinc-950 border border-zinc-800 hover:border-red-500/40 transition p-6 flex flex-col justify-between gap-5 shadow-xl"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                              {isPc ? (
                                <Laptop className="w-6 h-6" />
                              ) : isWeb ? (
                                <Globe className="w-6 h-6" />
                              ) : (
                                <Smartphone className="w-6 h-6" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                                <span className="font-bold text-cyan-300">{platformLabel}</span>
                                <span className="text-zinc-600">·</span>
                                <span className="text-zinc-500">
                                  {app.version?.startsWith('v') ? app.version : `v${app.version}`}
                                  {app.fileSizeLabel ? ` · ${app.fileSizeLabel}` : ''}
                                </span>
                                <span className="text-zinc-600">·</span>
                                <span className="text-zinc-400 tabular-nums">
                                  {appDownloads.toLocaleString()} downloads
                                </span>
                              </div>
                              <h4 className="font-heading font-black text-lg text-white mt-1 truncate">
                                {appTitle}
                              </h4>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-bold block tabular-nums">
                              +${Number(app.rewardUsd || 0).toFixed(2)} &amp; +{appSpins} Spins
                            </span>
                            <span
                              className={`text-[10px] font-mono block mt-1 ${
                                alreadyClaimed
                                  ? 'text-emerald-400'
                                  : canClaim
                                  ? 'text-cyan-300'
                                  : 'text-amber-300'
                              }`}
                            >
                              {alreadyClaimed
                                ? '✓ Reward Credited'
                                : canClaim
                                ? 'Ready to Claim'
                                : `${completedStepsCount}/${stepsList.length} Tasks Done`}
                            </span>
                          </div>
                        </div>

                        {appGuide && (
                          <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line">{appGuide}</p>
                        )}

                        {/* Interactive 3-Step Verification Checklist */}
                        <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase">
                            <span className="text-amber-400 font-bold">Required Verification Checklist</span>
                            <span className="text-zinc-400 tabular-nums">
                              {completedStepsCount}/{stepsList.length} Completed
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {stepsList.map((label, sIdx) => {
                              const done = Boolean(stepCompletedStates[sIdx]);
                              return (
                                <div
                                  key={sIdx}
                                  className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                                    done
                                      ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                                      : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    {done ? (
                                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                                    ) : (
                                      <span className="w-4 h-4 rounded-full border border-zinc-600 text-[10px] font-mono flex items-center justify-center text-zinc-400 shrink-0">
                                        {sIdx + 1}
                                      </span>
                                    )}
                                    <span className="truncate">{label}</span>
                                  </div>

                                  {!done && sIdx === 0 && (
                                    <button
                                      type="button"
                                      onClick={() => openVerificationPrompt(`Verify Email for ${appTitle}`)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-[10px] font-bold text-amber-300 shrink-0 cursor-pointer transition"
                                    >
                                      Verify OTP
                                    </button>
                                  )}

                                  {!done && sIdx === 2 && hasDownloaded && emailOk && !alreadyClaimed && (
                                    <button
                                      type="button"
                                      disabled={verifyingAppId === app.id}
                                      onClick={async () => {
                                        setVerifyingAppId(app.id);
                                        try {
                                          await completeAppTaskStep(app.id, 2);
                                        } finally {
                                          setVerifyingAppId(null);
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-bold shrink-0 cursor-pointer transition disabled:opacity-50"
                                    >
                                      {verifyingAppId === app.id ? 'Checking...' : 'Verify Install'}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-zinc-800/80">
                        <a
                          href={downloadHref}
                          target={app.externalUrl ? '_blank' : undefined}
                          rel={app.externalUrl ? 'noopener noreferrer' : undefined}
                          download={!app.externalUrl ? (app.fileName || `${app.id}`) : undefined}
                          onClick={() => {
                            setDownloadedAppIds((prev) => ({ ...prev, [app.id]: true }));
                            void trackAppDownload(app.id);
                          }}
                          className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          {app.externalUrl ? <ExternalLink className="w-4 h-4 text-cyan-400 shrink-0" /> : <Download className="w-4 h-4 text-cyan-400 shrink-0" />}
                          <span className="truncate">
                            {hasDownloaded ? 'Re-Download Package' : app.externalUrl ? 'Open Official Link' : `Download ${app.fileName || 'Installer'}`}
                          </span>
                        </a>

                        {hasDownloaded && emailOk && !isLaunchVerified && !alreadyClaimed ? (
                          <button
                            type="button"
                            disabled={verifyingAppId === app.id}
                            onClick={async () => {
                              setVerifyingAppId(app.id);
                              try {
                                await completeAppTaskStep(app.id, 2);
                              } finally {
                                setVerifyingAppId(null);
                              }
                            }}
                            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                          >
                            <ShieldCheck className="w-4 h-4 shrink-0" />
                            <span>{verifyingAppId === app.id ? 'Verifying Install...' : 'Verify Install & Steps'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={alreadyClaimed || claimingAppId === app.id || !canClaim}
                            onClick={async () => {
                              if (!emailOk) {
                                openVerificationPrompt(`Verify Email for ${appTitle}`);
                                return;
                              }
                              if (!hasDownloaded) {
                                showToast('Download the official app package first before claiming rewards.', 'info');
                                return;
                              }
                              setClaimingAppId(app.id);
                              try {
                                await claimAppReward(app.id);
                              } finally {
                                setClaimingAppId(null);
                              }
                            }}
                            className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                              alreadyClaimed
                                ? 'bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 cursor-default'
                                : canClaim
                                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md cursor-pointer'
                                : 'bg-zinc-900 border border-zinc-800 text-zinc-400 cursor-not-allowed'
                            }`}
                          >
                            {alreadyClaimed ? (
                              <>
                                <CheckCircle className="w-4 h-4 shrink-0" />
                                <span>Reward Credited ✓</span>
                              </>
                            ) : canClaim ? (
                              <>
                                <Gift className="w-4 h-4 shrink-0" />
                                <span>
                                  {claimingAppId === app.id
                                    ? 'Verifying...'
                                    : `Claim +$${Number(app.rewardUsd || 0).toFixed(2)} & ${appSpins} Spins`}
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                                <span>Complete Tasks to Claim</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Active Service Tracker */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-heading font-bold text-xl text-white">Active Service Bay Telematics</h3>
              <p className="text-xs text-zinc-400">Step-by-step telemetry, technician notes &amp; GPS Ranger tracking</p>
            </div>
            <button
              onClick={onNavigateToServices}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer shrink-0"
            >
              + Schedule New Repair
            </button>
          </div>

          {activeBookings.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3">
              <Wrench className="w-12 h-12 text-zinc-600 mx-auto" />
              <p className="text-zinc-300 font-bold">No in-progress repair appointments at this moment.</p>
              <p className="text-xs text-zinc-500">Need scheduled maintenance, diagnostics, or custom styling? Check past records or book a slot.</p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => setActiveTab('history')}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                >
                  View Past Service History
                </button>
                <button
                  onClick={onNavigateToServices}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                >
                  Schedule Appointment
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {activeBookings.map((booking) => {
                const currentStageIdx = getStageIndex(booking.status);
                const stages = [
                  'Scheduled',
                  'Received & Queued',
                  'Diagnostics',
                  'Technician Working',
                  'Quality Inspection',
                  'Ready for Pickup',
                ];

                return (
                  <div
                    key={booking.id}
                    className="p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-xl space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-red-400 uppercase">
                            #{booking.id}
                          </span>
                          <span className="text-zinc-600">•</span>
                          <span className="text-xs font-semibold text-zinc-300">{booking.vehicleName}</span>
                        </div>
                        <h4 className="font-heading font-black text-xl text-white mt-1">
                          {booking.serviceType}
                        </h4>
                        <p className="text-xs text-zinc-400">{booking.location}</p>
                      </div>

                      <div className="text-left sm:text-right space-y-1.5">
                        <span className="px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-xs font-bold inline-block">
                          {booking.status}
                        </span>
                        <span className="text-xs text-zinc-400 block mt-1 font-mono">
                          {booking.scheduledDate} @ {booking.timeSlot}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const matchedTx = transactions.find(
                              (t) =>
                                t.type === 'service_payment' &&
                                (t.invoiceData?.invoiceNumber === booking.invoiceNumber ||
                                  t.description.includes(booking.serviceType))
                            );
                            const filename = downloadServiceInvoicePdf(booking, displayUser, matchedTx);
                            showToast(`Downloaded service invoice ${filename}`, 'success');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-red-400" />
                          <span>PDF Receipt</span>
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar 5-Stage Stepper */}
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs text-zinc-400">
                        <span>Workflow Phase: {booking.status}</span>
                        <span className="font-mono text-emerald-400 font-bold">{booking.progressPercentage}% Completed</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-zinc-900 overflow-hidden p-0.5 border border-zinc-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-emerald-400 transition-all duration-500"
                          style={{ width: `${booking.progressPercentage}%` }}
                        />
                      </div>

                      {/* Stage steps indicator */}
                      <div className="flex sm:grid sm:grid-cols-6 gap-3 sm:gap-1 pt-2 overflow-x-auto flex-nowrap pb-2 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {stages.map((stg, i) => {
                          const isDone = i <= currentStageIdx;
                          const isCurrent = i === currentStageIdx;
                          return (
                            <div key={stg} className="text-center space-y-1 shrink-0 min-w-[76px] sm:min-w-0">
                              <div
                                className={`w-5 h-5 mx-auto rounded-full flex items-center justify-center text-[10px] font-bold ${
                                  isDone
                                    ? 'bg-red-600 text-white shadow-sm shadow-red-950'
                                    : 'bg-zinc-800 text-zinc-500'
                                } ${isCurrent ? 'ring-2 ring-yellow-400' : ''}`}
                              >
                                {isDone ? '✓' : i + 1}
                              </div>
                              <span className="text-[9px] text-zinc-400 block whitespace-nowrap sm:whitespace-normal sm:truncate leading-tight">
                                {stg}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Technician Notes */}
                    {booking.technicianNotes && (
                      <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-xs space-y-1">
                        <div className="flex items-center gap-1.5 text-red-400 font-semibold font-mono">
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Active Bay Telemetry & Master Technician Notes</span>
                        </div>
                        <p className="text-zinc-300 leading-relaxed">{booking.technicianNotes}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Past Service History */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="font-heading font-bold text-xl text-white">Past Service History & Maintenance Logs</h3>
              <p className="text-xs text-zinc-400">Archived service tickets, parts replacements, diagnostics & invoices</p>
            </div>
            <button
              onClick={onNavigateToServices}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
            >
              + Book New Maintenance
            </button>
          </div>

          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 shadow-xl">
            {pastBookings.length === 0 ? (
              <p className="text-zinc-400 text-xs py-8 text-center">No completed historical service records found.</p>
            ) : (
              <div className="space-y-4">
                {pastBookings.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 hover:border-zinc-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          COMPLETED
                        </span>
                        <span className="text-xs font-mono text-zinc-500">#{item.id}</span>
                        <span className="text-zinc-600">•</span>
                        <span className="text-xs font-semibold text-white">{item.vehicleName}</span>
                      </div>
                      <h4 className="font-heading font-bold text-base text-zinc-100">{item.serviceType}</h4>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                          {item.scheduledDate}
                        </span>
                        <span className="flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-zinc-500" />
                          {item.location}
                        </span>
                        <span className="text-zinc-400">
                          Paid via <span className="text-zinc-200 font-medium">{item.paidWith}</span>
                        </span>
                      </div>
                      {item.technicianNotes && (
                        <p className="text-xs text-zinc-400 italic pt-1 border-t border-zinc-800/50 mt-1">
                          "{item.technicianNotes}"
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-zinc-800 pt-3 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-zinc-500 block font-mono">TOTAL INVOICE</span>
                        <span className="font-heading font-black text-lg text-emerald-400">
                          ${item.totalCostUsd.toLocaleString()} USD
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setShowInvoiceModal(item)}
                          className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-red-400" />
                          <span>Work Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const matchedTx = transactions.find(
                              (t) =>
                                t.type === 'service_payment' &&
                                (t.invoiceData?.invoiceNumber === item.invoiceNumber ||
                                  t.description.includes(item.serviceType))
                            );
                            const filename = downloadServiceInvoicePdf(item, displayUser, matchedTx);
                            showToast(`Downloaded formal invoice ${filename}`, 'success');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF Invoice</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Summary of Transactions & Vault */}
      {activeTab === 'wallet' && (
        <div className="space-y-6">
          {/* Executive Summary Metrics Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-1 shadow-lg">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider">TOTAL INFLOW / DEPOSITS</span>
              <div className="font-heading font-black text-2xl text-emerald-400 flex items-center gap-1 tabular-nums">
                <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
                <span>{formatCurrency(totalDepositsUsd)}</span>
              </div>
              <span className="text-[10px] text-zinc-500 block">Admin-verified USDT, BTC, XRP, DOGE &amp; TRX vaults</span>
            </div>

            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-1 shadow-lg">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider">SERVICES & HARDWARE</span>
              <div className="font-heading font-black text-2xl text-zinc-200 flex items-center gap-1 tabular-nums">
                <ArrowUpRight className="w-5 h-5 text-zinc-400" />
                <span>{formatCurrency(totalServicesUsd)}</span>
              </div>
              <span className="text-[10px] text-zinc-500 block">Maintenance, custom wraps & rental bookings</span>
            </div>

            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-1 shadow-lg">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider">REWARDS, REFERRALS &amp; CENTS</span>
              <div className="font-heading font-black text-2xl text-yellow-400 flex items-center gap-1 tabular-nums">
                <Zap className="w-5 h-5 text-yellow-400" />
                <span>{formatCurrency(totalRewardsUsd)}</span>
              </div>
              <span className="text-[10px] text-zinc-500 block">Blog cents, social shares, referrals &amp; wins</span>
            </div>

            <div className="p-5 rounded-3xl bg-zinc-950 border border-red-500/30 bg-gradient-to-br from-red-950/20 to-zinc-950 space-y-1 shadow-lg">
              <span className="text-[10px] text-zinc-300 font-mono uppercase tracking-wider">SPENDABLE VAULT ASSETS</span>
              <div className="font-heading font-black text-2xl text-white tabular-nums">
                {formatCurrency(balances.usd, { includeCode: true })}
              </div>
              <span className="text-[10px] text-emerald-400 block font-mono">100% Cold Storage Backed</span>
            </div>
          </div>

          {/* Balances Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: `Apex Vault (${selectedCurrency.code})`, symbol: selectedCurrency.code, val: formatCurrency(balances.usd), isFiat: true },
              { label: 'Tether USD', symbol: 'USDT', val: balances.usdt.toFixed(2) },
              { label: 'Bitcoin', symbol: 'BTC', val: balances.btc.toFixed(4) },
              { label: 'Ripple XRP', symbol: 'XRP', val: balances.xrp.toFixed(2) },
              { label: 'BNB Chain', symbol: 'BNB', val: balances.bnb.toFixed(3) },
            ].map((coin) => (
              <div
                key={coin.symbol}
                className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2"
              >
                <div className="flex justify-between items-center text-xs text-zinc-400">
                  <span className="font-bold text-white">{coin.symbol}</span>
                  <span className="text-[10px] font-mono bg-zinc-900 px-1.5 py-0.5 rounded">
                    {coin.isFiat ? 'DISPLAY' : 'ON-CHAIN'}
                  </span>
                </div>
                <div className="font-heading font-black text-xl text-white tabular-nums">
                  {coin.val}
                </div>
                <span className="text-[10px] text-zinc-500 block truncate">{coin.label}</span>
              </div>
            ))}
          </div>

          {/* Deposit & Withdraw Trigger Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-950 border border-red-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-heading font-bold text-lg text-white">Vault Fundings & Payouts</h4>
              <p className="text-xs text-zinc-400">Submit USDT, BTC, XRP, DOGE, TRX, or enabled treasury transfer references for manual administrator verification and instant vault credit, or request a payout.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onOpenDeposit}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-heading font-bold text-xs shadow-lg shadow-red-950/50 flex items-center gap-2 shrink-0 transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Submit Manual Deposit</span>
              </button>
              {onOpenWithdraw && (
                <button
                  onClick={() => {
                    if (!requireVerifiedBenefitsForAction('Withdrawal Requests')) return;
                    onOpenWithdraw();
                  }}
                  className="px-5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-heading font-bold text-xs flex items-center gap-2 shrink-0 transition cursor-pointer"
                >
                  <ArrowDownLeft className="w-4 h-4 text-red-400" />
                  <span>Withdraw Payout</span>
                </button>
              )}
            </div>
          </div>

          {/* Manual Deposit Verification Queue */}
          {(() => {
            const myDeps = depositRequests.filter(
              (r) =>
                r.userId === displayUser.id ||
                (displayUser.email && r.userEmail?.toLowerCase() === displayUser.email.toLowerCase())
            );
            if (myDeps.length === 0) return null;
            return (
              <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div>
                    <h4 className="font-heading font-bold text-base text-white">
                      Manual Deposit Verification Queue
                    </h4>
                    <p className="text-xs text-zinc-400">
                      Deposits credit to your vault immediately once confirmed received by an administrator.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshDepositRequests()}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sync Status</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {myDeps.slice(0, 6).map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <span className="font-bold text-white block">{req.methodTitle}</span>
                        <span className="font-mono text-emerald-400 font-bold block">
                          {formatCurrency(req.netUsd, { includeCode: true })}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400 block truncate">
                          Ref: {req.txReference}
                        </span>
                        {req.status === 'rejected' && req.rejectionReason && (
                          <span className="text-[11px] text-rose-400 block">
                            Declined: {req.rejectionReason}
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase shrink-0 ${
                          req.status === 'approved'
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                            : req.status === 'rejected'
                            ? 'bg-rose-950/60 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-950/60 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {req.status === 'pending' ? 'Pending Admin' : req.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}


          {/* Summary of Transactions Ledger Table with Filtering */}
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h4 className="font-heading font-bold text-lg text-white">Summary of Transactions</h4>
                <p className="text-xs text-zinc-400">Real-time audit log of all account deposits, service bills, and earnings</p>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 overflow-x-auto flex-nowrap whitespace-nowrap w-full sm:w-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'deposit', label: 'Deposits' },
                  { id: 'service_payment', label: 'Services' },
                  { id: 'referral_credit', label: 'Referrals' },
                  { id: 'promotion_win', label: 'Promo Wins' },
                  { id: 'engagement_reward', label: 'Blog & Share Cents' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setTxFilter(f.id as typeof txFilter)}
                    className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      txFilter === f.id
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80">
              {filteredTransactions.length === 0 ? (
                <p className="text-zinc-500 text-xs py-8 text-center">No transactions match the selected filter.</p>
              ) : (
                filteredTransactions.map((tx) => {
                  const matchedBooking = serviceBookings.find(
                    (b) =>
                      (tx.invoiceData?.invoiceNumber && b.invoiceNumber === tx.invoiceData.invoiceNumber) ||
                      (tx.type === 'service_payment' && tx.description.includes(b.serviceType))
                  );
                  return (
                    <div key={tx.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-xl shrink-0 ${
                            tx.type === 'deposit' || tx.type === 'promotion_win' || tx.type === 'dividend_claim' || tx.type === 'referral_credit' || tx.type === 'engagement_reward'
                              ? 'bg-emerald-600/20 text-emerald-400'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {tx.type === 'deposit' || tx.type === 'promotion_win' || tx.type === 'dividend_claim' || tx.type === 'referral_credit' || tx.type === 'engagement_reward' ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate max-w-full sm:max-w-md">{tx.description}</p>
                          <span className="text-[10px] text-zinc-500 font-mono block truncate">
                            {tx.timestamp} • TX: {tx.txHash} • Currency: {tx.currency}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-left sm:text-right">
                          <span
                            className={`font-mono font-bold text-sm tabular-nums ${
                              tx.type === 'deposit' || tx.type === 'promotion_win' || tx.type === 'dividend_claim' || tx.type === 'referral_credit' || tx.type === 'engagement_reward'
                                ? 'text-emerald-400'
                                : 'text-zinc-200'
                            }`}
                          >
                            {tx.type === 'deposit' || tx.type === 'promotion_win' || tx.type === 'dividend_claim' || tx.type === 'referral_credit' || tx.type === 'engagement_reward' ? '+' : '-'}
                            {formatCurrency(tx.usdEquivalent, { includeCode: true })}
                          </span>
                          <span
                            className={`text-[10px] font-mono block capitalize ${
                              tx.status === 'completed'
                                ? 'text-emerald-400'
                                : tx.status === 'rejected'
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {tx.status === 'pending' ? 'pending verification' : tx.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const filename = downloadTransactionInvoicePdf(tx, displayUser, matchedBooking);
                            showToast(`Receipt downloaded (${filename})`, 'success');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-red-500/40 text-zinc-200 text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                          title="Download formal PDF receipt"
                        >
                          <Download className="w-3.5 h-3.5 text-red-400" />
                          <span>PDF Receipt</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: KYC Verification & Identity Compliance */}
      {activeTab === 'kyc' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-8 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-6 h-6 text-red-500" />
                <h3 className="font-heading font-black text-2xl text-white">
                  KYC Identity Verification & Limit Status
                </h3>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Institutional KYC standards for anti-money laundering compliance, high-value crypto withdrawals, and loan-to-value vehicle investments.
              </p>
            </div>

            <div className="shrink-0">
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold border flex items-center gap-1.5 ${
                  kycStatus === 'verified'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : kycStatus === 'in_review'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${
                  kycStatus === 'verified' ? 'bg-emerald-400' : kycStatus === 'in_review' ? 'bg-amber-400 animate-pulse' : 'bg-zinc-500'
                }`} />
                <span>
                  {kycStatus === 'verified' ? 'TIER 2 VERIFIED (UNLIMITED)' : kycStatus === 'in_review' ? 'IN REVIEW BY COMPLIANCE' : 'UNVERIFIED (TIER 0)'}
                </span>
              </span>
            </div>
          </div>

          {/* Status Banners */}
          {kycStatus === 'verified' && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-zinc-950 border border-emerald-500/40 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-heading font-bold text-base text-white">Identity Verified & Cryptographically Certified</h4>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Your government identification and proof of address have been approved. All withdrawal throttles have been unlocked.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs pt-2">
                <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">DAILY WITHDRAWAL LIMIT</span>
                  <span className="text-emerald-400 font-bold">$250,000 USD / Day</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">VERIFIED ID TYPE</span>
                  <span className="text-white font-bold capitalize">{displayUser.kycData?.idType?.replace('_', ' ') || 'Government Passport'}</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800">
                  <span className="text-[10px] text-zinc-500 block">CERTIFIED ON</span>
                  <span className="text-white font-bold">{displayUser.kycData?.verifiedAt || 'Active'}</span>
                </div>
              </div>
            </div>
          )}

          {kycStatus === 'in_review' && (
            <div className="p-6 rounded-2xl bg-amber-950/30 border border-amber-500/40 flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <h4 className="font-heading font-bold text-sm text-white">Verification Documents Under Compliance Review</h4>
                <p className="text-zinc-300 leading-relaxed">
                  Our compliance desk is currently reviewing your submitted {displayUser.kycData?.idType || 'government ID'}. Typical processing window is 15 to 45 minutes during operational hours.
                </p>
                <div className="text-[10px] font-mono text-zinc-400 pt-1">
                  Submitted: {displayUser.kycData?.submittedAt || 'Today'} • Tracking ID: KYC-TSLA-{displayUser.id.slice(-4)}
                </div>
              </div>
            </div>
          )}

          {/* Submission / Resubmission Form */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-red-500" />
              <h4 className="font-heading font-bold text-base text-white">
                {kycStatus === 'verified' ? 'Registered KYC Verification Details' : 'Submit Identity Verification Form'}
              </h4>
            </div>

            <form onSubmit={handleKycSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Full Legal Name (as on ID)</label>
                  <input
                    type="text"
                    required
                    value={kycForm.legalName ?? ''}
                    onChange={(e) => setKycForm({ ...kycForm, legalName: e.target.value })}
                    placeholder="e.g. Elon Reeve Musk"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={kycForm.dob ?? ''}
                    onChange={(e) => setKycForm({ ...kycForm, dob: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Nationality / Citizenship</label>
                  <input
                    type="text"
                    required
                    value={kycForm.nationality ?? ''}
                    onChange={(e) => setKycForm({ ...kycForm, nationality: e.target.value })}
                    placeholder="e.g. United States, Germany, Japan"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Government ID Document Type</label>
                  <select
                    value={kycForm.idType ?? 'passport'}
                    onChange={(e) => setKycForm({ ...kycForm, idType: e.target.value as UserKycData['idType'] })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="passport">Passport (International)</option>
                    <option value="drivers_license">Driver's License (State / Province)</option>
                    <option value="national_id">National ID Card</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">ID / Document Number</label>
                  <input
                    type="text"
                    required
                    value={kycForm.idNumber ?? ''}
                    onChange={(e) => setKycForm({ ...kycForm, idNumber: e.target.value })}
                    placeholder="e.g. 5Y89104192B"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Residential Street Address</label>
                  <input
                    type="text"
                    required
                    value={kycForm.residentialAddress ?? ''}
                    onChange={(e) => setKycForm({ ...kycForm, residentialAddress: e.target.value })}
                    placeholder="Full street address, city, state, zip"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              {/* Document upload inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <label className="p-4 rounded-2xl bg-zinc-900/60 border border-dashed border-zinc-700 hover:border-red-500/50 text-center space-y-2 transition cursor-pointer block">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => handleKycDocumentUpload('idFrontUrl', e)}
                    className="sr-only"
                  />
                  <Upload className="w-6 h-6 text-red-400 mx-auto" />
                  <span className="font-semibold text-white block">Front of Government ID</span>
                  <span className="text-[10px] text-zinc-400 block">Clear color scan or photo (PNG, JPG, PDF up to 5MB)</span>
                  {kycForm.idFrontUrl ? (
                    <span className="text-[10px] text-emerald-400 font-mono font-bold block truncate px-2">
                      ✓ Uploaded{kycIdFrontFileName ? `: ${kycIdFrontFileName}` : ' on file'}
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-400 font-mono block">Click to upload ID document</span>
                  )}
                </label>

                <label className="p-4 rounded-2xl bg-zinc-900/60 border border-dashed border-zinc-700 hover:border-red-500/50 text-center space-y-2 transition cursor-pointer block">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => handleKycDocumentUpload('proofOfAddressUrl', e)}
                    className="sr-only"
                  />
                  <Upload className="w-6 h-6 text-red-400 mx-auto" />
                  <span className="font-semibold text-white block">Proof of Address / Utility Bill</span>
                  <span className="text-[10px] text-zinc-400 block">Bank statement or electric utility bill dated within 90 days</span>
                  {kycForm.proofOfAddressUrl ? (
                    <span className="text-[10px] text-emerald-400 font-mono font-bold block truncate px-2">
                      ✓ Uploaded{kycProofAddressFileName ? `: ${kycProofAddressFileName}` : ' on file'}
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-400 font-mono block">Click to upload proof of address</span>
                  )}
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmittingKyc}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs shadow-lg shadow-red-950/50 flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmittingKyc ? 'Submitting to Compliance...' : kycStatus === 'verified' ? 'Update KYC Details' : 'Submit for Verification'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab 6: Security Measures & Session Management */}
      {activeTab === 'security' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-8 shadow-2xl">
          <div>
            <h3 className="font-heading font-black text-2xl text-white">Security & Session Management</h3>
            <p className="text-xs text-zinc-400">Institutional grade security, scrypt password hashing, session revocation, and 2FA</p>
          </div>

          {/* Active Session & Device Controls */}
          <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-base text-white">Current Active Session</h4>
                  <p className="text-xs text-zinc-400">
                    Device: {displayUser.activeSession?.device || 'Browser Preview Session'} • IP: {displayUser.activeSession?.ip || '192.168.1.104'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-mono font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  {isGuestView ? 'GUEST PREVIEW' : 'LIVE ACTIVE'}
                </span>
                <button
                  onClick={() => {
                    if (!currentUser) {
                      showToast('Sign in to manage and terminate active sessions.', 'info');
                      onOpenAuth();
                    } else {
                      terminateOtherSessions();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 text-xs font-semibold transition cursor-pointer"
                >
                  Terminate Other Sessions
                </button>
              </div>
            </div>

            {/* Email Verification & Brute-Force Guard Banner */}
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Mail className="w-4 h-4 text-sky-400" />
                    <span className="text-sm font-bold text-white">Email Verification (20m OTP) &amp; Brute-Force Guard</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        isCurrentUserBenefitsVerified
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {displayUser.emailVerificationWaivedByAdmin
                        ? 'ADMIN OVERRIDE UNLOCKED'
                        : displayUser.emailVerified !== false
                        ? 'VERIFIED'
                        : 'UNVERIFIED'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {displayUser.email} • OTP TTL: {authSecurityConfig.verificationCodeTtlMinutes ?? 20}m • Brute-force shield: {authSecurityConfig.maxPasswordAttempts} max attempts ({authSecurityConfig.lockoutMinutes}m lockout)
                  </p>
                </div>

                {currentUser && currentUser.emailVerified === false && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={emailVerifyOtp ?? ''}
                      onChange={(e) => setEmailVerifyOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit OTP"
                      className="w-32 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs font-mono text-white tracking-widest focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={isConfirmingVerifyOtp || emailVerifyOtp.length !== 6}
                      onClick={async () => {
                        setSecurityOtpAlert(null);
                        setIsConfirmingVerifyOtp(true);
                        const res = await verifyEmailCode(currentUser.email, emailVerifyOtp);
                        setIsConfirmingVerifyOtp(false);
                        if (res.success) {
                          setEmailVerifyOtp('');
                          setSecurityOtpAlert({
                            type: 'success',
                            text: res.message || 'Email verified successfully! All rewards, withdrawals & tracking restrictions have been lifted.',
                          });
                        } else {
                          setSecurityOtpAlert({
                            type: 'error',
                            text: res.error || 'Verification failed or OTP expired (20m window). Please request a new OTP and try again.',
                          });
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {isConfirmingVerifyOtp ? 'Checking...' : 'Verify Email'}
                    </button>
                    <button
                      type="button"
                      disabled={isSendingVerifyOtp}
                      onClick={async () => {
                        setSecurityOtpAlert(null);
                        setIsSendingVerifyOtp(true);
                        const res = await resendVerificationCode(currentUser.email);
                        setIsSendingVerifyOtp(false);
                        if (res.success) {
                          setSecurityOtpAlert({
                            type: 'success',
                            text: res.message || `Fresh 6-digit OTP dispatched to ${currentUser.email}. Valid for ${authSecurityConfig.verificationCodeTtlMinutes ?? 20} minutes.`,
                          });
                        } else {
                          setSecurityOtpAlert({
                            type: 'error',
                            text: res.error || 'Unable to send verification OTP right now.',
                          });
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sky-300 text-xs font-semibold cursor-pointer"
                    >
                      {isSendingVerifyOtp ? 'Sending...' : 'Request New OTP'}
                    </button>
                  </div>
                )}
              </div>

              {securityOtpAlert && (
                <div
                  role="alert"
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    securityOtpAlert.type === 'success'
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {securityOtpAlert.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{securityOtpAlert.text}</span>
                </div>
              )}
            </div>

            {/* Change Password with scrypt */}
            <form onSubmit={handleChangePasswordSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword ?? ''}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  value={newPassword ?? ''}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword ?? ''}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>

              {passwordStatus && (
                <div className="md:col-span-3 text-xs text-amber-400 font-mono">
                  {passwordStatus}
                </div>
              )}

              <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                {currentUser && authSecurityConfig.passwordResetEnabled !== false && currentUser.role !== 'admin' ? (
                  <button
                    type="button"
                    onClick={() => void requestPasswordReset(currentUser.email)}
                    className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                    <span>Email 6-Digit Password Reset Code</span>
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {isChangingPassword ? 'Encrypting & Updating...' : 'Update Password with scrypt'}
                </button>
              </div>
            </form>
          </div>

          {/* 2FA & PIN Protections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 2FA Card */}
            <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-heading font-bold text-base text-white">Two-Factor Authentication (2FA)</h4>
                  <p className="text-xs text-zinc-400 mt-1">Requires biometric or authenticator passkey for high-value service payouts and crypto withdrawals.</p>
                </div>
                <Smartphone className="w-6 h-6 text-red-500 shrink-0" />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className={`text-xs font-bold ${displayUser.twoFactorEnabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  Status: {displayUser.twoFactorEnabled ? 'ENABLED' : 'DISABLED'}
                </span>
                <button
                  onClick={() => {
                    if (!currentUser) {
                      showToast('Sign in to configure Two-Factor Authentication.', 'info');
                      onOpenAuth();
                    } else {
                      toggle2FA();
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    displayUser.twoFactorEnabled
                      ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {displayUser.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA Protection'}
                </button>
              </div>
            </div>

            {/* PIN Card */}
            <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-heading font-bold text-base text-white">Transaction Security PIN</h4>
                  <p className="text-xs text-zinc-400 mt-1">4-digit PIN required prior to confirming crypto balance withdrawals or vehicle investment redemptions.</p>
                </div>
                <Lock className="w-6 h-6 text-yellow-500 shrink-0" />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-bold text-zinc-300">
                  {displayUser.pinSet ? 'PIN Set (••••)' : 'No PIN Configured'}
                </span>
                <button
                  onClick={() => setShowPinModal(true)}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  {displayUser.pinSet ? 'Update PIN' : 'Set Security PIN'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Engagement Rewards & Earned Cents Ledger */}
      {activeTab === 'engagement' && (() => {
        const engSum = getUserEngagementSummary(displayUser);
        const tierLevels = engagementRewardConfig.tierLevels || [];
        const userEngEvents = engagementRewardLogs.filter((ev) => ev.userId === displayUser.id);
        const userDwellShares = engagementActivities.filter((a) => a.userId === displayUser.id);
        const dailyCapPct = Math.min(
          100,
          Math.round((engSum.todayUsd / Math.max(0.5, engagementRewardConfig.dailyCapUsd || 5)) * 100)
        );
        const dwellIntervalSec = Math.max(15, engagementRewardConfig.timeOnPlatformIntervalSeconds || 60);
        const liveDwellPct = Math.min(100, Math.round((activePlatformSeconds / dwellIntervalSec) * 100));

        const unifiedHistory = [
          ...userEngEvents.map((ev) => ({
            id: `ev-${ev.id}`,
            category: ev.actionType,
            badgeLabel: ev.actionType.replace(/_/g, ' '),
            subBadge: ev.platform ? ev.platform.toUpperCase() : `${ev.multiplier.toFixed(2)}× rate`,
            description: ev.description,
            createdAt: ev.createdAt,
            cents: ev.awardedCents,
            usd: ev.awardedUsd,
            points: Math.round(ev.awardedCents),
            status: ev.status,
            isDwellOrShare: false,
          })),
          ...userDwellShares.map((act) => ({
            id: `act-${act.id}`,
            category: act.activityType,
            badgeLabel: act.activityType === 'page_dwell' ? 'page dwell' : 'social share',
            subBadge: act.platform ? `${act.platform.toUpperCase()} · /${act.pageTab}` : `/${act.pageTab}`,
            description: act.targetTitle || (act.dwellSeconds ? `Verified ${act.dwellSeconds}s dwell on /${act.pageTab}` : `Shared /${act.pageTab}`),
            createdAt: act.createdAt,
            cents: act.centsEarned,
            usd: Number((act.centsEarned / 100).toFixed(4)),
            points: act.pointsEarned,
            status: 'credited' as const,
            isDwellOrShare: true,
          })),
        ]
          .filter((item) => engHistoryFilter === 'all' || item.category === engHistoryFilter)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        return (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Top 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-3xl bg-zinc-950 border border-emerald-500/30 p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono uppercase text-[11px]">Total Accumulated</span>
                  <Coins className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="font-heading font-black text-3xl text-emerald-400 tabular-nums">
                  ${engSum.totalUsd.toFixed(2)}
                </div>
                <p className="text-xs font-mono text-zinc-400 tabular-nums">
                  {engSum.totalCents.toFixed(1)}¢ credited ({engSum.totalPoints} Engagement Pts)
                </p>
              </div>

              <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono uppercase text-[11px]">Today&apos;s Cap Meter</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="font-heading font-black text-2xl text-white tabular-nums">
                  ${engSum.todayUsd.toFixed(2)}{' '}
                  <span className="text-xs font-mono text-zinc-500">/ ${engagementRewardConfig.dailyCapUsd.toFixed(2)}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${dailyCapPct}%` }} />
                </div>
                <p className="text-[11px] font-mono text-zinc-500 tabular-nums">{dailyCapPct}% of daily max cap</p>
              </div>

              <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono uppercase text-[11px]">Dwell &amp; Social Tracker</span>
                  <Share2 className="w-4 h-4 text-sky-400" />
                </div>
                <div className="font-heading font-black text-2xl text-sky-400 tabular-nums">
                  {Math.floor(engSum.totalDwellSeconds / 60)}m {engSum.totalDwellSeconds % 60}s{' '}
                  <span className="text-xs text-zinc-400 font-normal">· {engSum.totalSocialShares} shares</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                  <div className="h-full bg-sky-400 rounded-full transition-all" style={{ width: `${liveDwellPct}%` }} />
                </div>
                <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                  Live dwell cycle: {activePlatformSeconds}s / {dwellIntervalSec}s (+{(engagementRewardConfig.timeOnPlatformCentsPerInterval * engSum.activeLevel.multiplier).toFixed(1)}¢)
                </p>
              </div>

              <div className="rounded-3xl bg-zinc-950 border border-amber-500/30 p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono uppercase text-[11px]">Active Reward Tier</span>
                  <Crown className="w-4 h-4 text-amber-400" />
                </div>
                <div className="font-heading font-black text-2xl text-amber-300">
                  {engSum.activeLevel.name}
                </div>
                <p className="text-xs font-mono text-emerald-400 tabular-nums">
                  {engSum.activeLevel.multiplier.toFixed(2)}× Cents · ${engSum.referralRewardUsd} Referral Bonus
                </p>
              </div>
            </div>

            {/* Daily Streak Tracker Card */}
            <DailyStreakCard onOpenAuth={onOpenAuth} />

            {/* Tier Level Progress & Tiered Benefits ($25-$200 Referrals) */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    Tier Level Progression &amp; Referral Payout Unlock ($25–$200)
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Earn engagement points from page dwell time, article reads &amp; social sharing or qualify via deposits to climb tiers.
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-mono font-bold text-emerald-300">
                  Current Referral Rate: ${engSum.referralRewardUsd} / Qualifying Friend
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-zinc-300">
                    Current Score: <strong className="text-white">{engSum.totalPoints} pts</strong>
                  </span>
                  {engSum.nextLevel ? (
                    <span className="font-mono text-amber-300">
                      {engSum.pointsToNext} more pts (or ${engSum.depositToNextUsd.toLocaleString()} deposit) for {engSum.nextLevel.name} (${engSum.nextLevel.referralRewardUsd} referrals)
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-cyan-300">
                      Top Founders Tier Unlocked ($200 Max Referral Payout!)
                    </span>
                  )}
                </div>
                <div className="w-full h-3 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${engSum.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {tierLevels.map((lvl) => {
                  const isCurrent = lvl.id === engSum.activeLevel.id;
                  const unlocked =
                    engSum.totalPoints >= lvl.minPoints ||
                    (displayUser.totalDepositedUsd || 0) >= lvl.minDepositUsd ||
                    isCurrent;
                  return (
                    <div
                      key={lvl.id}
                      className={`rounded-2xl p-4 border space-y-2 ${
                        isCurrent
                          ? 'bg-emerald-950/30 border-emerald-500/50 ring-1 ring-emerald-500/30'
                          : unlocked
                          ? 'bg-zinc-900/70 border-zinc-700'
                          : 'bg-zinc-900/30 border-zinc-800/80 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-sm text-white">{lvl.name}</span>
                        <span className="font-mono text-xs font-bold text-amber-300">{lvl.multiplier.toFixed(2)}×</span>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        {lvl.minPoints} pts or ${lvl.minDepositUsd.toLocaleString()}+ dep
                      </div>
                      <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-400">Referral:</span>
                        <span className="font-bold text-emerald-400">${lvl.referralRewardUsd} USD</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Transaction History of Earned Cents & Engagement Activity */}
            <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    Earned Cents &amp; Engagement Transaction History ({unifiedHistory.length})
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Detailed ledger of every fractional cent reward, dwell session, and social share synced with your vault.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap whitespace-nowrap max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1 md:pb-0">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'daily_streak', label: 'Daily Streak' },
                      { id: 'page_dwell', label: 'Page Dwell' },
                      { id: 'social_share', label: 'Social Shares' },
                      { id: 'read_article', label: 'Reads' },
                      { id: 'engagement_action', label: 'Likes & Comments' },
                      { id: 'admin_bonus', label: 'Bonus' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEngHistoryFilter(f.id)}
                      className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        engHistoryFilter === f.id
                          ? 'bg-red-600 text-white'
                          : 'bg-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {unifiedHistory.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-400 space-y-2">
                  <Coins className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p>No engagement transactions yet. Browse pages, read Blog articles, or share links to earn cents automatically!</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase text-[11px]">
                        <th className="py-2.5 pr-3">Timestamp</th>
                        <th className="py-2.5 px-3">Interaction</th>
                        <th className="py-2.5 px-3">Details</th>
                        <th className="py-2.5 px-3 text-right">Points</th>
                        <th className="py-2.5 pl-3 text-right">Earned Cents / USD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 tabular-nums">
                      {unifiedHistory.slice(0, 50).map((row) => (
                        <tr key={row.id} className="hover:bg-zinc-900/40">
                          <td className="py-3 pr-3 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                            {row.createdAt.replace('T', ' ').substring(0, 16)}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 font-mono text-[10px] uppercase text-cyan-300 font-bold">
                              {row.badgeLabel}
                            </span>
                            <span className="block text-[10px] font-mono text-zinc-500 mt-0.5">
                              {row.subBadge}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-zinc-200 max-w-md truncate">
                            {row.description}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-amber-300">
                            +{row.points} pts
                          </td>
                          <td className="py-3 pl-3 text-right font-mono font-bold">
                            <span className={row.status === 'revoked' ? 'text-zinc-500 line-through' : 'text-emerald-400'}>
                              +{row.cents.toFixed(1)}¢ (${row.usd.toFixed(2)})
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tab: Referrals & Invites */}
      {activeTab === 'referrals' && (
        <ReferralHub onOpenDeposit={onOpenDeposit} onOpenAuth={onOpenAuth} />
      )}

      {/* Tab: APTF Official App Stock & TSLA Stocks & Fast ROI Dashboard Display */}
      {activeTab === 'stocks' && (() => {
        const activeQuote = dashboardStockSym === 'APTF' ? aptfQuote : tslaQuote;
        const activeHolding = dashboardStockSym === 'APTF' ? userAptfSpotHolding : userSpotHolding;
        const sortedPlans = [...featuredStockPlans]
          .filter((p) => p.isActive !== false)
          .sort((a, b) => Number(Boolean(b.isOfficialAppStock || b.symbolGroup === 'APTF')) - Number(Boolean(a.isOfficialAppStock || a.symbolGroup === 'APTF')));

        return (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header & Dual Live Ticker Bar */}
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                      OFFICIAL APP STOCK: APTF
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
                      AUTO CRON ROI ACTIVE
                    </span>
                  </div>
                  <h3 className="font-heading font-black text-2xl sm:text-3xl text-white flex flex-wrap items-center gap-2">
                    <span>{dashboardStockSym === 'APTF' ? 'APTFLEET (APTF)' : 'TESLA, INC. (TSLA)'}</span>
                    <span className={`font-mono font-extrabold text-xl ${dashboardStockSym === 'APTF' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      ${activeQuote.price.toFixed(2)}
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400 max-w-xl">
                    Trade Official App Stock <strong className="text-amber-300">APTF</strong> (priority APY boosts &amp; automated cron capital return) alongside NASDAQ <strong className="text-white">TSLA</strong> with live candlestick telemetry.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(['APTF', 'TSLA'] as const).map((sym) => {
                    const q = sym === 'APTF' ? aptfQuote : tslaQuote;
                    const active = dashboardStockSym === sym;
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setDashboardStockSym(sym)}
                        className={`px-4 py-3 rounded-2xl border text-left transition cursor-pointer ${
                          active
                            ? sym === 'APTF'
                              ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg'
                              : 'bg-emerald-500/15 border-emerald-400 text-white shadow-lg'
                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span className="text-[10px] font-mono uppercase block">
                          {sym === 'APTF' ? 'APTF • Official' : 'TSLA • NASDAQ'}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-heading font-black text-lg text-white font-mono">${q.price.toFixed(2)}</span>
                          <span className={`text-xs font-mono font-bold ${q.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {q.changePercent >= 0 ? '+' : ''}{q.changePercent.toFixed(2)}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => openStockTradeModal(dashboardStockSym, 'spot')}
                    className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Popout Terminal
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Multi-Timeframe Candlestick Chart */}
            <StockCandlestickChart
              symbol={dashboardStockSym}
              quote={activeQuote}
              onSymbolChange={setDashboardStockSym}
            />

            {/* User Spot Holdings & Portfolio Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-4">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-xl border ${dashboardStockSym === 'APTF' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}`}>
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-heading font-bold text-lg text-white">Your {dashboardStockSym} Spot Portfolio</h4>
                      <span className="text-xs text-zinc-400">
                        APTF Shares: {userAptfSpotHolding.shares.toFixed(4)} (${userAptfSpotHolding.currentEquityUsd.toFixed(2)}) · TSLA Shares: {userSpotHolding.shares.toFixed(4)} (${userSpotHolding.currentEquityUsd.toFixed(2)})
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">
                    Updated: {activeHolding.lastUpdated}
                  </span>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 uppercase font-mono block">{dashboardStockSym} Equity</span>
                    <span className="font-heading font-bold text-xl text-emerald-400 font-mono">
                      ${activeHolding.currentEquityUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 uppercase font-mono block">Shares Owned</span>
                    <span className="font-heading font-bold text-xl text-white font-mono">
                      {activeHolding.shares.toFixed(4)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 uppercase font-mono block">Avg Cost</span>
                    <span className="font-heading font-bold text-xl text-zinc-300 font-mono">
                      ${activeHolding.avgBuyPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                    <span className="text-[10px] text-zinc-500 uppercase font-mono block">Unrealized P&amp;L</span>
                    <span className={`font-heading font-bold text-xl font-mono ${activeHolding.pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {activeHolding.pnlUsd >= 0 ? '+' : ''}${activeHolding.pnlUsd.toFixed(2)}
                      <span className="text-xs block font-normal">
                        ({activeHolding.pnlPercent >= 0 ? '+' : ''}{activeHolding.pnlPercent.toFixed(2)}%)
                      </span>
                    </span>
                  </div>
                </div>

                {/* Spot Buy / Sell Quick Terminal */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-emerald-400" />
                        Buy {dashboardStockSym} Spot (Min $500)
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        Vault: ${balances.usd.toFixed(2)}
                      </span>
                    </div>
                    <div className="relative">
                      <DollarSign className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        min={500}
                        step={50}
                        value={spotBuyAmount}
                        onChange={(e) => setSpotBuyAmount(e.target.value)}
                        placeholder="Amount in USD (min 500)"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl py-2 pl-9 pr-3 text-xs text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                      <span>Est. Shares:</span>
                      <span className="text-emerald-400 font-bold">
                        {activeQuote.price > 0 ? (Number(spotBuyAmount || 0) / activeQuote.price).toFixed(4) : 0} {dashboardStockSym}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const amt = Number(spotBuyAmount);
                        if (amt < 500) {
                          showToast('Minimum spot investment is $500.', 'error');
                          return;
                        }
                        if (balances.usd < amt) {
                          showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit first.`, 'error');
                          onOpenDeposit();
                          return;
                        }
                        const ok = buySpotStock(amt, dashboardStockSym);
                        if (ok) {
                          setSpotBuyAmount('500');
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-950/40 cursor-pointer"
                    >
                      Execute Buy {dashboardStockSym}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ArrowDownLeft className="w-3.5 h-3.5 text-red-400" />
                        Sell {dashboardStockSym} Spot Shares
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        Available: {activeHolding.shares.toFixed(4)} {dashboardStockSym}
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min={0.01}
                        max={activeHolding.shares}
                        step={0.1}
                        value={spotSellShares}
                        onChange={(e) => setSpotSellShares(e.target.value)}
                        placeholder="Shares to liquidate"
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl py-2 px-3 text-xs text-white font-mono focus:border-red-500 outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                      <span>Est. Payout to Vault:</span>
                      <span className="text-white font-bold">
                        ${(Number(spotSellShares || 0) * activeQuote.price).toFixed(2)} USD
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const sh = Number(spotSellShares);
                        if (sh <= 0 || sh > activeHolding.shares) {
                          showToast('Invalid shares amount to liquidate.', 'error');
                          return;
                        }
                        const ok = sellSpotStock(sh, dashboardStockSym);
                        if (ok) {
                          setSpotSellShares('1');
                        }
                      }}
                      disabled={activeHolding.shares <= 0}
                      className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white border border-zinc-700 text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      Liquidate {dashboardStockSym} to USD
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Actions & Fast-ROI Highlights */}
              <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-heading font-bold text-lg text-white">APTF Priority Fast ROI</h4>
                      <span className="text-xs text-zinc-400">Official App Token Yield &amp; Auto-Cron Return</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/35 to-red-950/30 border border-amber-500/30 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-amber-300 font-bold uppercase font-mono">APTF Yield Boost</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 text-[10px] font-bold">MIN $500</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      APTF contracts deliver slightly higher institutional yields (up to <strong className="text-emerald-400">68.5% APY</strong>) with automated cron payouts and 100% principal return on maturity.
                    </p>
                  </div>

                  <ShareEarnBar
                    compact
                    tab="stocks"
                    itemId={`stock-${dashboardStockSym.toLowerCase()}`}
                    itemType="stock"
                    itemTitle={`${dashboardStockSym} Live Stock & Fast-ROI Yield`}
                    summary={`Trade ${dashboardStockSym} at $${activeQuote.price.toFixed(2)} and earn automated daily ROI on Aptfleet!`}
                  />
                </div>

                <button
                  onClick={onOpenDeposit}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Deposit Crypto to Fund {dashboardStockSym}</span>
                </button>
              </div>
            </div>

            {/* Featured Stock Plans Catalog */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-heading font-bold text-xl text-white">APTF &amp; TSLA Fast-ROI Stock Plans</h4>
                  <p className="text-xs text-zinc-400">Official APTF contracts carry boosted APY yields and auto-credited cron dividends</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {sortedPlans.map((plan) => {
                  const isAptf = Boolean(plan.isOfficialAppStock || plan.symbolGroup === 'APTF');
                  return (
                    <div
                      key={plan.id}
                      className={`rounded-3xl border p-6 space-y-5 transition shadow-xl relative flex flex-col justify-between bg-zinc-950 ${
                        isAptf ? 'border-amber-500/45 hover:border-amber-400' : 'border-zinc-800 hover:border-emerald-500/50'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                            isAptf ? 'bg-amber-500/15 border-amber-400/40 text-amber-300' : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                          }`}>
                            {plan.ticker || (isAptf ? 'APTF' : 'TSLA')} • {plan.category}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            {plan.badge}
                          </span>
                        </div>

                        <h5 className="font-heading font-black text-lg text-white">
                          {plan.title}
                        </h5>

                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {plan.description}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-center font-mono">
                          <div>
                            <span className="text-[10px] text-zinc-500 block">EST. APY</span>
                            <span className="text-emerald-400 font-bold text-lg">{plan.apy}%</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-500 block">TERM</span>
                            <span className="text-white font-bold text-lg">{plan.durationDays} Days</span>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs font-mono text-zinc-400">
                          <div className="flex justify-between">
                            <span>Daily Yield:</span>
                            <span className="text-emerald-400 font-bold">~{plan.dailyYieldPercent}% / day</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Min Investment:</span>
                            <span className="text-white font-bold">${plan.minInvestmentUsd.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <button
                          onClick={() => {
                            setSelectedPlanForInvest(plan);
                            setInvestPlanAmount(String(plan.minInvestmentUsd || 500));
                          }}
                          className={`w-full py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition cursor-pointer ${
                            isAptf
                              ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black'
                              : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white'
                          }`}
                        >
                          <TrendingUp className="w-4 h-4" />
                          <span>Subscribe • {plan.ticker || (isAptf ? 'APTF' : 'TSLA')} ROI</span>
                        </button>
                        <ShareEarnBar
                          compact
                          tab="stocks"
                          itemId={plan.id}
                          itemType="stock_plan"
                          itemTitle={`${plan.title} (${plan.apy}% APY)`}
                          summary={`Earn ${plan.apy}% APY with ${plan.title} on Aptfleet.`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal for Subscribing to Featured Fast-ROI Stock Plan */}
      {selectedPlanForInvest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 text-zinc-100 shadow-2xl animate-in zoom-in-95 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <h3 className="font-heading font-black text-xl text-white">Subscribe Fast ROI</h3>
              </div>
              <button
                onClick={() => setSelectedPlanForInvest(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-heading font-bold text-white text-sm">{selectedPlanForInvest.title}</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{selectedPlanForInvest.apy}% APY</span>
              </div>
              <p className="text-xs text-zinc-400">{selectedPlanForInvest.description}</p>
              <div className="flex justify-between text-xs text-zinc-400 font-mono pt-1">
                <span>Duration: <strong>{selectedPlanForInvest.durationDays} Days</strong></span>
                <span>Minimum: <strong>${selectedPlanForInvest.minInvestmentUsd}</strong></span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-300 block">Investment Amount (USD)</label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={selectedPlanForInvest.minInvestmentUsd || 500}
                  step={50}
                  value={investPlanAmount}
                  onChange={(e) => setInvestPlanAmount(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl py-2.5 pl-9 pr-3 text-sm text-white font-mono focus:border-emerald-500 outline-none"
                />
              </div>
              <span className="text-[11px] text-zinc-400 font-mono block">
                Vault Balance: <strong className="text-emerald-400">${balances.usd.toFixed(2)} USD</strong>
              </span>
            </div>

            {/* Return Calculator */}
            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-1 text-xs font-mono">
              <div className="flex justify-between text-zinc-300">
                <span>Estimated Total Dividends:</span>
                <span className="text-emerald-400 font-bold">
                  +${((Number(investPlanAmount || 0) * (selectedPlanForInvest.apy / 100) * (selectedPlanForInvest.durationDays / 365))).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Principal Returned at Maturity:</span>
                <span className="text-white font-bold">${Number(investPlanAmount || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlanForInvest(null)}
                className="flex-1 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const amt = Number(investPlanAmount);
                  if (amt < (selectedPlanForInvest.minInvestmentUsd || 500)) {
                    showToast(`Minimum investment for this plan is $${selectedPlanForInvest.minInvestmentUsd || 500}.`, 'error');
                    return;
                  }
                  if (balances.usd < amt) {
                    showToast(`Insufficient vault balance ($${balances.usd.toFixed(2)}). Please deposit crypto first.`, 'error');
                    onOpenDeposit();
                    return;
                  }
                  const ok = investInFeaturedStock(selectedPlanForInvest.id, amt);
                  if (ok) {
                    setSelectedPlanForInvest(null);
                  }
                }}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 cursor-pointer"
              >
                Confirm Investment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Loyalty & Reward Tiers Hub */}
      {activeTab === 'loyalty' && (
        <LoyaltyHub
          onOpenDeposit={onOpenDeposit}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onNavigateToServices={onNavigateToServices}
        />
      )}

      {/* Tab: Won Prizes & International Shipping */}
      {activeTab === 'won_prizes' && (
        <UserWonPrizesTab
          onOpenDeposit={onOpenDeposit}
          onOpenTracking={(trackNo) => {
            if (!requireVerifiedBenefitsForAction('Order Tracking Access')) return;
            onOpenTracking?.(trackNo);
          }}
        />
      )}

      {/* Tab: Fleet Investments & ROI Dashboard Board */}
      {activeTab === 'investments' && (
        <UserInvestmentBoard
          onNavigateToStake={onNavigateToServices}
          onOpenDeposit={onOpenDeposit}
        />
      )}

      {/* Tab: Owner Notifications & Messages Hub */}
      {activeTab === 'notifications' && (
        <NotificationInbox
          onNavigateTab={(tab) => {
            if (tab === 'investment' || tab === 'investments') setActiveTab('investments');
            else if (tab === 'wallet') setActiveTab('wallet');
            else if (tab === 'services') onNavigateToServices();
          }}
          onOpenDeposit={onOpenDeposit}
        />
      )}

      {/* Avatar Selector / Editor Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 text-zinc-100 shadow-2xl animate-in zoom-in-95 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-red-500" />
                <h3 className="font-heading font-black text-xl text-white">Edit Profile Avatar</h3>
              </div>
              <button
                onClick={() => setShowAvatarModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current / Preview Avatar */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
              <img
                src={selectedAvatarUrl}
                alt="Preview"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-red-500 shadow-lg"
              />
              <div>
                <span className="text-xs font-bold text-white block">Active Avatar Preview</span>
                <span className="text-[10px] text-zinc-400">Select a preset below, upload a local photo, or enter an image URL.</span>
              </div>
            </div>

            {/* Presets Grid */}
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase text-zinc-400 font-bold block">Choose From Verified Tesla Presets</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PRESET_AVATARS.map((preset) => {
                  const isSelected = selectedAvatarUrl === preset.url;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setSelectedAvatarUrl(preset.url)}
                      className={`relative rounded-xl overflow-hidden aspect-square border-2 transition cursor-pointer group ${
                        isSelected ? 'border-red-500 ring-2 ring-red-500/50' : 'border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-1">
                        <span className="text-[8px] font-mono text-zinc-200 truncate">{preset.name.split(' ')[0]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* File Upload & URL Inputs */}
            <div className="space-y-3 pt-2">
              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-red-400" />
                  <span>Upload Photo from Device</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-300 block mb-1 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Or Paste Image URL</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customAvatarInput}
                    onChange={(e) => setCustomAvatarInput(e.target.value)}
                    placeholder="/img-model3-pearl.jpg or https://..."
                    className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = customAvatarInput.trim();
                      if (trimmed.startsWith('http') || trimmed.startsWith('/')) {
                        setSelectedAvatarUrl(trimmed);
                        setCustomAvatarInput('');
                        showToast('Custom URL applied to preview!', 'success');
                      } else {
                        showToast('Enter a valid https:// URL or / image path.', 'error');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white transition cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={isSavingAvatar}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                {isSavingAvatar ? 'Saving...' : 'Save Avatar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Bio Details Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-4 text-zinc-100 shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-red-500" />
                <h3 className="font-heading font-black text-xl text-white">Edit Profile & Bio Details</h3>
              </div>
              <button
                onClick={() => setShowEditProfileModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfileSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-zinc-300 block mb-1 font-medium">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName ?? ''}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-zinc-300 block mb-1 font-medium">Bio Details & Enthusiast Notes</label>
                <textarea
                  rows={3}
                  value={editBio ?? ''}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Share details about your Tesla models, driving habits, or customization projects..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Location</label>
                  <input
                    type="text"
                    value={editLocation ?? ''}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder="e.g. Austin, TX"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Phone Number</label>
                  <input
                    type="tel"
                    value={editPhone ?? ''}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-300 block mb-1 font-medium">Preferred Tesla Service Center</label>
                <select
                  value={editCenter ?? 'Apex Fremont Technology Center'}
                  onChange={(e) => setEditCenter(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                >
                  <option value="Apex Fremont Technology Center">Apex Fremont Technology Center (CA)</option>
                  <option value="Apex Austin Gigafactory Hub">Apex Austin Gigafactory Hub (TX)</option>
                  <option value="Apex Nevada Battery Operations">Apex Nevada Battery Operations (NV)</option>
                  <option value="Apex Berlin Super-Hub Europe">Apex Berlin Super-Hub (Europe)</option>
                  <option value="Apex Mobile Ranger Dispatch">Apex Mobile Ranger (Doorstep Service)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer transition shadow-md"
                >
                  Save Bio & Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice / Work Order Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-5 text-zinc-100 shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-red-500" />
                <h3 className="font-heading font-black text-xl text-white">Official Service Work Order</h3>
              </div>
              <button
                onClick={() => setShowInvoiceModal(null)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-mono">
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-400">INVOICE ID:</span>
                  <span className="text-white font-bold">{showInvoiceModal.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">VEHICLE:</span>
                  <span className="text-white">{showInvoiceModal.vehicleName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">SERVICE:</span>
                  <span className="text-red-400 font-bold">{showInvoiceModal.serviceType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">SERVICE FACILITY:</span>
                  <span className="text-zinc-300">{showInvoiceModal.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">DATE COMPLETED:</span>
                  <span className="text-zinc-300">{showInvoiceModal.scheduledDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">PAYMENT METHOD:</span>
                  <span className="text-zinc-300">{showInvoiceModal.paidWith}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-800 pt-2 text-sm">
                  <span className="text-zinc-300 font-bold">TOTAL BILLED:</span>
                  <span className="text-emerald-400 font-black">${showInvoiceModal.totalCostUsd.toLocaleString()} USD</span>
                </div>
              </div>

              {showInvoiceModal.technicianNotes && (
                <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 text-zinc-300 text-xs">
                  <span className="text-[10px] text-zinc-500 uppercase block font-bold mb-1">
                    Certified Technician Field Report
                  </span>
                  <p>{showInvoiceModal.technicianNotes}</p>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const matchedTx = transactions.find(
                    (t) =>
                      t.type === 'service_payment' &&
                      (t.invoiceData?.invoiceNumber === showInvoiceModal.invoiceNumber ||
                        t.description.includes(showInvoiceModal.serviceType))
                  );
                  const filename = downloadServiceInvoicePdf(showInvoiceModal, displayUser, matchedTx);
                  showToast(`Official PDF Invoice downloaded (${filename}).`, 'success');
                  setShowInvoiceModal(null);
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Download Sealed PDF Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Vehicle Modal */}
      {showAddVehicleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-4 text-zinc-100 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <h3 className="font-heading font-bold text-lg text-white">Add Tesla Vehicle to Garage</h3>
            <form onSubmit={handleCreateVehicle} className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Tesla Model</label>
                <select
                  value={newVehicle.model ?? 'Model S'}
                  onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value as TeslaVehicle['model'] })}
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
                <label className="text-zinc-400 block mb-1">Trim / Specification</label>
                <input
                  type="text"
                  required
                  value={newVehicle.trim ?? ''}
                  onChange={(e) => setNewVehicle({ ...newVehicle, trim: e.target.value })}
                  placeholder="e.g. Plaid Tri-Motor"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Year</label>
                  <input
                    type="number"
                    value={newVehicle.year ?? 2026}
                    onChange={(e) => setNewVehicle({ ...newVehicle, year: Number(e.target.value) })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">License Plate</label>
                  <input
                    type="text"
                    value={newVehicle.licensePlate ?? ''}
                    onChange={(e) => setNewVehicle({ ...newVehicle, licensePlate: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddVehicleModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Security PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-4 text-zinc-100 max-h-[92dvh] overflow-y-auto overscroll-contain">
            <h3 className="font-heading font-bold text-lg text-white">Set 4-Digit Security PIN</h3>
            <p className="text-xs text-zinc-400">Used to authorize cryptocurrency withdrawals and high-value orders.</p>
            <form onSubmit={handleSavePin} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                required
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                placeholder="4-digit PIN"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-center text-2xl font-mono tracking-widest text-white"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ImageLightbox
        isOpen={garageLightboxIndex !== null}
        onClose={() => setGarageLightboxIndex(null)}
        initialIndex={garageLightboxIndex ?? 0}
        images={vehicles.map((v) => ({
          url: v.image,
          title: `${v.year} Tesla ${v.model} ${v.trim}`,
          subtitle: `Plate: ${v.licensePlate} • ${v.batterySoc}% SOC • ${v.estimatedRange} mi est. range`,
          badge: v.color,
        }))}
      />
    </div>
  );
};
