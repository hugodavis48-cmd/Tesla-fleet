import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Share2,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  Lock,
  Send,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sliders,
  Link2,
  ListChecks,
  Activity,
  FileText,
  ShoppingBag,
  Wrench,
  Search,
  Maximize2,
  Eye,
  X,
  Plus,
  Loader2,
  ArrowUpRight,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';
import { ImageLightbox, LightboxImageItem } from './ImageLightbox';

type AutoShareContentType = 'blog' | 'product' | 'service';
type AutoShareTone = 'executive' | 'enthusiast' | 'technical' | 'promotional' | 'concise';
type AutoShareDedupMode = 'per_handle' | 'global_once';
type AutoShareDeliveryMode = 'ai_ready_intent' | 'webhook' | 'discord_webhook' | 'telegram_bot';
type ManagerSubTab = 'overview' | 'handles' | 'rules' | 'ledger' | 'logs';

interface ShareableCatalogItem {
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

interface CatalogItemWithStatus extends ShareableCatalogItem {
  contentHash: string;
  sharedHandleIds: string[];
  pendingHandleIds: string[];
  fullyShared: boolean;
}

interface MaskedHandleRule {
  handleId: string;
  platform: string;
  label: string;
  handle: string;
  profileUrl: string;
  autoShareEnabled: boolean;
  deliveryMode: AutoShareDeliveryMode;
  telegramChatId?: string;
  customPrefix?: string;
  customHashtags?: string;
  hasWebhookUrl?: boolean;
  webhookHostPreview?: string;
  hasAuthHeader?: boolean;
  hasTelegramBotToken?: boolean;
  siteEnabled?: boolean;
}

interface AutoShareConfig {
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
  handleRules: Record<string, MaskedHandleRule>;
  lastRunAt: string | null;
  lastRunSummary: string | null;
  totalCyclesRun: number;
  updatedAt: string;
}

interface AutoShareRecord {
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

interface AutoShareLog {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
  actor?: string;
}

interface AutoShareSnapshot {
  config: AutoShareConfig;
  handles: MaskedHandleRule[];
  stats: {
    totalCatalogItems: number;
    blogCount: number;
    productCount: number;
    serviceCount: number;
    unsharedItemsCount: number;
    fullySharedItemsCount: number;
    lockedUniquePosts: number;
    dispatchedCount: number;
    readyIntentCount: number;
    failedCount: number;
    activeHandlesCount: number;
    geminiConfigured: boolean;
  };
  catalog: CatalogItemWithStatus[];
  records: AutoShareRecord[];
  logs: AutoShareLog[];
}

export const CERTIFIED_TESLA_SERVICES: ShareableCatalogItem[] = [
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
    id: 'svc-brake-tire-performance',
    contentType: 'service',
    title: 'Brake Fluid & Performance Tire Rotation',
    summary:
      'DOT 4 LV moisture flush, regen caliper pin lubrication, cross-axle tread balancing, and lug torque verification.',
    category: 'Maintenance',
    priceUsd: 140,
    duration: '1 Hour',
    url: '/?tab=services&service=brake-tire',
    imageUrl: '/img-ev-hardware.jpg',
    tags: ['TeslaMaintenance', 'EVBrakes', 'PerformanceTires'],
  },
  {
    id: 'svc-fsd-calibration',
    contentType: 'service',
    title: 'Hardware 4 & FSD Camera Calibration',
    summary:
      'Dynamic optical alignment for all 8 perimeter vision cameras, ultrasonic check, and autopilot trajectory verification.',
    category: 'Autopilot & FSD',
    priceUsd: 220,
    duration: '2 Hours',
    url: '/?tab=services&service=fsd-calibration',
    imageUrl: '/promo-robotaxi.jpg',
    tags: ['TeslaFSD', 'HW4', 'Autopilot'],
  },
  {
    id: 'svc-air-suspension',
    contentType: 'service',
    title: 'Air Suspension & 4-Wheel Laser Alignment',
    summary:
      'Precision camber/toe laser alignment calibrated for EV dual-motor torque balance and air-spring ride height leveling.',
    category: 'Chassis',
    priceUsd: 260,
    duration: '2 Hours',
    url: '/?tab=services&service=suspension',
    imageUrl: '/promo-cyberbeast.jpg',
    tags: ['TeslaAlignment', 'AirSuspension', 'Cyberbeast'],
  },
  {
    id: 'svc-hepa-bioweapon-service',
    contentType: 'service',
    title: 'HEPA Bioweapon Defense & Cabin Overhaul',
    summary:
      'OEM activated-carbon HEPA filter replacement, evaporator antimicrobial steam flush, and heat-pump refrigerant audit.',
    category: 'Cabin & HVAC',
    priceUsd: 195,
    duration: '1 Hour',
    url: '/?tab=services&service=hepa-cabin',
    imageUrl: '/img-cybertruck-awd.jpg',
    tags: ['TeslaHVAC', 'HEPA', 'Cybertruck'],
  },
];

interface AdminSocialAutoShareManagerProps {
  onNavigateTab?: (tab: string) => void;
  onShowToast?: (message: string) => void;
}

const DELIVERY_MODE_OPTIONS: Array<{
  value: AutoShareDeliveryMode;
  label: string;
  desc: string;
}> = [
  {
    value: 'ai_ready_intent',
    label: 'AI-Ready Intent Link',
    desc: 'Generates unique AI caption + 1-click official share URL (no API secret required).',
  },
  {
    value: 'telegram_bot',
    label: 'Telegram Bot API',
    desc: 'Publishes live to your Telegram channel or group via official Bot API.',
  },
  {
    value: 'discord_webhook',
    label: 'Discord Webhook',
    desc: 'Posts rich formatted embed cards live to a Discord server channel.',
  },
  {
    value: 'webhook',
    label: 'HTTPS Automation Webhook',
    desc: 'Sends JSON payload to Zapier, Make, n8n, Buffer, or custom HTTPS endpoint.',
  },
];

const TONE_OPTIONS: Array<{ value: AutoShareTone; label: string }> = [
  { value: 'executive', label: 'Executive Luxury' },
  { value: 'enthusiast', label: 'EV Enthusiast' },
  { value: 'technical', label: 'Engineering / Technical' },
  { value: 'promotional', label: 'High-Conversion Promo' },
  { value: 'concise', label: 'Ultra-Concise Headline' },
];

export const AdminSocialAutoShareManager: React.FC<AdminSocialAutoShareManagerProps> = ({
  onNavigateTab,
  onShowToast,
}) => {
  const { blogPosts, productsList, socialLinks, addSocialLink, featureToggles } = useApp();

  const [subTab, setSubTab] = useState<ManagerSubTab>('overview');
  const [snapshot, setSnapshot] = useState<AutoShareSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'all' | AutoShareContentType>('all');
  const [queueFilter, setQueueFilter] = useState<'unshared' | 'shared' | 'all'>('unshared');
  const [queueSearch, setQueueSearch] = useState('');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<'all' | 'dispatched' | 'ready_intent' | 'failed'>('all');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'all' | AutoShareContentType>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Rules local draft
  const [rulesDraft, setRulesDraft] = useState<AutoShareConfig | null>(null);
  const [defaultTagsInput, setDefaultTagsInput] = useState('');

  // Per-handle draft edits (including write-only secret inputs)
  const [handleDrafts, setHandleDrafts] = useState<
    Record<
      string,
      {
        autoShareEnabled: boolean;
        deliveryMode: AutoShareDeliveryMode;
        webhookUrl: string;
        webhookAuthHeader: string;
        telegramBotToken: string;
        telegramChatId: string;
        customPrefix: string;
        customHashtags: string;
      }
    >
  >({});

  // Quick-add social handle inline drawer
  const [showAddHandle, setShowAddHandle] = useState(false);
  const [newHandlePlatform, setNewHandlePlatform] = useState('twitter');
  const [newHandleLabel, setNewHandleLabel] = useState('');
  const [newHandleValue, setNewHandleValue] = useState('');
  const [newHandleUrl, setNewHandleUrl] = useState('');

  // AI Preview & Share Modal
  const [modalItem, setModalItem] = useState<CatalogItemWithStatus | null>(null);
  const [modalHandleIds, setModalHandleIds] = useState<string[]>([]);
  const [modalPreviewHandleId, setModalPreviewHandleId] = useState<string>('');
  const [modalCaption, setModalCaption] = useState('');
  const [modalHashtags, setModalHashtags] = useState('');
  const [modalModelUsed, setModalModelUsed] = useState('');
  const [modalDraftLoading, setModalDraftLoading] = useState(false);
  const [modalSharing, setModalSharing] = useState(false);

  // Unlock duplicate confirmation modal (for non-failed ledger records)
  const [unlockTarget, setUnlockTarget] = useState<AutoShareRecord | null>(null);

  // Lightbox
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<LightboxImageItem[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openLightbox = (items: LightboxImageItem[], index = 0) => {
    if (!items.length) return;
    setLightboxImages(items);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  // Build unified catalog from live AppContext blog posts, products, and certified services
  const liveCatalog = useMemo<ShareableCatalogItem[]>(() => {
    const list: ShareableCatalogItem[] = [];
    for (const p of blogPosts || []) {
      if (!p || !p.id || !p.title) continue;
      if (p.status && p.status !== 'published') continue;
      const slug = p.slug || p.id;
      list.push({
        id: p.id,
        contentType: 'blog',
        title: p.title,
        summary: p.excerpt || p.metaDescription || '',
        category: p.category || 'EV News',
        slug,
        url: `/?tab=blog&post=${encodeURIComponent(slug)}`,
        imageUrl: p.coverImageUrl || '/img-cybertruck-awd.jpg',
        tags: Array.isArray(p.tags) ? p.tags : ['TeslaNews', 'EV'],
        publishedAt: p.publishedAt || p.updatedAt || '',
      });
    }
    for (const prod of productsList || []) {
      if (!prod || !prod.id || !prod.name) continue;
      if (prod.inStock === false) continue;
      list.push({
        id: prod.id,
        contentType: 'product',
        title: prod.name,
        summary: prod.description || '',
        category: prod.category || 'Tesla Accessory',
        priceUsd:
          typeof (prod as any).priceUsd === 'number'
            ? (prod as any).priceUsd
            : typeof (prod as any).price === 'number'
            ? (prod as any).price
            : undefined,
        url: `/?tab=shop&product=${encodeURIComponent(prod.id)}`,
        imageUrl: prod.image || '/img-ev-hardware.jpg',
        tags: ['TeslaAccessory', (prod.category || 'EVGear').replace(/\s+/g, '')],
      });
    }
    for (const svc of CERTIFIED_TESLA_SERVICES) {
      list.push(svc);
    }
    return list;
  }, [blogPosts, productsList]);

  const liveSocialLinks = useMemo(
    () =>
      (socialLinks || []).map((s) => ({
        id: s.id,
        platform: s.platform,
        label: s.label,
        url: s.url,
        handle: s.handle,
        enabled: Boolean(s.enabled),
      })),
    [socialLinks]
  );

  const authHeaders = useCallback((): Record<string, string> => {
    const token = getMemorySessionToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const hydrateDraftsFromSnapshot = useCallback((snap: AutoShareSnapshot) => {
    setRulesDraft(snap.config);
    setDefaultTagsInput((snap.config.defaultHashtags || []).join(', '));
    const nextHandles: typeof handleDrafts = {};
    for (const h of snap.handles || []) {
      nextHandles[h.handleId] = {
        autoShareEnabled: Boolean(h.autoShareEnabled),
        deliveryMode: h.deliveryMode || 'ai_ready_intent',
        webhookUrl: '',
        webhookAuthHeader: '',
        telegramBotToken: '',
        telegramChatId: h.telegramChatId || '',
        customPrefix: h.customPrefix || '',
        customHashtags: h.customHashtags || '',
      };
    }
    setHandleDrafts(nextHandles);
  }, []);

  const fetchState = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/social-auto-share/state', {
          method: 'POST',
          credentials: 'include',
          headers: authHeaders(),
          body: JSON.stringify({ catalog: liveCatalog, socialLinks: liveSocialLinks }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Failed to load auto-share status (HTTP ${res.status})`);
        }
        setSnapshot(data.snapshot);
        hydrateDraftsFromSnapshot(data.snapshot);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to reach social auto-share service.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [authHeaders, hydrateDraftsFromSnapshot, liveCatalog, liveSocialLinks]
  );

  useEffect(() => {
    void fetchState(false);
  }, [fetchState]);

  const notify = (msg: string) => {
    setStatusBanner(msg);
    onShowToast?.(msg);
  };

  const handleRunCycle = async (onlyTypes?: AutoShareContentType[]) => {
    setBusyAction(onlyTypes ? `run-${onlyTypes[0]}` : 'run-all');
    setErrorMsg(null);
    try {
      const res = await fetch('/api/social-auto-share/run', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
          forceWhenDisabled: true,
          ...(onlyTypes ? { onlyTypes } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Auto-share cycle failed.');
      if (data.snapshot) {
        setSnapshot(data.snapshot);
        hydrateDraftsFromSnapshot(data.snapshot);
      }
      notify(data.result?.summary || 'AI Social Auto-Share cycle completed.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to run auto-share cycle.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveRules = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!rulesDraft) return;
    setBusyAction('save-rules');
    setErrorMsg(null);
    try {
      const parsedTags = defaultTagsInput
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#+/, '').trim())
        .filter(Boolean);
      const res = await fetch('/api/social-auto-share/config', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
          config: {
            enabled: rulesDraft.enabled,
            aiManaged: rulesDraft.aiManaged,
            aiSmartSelect: rulesDraft.aiSmartSelect,
            autoShareOnNewBlog: rulesDraft.autoShareOnNewBlog,
            shareBlogPosts: rulesDraft.shareBlogPosts,
            shareProducts: rulesDraft.shareProducts,
            shareServices: rulesDraft.shareServices,
            dedupMode: rulesDraft.dedupMode,
            intervalMinutes: Number(rulesDraft.intervalMinutes) || 120,
            maxItemsPerCycle: Number(rulesDraft.maxItemsPerCycle) || 3,
            tone: rulesDraft.tone,
            maxHashtags: Number(rulesDraft.maxHashtags) || 4,
            includeUtmTracking: rulesDraft.includeUtmTracking,
            utmSourcePrefix: rulesDraft.utmSourcePrefix,
            defaultHashtags: parsedTags,
            brandVoicePrompt: rulesDraft.brandVoicePrompt,
            canonicalBaseUrl: rulesDraft.canonicalBaseUrl,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Failed to save rules.');
      setSnapshot(data.snapshot);
      hydrateDraftsFromSnapshot(data.snapshot);
      notify('AI Social Auto-Share rules & cron schedule saved.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save rules.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveHandleRule = async (
    handle: MaskedHandleRule,
    clearFlags?: {
      clearWebhookUrl?: boolean;
      clearAuthHeader?: boolean;
      clearTelegramBotToken?: boolean;
    }
  ) => {
    const draft = handleDrafts[handle.handleId];
    if (!draft) return;
    setBusyAction(`handle-${handle.handleId}`);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/social-auto-share/config', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
          config: {
            handleRulesPatch: {
              [handle.handleId]: {
                platform: handle.platform,
                label: handle.label,
                handle: handle.handle,
                profileUrl: handle.profileUrl,
                autoShareEnabled: draft.autoShareEnabled,
                deliveryMode: draft.deliveryMode,
                telegramChatId: draft.telegramChatId,
                customPrefix: draft.customPrefix,
                customHashtags: draft.customHashtags,
                ...(draft.webhookUrl.trim() ? { webhookUrl: draft.webhookUrl.trim() } : {}),
                ...(draft.webhookAuthHeader.trim()
                  ? { webhookAuthHeader: draft.webhookAuthHeader.trim() }
                  : {}),
                ...(draft.telegramBotToken.trim()
                  ? { telegramBotToken: draft.telegramBotToken.trim() }
                  : {}),
                ...clearFlags,
              },
            },
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Failed to save ${handle.label} settings.`);
      setSnapshot(data.snapshot);
      hydrateDraftsFromSnapshot(data.snapshot);
      notify(`Saved delivery rule for ${handle.label}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save handle configuration.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickAddSocialHandle = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newHandleLabel.trim() || newHandlePlatform.toUpperCase();
    const handle = newHandleValue.trim();
    const url = newHandleUrl.trim();
    if (!handle || !/^https?:\/\//i.test(url)) {
      setErrorMsg('Provide a valid handle name and full https:// profile URL.');
      return;
    }
    const nextItem = {
      id: `soc-${Date.now().toString(36)}`,
      platform: newHandlePlatform as any,
      label,
      handle,
      url,
      enabled: true,
      showInHeader: false,
      showInFooter: true,
    };
    addSocialLink(nextItem);
    setNewHandleLabel('');
    setNewHandleValue('');
    setNewHandleUrl('');
    setShowAddHandle(false);
    notify(`Added ${label} (${handle}) to official social handles.`);
  };

  const openShareModal = async (item: CatalogItemWithStatus) => {
    setModalItem(item);
    setModalCaption('');
    setModalHashtags((item.tags || []).map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' '));
    setModalModelUsed('');
    const unsharedTargets = item.pendingHandleIds || [];
    setModalHandleIds(unsharedTargets);
    const firstHandle = unsharedTargets[0] || snapshot?.handles[0]?.handleId || '';
    setModalPreviewHandleId(firstHandle);
    if (firstHandle) {
      await generateDraftForModal(item, firstHandle);
    }
  };

  const generateDraftForModal = async (item: ShareableCatalogItem, handleId: string) => {
    if (!handleId) return;
    setModalDraftLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/social-auto-share/ai-draft', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          itemId: item.id,
          item,
          handleId,
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not generate AI draft.');
      setModalCaption(data.draft?.caption || '');
      setModalHashtags(Array.isArray(data.draft?.hashtags) ? data.draft.hashtags.join(' ') : '');
      setModalModelUsed(data.draft?.modelUsed || 'template');
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI draft preview failed.');
    } finally {
      setModalDraftLoading(false);
    }
  };

  const handleDispatchModalItem = async () => {
    if (!modalItem || modalHandleIds.length === 0) return;
    setModalSharing(true);
    setErrorMsg(null);
    try {
      const parsedTags = modalHashtags
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch('/api/social-auto-share/share-one', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          itemId: modalItem.id,
          item: modalItem,
          handleIds: modalHandleIds,
          customCaption: modalCaption.trim() || undefined,
          customHashtags: parsedTags.length > 0 ? parsedTags : undefined,
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.snapshot) {
        setSnapshot(data.snapshot);
        hydrateDraftsFromSnapshot(data.snapshot);
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Duplicate share blocked.');
      }
      const createdCount = Array.isArray(data.created) ? data.created.length : 0;
      const skippedCount = Array.isArray(data.skippedDuplicates) ? data.skippedDuplicates.length : 0;
      notify(
        `Shared "${modalItem.title}" to ${createdCount} handle(s) & locked against duplicates${
          skippedCount > 0 ? ` (${skippedCount} already shared skipped)` : ''
        }.`
      );
      setModalItem(null);
      setSubTab('ledger');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Share dispatch failed.');
    } finally {
      setModalSharing(false);
    }
  };

  const handleMarkPublished = async (recordId: string) => {
    setBusyAction(`pub-${recordId}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/social-auto-share/records/${encodeURIComponent(recordId)}/mark-published`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ catalog: liveCatalog, socialLinks: liveSocialLinks }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not update status.');
      setSnapshot(data.snapshot);
      notify('Marked as live published and permanently locked against repeats.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to mark record published.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteRecord = async (record: AutoShareRecord, confirmUnlockDuplicate = false) => {
    setBusyAction(`del-${record.id}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/social-auto-share/records/${encodeURIComponent(record.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          confirmUnlockDuplicate,
          catalog: liveCatalog,
          socialLinks: liveSocialLinks,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Unable to remove record.');
      setSnapshot(data.snapshot);
      setUnlockTarget(null);
      notify(
        confirmUnlockDuplicate
          ? `Unlocked "${record.itemTitle}" for ${record.handleLabel} re-sharing.`
          : `Cleared failed entry for "${record.itemTitle}".`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete record.');
    } finally {
      setBusyAction(null);
    }
  };

  const copyPostText = async (rec: AutoShareRecord) => {
    const tags = rec.hashtags?.length && !rec.caption.includes(rec.hashtags[0]) ? `\n${rec.hashtags.join(' ')}` : '';
    const full = `${rec.caption}${tags}\n\n${rec.itemUrl}`.trim();
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(rec.id);
      setTimeout(() => setCopiedId((prev) => (prev === rec.id ? null : prev)), 2000);
    } catch {
      setErrorMsg('Clipboard unavailable in this browser context.');
    }
  };

  const filteredCatalog = useMemo(() => {
    const rows = snapshot?.catalog || [];
    const q = queueSearch.trim().toLowerCase();
    return rows.filter((item) => {
      if (typeFilter !== 'all' && item.contentType !== typeFilter) return false;
      if (queueFilter === 'unshared' && item.pendingHandleIds.length === 0) return false;
      if (queueFilter === 'shared' && item.sharedHandleIds.length === 0) return false;
      if (q && !item.title.toLowerCase().includes(q) && !(item.category || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [snapshot?.catalog, typeFilter, queueFilter, queueSearch]);

  const filteredRecords = useMemo(() => {
    const rows = snapshot?.records || [];
    const q = ledgerSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (ledgerStatusFilter !== 'all' && r.status !== ledgerStatusFilter) return false;
      if (ledgerTypeFilter !== 'all' && r.contentType !== ledgerTypeFilter) return false;
      if (
        q &&
        !r.itemTitle.toLowerCase().includes(q) &&
        !r.handleLabel.toLowerCase().includes(q) &&
        !r.caption.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot?.records, ledgerStatusFilter, ledgerTypeFilter, ledgerSearch]);

  const typeBadge = (t: AutoShareContentType) => {
    if (t === 'blog')
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-[10px] font-mono font-bold uppercase">
          <FileText className="w-2.5 h-2.5" /> Blog
        </span>
      );
    if (t === 'product')
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[10px] font-mono font-bold uppercase">
          <ShoppingBag className="w-2.5 h-2.5" /> Product
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold uppercase">
        <Wrench className="w-2.5 h-2.5" /> Service
      </span>
    );
  };

  const lightboxGlobalOn = featureToggles.enableImageLightbox !== false;
  const lightboxBlogOn = lightboxGlobalOn && featureToggles.enableBlogLightbox !== false;
  const lightboxProductOn = lightboxGlobalOn && featureToggles.enableProductLightbox !== false;
  const lightboxServiceOn = lightboxGlobalOn && featureToggles.enableServiceLightbox !== false;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-red-600/20 border border-red-500/40 text-red-400 text-[10px] font-mono font-bold uppercase">
                <Sparkles className="w-3 h-3" /> Gemini AI Managed
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold uppercase">
                <ShieldCheck className="w-3 h-3" /> SHA-256 Anti-Duplicate Lock
              </span>
              {snapshot?.config && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                    snapshot.config.enabled
                      ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                  }`}
                >
                  {snapshot.config.enabled
                    ? `Cron Active · Every ${snapshot.config.intervalMinutes}m`
                    : 'Auto-Scheduler Paused'}
                </span>
              )}
            </div>
            <h2 className="font-heading font-bold text-lg sm:text-2xl text-white flex items-center gap-2.5">
              <Share2 className="w-5 h-5 sm:w-6 sm:h-6 text-red-500 shrink-0" />
              AI Social Auto-Share & Feed Engine
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
              Automatically selects unshared blog posts, products, and certified Tesla services, writes
              platform-tailored posts with Gemini AI, and permanently locks each shared item via canonical ID
              and SHA-256 fingerprint so nothing is posted twice.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchState(false)}
              disabled={loading || Boolean(busyAction)}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 hover:border-zinc-500 text-zinc-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync Catalog
            </button>
            <button
              type="button"
              onClick={() => void handleRunCycle()}
              disabled={loading || Boolean(busyAction)}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition shadow-lg shadow-red-600/20 disabled:opacity-50"
            >
              {busyAction === 'run-all' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Run AI Auto-Share Cycle Now
            </button>
          </div>
        </div>

        {/* Feedback Alerts */}
        {errorMsg && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-400 hover:text-white cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {statusBanner && !errorMsg && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-emerald-400 hover:text-white cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-zinc-400">Unshared Ready</p>
          <p className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            {snapshot?.stats.unsharedItemsCount ?? '—'}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {snapshot?.stats.blogCount ?? 0} blogs · {snapshot?.stats.productCount ?? 0} products ·{' '}
            {snapshot?.stats.serviceCount ?? 0} services
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-emerald-400 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Locked (No Repeat)
          </p>
          <p className="font-heading font-bold text-2xl sm:text-3xl text-emerald-400 mt-1">
            {snapshot?.stats.lockedUniquePosts ?? '—'}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {snapshot?.stats.fullySharedItemsCount ?? 0} item(s) shared across all handles
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-cyan-400">Live / AI-Ready</p>
          <p className="font-heading font-bold text-2xl sm:text-3xl text-cyan-300 mt-1">
            {snapshot ? `${snapshot.stats.dispatchedCount} / ${snapshot.stats.readyIntentCount}` : '—'}
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            {snapshot?.stats.failedCount ?? 0} failed (retryable)
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <p className="text-[10px] font-mono uppercase text-zinc-400">Active Handles</p>
          <p className="font-heading font-bold text-2xl sm:text-3xl text-white mt-1">
            {snapshot?.stats.activeHandlesCount ?? '—'}
            <span className="text-sm font-normal text-zinc-500"> / {snapshot?.handles.length ?? 0}</span>
          </p>
          <p className="text-[11px] text-zinc-500 mt-1">
            Mode: {snapshot?.config.dedupMode === 'global_once' ? 'Global Once' : 'Once Per Handle'}
          </p>
        </div>
      </div>

      {/* Scrollable Sub-Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-zinc-800">
        {[
          { id: 'overview', label: 'Unshared Queue', icon: Sparkles, count: snapshot?.stats.unsharedItemsCount },
          { id: 'handles', label: 'Social Handles & Delivery', icon: Link2, count: snapshot?.handles.length },
          { id: 'rules', label: 'AI & Automation Rules', icon: Sliders },
          { id: 'ledger', label: 'Anti-Duplicate Ledger', icon: ListChecks, count: snapshot?.records.length },
          { id: 'logs', label: 'Activity Log', icon: Activity, count: snapshot?.logs.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as ManagerSubTab)}
              className={`px-3.5 py-2.5 rounded-t-xl text-xs font-semibold flex items-center gap-2 shrink-0 border-b-2 transition cursor-pointer ${
                active
                  ? 'bg-zinc-900 border-red-500 text-white'
                  : 'border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-300">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton */}
      {loading && !snapshot ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="w-7 h-7 animate-spin text-red-500" />
          <p className="text-xs font-mono">Loading AI Social Auto-Share ledger & catalog…</p>
        </div>
      ) : null}

      {/* SUB-TAB 1: OVERVIEW & UNSHARED QUEUE */}
      {snapshot && subTab === 'overview' && (
        <div className="space-y-4">
          {/* Last Run Summary + Quick Batch Type Triggers */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="text-xs text-zinc-400 space-y-0.5 min-w-0">
              <p className="font-mono text-[10px] uppercase text-zinc-500 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-cyan-400" />
                Last Cycle:{' '}
                {snapshot.config.lastRunAt
                  ? new Date(snapshot.config.lastRunAt).toLocaleString()
                  : 'Not run yet'}{' '}
                · Total Cycles: {snapshot.config.totalCyclesRun}
              </p>
              <p className="text-zinc-300 truncate">
                {snapshot.config.lastRunSummary || 'Ready to pick fresh unshared content and generate AI captions.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleRunCycle(['blog'])}
                disabled={Boolean(busyAction)}
                className="px-3 py-1.5 rounded-lg bg-red-600/15 border border-red-500/30 hover:bg-red-600/25 text-red-300 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {busyAction === 'run-blog' ? 'Sharing…' : 'Auto-Share Blogs'}
              </button>
              <button
                type="button"
                onClick={() => void handleRunCycle(['product'])}
                disabled={Boolean(busyAction)}
                className="px-3 py-1.5 rounded-lg bg-cyan-600/15 border border-cyan-500/30 hover:bg-cyan-600/25 text-cyan-300 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {busyAction === 'run-product' ? 'Sharing…' : 'Auto-Share Products'}
              </button>
              <button
                type="button"
                onClick={() => void handleRunCycle(['service'])}
                disabled={Boolean(busyAction)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/15 border border-emerald-500/30 hover:bg-emerald-600/25 text-emerald-300 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {busyAction === 'run-service' ? 'Sharing…' : 'Auto-Share Services'}
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'blog', 'product', 'service'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer transition ${
                    typeFilter === t
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'All Types' : `${t}s`}
                </button>
              ))}
              <span className="w-px h-5 bg-zinc-800 mx-1 hidden sm:inline-block" />
              {(
                [
                  { id: 'unshared', label: 'Unshared Ready' },
                  { id: 'shared', label: 'Already Shared' },
                  { id: 'all', label: 'All Items' },
                ] as const
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQueueFilter(q.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                    queueFilter === q.id
                      ? 'bg-zinc-800 border-zinc-600 text-white'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search title or category…"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          {/* Catalog Cards */}
          {filteredCatalog.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-white">
                {queueFilter === 'unshared'
                  ? 'All matching content is already shared and protected from duplicate posting.'
                  : 'No catalog items match your current filter.'}
              </p>
              <p className="text-xs text-zinc-400">
                Publish a new blog post, add a product, or switch to &quot;Already Shared&quot; to inspect locked posts.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCatalog.map((item) => {
                const imgSrc = sanitizeDisplayUrl(item.imageUrl, '/img-cybertruck-awd.jpg');
                return (
                  <div
                    key={`${item.contentType}-${item.id}`}
                    className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl overflow-hidden flex flex-col transition"
                  >
                    <div className="relative h-36 bg-zinc-950 overflow-hidden group">
                      <img
                        src={imgSrc}
                        alt={item.title}
                        onClick={() =>
                          openLightbox([
                            {
                              url: imgSrc,
                              title: item.title,
                              subtitle: `${item.category || item.contentType} · Fingerprint ${item.contentHash.slice(0, 12)}`,
                              badge: item.contentType.toUpperCase(),
                            },
                          ])
                        }
                        className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition duration-300"
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        {typeBadge(item.contentType)}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openLightbox([
                            {
                              url: imgSrc,
                              title: item.title,
                              subtitle: item.summary,
                              badge: item.contentType.toUpperCase(),
                            },
                          ])
                        }
                        aria-label={`Expand ${item.title} image`}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-black/75 border border-zinc-700 text-zinc-200 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                      {item.fullyShared && (
                        <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> SHARED · LOCKED
                        </div>
                      )}
                      {typeof item.priceUsd === 'number' && item.priceUsd > 0 && (
                        <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 border border-zinc-700 text-white text-[10px] font-mono font-bold">
                          ${item.priceUsd.toLocaleString()}
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono text-zinc-500 uppercase truncate">
                          {item.category || item.contentType} · SHA {item.contentHash.slice(0, 10)}
                        </p>
                        <h3 className="font-heading font-bold text-sm text-white line-clamp-2 mt-0.5">
                          {item.title}
                        </h3>
                        <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{item.summary}</p>
                      </div>

                      {/* Handle lock coverage chips */}
                      <div className="flex flex-wrap gap-1 mt-auto">
                        {snapshot.handles
                          .filter((h) => h.siteEnabled && h.autoShareEnabled)
                          .slice(0, 6)
                          .map((h) => {
                            const isLocked =
                              item.sharedHandleIds.includes(h.handleId) ||
                              (snapshot.config.dedupMode === 'global_once' &&
                                item.sharedHandleIds.length > 0);
                            return (
                              <span
                                key={h.handleId}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono border inline-flex items-center gap-1 ${
                                  isLocked
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                }`}
                              >
                                {isLocked && <Lock className="w-2 h-2" />}
                                {h.platform}
                              </span>
                            );
                          })}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                        <span className="text-[10px] font-mono text-zinc-500">
                          {item.pendingHandleIds.length > 0
                            ? `${item.pendingHandleIds.length} handle(s) pending`
                            : 'Locked on all active handles'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void openShareModal(item)}
                          disabled={item.pendingHandleIds.length === 0}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition ${
                            item.pendingHandleIds.length > 0
                              ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer'
                              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          {item.pendingHandleIds.length > 0 ? (
                            <>
                              <Sparkles className="w-3 h-3" /> AI Preview & Share
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" /> Already Shared
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: SOCIAL HANDLES & DELIVERY */}
      {snapshot && subTab === 'handles' && (
        <div className="space-y-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Connected Official Social Handles</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Synced with your site-wide social profiles. Configure write-only webhook/bot secrets per handle —
                saved tokens are never returned to the browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddHandle((v) => !v)}
                className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Social Handle
              </button>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('site_editor')}
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  Site Editor URLs <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {showAddHandle && (
            <form
              onSubmit={handleQuickAddSocialHandle}
              className="bg-zinc-900 border border-red-500/30 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Platform</label>
                <select
                  value={newHandlePlatform}
                  onChange={(e) => setNewHandlePlatform(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                >
                  <option value="twitter">X (Twitter)</option>
                  <option value="instagram">Instagram</option>
                  <option value="telegram">Telegram</option>
                  <option value="discord">Discord</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="facebook">Facebook</option>
                  <option value="youtube">YouTube</option>
                  <option value="tiktok">TikTok</option>
                  <option value="threads">Threads</option>
                  <option value="reddit">Reddit</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Display Label</label>
                <input
                  type="text"
                  required
                  value={newHandleLabel}
                  onChange={(e) => setNewHandleLabel(e.target.value)}
                  placeholder="e.g. X News Desk"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Handle</label>
                <input
                  type="text"
                  required
                  value={newHandleValue}
                  onChange={(e) => setNewHandleValue(e.target.value)}
                  placeholder="@ApexTeslaNews"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Profile URL</label>
                <input
                  type="url"
                  required
                  value={newHandleUrl}
                  onChange={(e) => setNewHandleUrl(e.target.value)}
                  placeholder="https://x.com/ApexTeslaNews"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Save Handle
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddHandle(false)}
                  className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {snapshot.handles.map((h) => {
              const draft = handleDrafts[h.handleId] || {
                autoShareEnabled: h.autoShareEnabled,
                deliveryMode: h.deliveryMode,
                webhookUrl: '',
                webhookAuthHeader: '',
                telegramBotToken: '',
                telegramChatId: h.telegramChatId || '',
                customPrefix: h.customPrefix || '',
                customHashtags: h.customHashtags || '',
              };
              const setField = (patch: Partial<typeof draft>) =>
                setHandleDrafts((prev) => ({
                  ...prev,
                  [h.handleId]: { ...draft, ...patch },
                }));
              const isSaving = busyAction === `handle-${h.handleId}`;

              return (
                <div
                  key={h.handleId}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading font-bold text-sm text-white">{h.label}</span>
                        <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono uppercase">
                          {h.platform}
                        </span>
                        {!h.siteEnabled && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-mono">
                            Disabled in Site URLs
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {h.handle} ·{' '}
                        <a
                          href={sanitizeDisplayUrl(h.profileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline"
                        >
                          {h.profileUrl}
                        </a>
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={draft.autoShareEnabled}
                        onChange={(e) => setField({ autoShareEnabled: e.target.checked })}
                        className="w-4 h-4 accent-red-600 rounded"
                      />
                      Auto-Share
                    </label>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                      Delivery Connector
                    </label>
                    <select
                      value={draft.deliveryMode}
                      onChange={(e) =>
                        setField({ deliveryMode: e.target.value as AutoShareDeliveryMode })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                    >
                      {DELIVERY_MODE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      {DELIVERY_MODE_OPTIONS.find((o) => o.value === draft.deliveryMode)?.desc}
                    </p>
                  </div>

                  {/* Connector-specific write-only credential fields */}
                  {draft.deliveryMode === 'telegram_bot' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                          Bot Token {h.hasTelegramBotToken ? '(Saved)' : ''}
                        </label>
                        <input
                          type="password"
                          value={draft.telegramBotToken}
                          onChange={(e) => setField({ telegramBotToken: e.target.value })}
                          placeholder={
                            h.hasTelegramBotToken ? '•••••••• (leave blank to keep)' : '123456:ABC-DEF…'
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                        />
                        {h.hasTelegramBotToken && (
                          <button
                            type="button"
                            onClick={() => void handleSaveHandleRule(h, { clearTelegramBotToken: true })}
                            className="text-[10px] text-red-400 hover:underline mt-1 cursor-pointer"
                          >
                            Remove saved token
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                          Channel / Chat ID
                        </label>
                        <input
                          type="text"
                          value={draft.telegramChatId}
                          onChange={(e) => setField({ telegramChatId: e.target.value })}
                          placeholder="@apexteslahub or -100123…"
                          className="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                        />
                      </div>
                    </div>
                  )}

                  {(draft.deliveryMode === 'discord_webhook' || draft.deliveryMode === 'webhook') && (
                    <div className="space-y-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                      <div>
                        <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                          HTTPS Webhook URL{' '}
                          {h.hasWebhookUrl && (
                            <span className="text-emerald-400">
                              (Saved: {h.webhookHostPreview || 'configured'})
                            </span>
                          )}
                        </label>
                        <input
                          type="password"
                          value={draft.webhookUrl}
                          onChange={(e) => setField({ webhookUrl: e.target.value })}
                          placeholder={
                            h.hasWebhookUrl
                              ? '•••••••• (leave blank to preserve saved URL)'
                              : draft.deliveryMode === 'discord_webhook'
                              ? 'https://discord.com/api/webhooks/…'
                              : 'https://hooks.zapier.com/hooks/catch/…'
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                        />
                        {h.hasWebhookUrl && (
                          <button
                            type="button"
                            onClick={() => void handleSaveHandleRule(h, { clearWebhookUrl: true })}
                            className="text-[10px] text-red-400 hover:underline mt-1 cursor-pointer"
                          >
                            Disconnect saved webhook
                          </button>
                        )}
                      </div>

                      {draft.deliveryMode === 'webhook' && (
                        <div>
                          <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                            Optional Bearer Token / Auth Header {h.hasAuthHeader ? '(Saved)' : ''}
                          </label>
                          <input
                            type="password"
                            value={draft.webhookAuthHeader}
                            onChange={(e) => setField({ webhookAuthHeader: e.target.value })}
                            placeholder={
                              h.hasAuthHeader ? '•••••••• (leave blank to keep)' : 'Optional secret token'
                            }
                            className="w-full px-2.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                          />
                          {h.hasAuthHeader && (
                            <button
                              type="button"
                              onClick={() => void handleSaveHandleRule(h, { clearAuthHeader: true })}
                              className="text-[10px] text-red-400 hover:underline mt-1 cursor-pointer"
                            >
                              Clear saved auth header
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                        Optional Post Prefix
                      </label>
                      <input
                        type="text"
                        value={draft.customPrefix}
                        onChange={(e) => setField({ customPrefix: e.target.value })}
                        placeholder="e.g. NEW:"
                        className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                        Extra Handle Hashtags
                      </label>
                      <input
                        type="text"
                        value={draft.customHashtags}
                        onChange={(e) => setField({ customHashtags: e.target.value })}
                        placeholder="#TeslaClub #EVNews"
                        className="w-full px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSaveHandleRule(h)}
                      disabled={isSaving}
                      className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
                    >
                      {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      Save {h.label}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AI & AUTOMATION RULES */}
      {snapshot && rulesDraft && subTab === 'rules' && (
        <form onSubmit={handleSaveRules} className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Master Automation Switches */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3.5">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-red-500" /> Automation & Content Scope
              </h3>
              {[
                {
                  key: 'enabled',
                  label: 'Enable Scheduled AI Social Auto-Share',
                  desc: 'Runs automatically on the cron interval configured below.',
                },
                {
                  key: 'aiManaged',
                  label: 'Gemini AI Caption & Hashtag Writing',
                  desc: 'Crafts platform-native posts respecting character limits.',
                },
                {
                  key: 'aiSmartSelect',
                  label: 'AI Smart Content Priority Ranking',
                  desc: 'Balances blog posts, products, and services when multiple items are ready.',
                },
                {
                  key: 'autoShareOnNewBlog',
                  label: 'Auto-Share Immediately on New Blog Publish',
                  desc: 'Triggers automatically after InsideEVs RSS sync or draft approval.',
                },
                {
                  key: 'shareBlogPosts',
                  label: 'Include Published Blog Posts',
                  desc: 'Articles & auto-ingested Tesla/EV news coverage.',
                },
                {
                  key: 'shareProducts',
                  label: 'Include In-Stock Shop Products',
                  desc: 'Accessories, chargers, hardware, and carbon kits.',
                },
                {
                  key: 'shareServices',
                  label: 'Include Certified Tesla Services',
                  desc: 'Diagnostics, wraps, PPF, FSD calibration, HVAC, suspension.',
                },
              ].map((sw) => (
                <label
                  key={sw.key}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer hover:border-zinc-700"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{sw.label}</p>
                    <p className="text-[11px] text-zinc-500">{sw.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean((rulesDraft as any)[sw.key])}
                    onChange={(e) =>
                      setRulesDraft((prev) => (prev ? { ...prev, [sw.key]: e.target.checked } : prev))
                    }
                    className="w-4 h-4 accent-red-600 mt-0.5 shrink-0"
                  />
                </label>
              ))}
            </div>

            {/* Deduplication & Voice */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Anti-Duplicate Policy & Brand Voice
              </h3>

              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1.5">
                  No-Repeat Lock Mode
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRulesDraft({ ...rulesDraft, dedupMode: 'per_handle' })}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                      rulesDraft.dedupMode === 'per_handle'
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-bold">Once Per Handle</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Each post shares once to X, once to Telegram, etc. — never twice to the same handle.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRulesDraft({ ...rulesDraft, dedupMode: 'global_once' })}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                      rulesDraft.dedupMode === 'global_once'
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-bold">Strict Global Once</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Shares each piece of content a single time across the entire network.
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                    Interval (min)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={1440}
                    value={rulesDraft.intervalMinutes}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, intervalMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                    Max Items / Cycle
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rulesDraft.maxItemsPerCycle}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, maxItemsPerCycle: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                    Max Hashtags
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    value={rulesDraft.maxHashtags}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, maxHashtags: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                    Brand Voice Tone
                  </label>
                  <select
                    value={rulesDraft.tone}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, tone: e.target.value as AutoShareTone })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  >
                    {TONE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                    Canonical Site Base URL
                  </label>
                  <input
                    type="url"
                    value={rulesDraft.canonicalBaseUrl}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, canonicalBaseUrl: e.target.value })
                    }
                    placeholder="https://apex-tesla.io"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                  Default Brand Hashtags (comma-separated)
                </label>
                <input
                  type="text"
                  value={defaultTagsInput}
                  onChange={(e) => setDefaultTagsInput(e.target.value)}
                  placeholder="ApexTeslaHub, Tesla, EV, CleanTech"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                  Custom AI Brand Voice Guidelines
                </label>
                <textarea
                  rows={3}
                  value={rulesDraft.brandVoicePrompt}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, brandVoicePrompt: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rulesDraft.includeUtmTracking}
                    onChange={(e) =>
                      setRulesDraft({ ...rulesDraft, includeUtmTracking: e.target.checked })
                    }
                    className="w-4 h-4 accent-red-600"
                  />
                  Append UTM tracking params to shared links
                </label>
                <input
                  type="text"
                  value={rulesDraft.utmSourcePrefix}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, utmSourcePrefix: e.target.value })
                  }
                  placeholder="apex"
                  aria-label="UTM prefix"
                  className="sm:w-28 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Read-Only Image Lightbox Status Strip (Single Source of Truth lives in Feature Toggles) */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Site-Wide Image Lightbox Status</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Blog Posts: <span className={lightboxBlogOn ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>{lightboxBlogOn ? 'ON' : 'OFF'}</span> ·
                  Products: <span className={lightboxProductOn ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>{lightboxProductOn ? 'ON' : 'OFF'}</span> ·
                  Services & Studios: <span className={lightboxServiceOn ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>{lightboxServiceOn ? 'ON' : 'OFF'}</span>
                </p>
              </div>
            </div>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('feature_switches')}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:border-cyan-500/50 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                Manage in Feature Toggles <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyAction === 'save-rules'}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition disabled:opacity-50"
            >
              {busyAction === 'save-rules' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Save Automation Rules
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 4: ANTI-DUPLICATE SHARE LEDGER */}
      {snapshot && subTab === 'ledger' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'dispatched', 'ready_intent', 'failed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setLedgerStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    ledgerStatusFilter === st
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {st === 'all'
                    ? 'All Statuses'
                    : st === 'ready_intent'
                    ? 'AI-Ready Intent'
                    : st === 'dispatched'
                    ? 'Dispatched'
                    : 'Failed'}
                </button>
              ))}
              <select
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200"
              >
                <option value="all">All Types</option>
                <option value="blog">Blogs</option>
                <option value="product">Products</option>
                <option value="service">Services</option>
              </select>
            </div>
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Search title, handle, caption…"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-500"
              />
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 text-center text-zinc-400 text-xs">
              No share records match this filter yet. Run an AI Auto-Share cycle or share a single item from the Unshared Queue.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((rec) => {
                const imgSrc = sanitizeDisplayUrl(rec.itemImageUrl, '/img-cybertruck-awd.jpg');
                const intentHref = sanitizeDisplayUrl(rec.shareIntentUrl, '#');
                return (
                  <div
                    key={rec.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col md:flex-row gap-4"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openLightbox([
                          {
                            url: imgSrc,
                            title: rec.itemTitle,
                            subtitle: `${rec.handleLabel} (${rec.handleValue}) · ${rec.status.toUpperCase()}`,
                            badge: rec.contentType.toUpperCase(),
                          },
                        ])
                      }
                      className="relative w-full md:w-32 h-32 md:h-24 rounded-xl overflow-hidden border border-zinc-800 shrink-0 group cursor-zoom-in"
                    >
                      <img src={imgSrc} alt={rec.itemTitle} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded bg-black/75 text-white flex items-center justify-center opacity-80 group-hover:opacity-100">
                        <Eye className="w-3 h-3" />
                      </span>
                    </button>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {typeBadge(rec.contentType)}
                        <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-[10px] font-mono font-bold">
                          {rec.handleLabel} ({rec.handleValue})
                        </span>
                        {rec.status === 'dispatched' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> Dispatched · Locked
                          </span>
                        )}
                        {rec.status === 'ready_intent' && (
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> AI-Ready Intent · Locked
                          </span>
                        )}
                        {rec.status === 'failed' && (
                          <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-400 text-[10px] font-mono font-bold uppercase">
                            Failed (Retryable)
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-zinc-500 ml-auto">
                          SHA {rec.contentHash.slice(0, 10)} · {new Date(rec.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <h4 className="font-heading font-bold text-sm text-white truncate">
                        {rec.itemTitle}
                      </h4>
                      <p className="text-xs text-zinc-300 whitespace-pre-line bg-zinc-950 border border-zinc-800/80 rounded-xl p-3">
                        {rec.caption}
                        {rec.hashtags?.length > 0 && !rec.caption.includes(rec.hashtags[0]) && (
                          <span className="block text-cyan-400 mt-1">{rec.hashtags.join(' ')}</span>
                        )}
                      </p>
                      {rec.errorMessage && (
                        <p className="text-[11px] text-amber-400 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {rec.errorMessage}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void copyPostText(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === rec.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy Post
                            </>
                          )}
                        </button>

                        <a
                          href={intentHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 hover:bg-cyan-600/30 text-cyan-300 text-[11px] font-semibold inline-flex items-center gap-1.5"
                        >
                          <ExternalLink className="w-3 h-3" /> Open Share Intent
                        </a>

                        {rec.status === 'ready_intent' && (
                          <button
                            type="button"
                            onClick={() => void handleMarkPublished(rec.id)}
                            disabled={busyAction === `pub-${rec.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 hover:bg-emerald-600/30 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Mark Published
                          </button>
                        )}

                        {rec.status === 'failed' ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRecord(rec, false)}
                            disabled={busyAction === `del-${rec.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600/15 border border-red-500/30 hover:bg-red-600/25 text-red-300 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3 h-3" /> Clear Failed
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setUnlockTarget(rec)}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 text-zinc-500 hover:text-amber-300 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer ml-auto"
                          >
                            <Lock className="w-3 h-3" /> Unlock Override
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: ACTIVITY LOG */}
      {snapshot && subTab === 'logs' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase font-bold text-zinc-300">
              Server Social Auto-Share Audit Log
            </h3>
            <span className="text-[11px] font-mono text-zinc-500">{snapshot.logs.length} event(s)</span>
          </div>
          {snapshot.logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">No auto-share activity recorded yet.</div>
          ) : (
            <div className="divide-y divide-zinc-800/80 max-h-[520px] overflow-y-auto">
              {snapshot.logs.map((log) => (
                <div key={log.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase w-fit shrink-0 ${
                      log.level === 'success'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : log.level === 'error'
                        ? 'bg-red-500/15 text-red-400'
                        : log.level === 'warn'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className="text-zinc-200 flex-1">{log.message}</span>
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {log.actor ? `${log.actor} · ` : ''}
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AI PREVIEW & SHARE MODAL */}
      {modalItem && snapshot && (
        <div
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => !modalSharing && setModalItem(null)}
        >
          <div
            className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-zinc-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {typeBadge(modalItem.contentType)}
                  <span className="text-[10px] font-mono text-zinc-400">
                    SHA {modalItem.contentHash.slice(0, 12)}
                  </span>
                </div>
                <h3 className="font-heading font-bold text-sm sm:text-base text-white truncate mt-1">
                  AI Preview & Share: {modalItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                disabled={modalSharing}
                className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              {/* Target Handle Selection */}
              <div>
                <p className="text-[10px] font-mono uppercase text-zinc-400 mb-2">
                  Select Target Social Handles (Already-shared handles are locked)
                </p>
                <div className="flex flex-wrap gap-2">
                  {snapshot.handles.map((h) => {
                    const alreadyLocked =
                      modalItem.sharedHandleIds.includes(h.handleId) ||
                      (snapshot.config.dedupMode === 'global_once' &&
                        modalItem.sharedHandleIds.length > 0);
                    const selected = modalHandleIds.includes(h.handleId);
                    return (
                      <button
                        key={h.handleId}
                        type="button"
                        disabled={alreadyLocked}
                        onClick={() => {
                          if (snapshot.config.dedupMode === 'global_once') {
                            setModalHandleIds([h.handleId]);
                            setModalPreviewHandleId(h.handleId);
                          } else {
                            setModalHandleIds((prev) =>
                              prev.includes(h.handleId)
                                ? prev.filter((id) => id !== h.handleId)
                                : [...prev, h.handleId]
                            );
                            setModalPreviewHandleId(h.handleId);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                          alreadyLocked
                            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400/70 cursor-not-allowed'
                            : selected
                            ? 'bg-red-600/20 border-red-500 text-white cursor-pointer'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white cursor-pointer'
                        }`}
                      >
                        {alreadyLocked ? (
                          <Lock className="w-3 h-3" />
                        ) : selected ? (
                          <Check className="w-3 h-3 text-red-400" />
                        ) : null}
                        {h.label}
                        {alreadyLocked && <span className="text-[9px] font-mono uppercase">LOCKED</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Regenerate Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase text-zinc-400">Draft for:</span>
                  <select
                    value={modalPreviewHandleId}
                    onChange={(e) => {
                      setModalPreviewHandleId(e.target.value);
                      void generateDraftForModal(modalItem, e.target.value);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    {snapshot.handles.map((h) => (
                      <option key={h.handleId} value={h.handleId}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => void generateDraftForModal(modalItem, modalPreviewHandleId)}
                  disabled={modalDraftLoading || !modalPreviewHandleId}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-red-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {modalDraftLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-red-400" />
                  )}
                  Regenerate with Gemini AI
                </button>
              </div>

              {/* Editable Caption */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono uppercase text-zinc-400">
                    Post Caption {modalModelUsed ? `· ${modalModelUsed}` : ''}
                  </label>
                  <span className="text-[10px] font-mono text-zinc-500">{modalCaption.length} chars</span>
                </div>
                <textarea
                  rows={5}
                  value={modalCaption}
                  onChange={(e) => setModalCaption(e.target.value)}
                  placeholder="Generating AI draft…"
                  className="w-full px-3.5 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs sm:text-sm text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={modalHashtags}
                  onChange={(e) => setModalHashtags(e.target.value)}
                  placeholder="#ApexTeslaHub #Tesla #EV"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-cyan-300 font-mono"
                />
              </div>
            </div>

            <div className="px-4 sm:px-6 py-4 border-t border-zinc-800 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                Permanently locked after sharing to prevent duplicates.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalItem(null)}
                  disabled={modalSharing}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDispatchModalItem()}
                  disabled={modalSharing || modalHandleIds.length === 0}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {modalSharing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  Share to {modalHandleIds.length} Handle{modalHandleIds.length === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EXPLICIT DUPLICATE UNLOCK CONFIRMATION MODAL */}
      {unlockTarget && (
        <div
          className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setUnlockTarget(null)}
        >
          <div
            className="bg-zinc-950 border border-amber-500/40 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-heading font-bold text-sm text-white">
                  Unlock Anti-Duplicate Lock?
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  &quot;{unlockTarget.itemTitle}&quot; is locked against repeat posting on{' '}
                  <span className="text-white font-semibold">{unlockTarget.handleLabel}</span>. Only unlock
                  if you intentionally removed the original post and want to share it again.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnlockTarget(null)}
                className="px-3.5 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Keep Locked
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteRecord(unlockTarget, true)}
                disabled={busyAction === `del-${unlockTarget.id}`}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Unlock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Preview */}
      <ImageLightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={lightboxImages}
        initialIndex={lightboxIndex}
        allowZoom={featureToggles.enableLightboxZoom !== false}
        showThumbnails={featureToggles.enableLightboxThumbnails !== false}
      />
    </div>
  );
};
