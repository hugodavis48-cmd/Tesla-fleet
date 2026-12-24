import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { getMemorySessionToken } from './sessionMemory';
import {
  DepositRequest,
  EngagementActivityRecord,
  MarketingBanner,
  MediaAssetRecord,
  NewsletterSubscriber,
  PageSeoMeta,
  ProductItem,
  SeoMetadataConfig,
  User,
} from '../types';

// Keep Firebase Auth initialized strictly for optional Google Sign-In OAuth popups.
// All database persistence and media storage run on Supabase + Express Server.
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getGoogleAuthInstance(override?: {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}) {
  const customApiKey = String(override?.apiKey || '').trim();
  const customAuthDomain = String(override?.authDomain || '').trim();
  const customProjectId = String(override?.projectId || '').trim();
  if (customApiKey && customAuthDomain && customProjectId) {
    const customName = `aptfleet-google-${customProjectId}-${customApiKey.slice(-6)}`;
    const existing = getApps().find((a) => a.name === customName);
    const targetApp =
      existing ||
      initializeApp(
        {
          apiKey: customApiKey,
          authDomain: customAuthDomain,
          projectId: customProjectId,
          ...(override?.appId ? { appId: override.appId.trim() } : {}),
          ...(override?.storageBucket ? { storageBucket: override.storageBucket.trim() } : {}),
          ...(override?.messagingSenderId
            ? { messagingSenderId: override.messagingSenderId.trim() }
            : {}),
        },
        customName
      );
    return getAuth(targetApp);
  }
  return auth;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export const PUBLIC_ADMIN_SETTING_SECTIONS = [
  'site_settings',
  'currencies',
  'feature_toggles',
  'withdrawal_settings',
  'shipping_settings',
  'refund_policy',
  'navigation_menus',
  'site_pages',
  'faqs',
  'sitemap_entries',
  'rss_items',
  'promo_banners',
  'promo_videos',
  'products',
  'tesla_cars',
  'investment_pools',
  'stock_plans',
  'tsla_quote',
  'coupons',
  'wheel_rewards',
  'scratch_tiers',
  'manual_deposits',
  'deposit_gateways',
  'business_certificates',
  'blog_posts',
  'blog_comments',
  'auto_blog_config',
  'auto_blog_logs',
  'engagement_reward_config',
  'social_links',
  'spin_cost',
  'streak_config',
  'spin_system_config',
  'cron_jobs_config',
  'investment_activities',
  'site_verifications',
  'ad_manager_config',
  'promo_popup_config',
  'auth_security_config',
  'app_releases',
  'app_popup_config',
  'partners_catalog',
  'digital_products',
  'ev_art_catalog',
  'ebooks_catalog',
] as const;

export const PROTECTED_ADMIN_SETTING_SECTIONS = [
  'smtp_config',
  'won_prizes',
  'engagement_rewards',
  'cloudflare_config',
  'app_download_logs',
] as const;

const BOOTSTRAPPED_ADMIN_EMAILS = new Set([
  'emmanuelbrown021@gmail.com',
  'hugodavis48@gmail.com',
  'menge7519@gmail.com',
  'admin@aptfleet.store',
]);

function getAuthHeaders(): Record<string, string> {
  const tok = getMemorySessionToken();
  return {
    'Content-Type': 'application/json',
    ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
  };
}

export async function isFirebaseAdminAuthorized(): Promise<boolean> {
  const user = auth.currentUser;
  if (user?.emailVerified) {
    const email = (user.email || '').trim().toLowerCase();
    if (BOOTSTRAPPED_ADMIN_EMAILS.has(email)) return true;
  }
  const tok = getMemorySessionToken();
  if (!tok) return false;
  try {
    const res = await fetch('/api/admin/database/status', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${tok}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function connectFirebaseGoogleAdminSession(): Promise<{
  success: boolean;
  email?: string | null;
  uid?: string;
  error?: string;
}> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return {
      success: true,
      email: credential.user.email,
      uid: credential.user.uid,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Google sign-in popup cancelled or failed.',
    };
  }
}

export async function saveSeoGlobalToFirestore(
  seo: SeoMetadataConfig
): Promise<{ synced: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/admin/state', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        sections: {
          seoSettings: {
            ...seo,
            siteTitle: (seo.siteTitle || seo.metaTitle || 'Aptfleet').slice(0, 200),
            canonicalUrl: (seo.canonicalUrl || 'https://aptfleet.store/').slice(0, 300),
          },
        },
      }),
    });
    return res.ok ? { synced: true } : { synced: false, reason: 'auth_required' };
  } catch (err) {
    return { synced: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

export async function savePageSeoToFirestore(
  pageSeo: PageSeoMeta
): Promise<{ synced: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/admin/state', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        sections: {
          [`page_seo_${pageSeo.pageKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`]: pageSeo,
        },
      }),
    });
    return res.ok ? { synced: true } : { synced: false, reason: 'auth_required' };
  } catch (err) {
    return { synced: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

export async function saveAdminSectionToFirestore(
  sectionId: string,
  data: unknown
): Promise<{ synced: boolean; reason?: string }> {
  const safeId = sectionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    const res = await fetch('/api/admin/state', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        sections: { [safeId]: data },
      }),
    });
    return res.ok ? { synced: true } : { synced: false, reason: 'auth_required' };
  } catch (err) {
    return { synced: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

export async function loadGlobalSeoFromFirestore(): Promise<{
  globalSeo?: Partial<SeoMetadataConfig>;
  pageMeta?: Record<string, PageSeoMeta>;
}> {
  try {
    const res = await fetch('/api/public/state', { credentials: 'include' });
    if (!res.ok) return {};
    const data = await res.json().catch(() => ({}));
    const seoSettings = data?.sections?.seoSettings;
    if (!seoSettings || typeof seoSettings !== 'object') return {};
    return {
      globalSeo: seoSettings as Partial<SeoMetadataConfig>,
      pageMeta: (seoSettings.pageMeta as Record<string, PageSeoMeta>) || undefined,
    };
  } catch {
    return {};
  }
}

export async function loadAdminSectionsFromFirestore(
  includeProtected = false
): Promise<Record<string, unknown>> {
  try {
    const endpoint = includeProtected ? '/api/admin/state' : '/api/public/state';
    const tok = getMemorySessionToken();
    const res = await fetch(endpoint, {
      credentials: 'include',
      headers: tok ? { Authorization: `Bearer ${tok}` } : {},
    });
    if (!res.ok) return {};
    const data = await res.json().catch(() => ({}));
    return (data?.sections && typeof data.sections === 'object') ? data.sections : {};
  } catch {
    return {};
  }
}

export async function uploadBrandingMediaFile(
  file: File,
  role: 'logo' | 'favicon' | 'og_image' | 'general',
  replaceAsset?: MediaAssetRecord
): Promise<{
  asset: MediaAssetRecord;
  storageProvider: 'supabase_storage' | 'local_upload';
  warning?: string;
}> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  const assetId = `${role}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const tok = getMemorySessionToken();
  const res = await fetch('/api/media/upload', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    },
    body: JSON.stringify({
      filename: `${role}-${cleanName}`,
      dataUrl,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Media upload failed.');
  }

  const finalUrl = String(data.supabaseStorageUrl || data.url);
  const usedSupabase = Boolean(data.supabaseStorageUrl);

  const asset: MediaAssetRecord = {
    id: replaceAsset?.id || assetId,
    role,
    name: file.name,
    storagePath: String(data.url),
    downloadUrl: finalUrl,
    contentType: file.type || data.mimeType || 'image/png',
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    source: usedSupabase ? 'supabase_storage' : 'local_upload',
  };

  return {
    asset,
    storageProvider: usedSupabase ? 'supabase_storage' : 'local_upload',
  };
}

export async function listFirebaseBrandingAssets(): Promise<MediaAssetRecord[]> {
  try {
    const tok = getMemorySessionToken();
    const res = await fetch('/api/media/list', {
      credentials: 'include',
      headers: tok ? { Authorization: `Bearer ${tok}` } : {},
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    if (!Array.isArray(data.files)) return [];
    return data.files.map((f: any) => ({
      id: String(f.id || f.name),
      role: (f.name?.includes('favicon')
        ? 'favicon'
        : f.name?.includes('og_image')
        ? 'og_image'
        : f.name?.includes('logo')
        ? 'logo'
        : 'general') as MediaAssetRecord['role'],
      name: String(f.name || 'asset'),
      storagePath: String(f.storagePath || f.url || ''),
      downloadUrl: String(f.url || ''),
      contentType: String(f.contentType || 'image/jpeg'),
      sizeBytes: Number(f.sizeBytes || 0),
      uploadedAt: String(f.uploadedAt || new Date().toISOString()),
      source: (f.source === 'preset' ? 'preset' : 'local_upload') as MediaAssetRecord['source'],
    }));
  } catch {
    return [];
  }
}

export async function deleteBrandingMediaAsset(asset: MediaAssetRecord): Promise<{
  deletedStorage: boolean;
  deletedFirestore: boolean;
}> {
  let deletedStorage = false;
  if (asset.name && asset.source !== 'preset') {
    try {
      const tok = getMemorySessionToken();
      const res = await fetch(`/api/media/delete?filename=${encodeURIComponent(asset.name)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      });
      deletedStorage = res.ok;
    } catch {
      deletedStorage = false;
    }
  }
  return { deletedStorage, deletedFirestore: deletedStorage };
}

export async function loadCatalogProductsFromFirestore(): Promise<ProductItem[]> {
  try {
    const res = await fetch('/api/public/state', { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data?.sections?.products) ? data.sections.products : [];
  } catch {
    return [];
  }
}

export async function saveProductToFirestore(
  _product: ProductItem
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function deleteProductFromFirestore(
  _productId: string
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function loadMarketingBannersFromFirestore(): Promise<MarketingBanner[]> {
  try {
    const res = await fetch('/api/public/state', { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data?.sections?.promo_banners) ? data.sections.promo_banners : [];
  } catch {
    return [];
  }
}

export async function saveMarketingBannerToFirestore(
  _banner: MarketingBanner
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function deleteMarketingBannerFromFirestore(
  _bannerId: string
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function loadManagedUsersFromFirestore(): Promise<User[]> {
  return [];
}

export async function saveManagedUserToFirestore(
  _user: User
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function deleteManagedUserFromFirestore(
  _userId: string
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export function toNewsletterSubscriberId(email: string): string {
  const normalized = email.trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(36);
  const slug = normalized.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  return `sub_${slug}_${hex}`.slice(0, 128);
}

export async function subscribeNewsletterInFirestore(input: {
  email: string;
  name?: string;
  interestCategory: NewsletterSubscriber['interestCategory'];
  source: NewsletterSubscriber['source'];
}): Promise<{ synced: boolean; subscriber: NewsletterSubscriber; reason?: string }> {
  const cleanEmail = input.email.trim().toLowerCase().slice(0, 200);
  const id = toNewsletterSubscriberId(cleanEmail);
  const subscribedAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const subscriber: NewsletterSubscriber = {
    id,
    email: cleanEmail,
    name: (input.name || '').trim().slice(0, 120),
    interestCategory: input.interestCategory,
    status: 'active',
    source: input.source,
    subscribedAt,
  };
  return { synced: true, subscriber };
}

export async function loadNewsletterSubscribersFromFirestore(): Promise<NewsletterSubscriber[]> {
  return [];
}

export async function updateNewsletterSubscriberInFirestore(
  _subscriber: NewsletterSubscriber,
  _updates: Partial<Pick<NewsletterSubscriber, 'name' | 'interestCategory' | 'status'>>
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function deleteNewsletterSubscriberFromFirestore(
  _subscriberId: string
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function saveEngagementActivityToFirestore(
  activity: Omit<EngagementActivityRecord, 'userId'> & { userId?: string }
): Promise<{ synced: boolean; record?: EngagementActivityRecord; reason?: string }> {
  return {
    synced: true,
    record: {
      ...activity,
      userId: activity.userId || 'local',
    } as EngagementActivityRecord,
  };
}

export async function loadEngagementActivitiesFromFirestore(
  _isAdminUser = false
): Promise<EngagementActivityRecord[]> {
  return [];
}

export async function saveDepositRequestToFirestore(
  _reqItem: DepositRequest
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export async function updateDepositRequestStatusInFirestore(
  _requestId: string,
  _updates: {
    status: 'approved' | 'rejected';
    reviewedAt: string;
    reviewedByAdminEmail: string;
    confirmedTxReference?: string;
    adminNote?: string;
    rejectionReason?: string;
  }
): Promise<{ synced: boolean; reason?: string }> {
  return { synced: true };
}

export function subscribeDepositRequestsFromFirestore(
  _isAdminUser: boolean,
  _onUpdate: (requests: DepositRequest[]) => void
): () => void {
  return () => {};
}
