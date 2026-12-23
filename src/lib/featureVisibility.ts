import { FeatureToggles } from '../types';

export const TAB_TO_FEATURE_KEY: Record<string, keyof FeatureToggles> = {
  blog: 'enableBlogPage',
  stocks: 'enableStockTrading',
  vehicles: 'enableVehicleSales',
  services: 'enableServicesPage',
  wraps: 'enableWrapsPage',
  rentals: 'enableRentalsPage',
  investment: 'enableStakingYield',
  promotions: 'enablePromotionsPage',
  quests: 'enableQuestsPage',
  coupons: 'enableCouponsPage',
  shop: 'enableShopPage',
  marketplace: 'enableShopPage',
  referrals: 'enableReferralsPage',
  banners: 'enableBannersPage',
  social: 'enableSocialPage',
  about: 'enableAboutPage',
  certificates: 'enableCertificatesPage',
  faq: 'enableFaqPage',
  contact: 'enableContactPage',
  sitemap: 'enableSitemapRssPages',
  rss: 'enableSitemapRssPages',
  partners: 'enablePartnersPage',
  'ev-art': 'enableEvArtPage',
  ebooks: 'enableEbooksPage',
  disclaimer: 'enableDisclaimerPage',
  'cookie-policy': 'enableCookiePolicyPage',
  games: 'enableGamesPage',
};

export const TAB_DISPLAY_LABELS: Record<string, string> = {
  blog: 'News & Blog Hub',
  stocks: 'APTF & TSLA Stocks & Fast ROI',
  vehicles: 'Buy Tesla Showroom',
  services: 'Service & Mobile Ranger Bays',
  wraps: 'Custom Wrap Studio',
  rentals: 'Exotic Rental Fleet',
  investment: 'Fleet Staking & Yield',
  promotions: 'Spin & Win Promotions',
  quests: 'Quest Center & Free Spin Tasks',
  coupons: 'Coupons & Deals',
  shop: 'Marketplace & Storefront',
  marketplace: 'Marketplace & Storefront',
  referrals: 'Refer & Earn Program',
  banners: '3D Promo Banners & Videos',
  social: 'Social Connect & Share',
  about: 'About Aptfleet',
  certificates: 'Operating Licenses & Certificates',
  faq: 'FAQ Knowledge Base',
  contact: 'Contact & Support',
  sitemap: 'Interactive Site Map',
  rss: 'RSS Feeds & XML',
  partners: 'Strategic Partners',
  'ev-art': 'EV Art & NFT Gallery',
  ebooks: 'Success & Finance eBooks',
  disclaimer: 'Risk Disclaimer & Disclosures',
  'cookie-policy': 'Cookie Policy & Security',
  games: 'Games Arcade & Coin Rewards',
};

export function isTabEnabled(tab: string, toggles?: Partial<FeatureToggles> | null): boolean {
  if (!toggles) return true;
  if (tab === 'home' || tab === 'admin' || tab === 'dashboard' || tab === 'tracking') return true;
  const key = TAB_TO_FEATURE_KEY[tab];
  if (!key) return true;
  if (key === 'enableStockTrading') {
    return toggles.enableStockTrading !== false && toggles.teslaStocksEnabled !== false;
  }
  if (key === 'enableVehicleSales') {
    return toggles.enableVehicleSales !== false && toggles.vehicleSalesEnabled !== false;
  }
  if (key === 'enableStakingYield') {
    return toggles.enableStakingYield !== false && toggles.investmentsEnabled !== false;
  }
  return toggles[key] !== false;
}

export function normalizeFeatureToggles(
  base: FeatureToggles,
  incoming?: Partial<FeatureToggles> | null
): FeatureToggles {
  const patch = incoming || {};
  const merged: FeatureToggles = {
    ...base,
    ...patch,
  };

  // Resolve paired canonical <-> alias flags cleanly
  const resolvePair = (
    canonical: keyof FeatureToggles,
    alias: keyof FeatureToggles,
    fallback = true
  ): boolean => {
    if (canonical in patch && patch[canonical] !== undefined) return Boolean(patch[canonical]);
    if (alias in patch && patch[alias] !== undefined) return Boolean(patch[alias]);
    if (base[canonical] !== undefined) return Boolean(base[canonical]);
    if (base[alias] !== undefined) return Boolean(base[alias]);
    return fallback;
  };

  const stockTrading = resolvePair('enableStockTrading', 'teslaStocksEnabled', true);
  const spotBuy = resolvePair('enableSpotBuy', 'spotTradingEnabled', true);
  const fastRoi = resolvePair('enableFastRoiStocks', 'fastRoiPlansEnabled', true);
  const withdrawals = resolvePair('enableWithdrawals', 'withdrawalsEnabled', true);
  const minDepositReq = resolvePair('requireMinDepositForWithdrawal', 'requireDepositForWithdrawal', true);
  const spins = resolvePair('enableSpins', 'spinWheelEnabled', true);
  const scratch = resolvePair('enableScratchCards', 'scratchCardsEnabled', true);
  const vehicles = resolvePair('enableVehicleSales', 'vehicleSalesEnabled', true);
  const staking = resolvePair('enableStakingYield', 'investmentsEnabled', true);

  return {
    ...merged,
    enableStockTrading: stockTrading,
    teslaStocksEnabled: stockTrading,
    enableSpotBuy: spotBuy,
    spotTradingEnabled: spotBuy,
    enableFastRoiStocks: fastRoi,
    fastRoiPlansEnabled: fastRoi,
    enableWithdrawals: withdrawals,
    withdrawalsEnabled: withdrawals,
    requireMinDepositForWithdrawal: minDepositReq,
    requireDepositForWithdrawal: minDepositReq,
    minDepositForWithdrawalUsd: Number(merged.minDepositForWithdrawalUsd ?? 200),
    enableSpins: spins,
    spinWheelEnabled: spins,
    enableScratchCards: scratch,
    scratchCardsEnabled: scratch,
    enableVehicleSales: vehicles,
    vehicleSalesEnabled: vehicles,
    enableStakingYield: staking,
    investmentsEnabled: staking,

    enableBlogPage: merged.enableBlogPage !== false,
    enableServicesPage: merged.enableServicesPage !== false,
    enableWrapsPage: merged.enableWrapsPage !== false,
    enableRentalsPage: merged.enableRentalsPage !== false,
    enablePromotionsPage: merged.enablePromotionsPage !== false,
    enableQuestsPage: merged.enableQuestsPage !== false,
    enableCouponsPage: merged.enableCouponsPage !== false,
    enableShopPage: merged.enableShopPage !== false,
    enableReferralsPage: merged.enableReferralsPage !== false,
    enableBannersPage: merged.enableBannersPage !== false,
    enableSocialPage: merged.enableSocialPage !== false,
    enableAboutPage: merged.enableAboutPage !== false,
    enableCertificatesPage: merged.enableCertificatesPage !== false,
    enableFaqPage: merged.enableFaqPage !== false,
    enableContactPage: merged.enableContactPage !== false,
    enableSitemapRssPages: merged.enableSitemapRssPages !== false,
    enablePartnersPage: merged.enablePartnersPage !== false,
    enableAppsSection: merged.enableAppsSection !== false,
    enableEvArtPage: merged.enableEvArtPage !== false,
    enableEbooksPage: merged.enableEbooksPage !== false,
    enableDisclaimerPage: merged.enableDisclaimerPage !== false,
    enableCookiePolicyPage: merged.enableCookiePolicyPage !== false,
    enableGamesPage: merged.enableGamesPage === true,

    enableLiveTickerBar: merged.enableLiveTickerBar !== false,
    enableShowcaseDeck: merged.enableShowcaseDeck !== false,
    enableHomePromotionsSection: merged.enableHomePromotionsSection !== false,
    enableHomeFaqSection: merged.enableHomeFaqSection === true,
    enableNewsletterSignup: merged.enableNewsletterSignup !== false,
    enableAiChatbot: merged.enableAiChatbot !== false,
    enableCryptoDeposits: merged.enableCryptoDeposits !== false,
  };
}
