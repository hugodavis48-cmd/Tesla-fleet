import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import type { GoogleGenAI } from '@google/genai';
import { runOrchestratedAiPrompt } from './aiOrchestrator.ts';
import { stripControlChars } from './security.ts';

export type AutoShareContentType = 'blog' | 'product' | 'service';
export type AutoShareTone = 'executive' | 'enthusiast' | 'technical' | 'promotional' | 'concise';
export type AutoShareDedupMode = 'per_handle' | 'global_once';
export type AutoShareDeliveryMode =
  | 'ai_ready_intent'
  | 'webhook'
  | 'discord_webhook'
  | 'telegram_bot';

export interface ShareableCatalogItem {
  id: string;
  contentType: AutoShareContentType;
  title: string;
  summary: string;
  category?: string;
  priceUsd?: number;
  duration?: string;
  slug?: string;
  url: string;
  imageUrl?: string;
  tags?: string[];
  publishedAt?: string;
}

export interface SocialHandleInput {
  id: string;
  platform: string;
  label: string;
  url: string;
  handle: string;
  enabled: boolean;
}

export interface SocialHandleAutomationRule {
  handleId: string;
  platform: string;
  label: string;
  handle: string;
  profileUrl: string;
  autoShareEnabled: boolean;
  deliveryMode: AutoShareDeliveryMode;
  webhookUrl?: string;
  webhookAuthHeader?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  customPrefix?: string;
  customHashtags?: string;
  // Masked view fields populated when returning to client
  hasWebhookUrl?: boolean;
  webhookHostPreview?: string;
  hasAuthHeader?: boolean;
  hasTelegramBotToken?: boolean;
}

export interface SocialAutoShareConfig {
  enabled: boolean;
  aiManaged: boolean;
  aiSmartSelect: boolean;
  autoShareOnNewBlog: boolean;
  shareBlogPosts: boolean;
  shareProducts: boolean;
  shareServices: boolean;
  dedupMode: AutoShareDedupMode;
  intervalMinutes: number;
  maxItemsPerCycle: number;
  tone: AutoShareTone;
  maxHashtags: number;
  includeUtmTracking: boolean;
  utmSourcePrefix: string;
  defaultHashtags: string[];
  brandVoicePrompt: string;
  canonicalBaseUrl: string;
  handleRules: Record<string, SocialHandleAutomationRule>;
  lastRunAt: string | null;
  lastRunSummary: string | null;
  totalCyclesRun: number;
  updatedAt: string;
}

export interface SocialAutoShareRecord {
  id: string;
  contentType: AutoShareContentType;
  itemId: string;
  itemTitle: string;
  itemUrl: string;
  itemImageUrl: string;
  contentHash: string;
  dedupKey: string;
  handleId: string;
  platform: string;
  handleLabel: string;
  handleValue: string;
  caption: string;
  hashtags: string[];
  aiGenerated: boolean;
  modelUsed: string;
  deliveryMode: AutoShareDeliveryMode;
  status: 'dispatched' | 'ready_intent' | 'failed';
  shareIntentUrl: string;
  httpStatus?: number;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  triggerSource: string;
}

export interface SocialAutoShareActionLog {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  actor?: string;
}

export const DEFAULT_CERTIFIED_SERVICES: ShareableCatalogItem[] = [
  {
    id: 'svc-hv-battery-diagnostics',
    contentType: 'service',
    title: 'High-Voltage Battery Diagnostics',
    summary:
      'CAN bus deep packet analysis, individual cell balance audit, degradation curve measurement, and thermal loop pressure testing.',
    category: 'Diagnostics',
    priceUsd: 180,
    duration: '1.5 Hours',
    url: '/?tab=services&service=hv-battery',
    imageUrl: '/img-supercharger-node.jpg',
    tags: ['TeslaService', 'BatteryHealth', 'EVDiagnostics'],
  },
  {
    id: 'svc-full-body-vinyl-wrap',
    contentType: 'service',
    title: 'Full Body 3M 2080 Vinyl Wrap',
    summary:
      'Aerospace-grade 3.2mil cast vinyl (3M 2080 / Avery Dennison) with clean-room edge tucking, trim disassembly, and ceramic topcoat.',
    category: 'Wraps & Styling',
    priceUsd: 2450,
    duration: '2 Days',
    url: '/?tab=wraps&service=full-wrap',
    imageUrl: '/promo-plaid.jpg',
    tags: ['TeslaWrap', '3M2080', 'CustomTesla'],
  },
  {
    id: 'svc-ceramic-ppf',
    contentType: 'service',
    title: 'Ceramic Paint Protection Film (PPF)',
    summary:
      '8mil self-healing TPU polyurethane shield applied to high-impact frontal or full-body zones with hydrophobic ceramic sealing.',
    category: 'Paint Protection',
    priceUsd: 1850,
    duration: '1 Day',
    url: '/?tab=wraps&service=ceramic-ppf',
    imageUrl: '/img-model3-pearl.jpg',
    tags: ['TeslaPPF', 'CeramicCoating', 'PaintProtection'],
  },
  {
    id: 'svc-drive-unit-inverter',
    contentType: 'service',
    title: 'Drive Unit & Silicon-Carbide Inverter Fix',
    summary:
      'Silicon-carbide inverter telemetry diagnostics, pyrofuse audit, oil filter replacement, and spline shaft lubrication.',
    category: 'Powertrain',
    priceUsd: 680,
    duration: '3.5 Hours',
    url: '/?tab=services&service=drive-unit',
    imageUrl: '/img-ev-hardware.jpg',
    tags: ['TeslaRepair', 'EVPowertrain', 'PlaidService'],
  },
  {
    id: 'svc-custom-accessories-aero',
    contentType: 'service',
    title: 'Custom Accessories & Dry Carbon Aero',
    summary:
      'Yoke steering wheel installation, dry carbon fiber track spoiler mount, forged rim balancing, and ambient lighting upgrade.',
    category: 'Performance',
    priceUsd: 650,
    duration: '2 Hours',
    url: '/?tab=services&service=aero-install',
    imageUrl: '/promo-cyberbeast.jpg',
    tags: ['TeslaAero', 'CarbonFiber', 'Cyberbeast'],
  },
  {
    id: 'svc-tire-brake-service',
    contentType: 'service',
    title: 'Acoustic Tire & Regen Brake Service',
    summary:
      'Acoustic foam tire balancing, regenerative braking caliper pin lubrication, and DOT 5.1 high-temp brake fluid flush.',
    category: 'Maintenance',
    priceUsd: 380,
    duration: '1 Hour',
    url: '/?tab=services&service=tire-brake',
    imageUrl: '/img-cybertruck-awd.jpg',
    tags: ['TeslaMaintenance', 'Cybertruck', 'EVBrakes'],
  },
  {
    id: 'svc-48pt-maintenance-inspection',
    contentType: 'service',
    title: '48-Point Tesla Maintenance Inspection',
    summary:
      'Comprehensive bumper-to-bumper Tesla check: HEPA cabin filtration, coolant health, suspension links, and firmware audit.',
    category: 'Inspection',
    priceUsd: 195,
    duration: '1 Hour',
    url: '/?tab=services&service=inspection',
    imageUrl: '/promo-robotaxi.jpg',
    tags: ['TeslaInspection', 'EVService', 'ApexTeslaHub'],
  },
];

const PLATFORM_CHAR_LIMITS: Record<string, number> = {
  twitter: 255,
  threads: 460,
  pinterest: 480,
  instagram: 1400,
  facebook: 1200,
  telegram: 900,
  discord: 1200,
  whatsapp: 700,
  tiktok: 300,
  youtube: 900,
  linkedin: 1300,
};

function isUnmaskedSecret(value?: string): value is string {
  const s = String(value || '').trim();
  return Boolean(s && !s.includes('•••'));
}

function normalizeToken(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function computeContentFingerprint(
  contentType: AutoShareContentType,
  title: string,
  slugOrUrl: string
): string {
  const canonical = `${contentType}|${normalizeToken(title)}|${String(slugOrUrl || '')
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .trim()}`;
  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 32);
}

export function buildDedupKey(
  contentType: AutoShareContentType,
  itemId: string,
  handleId: string,
  mode: AutoShareDedupMode
): string {
  const normId = String(itemId || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
  if (mode === 'global_once') {
    return `${contentType}::${normId}::*`;
  }
  return `${contentType}::${normId}::${String(handleId || '').trim().toLowerCase()}`;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80') || lower.startsWith('ff')) return true;
    return false;
  }
  return true;
}

export async function validateOutboundWebhookUrl(
  rawUrl: string,
  mode: AutoShareDeliveryMode
): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { ok: false, error: 'Webhook URL is empty.' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid webhook URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Webhook URL must use HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Embedded URL credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { ok: false, error: 'Local or internal hostnames are blocked.' };
  }

  if (mode === 'discord_webhook') {
    const allowedDiscord =
      (host === 'discord.com' || host === 'discordapp.com') &&
      parsed.pathname.startsWith('/api/webhooks/');
    if (!allowedDiscord) {
      return {
        ok: false,
        error: 'Discord webhook must point to https://discord.com/api/webhooks/...',
      };
    }
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      return { ok: false, error: 'Private or loopback IP addresses are blocked.' };
    }
    return { ok: true, url: parsed };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, error: 'Could not resolve webhook hostname.' };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { ok: false, error: 'Webhook hostname resolves to a restricted private IP.' };
      }
    }
  } catch {
    return { ok: false, error: 'DNS lookup failed for webhook hostname.' };
  }

  return { ok: true, url: parsed };
}

function buildPublicHostPreview(rawUrl?: string): string | undefined {
  if (!rawUrl || !isUnmaskedSecret(rawUrl)) return undefined;
  try {
    const u = new URL(rawUrl);
    return `${u.hostname}${u.pathname.length > 18 ? `${u.pathname.slice(0, 18)}…` : u.pathname}`;
  } catch {
    return 'configured';
  }
}

export function buildAbsoluteTrackedUrl(
  rawUrl: string,
  baseUrl: string,
  options: { includeUtm: boolean; platform: string; contentType: AutoShareContentType; utmSourcePrefix: string }
): string {
  const cleanBase = String(baseUrl || 'https://aptfleet.store')
    .trim()
    .replace(/\/+$/, '');
  const full = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : `${cleanBase}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
  if (!options.includeUtm) return full;
  try {
    const parsed = new URL(full);
    parsed.searchParams.set('utm_source', `${options.utmSourcePrefix || 'social'}_${options.platform}`);
    parsed.searchParams.set('utm_medium', 'auto_share');
    parsed.searchParams.set('utm_campaign', `apex_${options.contentType}`);
    return parsed.toString();
  } catch {
    return full;
  }
}

export function buildSocialIntentUrl(
  platform: string,
  caption: string,
  targetUrl: string,
  title: string,
  imageUrl?: string,
  profileUrl?: string
): string {
  const encUrl = encodeURIComponent(targetUrl);
  const encCaption = encodeURIComponent(caption);
  const encTitle = encodeURIComponent(title);
  switch (platform.toLowerCase()) {
    case 'twitter':
      return `https://twitter.com/intent/tweet?text=${encCaption}&url=${encUrl}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${encCaption}`;
    case 'threads':
      return `https://www.threads.net/intent/post?text=${encodeURIComponent(`${caption}\n${targetUrl}`)}`;
    case 'telegram':
      return `https://t.me/share/url?url=${encUrl}&text=${encCaption}`;
    case 'whatsapp':
      return `https://api.whatsapp.com/send?text=${encodeURIComponent(`${caption}\n${targetUrl}`)}`;
    case 'pinterest':
      return `https://pinterest.com/pin/create/button/?url=${encUrl}&media=${encodeURIComponent(imageUrl || '')}&description=${encTitle}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`;
    default:
      return profileUrl && /^https?:\/\//i.test(profileUrl) ? profileUrl : targetUrl;
  }
}

function buildDeterministicCaption(
  item: ShareableCatalogItem,
  platform: string,
  tone: AutoShareTone,
  hashtags: string[],
  customPrefix?: string
): string {
  const limit = PLATFORM_CHAR_LIMITS[platform.toLowerCase()] || 600;
  const tagLine = hashtags.map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ');
  const prefix = customPrefix ? `${stripControlChars(customPrefix, 60)} ` : '';
  const priceTag =
    typeof item.priceUsd === 'number' && item.priceUsd > 0
      ? ` ($${item.priceUsd.toLocaleString()}${item.duration ? ` • ${item.duration}` : ''})`
      : '';

  const lead =
    item.contentType === 'blog'
      ? tone === 'executive'
        ? 'New EV Briefing:'
        : tone === 'technical'
        ? 'Engineering Deep-Dive:'
        : 'Just Published:'
      : item.contentType === 'product'
      ? tone === 'promotional'
        ? 'Featured Upgrade:'
        : 'Now Available:'
      : tone === 'executive'
      ? 'Certified Service Bay:'
      : 'Book Today:';

  const cta =
    item.contentType === 'blog'
      ? 'Read the full briefing →'
      : item.contentType === 'product'
      ? 'Explore specs & order →'
      : 'Reserve your bay or Mobile Ranger →';

  const cleanTitle = stripControlChars(item.title, 140);
  const cleanSummary = stripControlChars(item.summary || '', 240);

  let draft = `${prefix}${lead} ${cleanTitle}${priceTag}\n\n${cleanSummary}\n\n${cta}${
    tagLine ? `\n${tagLine}` : ''
  }`;
  if (draft.length > limit) {
    const compact = `${prefix}${lead} ${cleanTitle}${priceTag} — ${cta}${tagLine ? ` ${tagLine}` : ''}`;
    draft = compact.length > limit ? `${compact.slice(0, Math.max(40, limit - 1))}…` : compact;
  }
  return draft.trim();
}

function normalizeHashtags(
  rawTags: string[],
  defaultTags: string[],
  customTagStr: string | undefined,
  maxCount: number
): string[] {
  const cap = Math.max(0, Math.min(8, Math.round(maxCount)));
  if (cap === 0) return [];
  const customList = String(customTagStr || '')
    .split(/[\s,]+/)
    .filter(Boolean);
  const combined = [...rawTags, ...customList, ...defaultTags];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of combined) {
    const cleaned = String(tag || '')
      .replace(/^#+/, '')
      .replace(/[^a-zA-Z0-9]/g, '');
    if (cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(`#${cleaned}`);
    if (out.length >= cap) break;
  }
  return out;
}

const DEFAULT_CONFIG: SocialAutoShareConfig = {
  enabled: true,
  aiManaged: true,
  aiSmartSelect: true,
  autoShareOnNewBlog: true,
  shareBlogPosts: true,
  shareProducts: true,
  shareServices: true,
  dedupMode: 'per_handle',
  intervalMinutes: 120,
  maxItemsPerCycle: 3,
  tone: 'executive',
  maxHashtags: 4,
  includeUtmTracking: true,
  utmSourcePrefix: 'aptfleet',
  defaultHashtags: ['Aptfleet', 'Tesla', 'EV', 'CleanTech'],
  brandVoicePrompt:
    'Confident, authentic Tesla engineering & luxury EV fleet tone. Concise hook, specific value point, natural call to action. Never spammy or repetitive.',
  canonicalBaseUrl: 'https://aptfleet.store',
  handleRules: {},
  lastRunAt: null,
  lastRunSummary: null,
  totalCyclesRun: 0,
  updatedAt: new Date().toISOString(),
};

export class SocialAutoShareEngine {
  private config: SocialAutoShareConfig = { ...DEFAULT_CONFIG, handleRules: {} };
  private records: SocialAutoShareRecord[] = [];
  private actionLogs: SocialAutoShareActionLog[] = [];
  private getAi: () => GoogleGenAI | null;
  private onPersist: () => void;

  constructor(options: { getAi: () => GoogleGenAI | null; onPersist: () => void }) {
    this.getAi = options.getAi;
    this.onPersist = options.onPersist;
  }

  hydrateFromRaw(raw: Record<string, any>): void {
    if (!raw || typeof raw !== 'object') return;
    if (raw.socialAutoShareConfig && typeof raw.socialAutoShareConfig === 'object') {
      const cfg = raw.socialAutoShareConfig;
      this.config = {
        ...DEFAULT_CONFIG,
        ...cfg,
        defaultHashtags: Array.isArray(cfg.defaultHashtags)
          ? cfg.defaultHashtags.map((t: unknown) => String(t || '').trim()).filter(Boolean).slice(0, 12)
          : DEFAULT_CONFIG.defaultHashtags,
        handleRules:
          cfg.handleRules && typeof cfg.handleRules === 'object' ? { ...cfg.handleRules } : {},
      };
    }
    if (Array.isArray(raw.socialAutoShareRecords)) {
      this.records = raw.socialAutoShareRecords
        .filter((r: any) => r && r.id && r.itemId && r.handleId)
        .slice(0, 1000);
    }
    if (Array.isArray(raw.socialAutoShareLogs)) {
      this.actionLogs = raw.socialAutoShareLogs
        .filter((l: any) => l && l.id && l.message)
        .slice(0, 200);
    }
  }

  getRawPersistedFields(): Record<string, any> {
    return {
      socialAutoShareConfig: this.config,
      socialAutoShareRecords: this.records.slice(0, 1000),
      socialAutoShareLogs: this.actionLogs.slice(0, 200),
    };
  }

  getConfig(): SocialAutoShareConfig {
    return this.config;
  }

  shouldAutoShareOnNewBlog(): boolean {
    return Boolean(this.config.enabled && this.config.autoShareOnNewBlog && this.config.shareBlogPosts);
  }

  private addLog(level: SocialAutoShareActionLog['level'], message: string, actor?: string) {
    this.actionLogs.unshift({
      id: `sashlog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      level,
      message: stripControlChars(message, 400),
      ...(actor ? { actor: stripControlChars(actor, 100) } : {}),
    });
    if (this.actionLogs.length > 200) {
      this.actionLogs.length = 200;
    }
  }

  private maskHandleRule(rule: SocialHandleAutomationRule): SocialHandleAutomationRule {
    return {
      handleId: rule.handleId,
      platform: rule.platform,
      label: rule.label,
      handle: rule.handle,
      profileUrl: rule.profileUrl,
      autoShareEnabled: rule.autoShareEnabled,
      deliveryMode: rule.deliveryMode,
      telegramChatId: rule.telegramChatId || '',
      customPrefix: rule.customPrefix || '',
      customHashtags: rule.customHashtags || '',
      webhookUrl: '',
      webhookAuthHeader: '',
      telegramBotToken: '',
      hasWebhookUrl: isUnmaskedSecret(rule.webhookUrl),
      webhookHostPreview: buildPublicHostPreview(rule.webhookUrl),
      hasAuthHeader: isUnmaskedSecret(rule.webhookAuthHeader),
      hasTelegramBotToken: isUnmaskedSecret(rule.telegramBotToken),
    };
  }

  syncHandles(socialLinks: SocialHandleInput[]): SocialHandleAutomationRule[] {
    const merged: SocialHandleAutomationRule[] = [];
    for (const link of socialLinks) {
      if (!link || !link.id) continue;
      const prev = this.config.handleRules[link.id];
      const rule: SocialHandleAutomationRule = {
        handleId: link.id,
        platform: String(link.platform || 'twitter').toLowerCase(),
        label: stripControlChars(link.label || link.platform || 'Social Handle', 80),
        handle: stripControlChars(link.handle || '', 120),
        profileUrl: String(link.url || '').trim(),
        autoShareEnabled: prev ? prev.autoShareEnabled : Boolean(link.enabled),
        deliveryMode: prev?.deliveryMode || 'ai_ready_intent',
        webhookUrl: prev?.webhookUrl || '',
        webhookAuthHeader: prev?.webhookAuthHeader || '',
        telegramBotToken: prev?.telegramBotToken || '',
        telegramChatId: prev?.telegramChatId || '',
        customPrefix: prev?.customPrefix || '',
        customHashtags: prev?.customHashtags || '',
      };
      this.config.handleRules[link.id] = rule;
      merged.push(rule);
    }
    return merged;
  }

  /**
   * Returns true if this item (by canonical ID OR SHA-256 content fingerprint)
   * has ALREADY been shared successfully or prepared as a non-failed dispatch
   * for the target handle (or globally in `global_once` mode).
   */
  isDuplicate(
    item: ShareableCatalogItem,
    handleId: string,
    mode: AutoShareDedupMode = this.config.dedupMode
  ): { duplicate: boolean; existing?: SocialAutoShareRecord; reason?: string } {
    const key = buildDedupKey(item.contentType, item.id, handleId, mode);
    const hash = computeContentFingerprint(item.contentType, item.title, item.slug || item.url);

    for (const rec of this.records) {
      if (rec.status === 'failed') continue;
      if (mode === 'global_once') {
        if (
          (rec.contentType === item.contentType &&
            rec.itemId.toLowerCase() === item.id.toLowerCase()) ||
          rec.contentHash === hash
        ) {
          return {
            duplicate: true,
            existing: rec,
            reason: `Already shared globally via ${rec.handleLabel} on ${rec.createdAt.slice(0, 10)}.`,
          };
        }
      } else {
        if (rec.handleId === handleId) {
          if (
            rec.dedupKey === key ||
            (rec.contentType === item.contentType &&
              rec.itemId.toLowerCase() === item.id.toLowerCase()) ||
            rec.contentHash === hash
          ) {
            return {
              duplicate: true,
              existing: rec,
              reason: `Already shared to ${rec.handleLabel} (${rec.handleValue}) on ${rec.createdAt.slice(0, 10)}.`,
            };
          }
        }
      }
    }
    return { duplicate: false };
  }

  updateConfig(
    patch: Partial<SocialAutoShareConfig> & {
      handleRulesPatch?: Record<string, Partial<SocialHandleAutomationRule>>;
    },
    actor: string
  ): void {
    const allowedTones: AutoShareTone[] = [
      'executive',
      'enthusiast',
      'technical',
      'promotional',
      'concise',
    ];
    if (typeof patch.enabled === 'boolean') this.config.enabled = patch.enabled;
    if (typeof patch.aiManaged === 'boolean') this.config.aiManaged = patch.aiManaged;
    if (typeof patch.aiSmartSelect === 'boolean') this.config.aiSmartSelect = patch.aiSmartSelect;
    if (typeof patch.autoShareOnNewBlog === 'boolean') {
      this.config.autoShareOnNewBlog = patch.autoShareOnNewBlog;
    }
    if (typeof patch.shareBlogPosts === 'boolean') this.config.shareBlogPosts = patch.shareBlogPosts;
    if (typeof patch.shareProducts === 'boolean') this.config.shareProducts = patch.shareProducts;
    if (typeof patch.shareServices === 'boolean') this.config.shareServices = patch.shareServices;
    if (patch.dedupMode === 'per_handle' || patch.dedupMode === 'global_once') {
      this.config.dedupMode = patch.dedupMode;
    }
    if (patch.intervalMinutes !== undefined) {
      this.config.intervalMinutes = Math.max(
        15,
        Math.min(1440, Math.round(Number(patch.intervalMinutes) || 120))
      );
    }
    if (patch.maxItemsPerCycle !== undefined) {
      this.config.maxItemsPerCycle = Math.max(
        1,
        Math.min(10, Math.round(Number(patch.maxItemsPerCycle) || 3))
      );
    }
    if (patch.tone && allowedTones.includes(patch.tone)) {
      this.config.tone = patch.tone;
    }
    if (patch.maxHashtags !== undefined) {
      this.config.maxHashtags = Math.max(0, Math.min(8, Math.round(Number(patch.maxHashtags) || 4)));
    }
    if (typeof patch.includeUtmTracking === 'boolean') {
      this.config.includeUtmTracking = patch.includeUtmTracking;
    }
    if (typeof patch.utmSourcePrefix === 'string') {
      this.config.utmSourcePrefix =
        patch.utmSourcePrefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'apex';
    }
    if (Array.isArray(patch.defaultHashtags)) {
      this.config.defaultHashtags = patch.defaultHashtags
        .map((t) => String(t || '').replace(/^#+/, '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 32))
        .filter((t) => t.length >= 2)
        .slice(0, 10);
    }
    if (typeof patch.brandVoicePrompt === 'string') {
      this.config.brandVoicePrompt = stripControlChars(patch.brandVoicePrompt, 500);
    }
    if (typeof patch.canonicalBaseUrl === 'string' && patch.canonicalBaseUrl.trim()) {
      const candidate = patch.canonicalBaseUrl.trim().replace(/\/+$/, '');
      if (/^https?:\/\//i.test(candidate)) {
        this.config.canonicalBaseUrl = candidate.slice(0, 200);
      }
    }

    const incomingRules = patch.handleRulesPatch || patch.handleRules;
    if (incomingRules && typeof incomingRules === 'object') {
      for (const [handleId, r] of Object.entries(incomingRules)) {
        if (!r || typeof r !== 'object') continue;
        const prev = this.config.handleRules[handleId] || {
          handleId,
          platform: String(r.platform || 'twitter').toLowerCase(),
          label: stripControlChars(r.label || handleId, 80),
          handle: stripControlChars(r.handle || '', 120),
          profileUrl: String(r.profileUrl || '').trim(),
          autoShareEnabled: true,
          deliveryMode: 'ai_ready_intent' as AutoShareDeliveryMode,
        };
        const allowedModes: AutoShareDeliveryMode[] = [
          'ai_ready_intent',
          'webhook',
          'discord_webhook',
          'telegram_bot',
        ];
        const nextRule: SocialHandleAutomationRule = {
          ...prev,
          ...(r.platform ? { platform: String(r.platform).toLowerCase().slice(0, 32) } : {}),
          ...(r.label !== undefined ? { label: stripControlChars(r.label, 80) } : {}),
          ...(r.handle !== undefined ? { handle: stripControlChars(r.handle, 120) } : {}),
          ...(r.profileUrl !== undefined ? { profileUrl: String(r.profileUrl || '').trim().slice(0, 300) } : {}),
          ...(typeof r.autoShareEnabled === 'boolean' ? { autoShareEnabled: r.autoShareEnabled } : {}),
          ...(r.deliveryMode && allowedModes.includes(r.deliveryMode)
            ? { deliveryMode: r.deliveryMode }
            : {}),
          ...(r.telegramChatId !== undefined
            ? { telegramChatId: stripControlChars(r.telegramChatId, 120) }
            : {}),
          ...(r.customPrefix !== undefined
            ? { customPrefix: stripControlChars(r.customPrefix, 60) }
            : {}),
          ...(r.customHashtags !== undefined
            ? { customHashtags: stripControlChars(r.customHashtags, 160) }
            : {}),
          // Write-only secrets: preserve existing when blank or masked
          webhookUrl: isUnmaskedSecret(r.webhookUrl) ? r.webhookUrl.trim().slice(0, 500) : prev.webhookUrl,
          webhookAuthHeader: isUnmaskedSecret(r.webhookAuthHeader)
            ? r.webhookAuthHeader.trim().slice(0, 400)
            : prev.webhookAuthHeader,
          telegramBotToken: isUnmaskedSecret(r.telegramBotToken)
            ? r.telegramBotToken.trim().slice(0, 200)
            : prev.telegramBotToken,
        };
        // Explicit clear flags if admin wants to disconnect a secret
        if ((r as any).clearWebhookUrl === true) nextRule.webhookUrl = '';
        if ((r as any).clearAuthHeader === true) nextRule.webhookAuthHeader = '';
        if ((r as any).clearTelegramBotToken === true) nextRule.telegramBotToken = '';

        this.config.handleRules[handleId] = nextRule;
      }
    }

    this.config.updatedAt = new Date().toISOString();
    this.addLog(
      'info',
      `Updated AI Social Auto-Share settings (enabled=${this.config.enabled}, dedup=${this.config.dedupMode}, ai=${this.config.aiManaged}, max=${this.config.maxItemsPerCycle}/cycle).`,
      actor
    );
    this.onPersist();
  }

  async generateAiCaption(
    item: ShareableCatalogItem,
    rule: SocialHandleAutomationRule
  ): Promise<{ caption: string; hashtags: string[]; aiGenerated: boolean; modelUsed: string }> {
    const fallbackTags = normalizeHashtags(
      item.tags || [],
      this.config.defaultHashtags,
      rule.customHashtags,
      this.config.maxHashtags
    );
    const limit = PLATFORM_CHAR_LIMITS[rule.platform.toLowerCase()] || 600;

    if (!this.config.aiManaged) {
      return {
        caption: buildDeterministicCaption(item, rule.platform, this.config.tone, fallbackTags, rule.customPrefix),
        hashtags: fallbackTags,
        aiGenerated: false,
        modelUsed: 'template',
      };
    }

    const ai = this.getAi();
    const prompt = [
      `You are the social media director for Aptfleet (${rule.label} / ${rule.handle || rule.platform}).`,
      `Write ONE original, high-converting ${rule.platform.toUpperCase()} post for this ${item.contentType}.`,
      `Brand voice: ${this.config.brandVoicePrompt}`,
      `Tone: ${this.config.tone}`,
      `Strict maximum length for caption (excluding URL): ${limit} characters.`,
      `Return ONLY valid JSON with exact shape: {"caption":"...","hashtags":["#Tag1","#Tag2"]}`,
      `Include at most ${this.config.maxHashtags} clean CamelCase hashtags without spaces. Do NOT include the URL inside caption (it is appended automatically).`,
      rule.customPrefix ? `Begin the post with prefix: "${rule.customPrefix}"` : '',
      '',
      `CONTENT TYPE: ${item.contentType}`,
      `TITLE: ${stripControlChars(item.title, 180)}`,
      `CATEGORY: ${stripControlChars(item.category || 'Tesla Fleet', 80)}`,
      typeof item.priceUsd === 'number' && item.priceUsd > 0 ? `PRICE_USD: $${item.priceUsd.toLocaleString()}` : '',
      item.duration ? `DURATION: ${stripControlChars(item.duration, 40)}` : '',
      `SUMMARY: ${stripControlChars(item.summary || '', 420)}`,
      item.tags?.length ? `SUGGESTED TAGS: ${item.tags.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const aiRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'engagementGenerator',
      promptText: prompt,
      systemInstruction: `Write crisp, compliant social copy in strict JSON for ${rule.platform}.`,
      jsonResponse: true,
    });

    if (aiRes.ok && aiRes.text) {
      try {
        const cleaned = aiRes.text
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        const parsed = JSON.parse(cleaned);
        const rawCaption = String(parsed?.caption || '').trim();
        if (rawCaption.length >= 16) {
          const aiTags = Array.isArray(parsed?.hashtags)
            ? normalizeHashtags(
                parsed.hashtags.map((x: unknown) => String(x || '')),
                this.config.defaultHashtags,
                rule.customHashtags,
                this.config.maxHashtags
              )
            : fallbackTags;
          const safeCaption =
            rawCaption.length > limit ? `${rawCaption.slice(0, limit - 1)}…` : rawCaption;
          return {
            caption: safeCaption,
            hashtags: aiTags,
            aiGenerated: true,
            modelUsed: aiRes.modelUsed || aiRes.providerUsed,
          };
        }
      } catch {
        // fall back to deterministic copy
      }
    }

    return {
      caption: buildDeterministicCaption(item, rule.platform, this.config.tone, fallbackTags, rule.customPrefix),
      hashtags: fallbackTags,
      aiGenerated: false,
      modelUsed: 'deterministic-fallback',
    };
  }

  private async selectTopItemsWithAi(
    candidates: ShareableCatalogItem[],
    maxItems: number
  ): Promise<ShareableCatalogItem[]> {
    if (candidates.length <= maxItems) return candidates;
    if (!this.config.aiManaged || !this.config.aiSmartSelect) {
      return candidates.slice(0, maxItems);
    }
    const ai = this.getAi();
    if (!ai) return candidates.slice(0, maxItems);

    const sample = candidates.slice(0, 20);
    const listText = sample
      .map(
        (c, i) =>
          `${i}. [${c.contentType}] id="${c.id}" | ${stripControlChars(c.title, 100)} | ${stripControlChars(
            c.category || '',
            40
          )}${c.priceUsd ? ` | $${c.priceUsd}` : ''}`
      )
      .join('\n');

    const res = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'engagementGenerator',
      promptText: `Select the ${maxItems} highest-impact, well-balanced items (mixing blog posts, products, and services when available) to publish next to Aptfleet's social media handles.\nReturn ONLY JSON: {"selectedIds":["id1","id2"]}\n\nCANDIDATES:\n${listText}`,
      systemInstruction: 'Return strictly valid JSON with selectedIds.',
      jsonResponse: true,
    });

    if (res.ok && res.text) {
      try {
        const parsed = JSON.parse(
          res.text
            .trim()
            .replace(/^```json\s*/i, '')
            .replace(/```$/i, '')
            .trim()
        );
        if (Array.isArray(parsed?.selectedIds)) {
          const byId = new Map(sample.map((s) => [s.id, s]));
          const picked: ShareableCatalogItem[] = [];
          for (const id of parsed.selectedIds) {
            const match = byId.get(String(id));
            if (match && !picked.some((p) => p.id === match.id)) {
              picked.push(match);
              if (picked.length >= maxItems) break;
            }
          }
          if (picked.length > 0) return picked;
        }
      } catch {
        // fallback below
      }
    }
    return candidates.slice(0, maxItems);
  }

  private async deliverToHandle(
    rule: SocialHandleAutomationRule,
    item: ShareableCatalogItem,
    caption: string,
    hashtags: string[],
    trackedUrl: string
  ): Promise<{
    status: 'dispatched' | 'ready_intent' | 'failed';
    httpStatus?: number;
    errorMessage?: string;
  }> {
    const tagStr = hashtags.length > 0 && !caption.includes(hashtags[0]) ? `\n${hashtags.join(' ')}` : '';
    const fullMessage = `${caption}${tagStr}\n\n${trackedUrl}`.trim();

    if (rule.deliveryMode === 'telegram_bot') {
      if (!isUnmaskedSecret(rule.telegramBotToken) || !rule.telegramChatId?.trim()) {
        return {
          status: 'ready_intent',
          errorMessage: 'Telegram Bot Token or Chat ID not set; queued as AI-ready share intent.',
        };
      }
      const tokenClean = rule.telegramBotToken.trim();
      if (!/^[0-9]{6,14}:[A-Za-z0-9_-]{20,}$/.test(tokenClean)) {
        return { status: 'failed', errorMessage: 'Invalid Telegram Bot Token format.' };
      }
      try {
        const resp = await fetch(`https://api.telegram.org/bot${tokenClean}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            chat_id: rule.telegramChatId.trim(),
            text: fullMessage,
            disable_web_page_preview: false,
          }),
        });
        if (!resp.ok) {
          return {
            status: 'failed',
            httpStatus: resp.status,
            errorMessage: `Telegram API responded with HTTP ${resp.status}.`,
          };
        }
        return { status: 'dispatched', httpStatus: resp.status };
      } catch (err: any) {
        return { status: 'failed', errorMessage: err?.message || 'Telegram request failed.' };
      }
    }

    if (rule.deliveryMode === 'discord_webhook' || rule.deliveryMode === 'webhook') {
      if (!isUnmaskedSecret(rule.webhookUrl)) {
        return {
          status: 'ready_intent',
          errorMessage: 'Webhook URL not configured; queued as AI-ready share intent.',
        };
      }
      const check = await validateOutboundWebhookUrl(rule.webhookUrl, rule.deliveryMode);
      if (!check.ok) {
        return { status: 'failed', errorMessage: check.error };
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'ApexTeslaHub-SocialAutoShare/1.0',
      };
      if (rule.deliveryMode === 'webhook' && isUnmaskedSecret(rule.webhookAuthHeader)) {
        const authVal = rule.webhookAuthHeader.trim();
        headers.Authorization = /^Bearer\s+/i.test(authVal) ? authVal : `Bearer ${authVal}`;
      }

      const payload =
        rule.deliveryMode === 'discord_webhook'
          ? {
              content: fullMessage,
              embeds: [
                {
                  title: stripControlChars(item.title, 200),
                  description: stripControlChars(item.summary || '', 400),
                  url: trackedUrl,
                  color:
                    item.contentType === 'blog'
                      ? 0xef4444
                      : item.contentType === 'product'
                      ? 0x06b6d4
                      : 0x10b981,
                },
              ],
            }
          : {
              event: 'social_auto_share',
              platform: rule.platform,
              handle: rule.handle,
              handleLabel: rule.label,
              contentType: item.contentType,
              itemId: item.id,
              title: item.title,
              summary: item.summary,
              caption,
              hashtags,
              fullMessage,
              url: trackedUrl,
              imageUrl: item.imageUrl || '',
              category: item.category || '',
              priceUsd: item.priceUsd ?? null,
              dispatchedAt: new Date().toISOString(),
            };

      try {
        const resp = await fetch(check.url.toString(), {
          method: 'POST',
          headers,
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify(payload),
        });
        if (!resp.ok) {
          return {
            status: 'failed',
            httpStatus: resp.status,
            errorMessage: `Webhook responded with HTTP ${resp.status}.`,
          };
        }
        return { status: 'dispatched', httpStatus: resp.status };
      } catch (err: any) {
        return { status: 'failed', errorMessage: err?.message || 'Webhook delivery failed.' };
      }
    }

    return { status: 'ready_intent' };
  }

  async shareSingleItemToHandle(params: {
    item: ShareableCatalogItem;
    rule: SocialHandleAutomationRule;
    customCaption?: string;
    customHashtags?: string[];
    triggerSource: string;
  }): Promise<
    | { ok: true; record: SocialAutoShareRecord }
    | { ok: false; duplicate: boolean; error: string; existing?: SocialAutoShareRecord }
  > {
    const dup = this.isDuplicate(params.item, params.rule.handleId);
    if (dup.duplicate) {
      return {
        ok: false,
        duplicate: true,
        error: dup.reason || 'Duplicate content blocked — already shared.',
        existing: dup.existing,
      };
    }

    const trackedUrl = buildAbsoluteTrackedUrl(params.item.url, this.config.canonicalBaseUrl, {
      includeUtm: this.config.includeUtmTracking,
      platform: params.rule.platform,
      contentType: params.item.contentType,
      utmSourcePrefix: this.config.utmSourcePrefix,
    });

    let caption = params.customCaption?.trim() || '';
    let hashtags = params.customHashtags || [];
    let aiGenerated = false;
    let modelUsed = 'manual-override';

    if (!caption) {
      const draft = await this.generateAiCaption(params.item, params.rule);
      caption = draft.caption;
      hashtags = draft.hashtags;
      aiGenerated = draft.aiGenerated;
      modelUsed = draft.modelUsed;
    } else if (hashtags.length === 0) {
      hashtags = normalizeHashtags(
        params.item.tags || [],
        this.config.defaultHashtags,
        params.rule.customHashtags,
        this.config.maxHashtags
      );
    }

    const delivery = await this.deliverToHandle(
      params.rule,
      params.item,
      caption,
      hashtags,
      trackedUrl
    );

    const nowIso = new Date().toISOString();
    const record: SocialAutoShareRecord = {
      id: `shr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      contentType: params.item.contentType,
      itemId: params.item.id,
      itemTitle: stripControlChars(params.item.title, 180),
      itemUrl: trackedUrl,
      itemImageUrl: params.item.imageUrl || '/img-cybertruck-awd.jpg',
      contentHash: computeContentFingerprint(
        params.item.contentType,
        params.item.title,
        params.item.slug || params.item.url
      ),
      dedupKey: buildDedupKey(
        params.item.contentType,
        params.item.id,
        params.rule.handleId,
        this.config.dedupMode
      ),
      handleId: params.rule.handleId,
      platform: params.rule.platform,
      handleLabel: params.rule.label,
      handleValue: params.rule.handle,
      caption,
      hashtags,
      aiGenerated,
      modelUsed,
      deliveryMode: params.rule.deliveryMode,
      status: delivery.status,
      shareIntentUrl: buildSocialIntentUrl(
        params.rule.platform,
        `${caption}${hashtags.length && !caption.includes(hashtags[0]) ? ` ${hashtags.join(' ')}` : ''}`,
        trackedUrl,
        params.item.title,
        params.item.imageUrl,
        params.rule.profileUrl
      ),
      ...(delivery.httpStatus ? { httpStatus: delivery.httpStatus } : {}),
      ...(delivery.errorMessage ? { errorMessage: stripControlChars(delivery.errorMessage, 240) } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
      triggerSource: params.triggerSource,
    };

    // Replace previous failed record for same (item, handle) on retry
    this.records = this.records.filter(
      (r) => !(r.status === 'failed' && r.itemId === record.itemId && r.handleId === record.handleId)
    );
    this.records.unshift(record);
    if (this.records.length > 1000) {
      this.records.length = 1000;
    }

    this.addLog(
      record.status === 'failed' ? 'error' : 'success',
      record.status === 'dispatched'
        ? `Auto-shared [${record.contentType}] "${record.itemTitle}" -> ${record.handleLabel} (${record.modelUsed}).`
        : record.status === 'ready_intent'
        ? `Prepared unique AI post for [${record.contentType}] "${record.itemTitle}" -> ${record.handleLabel} (locked from repeats).`
        : `Failed sharing [${record.contentType}] "${record.itemTitle}" -> ${record.handleLabel}: ${record.errorMessage || 'Error'}.`,
      params.triggerSource
    );
    this.onPersist();
    return { ok: true, record };
  }

  async runAutoShareCycle(params: {
    catalog: ShareableCatalogItem[];
    socialLinks: SocialHandleInput[];
    triggerSource: string;
    forceWhenDisabled?: boolean;
    onlyTypes?: AutoShareContentType[];
    maxItemsOverride?: number;
  }): Promise<{
    ran: boolean;
    sharedCount: number;
    dispatchedLiveCount: number;
    readyIntentCount: number;
    failedCount: number;
    skippedDuplicateCount: number;
    recordsCreated: SocialAutoShareRecord[];
    summary: string;
  }> {
    if (!this.config.enabled && !params.forceWhenDisabled) {
      return {
        ran: false,
        sharedCount: 0,
        dispatchedLiveCount: 0,
        readyIntentCount: 0,
        failedCount: 0,
        skippedDuplicateCount: 0,
        recordsCreated: [],
        summary: 'AI Social Auto-Share is currently paused in configuration.',
      };
    }

    const rules = this.syncHandles(params.socialLinks).filter((r) => {
      const link = params.socialLinks.find((l) => l.id === r.handleId);
      return Boolean(link?.enabled && r.autoShareEnabled);
    });

    if (rules.length === 0) {
      const summary = 'No enabled social handles are opted into auto-sharing.';
      this.config.lastRunAt = new Date().toISOString();
      this.config.lastRunSummary = summary;
      this.addLog('warn', summary, params.triggerSource);
      this.onPersist();
      return {
        ran: false,
        sharedCount: 0,
        dispatchedLiveCount: 0,
        readyIntentCount: 0,
        failedCount: 0,
        skippedDuplicateCount: 0,
        recordsCreated: [],
        summary,
      };
    }

    const allowedTypes = new Set<AutoShareContentType>();
    if (this.config.shareBlogPosts) allowedTypes.add('blog');
    if (this.config.shareProducts) allowedTypes.add('product');
    if (this.config.shareServices) allowedTypes.add('service');
    if (params.onlyTypes && params.onlyTypes.length > 0) {
      for (const t of Array.from(allowedTypes)) {
        if (!params.onlyTypes.includes(t)) allowedTypes.delete(t);
      }
    }

    // Deduplicate candidate list by fingerprint first so cloned catalog items don't run in same pass
    const seenFingerprints = new Set<string>();
    const unsharedCandidates: ShareableCatalogItem[] = [];
    let skippedDuplicateCount = 0;

    for (const item of params.catalog) {
      if (!item || !item.id || !item.title || !allowedTypes.has(item.contentType)) continue;
      const fp = computeContentFingerprint(item.contentType, item.title, item.slug || item.url);
      if (seenFingerprints.has(fp)) {
        skippedDuplicateCount += 1;
        continue;
      }
      seenFingerprints.add(fp);

      const hasUnsharedHandle = rules.some((r) => !this.isDuplicate(item, r.handleId).duplicate);
      if (hasUnsharedHandle) {
        unsharedCandidates.push(item);
      } else {
        skippedDuplicateCount += 1;
      }
    }

    if (unsharedCandidates.length === 0) {
      const summary = `All eligible content already shared (${skippedDuplicateCount} item(s) protected against duplicate posting).`;
      this.config.lastRunAt = new Date().toISOString();
      this.config.lastRunSummary = summary;
      this.config.totalCyclesRun += 1;
      this.addLog('info', summary, params.triggerSource);
      this.onPersist();
      return {
        ran: true,
        sharedCount: 0,
        dispatchedLiveCount: 0,
        readyIntentCount: 0,
        failedCount: 0,
        skippedDuplicateCount,
        recordsCreated: [],
        summary,
      };
    }

    const maxItems = Math.max(
      1,
      Math.min(10, Math.round(params.maxItemsOverride || this.config.maxItemsPerCycle || 3))
    );
    const selectedItems = await this.selectTopItemsWithAi(unsharedCandidates, maxItems);

    const recordsCreated: SocialAutoShareRecord[] = [];
    let dispatchedLiveCount = 0;
    let readyIntentCount = 0;
    let failedCount = 0;

    for (const item of selectedItems) {
      const targets =
        this.config.dedupMode === 'global_once'
          ? rules.slice(0, 1)
          : rules.filter((r) => !this.isDuplicate(item, r.handleId).duplicate);

      for (const rule of targets) {
        const res = await this.shareSingleItemToHandle({
          item,
          rule,
          triggerSource: params.triggerSource,
        });
        if (res.ok) {
          recordsCreated.push(res.record);
          if (res.record.status === 'dispatched') dispatchedLiveCount += 1;
          else if (res.record.status === 'ready_intent') readyIntentCount += 1;
          else failedCount += 1;
        } else if (res.duplicate) {
          skippedDuplicateCount += 1;
        }
      }
    }

    const summary = `Processed ${selectedItems.length} new item(s) across ${rules.length} handle(s): ${dispatchedLiveCount} live sent, ${readyIntentCount} AI-ready queued, ${failedCount} failed, ${skippedDuplicateCount} duplicate(s) skipped.`;
    this.config.lastRunAt = new Date().toISOString();
    this.config.lastRunSummary = summary;
    this.config.totalCyclesRun += 1;
    this.onPersist();

    return {
      ran: true,
      sharedCount: dispatchedLiveCount + readyIntentCount,
      dispatchedLiveCount,
      readyIntentCount,
      failedCount,
      skippedDuplicateCount,
      recordsCreated,
      summary,
    };
  }

  deleteFailedRecord(recordId: string, actor: string): boolean {
    const target = this.records.find((r) => r.id === recordId);
    if (!target) return false;
    this.records = this.records.filter((r) => r.id !== recordId);
    this.addLog(
      'warn',
      `Removed ${target.status} share ledger entry for "${target.itemTitle}" (${target.handleLabel}).`,
      actor
    );
    this.onPersist();
    return true;
  }

  markRecordDispatchedManual(recordId: string, actor: string): SocialAutoShareRecord | null {
    const target = this.records.find((r) => r.id === recordId);
    if (!target) return null;
    target.status = 'dispatched';
    target.updatedAt = new Date().toISOString();
    target.errorMessage = undefined;
    this.addLog(
      'success',
      `Marked "${target.itemTitle}" as published on ${target.handleLabel} (permanently locked against duplicate share).`,
      actor
    );
    this.onPersist();
    return target;
  }

  getSnapshotForAdmin(catalog: ShareableCatalogItem[], socialLinks: SocialHandleInput[]) {
    const syncedRules = this.syncHandles(socialLinks);
    const maskedRules: Record<string, SocialHandleAutomationRule> = {};
    for (const r of syncedRules) {
      maskedRules[r.handleId] = this.maskHandleRule(r);
    }

    const activeRules = syncedRules.filter((r) => {
      const link = socialLinks.find((l) => l.id === r.handleId);
      return Boolean(link?.enabled && r.autoShareEnabled);
    });

    const catalogWithStatus = catalog.map((item) => {
      const fp = computeContentFingerprint(item.contentType, item.title, item.slug || item.url);
      const sharedHandles = this.records
        .filter(
          (rec) =>
            rec.status !== 'failed' &&
            ((rec.contentType === item.contentType &&
              rec.itemId.toLowerCase() === item.id.toLowerCase()) ||
              rec.contentHash === fp)
        )
        .map((rec) => rec.handleId);
      const uniqueShared = Array.from(new Set(sharedHandles));
      const pendingHandles =
        this.config.dedupMode === 'global_once' && uniqueShared.length > 0
          ? []
          : activeRules.filter((r) => !uniqueShared.includes(r.handleId)).map((r) => r.handleId);
      return {
        ...item,
        contentHash: fp,
        sharedHandleIds: uniqueShared,
        pendingHandleIds: pendingHandles,
        fullyShared: activeRules.length > 0 && pendingHandles.length === 0,
      };
    });

    const lockedCount = this.records.filter((r) => r.status !== 'failed').length;
    const dispatchedCount = this.records.filter((r) => r.status === 'dispatched').length;
    const readyIntentCount = this.records.filter((r) => r.status === 'ready_intent').length;
    const failedCount = this.records.filter((r) => r.status === 'failed').length;

    return {
      config: {
        ...this.config,
        handleRules: maskedRules,
      },
      handles: syncedRules.map((r) => {
        const link = socialLinks.find((l) => l.id === r.handleId);
        return {
          ...this.maskHandleRule(r),
          siteEnabled: Boolean(link?.enabled),
        };
      }),
      stats: {
        totalCatalogItems: catalog.length,
        blogCount: catalog.filter((c) => c.contentType === 'blog').length,
        productCount: catalog.filter((c) => c.contentType === 'product').length,
        serviceCount: catalog.filter((c) => c.contentType === 'service').length,
        unsharedItemsCount: catalogWithStatus.filter((c) => c.pendingHandleIds.length > 0).length,
        fullySharedItemsCount: catalogWithStatus.filter((c) => c.fullyShared).length,
        lockedUniquePosts: lockedCount,
        dispatchedCount,
        readyIntentCount,
        failedCount,
        activeHandlesCount: activeRules.length,
        geminiConfigured: Boolean(this.getAi()),
      },
      catalog: catalogWithStatus,
      records: this.records.slice(0, 200),
      logs: this.actionLogs.slice(0, 80),
    };
  }
}
