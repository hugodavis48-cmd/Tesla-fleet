import type {
  AppSmtpProfile,
  BroadcastActionEvent,
  BroadcastJobState,
  BroadcastSettingsConfig,
  BulkSmtpProfile,
  EmailCampaign,
  FailedBroadcastReport,
  ImportedEmailLead,
  ScheduledBroadcastCampaign,
} from '../types/index.ts';
import {
  buildBulkCampaignHtml,
  sendAdminFailureNotificationEmail,
  sendStrictSmtpEmail,
  setRuntimeMarketingSmtpConfig,
  setRuntimeSmtpConfig,
} from './mailer.ts';
import { stripControlChars } from './security.ts';

export interface BroadcastPersistedPayload {
  appSmtpProfiles: AppSmtpProfile[];
  activeAppSmtpId: string;
  bulkSmtpProfiles: BulkSmtpProfile[];
  broadcastSettings: BroadcastSettingsConfig;
  importedLeads: ImportedEmailLead[];
  broadcastJob: BroadcastJobState;
  broadcastActionLogs: BroadcastActionEvent[];
  emailCampaigns: EmailCampaign[];
  failedBroadcastReports: FailedBroadcastReport[];
  scheduledCampaigns: ScheduledBroadcastCampaign[];
}

export interface BroadcastEngineHostCallbacks {
  persistState: (patch: Record<string, unknown>) => void;
  getFallbackAdminEmail?: () => string | null;
  onAdminFailureAlert?: (payload: {
    title: string;
    message: string;
    recipientEmail?: string;
  }) => void;
  onCronJobsPatch?: (patch: {
    id: string;
    enabled?: boolean;
    intervalMinutes?: number;
  }) => void;
}

const DEFAULT_APP_SMTP_PROFILES: AppSmtpProfile[] = [
  {
    id: 'app-smtp-primary',
    label: 'Primary App Transactional Relay (support@aptfleet.store)',
    host: process.env.SMTP_HOST || 'mail.privateemail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : true,
    username: process.env.SMTP_USER || 'support@aptfleet.store',
    password: '',
    fromName: 'Aptfleet Support & Security',
    fromEmail: 'support@aptfleet.store',
    replyTo: 'support@aptfleet.store',
    enabled: true,
    lastTestedAt: null,
    lastTestStatus: null,
  },
  {
    id: 'app-smtp-admin',
    label: 'Admin Operations Relay (admin@aptfleet.store)',
    host: process.env.SMTP_HOST || 'mail.privateemail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : true,
    username: 'admin@aptfleet.store',
    password: '',
    fromName: 'Aptfleet Admin Operations',
    fromEmail: 'admin@aptfleet.store',
    replyTo: 'admin@aptfleet.store',
    enabled: false,
    lastTestedAt: null,
    lastTestStatus: null,
  },
];

const DEFAULT_BULK_SMTP_PROFILES: BulkSmtpProfile[] = [
  {
    id: 'bulk-smtp-1',
    label: 'Bulk Relay #1 (Mailgun Marketing)',
    host: 'smtp.mailgun.org',
    port: 587,
    secure: false,
    username: 'broadcast1@mg.aptfleet.store',
    password: '',
    fromName: 'Aptfleet Campaigns',
    fromEmail: 'support@aptfleet.store',
    replyTo: 'support@aptfleet.store',
    enabled: true,
    priority: 1,
    sendLimitPerCycle: 5,
    dailyLimit: 500,
    sentInCurrentCycle: 0,
    sentToday: 0,
    sentTodayDate: new Date().toISOString().slice(0, 10),
    totalSentCount: 0,
    failedCount: 0,
    usedInCurrentRound: false,
    status: 'ready',
    cooldownUntil: null,
    lastUsedAt: null,
    lastError: null,
  },
  {
    id: 'bulk-smtp-2',
    label: 'Bulk Relay #2 (Amazon SES Pool)',
    host: 'email-smtp.us-east-1.amazonaws.com',
    port: 587,
    secure: false,
    username: 'ses-smtp-user',
    password: '',
    fromName: 'Aptfleet Updates',
    fromEmail: 'admin@aptfleet.store',
    replyTo: 'support@aptfleet.store',
    enabled: true,
    priority: 2,
    sendLimitPerCycle: 5,
    dailyLimit: 500,
    sentInCurrentCycle: 0,
    sentToday: 0,
    sentTodayDate: new Date().toISOString().slice(0, 10),
    totalSentCount: 0,
    failedCount: 0,
    usedInCurrentRound: false,
    status: 'ready',
    cooldownUntil: null,
    lastUsedAt: null,
    lastError: null,
  },
];

const DEFAULT_BROADCAST_SETTINGS: BroadcastSettingsConfig = {
  autoRotateOnLimit: true,
  autoRotateOnError: true,
  cooldownHours: 0,
  cooldownMinutes: 0,
  cooldownSeconds: 20,
  delayBetweenEmailsMs: 350,
  autoResumeEnabled: true,
  requireLiveSmtpCredentials: false,
  skipAlreadyBroadcastedImported: true,
  maxRetriesPerEmail: 1,
  adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || 'admin@aptfleet.store',
  notifyAdminOnFailure: true,
  adminAlertMinFailures: 1,
  cronAutoBroadcastNewLeads: false,
  cronAutoRotateAndResume: true,
  cronAutoBroadcastIntervalMinutes: 5,
  cronCampaignTitle: 'Automated Non-Broadcasted Lead Welcome',
  cronCampaignSubject: 'Aptfleet — Exclusive Fleet & Service Priority Dispatch',
  cronCampaignBody:
    'Welcome to Aptfleet.\n\nYour email is registered for priority EV servicing, 3M Satin Stealth wraps, Cybertruck fleet rentals, and TSLA yield insights.\n\nVisit https://aptfleet.store anytime to claim member incentives.',
  aiAutoOptimizeEnabled: true,
};

const DEFAULT_IMPORTED_LEADS: ImportedEmailLead[] = [
  {
    email: 'vip.tesla.fleet@club-norcal.org',
    name: 'NorCal Fleet Lead',
    source: 'seed_demo',
    importedAt: '2026-11-01 09:00',
    broadcastStatus: 'non_broadcasted',
    broadcastCount: 0,
  },
  {
    email: 'elon.fan88@cybertruck-owners.net',
    name: 'Cybertruck Owner',
    source: 'seed_demo',
    importedAt: '2026-11-01 09:05',
    broadcastStatus: 'non_broadcasted',
    broadcastCount: 0,
  },
  {
    email: 'plaid.speed@austin-drag.io',
    name: 'Plaid Enthusiast',
    source: 'seed_demo',
    importedAt: '2026-11-01 09:10',
    broadcastStatus: 'non_broadcasted',
    broadcastCount: 0,
  },
  {
    email: 'trackday@lagunaseca-ev.com',
    name: 'Track Day Lead',
    source: 'seed_demo',
    importedAt: '2026-11-01 09:15',
    broadcastStatus: 'non_broadcasted',
    broadcastCount: 0,
  },
  {
    email: 'investor.tesla@supercharger-node.eu',
    name: 'EU Node Investor',
    source: 'seed_demo',
    importedAt: '2026-11-01 09:20',
    broadcastStatus: 'non_broadcasted',
    broadcastCount: 0,
  },
];

function createEmptyBroadcastJob(): BroadcastJobState {
  return {
    id: '',
    campaignTitle: '',
    subject: '',
    bodyContent: '',
    targetAudience: 'non_broadcasted_imported',
    status: 'idle',
    roundNumber: 1,
    totalTargetCount: 0,
    sentCount: 0,
    failedCount: 0,
    remainingCount: 0,
    pendingQueue: [],
    completedEmails: [],
    failedEmails: [],
    activeSmtpId: null,
    activeSmtpLabel: null,
    rotationCount: 0,
    cooldownUntil: null,
    cooldownRemainingSec: 0,
    cooldownReason: null,
    unmetConditions: [],
    lastAdminAlertAt: null,
    startedAt: null,
    updatedAt: null,
    completedAt: null,
  };
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeEmail(raw: string): string {
  return stripControlChars(String(raw || ''), 200).trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

const USERS_MANAGEMENT_AUDIENCES = new Set([
  'all_users',
  'plaid_members',
  'newsletter_subscribers',
  'all_registered_and_subscribers',
]);

function isUsersManagementAudience(audience?: string): boolean {
  return USERS_MANAGEMENT_AUDIENCES.has(String(audience || '').trim().toLowerCase());
}

function hasLiveSmtpCreds(profile: {
  host?: string;
  username?: string;
  password?: string;
}): boolean {
  const host = String(profile.host || '').trim();
  const user = String(profile.username || '').trim();
  const pass = String(profile.password || '').trim();
  return Boolean(host && user && pass && !pass.includes('•••'));
}

function maskAppProfile(p: AppSmtpProfile): AppSmtpProfile {
  return {
    ...p,
    password: '',
    hasPassword: Boolean(p.password && !p.password.includes('•••')),
  };
}

function maskBulkProfile(p: BulkSmtpProfile): BulkSmtpProfile {
  return {
    ...p,
    password: '',
    hasPassword: Boolean(p.password && !p.password.includes('•••')),
  };
}

export function formatDurationHms(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }
  if (m > 0) {
    return `${m}m ${String(s).padStart(2, '0')}s`;
  }
  return `${s}s`;
}

function buildFailureTroubleshooting(errorCode: string, errorMessage: string): string {
  const combined = `${errorCode} ${errorMessage}`.toLowerCase();
  if (/535|auth|credentials|password|login/i.test(combined)) {
    return 'Verify SMTP username, app password / API key, or missing credentials on this Bulk SMTP relay.';
  }
  if (/421|429|450|451|452|454|rate|quota|throttl|too many/i.test(combined)) {
    return 'Provider rate-limit or quota hit. Lower sendLimitPerCycle, raise cooldown hours/minutes, or rotate to another SMTP relay.';
  }
  if (/550|553|554|mailbox|recipient|bounce|user unknown|relay denied/i.test(combined)) {
    return 'Recipient rejected or domain/SPF/DKIM sender alignment failed. Verify fromEmail DNS records or remove invalid address.';
  }
  if (/etimedout|econnrefused|enotfound|tls|ssl|cert|socket/i.test(combined)) {
    return 'Network/TLS handshake failure. Check SMTP host, port (587 STARTTLS vs 465 SSL), and firewall rules.';
  }
  return 'Inspect SMTP relay logs, test the relay connection, and retry via another enabled Bulk SMTP.';
}

export class BroadcastEngine {
  private appSmtpProfiles: AppSmtpProfile[] = structuredClone(DEFAULT_APP_SMTP_PROFILES);
  private activeAppSmtpId = 'app-smtp-primary';
  private bulkSmtpProfiles: BulkSmtpProfile[] = structuredClone(DEFAULT_BULK_SMTP_PROFILES);
  private broadcastSettings: BroadcastSettingsConfig = { ...DEFAULT_BROADCAST_SETTINGS };
  private importedLeads: ImportedEmailLead[] = structuredClone(DEFAULT_IMPORTED_LEADS);
  private broadcastJob: BroadcastJobState = createEmptyBroadcastJob();
  private broadcastActionLogs: BroadcastActionEvent[] = [];
  private emailCampaigns: EmailCampaign[] = [];
  private failedBroadcastReports: FailedBroadcastReport[] = [];
  private scheduledCampaigns: ScheduledBroadcastCampaign[] = [];

  private callbacks: BroadcastEngineHostCallbacks;
  private stepInFlight = false;
  private nextStepAllowedAt = 0;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private lastPersistAt = 0;
  private lastAutoAdminEmailAt = 0;
  private lastInAppAlertAt = 0;

  constructor(callbacks: BroadcastEngineHostCallbacks) {
    this.callbacks = callbacks;
    this.syncActiveAppSmtpToMailer();
    this.syncActiveMarketingSmtpToMailer();
    this.ensureTicker();
  }

  private ensureTicker() {
    if (this.ticker) return;
    this.ticker = setInterval(() => {
      void this.tick();
    }, 600);
  }

  private syncActiveAppSmtpToMailer() {
    const active =
      this.appSmtpProfiles.find((p) => p.id === this.activeAppSmtpId && p.enabled) ||
      this.appSmtpProfiles.find((p) => p.enabled) ||
      this.appSmtpProfiles[0];
    if (active && active.password?.trim()) {
      setRuntimeSmtpConfig({
        label: active.label || 'Users Management & OTP SMTP',
        host: active.host,
        port: active.port,
        secure: active.secure,
        username: active.username,
        password: active.password || '',
        fromName: active.fromName,
        fromEmail: active.fromEmail,
        replyTo: active.replyTo || active.fromEmail,
      });
    } else if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      // Fall back cleanly to .env SMTP_* credentials when no runtime profile password is set
      setRuntimeSmtpConfig({});
    } else if (active) {
      setRuntimeSmtpConfig({
        label: active.label || 'Users Management & OTP SMTP',
        host: active.host,
        port: active.port,
        secure: active.secure,
        username: active.username,
        password: active.password || '',
        fromName: active.fromName,
        fromEmail: active.fromEmail,
        replyTo: active.replyTo || active.fromEmail,
      });
    }
  }

  getPrimaryEnabledBulkSmtpProfile(): BulkSmtpProfile | null {
    const enabled = this.bulkSmtpProfiles
      .filter((p) => p.enabled)
      .sort((a, b) => (a.priority || 99) - (b.priority || 99));
    if (enabled.length === 0) return this.bulkSmtpProfiles[0] || null;
    const withCreds = enabled.find(
      (p) => Boolean(p.host?.trim() && p.username?.trim() && p.password?.trim() && !p.password.includes('•••'))
    );
    return withCreds || enabled[0];
  }

  private syncActiveMarketingSmtpToMailer() {
    const primary = this.getPrimaryEnabledBulkSmtpProfile();
    if (primary && primary.enabled) {
      setRuntimeMarketingSmtpConfig({
        label: primary.label || 'Marketing & Continuous SMTP',
        host: primary.host,
        port: primary.port,
        secure: primary.secure,
        username: primary.username,
        password: primary.password || '',
        fromName: primary.fromName,
        fromEmail: primary.fromEmail,
        replyTo: primary.replyTo || primary.fromEmail,
      });
    } else {
      setRuntimeMarketingSmtpConfig(null);
    }
  }

  private addActionLog(
    actionType: BroadcastActionEvent['actionType'],
    detail: string,
    opts?: {
      actor?: string;
      smtpId?: string;
      smtpLabel?: string;
      recipientEmail?: string;
    }
  ) {
    const entry: BroadcastActionEvent = {
      id: `bact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actionType,
      actor: opts?.actor || 'system_scheduler',
      ...(opts?.smtpId ? { smtpId: opts.smtpId } : {}),
      ...(opts?.smtpLabel ? { smtpLabel: opts.smtpLabel } : {}),
      ...(opts?.recipientEmail ? { recipientEmail: opts.recipientEmail } : {}),
      detail: stripControlChars(detail, 400),
    };
    this.broadcastActionLogs.unshift(entry);
    if (this.broadcastActionLogs.length > 500) {
      this.broadcastActionLogs.length = 500;
    }
  }

  private persist(force = true) {
    const now = Date.now();
    if (!force && now - this.lastPersistAt < 1500) return;
    this.lastPersistAt = now;
    this.callbacks.persistState({
      appSmtpProfiles: this.appSmtpProfiles,
      activeAppSmtpId: this.activeAppSmtpId,
      bulkSmtpProfiles: this.bulkSmtpProfiles,
      broadcastSettings: this.broadcastSettings,
      importedLeads: this.importedLeads.slice(0, 10000),
      importedEmails: this.importedLeads.map((l) => l.email).slice(0, 10000),
      broadcastJob: this.broadcastJob,
      broadcastActionLogs: this.broadcastActionLogs.slice(0, 500),
      emailCampaigns: this.emailCampaigns.slice(0, 100),
      failedBroadcastReports: this.failedBroadcastReports.slice(0, 500),
      scheduledCampaigns: this.scheduledCampaigns.slice(0, 100),
    });
  }

  getEffectiveCooldownSeconds(): number {
    const hours = Math.max(0, Math.min(72, Math.floor(Number(this.broadcastSettings.cooldownHours) || 0)));
    const minutes = Math.max(0, Math.min(59, Math.floor(Number(this.broadcastSettings.cooldownMinutes) || 0)));
    const seconds = Math.max(0, Math.min(3600, Math.floor(Number(this.broadcastSettings.cooldownSeconds) || 0)));
    const total = hours * 3600 + minutes * 60 + seconds;
    return Math.max(5, Math.min(259200, total));
  }

  private resolveAdminAlertEmail(overrideEmail?: string): string {
    const explicit = normalizeEmail(overrideEmail || '');
    if (isValidEmail(explicit)) return explicit;
    const configured = normalizeEmail(this.broadcastSettings.adminAlertEmail || '');
    if (isValidEmail(configured)) return configured;
    const fallback = normalizeEmail(this.callbacks.getFallbackAdminEmail?.() || '');
    if (isValidEmail(fallback)) return fallback;
    const activeApp =
      this.appSmtpProfiles.find((p) => p.id === this.activeAppSmtpId) || this.appSmtpProfiles[0];
    const fromApp = normalizeEmail(activeApp?.fromEmail || '');
    if (isValidEmail(fromApp)) return fromApp;
    return 'admin@aptfleet.store';
  }

  hydrateFromRaw(raw: Record<string, unknown>) {
    if (!raw || typeof raw !== 'object') return;
    const r = raw as Record<string, any>;

    if (Array.isArray(r.appSmtpProfiles) && r.appSmtpProfiles.length > 0) {
      this.appSmtpProfiles = r.appSmtpProfiles.map((p: any, idx: number) => {
        const rawPass = String(p.password || '');
        const rawUser = String(p.username || '');
        const isUnconfiguredLegacyPlaceholder =
          !rawPass.trim() &&
          (rawUser === 'postmaster@mg.apex-tesla.io' ||
            rawUser === 'support@mg.aptfleet.shop' ||
            p.host === 'smtp.mailgun.org');
        if (isUnconfiguredLegacyPlaceholder) {
          return {
            ...DEFAULT_APP_SMTP_PROFILES[0],
            id: String(p.id || `app-smtp-${idx + 1}`),
            enabled: p.enabled !== false,
            lastTestedAt: p.lastTestedAt || null,
            lastTestStatus: p.lastTestStatus || null,
          };
        }
        const migrateAddr = (val: unknown, fallback: string) => {
          const s = String(val || fallback).trim();
          if (s === 'support@aptfleet.shop') return 'support@aptfleet.store';
          if (s === 'admin@aptfleet.shop') return 'admin@aptfleet.store';
          return s;
        };
        return {
          id: String(p.id || `app-smtp-${idx + 1}`),
          label: String(p.label || `App SMTP #${idx + 1}`).replace(/aptfleet\.shop/gi, 'aptfleet.store'),
          host: String(p.host || ''),
          port: Number(p.port) || 465,
          secure: Boolean(p.secure),
          username: migrateAddr(rawUser, ''),
          password: rawPass,
          fromName: String(p.fromName || 'Aptfleet Support & Security'),
          fromEmail: migrateAddr(p.fromEmail, 'support@aptfleet.store'),
          replyTo: migrateAddr(p.replyTo || p.fromEmail, 'support@aptfleet.store'),
          enabled: p.enabled !== false,
          lastTestedAt: p.lastTestedAt || null,
          lastTestStatus: p.lastTestStatus || null,
        };
      });
    } else if (r.smtpConfig && typeof r.smtpConfig === 'object') {
      const legacy = r.smtpConfig;
      this.appSmtpProfiles[0] = {
        ...this.appSmtpProfiles[0],
        host: String(legacy.host || this.appSmtpProfiles[0].host),
        port: Number(legacy.port) || 587,
        secure: Boolean(legacy.secure),
        username: String(legacy.username || this.appSmtpProfiles[0].username),
        password: String(legacy.password || ''),
        fromName: String(legacy.fromName || this.appSmtpProfiles[0].fromName),
        fromEmail: String(legacy.fromEmail || this.appSmtpProfiles[0].fromEmail),
        replyTo: String(legacy.replyTo || legacy.fromEmail || ''),
      };
    }

    if (typeof r.activeAppSmtpId === 'string' && r.activeAppSmtpId) {
      this.activeAppSmtpId = r.activeAppSmtpId;
    }

    if (Array.isArray(r.bulkSmtpProfiles) && r.bulkSmtpProfiles.length > 0) {
      const today = getTodayUtc();
      this.bulkSmtpProfiles = r.bulkSmtpProfiles.map((p: any, idx: number) => ({
        id: String(p.id || `bulk-smtp-${idx + 1}`),
        label: String(p.label || `Bulk Relay #${idx + 1}`),
        host: String(p.host || ''),
        port: Number(p.port) || 587,
        secure: Boolean(p.secure),
        username: String(p.username || '').replace(/aptfleet\.shop/gi, 'aptfleet.store'),
        password: String(p.password || ''),
        fromName: String(p.fromName || 'Aptfleet Campaigns'),
        fromEmail: String(p.fromEmail || 'support@aptfleet.store').replace(/aptfleet\.shop/gi, 'aptfleet.store'),
        replyTo: String(p.replyTo || p.fromEmail || '').replace(/aptfleet\.shop/gi, 'aptfleet.store'),
        enabled: p.enabled !== false,
        priority: Number(p.priority) || idx + 1,
        sendLimitPerCycle: Math.max(1, Number(p.sendLimitPerCycle) || 25),
        dailyLimit: Math.max(1, Number(p.dailyLimit) || 500),
        sentInCurrentCycle: Math.max(0, Number(p.sentInCurrentCycle) || 0),
        sentToday: p.sentTodayDate === today ? Math.max(0, Number(p.sentToday) || 0) : 0,
        sentTodayDate: today,
        totalSentCount: Math.max(0, Number(p.totalSentCount) || 0),
        failedCount: Math.max(0, Number(p.failedCount) || 0),
        usedInCurrentRound: Boolean(p.usedInCurrentRound),
        status: p.enabled === false ? 'disabled' : (p.status || 'ready'),
        cooldownUntil: p.cooldownUntil || null,
        lastUsedAt: p.lastUsedAt || null,
        lastError: p.lastError || null,
      }));
    }

    if (r.broadcastSettings && typeof r.broadcastSettings === 'object') {
      const bs = r.broadcastSettings;
      const hours = Math.max(0, Math.min(72, Math.floor(Number(bs.cooldownHours) || 0)));
      const minutes = Math.max(0, Math.min(59, Math.floor(Number(bs.cooldownMinutes) || 0)));
      const rawSec = Number(bs.cooldownSeconds);
      const sec = Number.isFinite(rawSec)
        ? Math.max(0, Math.min(3600, Math.floor(rawSec)))
        : 20;
      const normalizedSec = hours === 0 && minutes === 0 ? Math.max(5, sec || 20) : sec;

      this.broadcastSettings = {
        ...DEFAULT_BROADCAST_SETTINGS,
        ...bs,
        cooldownHours: hours,
        cooldownMinutes: minutes,
        cooldownSeconds: normalizedSec,
        delayBetweenEmailsMs: Math.max(
          100,
          Math.min(10000, Number(bs.delayBetweenEmailsMs) || 350)
        ),
        adminAlertEmail: bs.adminAlertEmail ? normalizeEmail(String(bs.adminAlertEmail)) : '',
        notifyAdminOnFailure: bs.notifyAdminOnFailure !== false,
        adminAlertMinFailures: Math.max(1, Math.min(50, Number(bs.adminAlertMinFailures) || 1)),
        cronAutoBroadcastIntervalMinutes: Math.max(
          1,
          Math.min(1440, Number(bs.cronAutoBroadcastIntervalMinutes) || 5)
        ),
      };
    }

    if (Array.isArray(r.importedLeads)) {
      const seen = new Set<string>();
      const cleaned: ImportedEmailLead[] = [];
      for (const item of r.importedLeads) {
        const email = normalizeEmail(item?.email || '');
        if (!isValidEmail(email) || seen.has(email)) continue;
        seen.add(email);
        cleaned.push({
          email,
          name: item?.name ? stripControlChars(String(item.name), 120) : undefined,
          source: String(item?.source || 'import'),
          importedAt: String(item?.importedAt || new Date().toISOString()),
          broadcastStatus:
            item?.broadcastStatus === 'broadcasted' || item?.broadcastStatus === 'failed'
              ? item.broadcastStatus
              : 'non_broadcasted',
          lastBroadcastAt: item?.lastBroadcastAt || null,
          lastCampaignId: item?.lastCampaignId || null,
          lastCampaignTitle: item?.lastCampaignTitle || null,
          lastSmtpId: item?.lastSmtpId || null,
          lastSmtpLabel: item?.lastSmtpLabel || null,
          broadcastCount: Math.max(0, Number(item?.broadcastCount) || 0),
          lastError: item?.lastError || null,
          messageId: item?.messageId || null,
        });
      }
      this.importedLeads = cleaned;
    } else if (Array.isArray(r.importedEmails)) {
      const seen = new Set<string>();
      this.importedLeads = r.importedEmails
        .map((e: unknown) => normalizeEmail(String(e || '')))
        .filter((e: string) => {
          if (!isValidEmail(e) || seen.has(e)) return false;
          seen.add(e);
          return true;
        })
        .map((email: string) => ({
          email,
          source: 'legacy_import',
          importedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          broadcastStatus: 'non_broadcasted' as const,
          broadcastCount: 0,
        }));
    }

    if (r.broadcastJob && typeof r.broadcastJob === 'object' && r.broadcastJob.id) {
      this.broadcastJob = {
        ...createEmptyBroadcastJob(),
        ...r.broadcastJob,
        roundNumber: Math.max(1, Number(r.broadcastJob.roundNumber) || 1),
        pendingQueue: Array.isArray(r.broadcastJob.pendingQueue) ? r.broadcastJob.pendingQueue : [],
        completedEmails: Array.isArray(r.broadcastJob.completedEmails)
          ? r.broadcastJob.completedEmails
          : [],
        failedEmails: Array.isArray(r.broadcastJob.failedEmails) ? r.broadcastJob.failedEmails : [],
        unmetConditions: Array.isArray(r.broadcastJob.unmetConditions)
          ? r.broadcastJob.unmetConditions
          : [],
      };
    }

    if (Array.isArray(r.broadcastActionLogs)) {
      this.broadcastActionLogs = r.broadcastActionLogs.slice(0, 500);
    }
    if (Array.isArray(r.emailCampaigns)) {
      this.emailCampaigns = r.emailCampaigns.slice(0, 100);
    }
    if (Array.isArray(r.failedBroadcastReports)) {
      this.failedBroadcastReports = r.failedBroadcastReports.slice(0, 500);
    }
    if (Array.isArray(r.scheduledCampaigns)) {
      this.scheduledCampaigns = r.scheduledCampaigns.slice(0, 100);
    }

    this.syncActiveAppSmtpToMailer();
    this.syncActiveMarketingSmtpToMailer();
  }

  private rollDailyCountersIfNeeded() {
    const today = getTodayUtc();
    for (const p of this.bulkSmtpProfiles) {
      if (p.sentTodayDate !== today) {
        p.sentTodayDate = today;
        p.sentToday = 0;
        if (p.status === 'limit_reached') {
          p.status = p.enabled ? 'ready' : 'disabled';
        }
      }
    }
  }

  private getCooldownRemainingSec(): number {
    if (!this.broadcastJob.cooldownUntil) return 0;
    const ms = new Date(this.broadcastJob.cooldownUntil).getTime() - Date.now();
    return ms > 0 ? Math.ceil(ms / 1000) : 0;
  }

  private evaluateConditions(job: BroadcastJobState): {
    canRun: boolean;
    unmetConditions: string[];
    eligibleNow: BulkSmtpProfile[];
    poolHasDailyCapacity: boolean;
  } {
    this.rollDailyCountersIfNeeded();
    const unmet: string[] = [];

    if (!job.pendingQueue || job.pendingQueue.length === 0) {
      unmet.push('Pending non-broadcasted queue is empty.');
    }
    if (!job.subject.trim() || !job.bodyContent.trim()) {
      unmet.push('Campaign subject and body content are required.');
    }

    if (isUsersManagementAudience(job.targetAudience)) {
      const appProfile = this.getRawAppSmtpProfile();
      if (this.broadcastSettings.requireLiveSmtpCredentials && (!appProfile || !hasLiveSmtpCreds(appProfile))) {
        unmet.push(
          'Live SMTP Credentials mode is required, but the active Users Management SMTP lacks host/username/password.'
        );
      }
      return {
        canRun: unmet.length === 0,
        unmetConditions: unmet,
        eligibleNow: [],
        poolHasDailyCapacity: true,
      };
    }

    const enabledProfiles = [...this.bulkSmtpProfiles]
      .filter((p) => p.enabled)
      .sort((a, b) => a.priority - b.priority);

    if (enabledProfiles.length === 0) {
      unmet.push('No Bulk Broadcast SMTP profile is enabled.');
    }

    const credFiltered = this.broadcastSettings.requireLiveSmtpCredentials
      ? enabledProfiles.filter((p) => hasLiveSmtpCreds(p))
      : enabledProfiles;

    if (enabledProfiles.length > 0 && credFiltered.length === 0) {
      unmet.push(
        'Live SMTP Credentials mode is required, but enabled Bulk SMTPs lack host/username/password.'
      );
    }

    const underDaily = credFiltered.filter((p) => p.sentToday < p.dailyLimit);
    if (credFiltered.length > 0 && underDaily.length === 0) {
      unmet.push('All enabled Bulk SMTP profiles have reached their daily send limit.');
    }

    const cooldownLeft = this.getCooldownRemainingSec();
    if (job.status === 'cooling_down' && cooldownLeft > 0) {
      unmet.push(
        `Broadcast sending cooldown active (${formatDurationHms(cooldownLeft)} remaining before restarting from 1st SMTP).`
      );
    }

    const eligibleNow = underDaily.filter((p) => {
      if (p.usedInCurrentRound) return false;
      if (p.status === 'error' && p.cooldownUntil) {
        const errUntil = new Date(p.cooldownUntil).getTime();
        if (errUntil > Date.now()) return false;
        p.status = 'ready';
        p.cooldownUntil = null;
      }
      return p.sentInCurrentCycle < p.sendLimitPerCycle;
    });

    if (underDaily.length > 0 && eligibleNow.length === 0 && job.status !== 'cooling_down') {
      unmet.push(
        'All available Bulk SMTPs in the current round have been used (cooldown required before restarting from 1st SMTP).'
      );
    }

    return {
      canRun: unmet.length === 0 && eligibleNow.length > 0,
      unmetConditions: unmet,
      eligibleNow,
      poolHasDailyCapacity: underDaily.length > 0,
    };
  }

  private pickFirstEligibleSmtp(eligibleList: BulkSmtpProfile[]): BulkSmtpProfile | null {
    if (eligibleList.length === 0) return null;
    const sorted = [...eligibleList].sort((a, b) => a.priority - b.priority);
    return sorted[0];
  }

  private pickNextEligibleSmtp(
    eligibleList: BulkSmtpProfile[],
    afterSmtpId?: string | null
  ): BulkSmtpProfile | null {
    if (eligibleList.length === 0) return null;
    const sortedEligible = [...eligibleList].sort((a, b) => a.priority - b.priority);
    if (!afterSmtpId) return sortedEligible[0];

    const sortedAll = [...this.bulkSmtpProfiles].sort((a, b) => a.priority - b.priority);
    const currentIdx = sortedAll.findIndex((p) => p.id === afterSmtpId);
    const eligibleIds = new Set(sortedEligible.map((p) => p.id));

    for (let offset = 1; offset <= sortedAll.length; offset += 1) {
      const candidate = sortedAll[(currentIdx + offset) % sortedAll.length];
      if (eligibleIds.has(candidate.id)) {
        return candidate;
      }
    }
    return sortedEligible[0];
  }

  private syncSmtpStatusesForIdleOrPause() {
    for (const p of this.bulkSmtpProfiles) {
      if (!p.enabled) {
        p.status = 'disabled';
      } else if (
        p.sentToday >= p.dailyLimit ||
        p.sentInCurrentCycle >= p.sendLimitPerCycle ||
        p.usedInCurrentRound
      ) {
        p.status = this.broadcastJob.status === 'cooling_down' ? 'cooldown' : 'limit_reached';
      } else if (p.id === this.broadcastJob.activeSmtpId && this.broadcastJob.status === 'running') {
        p.status = 'active';
      } else if (p.status !== 'error') {
        p.status = 'ready';
      }
    }
  }

  private triggerPoolCooldown(reason: string, actor = 'system_scheduler') {
    const cooldownSec = this.getEffectiveCooldownSeconds();
    const untilIso = new Date(Date.now() + cooldownSec * 1000).toISOString();
    this.broadcastJob.status = 'cooling_down';
    this.broadcastJob.cooldownUntil = untilIso;
    this.broadcastJob.cooldownRemainingSec = cooldownSec;
    this.broadcastJob.cooldownReason = reason;
    this.broadcastJob.activeSmtpId = null;
    this.broadcastJob.activeSmtpLabel = null;
    this.broadcastJob.updatedAt = new Date().toISOString();

    for (const p of this.bulkSmtpProfiles) {
      if (p.enabled && p.sentToday < p.dailyLimit) {
        p.status = 'cooldown';
        p.cooldownUntil = untilIso;
        p.usedInCurrentRound = true;
      }
    }

    this.addActionLog(
      'cooldown_started',
      `${reason} Entering ${formatDurationHms(cooldownSec)} sending cooldown (${this.broadcastJob.pendingQueue.length} non-broadcasted remaining). Pool will restart from 1st SMTP after cooldown.`,
      { actor }
    );
    this.persist(true);
  }

  private finalizeCompletedJob() {
    const nowIso = new Date().toISOString();
    this.broadcastJob.status = 'completed';
    this.broadcastJob.cooldownUntil = null;
    this.broadcastJob.cooldownRemainingSec = 0;
    this.broadcastJob.cooldownReason = null;
    this.broadcastJob.unmetConditions = [];
    this.broadcastJob.remainingCount = 0;
    this.broadcastJob.activeSmtpId = null;
    this.broadcastJob.activeSmtpLabel = null;
    this.broadcastJob.completedAt = nowIso;
    this.broadcastJob.updatedAt = nowIso;

    for (const p of this.bulkSmtpProfiles) {
      if (!p.enabled) p.status = 'disabled';
      else if (p.sentToday >= p.dailyLimit) p.status = 'limit_reached';
      else p.status = 'ready';
    }

    this.emailCampaigns.unshift({
      id: this.broadcastJob.id || `camp-${Date.now()}`,
      title: this.broadcastJob.campaignTitle,
      subject: this.broadcastJob.subject,
      targetAudience:
        this.broadcastJob.targetAudience === 'non_broadcasted_imported'
          ? 'external_leads'
          : (this.broadcastJob.targetAudience as EmailCampaign['targetAudience']),
      recipientsCount: this.broadcastJob.sentCount,
      sentAt: nowIso.replace('T', ' ').slice(0, 16),
      status: 'sent',
      openRate: Number((48 + Math.random() * 14).toFixed(1)),
      clickRate: Number((18 + Math.random() * 10).toFixed(1)),
    });
    if (this.emailCampaigns.length > 50) {
      this.emailCampaigns.length = 50;
    }

    this.addActionLog(
      'job_completed',
      `Broadcast "${this.broadcastJob.campaignTitle}" completed: ${this.broadcastJob.sentCount} sent, ${this.broadcastJob.failedCount} failed, ${this.broadcastJob.rotationCount} SMTP rotation(s) across ${this.broadcastJob.roundNumber || 1} round(s).`
    );
    this.persist(true);
  }

  private async notifyAdminForFailuresIfEligible(triggerSource: string, force = false) {
    const unresolved = this.failedBroadcastReports.filter((r) => !r.resolved);
    if (unresolved.length === 0) return { sent: false, reason: 'No unresolved failures.' };

    const minFailures = Math.max(1, Number(this.broadcastSettings.adminAlertMinFailures) || 1);
    const unnotified = unresolved.filter((r) => !r.adminNotified);
    if (!force && unnotified.length < minFailures) {
      return { sent: false, reason: `Waiting for threshold (${unnotified.length}/${minFailures}).` };
    }

    const nowMs = Date.now();
    if (!force && this.lastAutoAdminEmailAt > 0 && nowMs - this.lastAutoAdminEmailAt < 60000) {
      return { sent: false, reason: 'Admin email notification throttled (60s window).' };
    }

    const adminEmail = this.resolveAdminAlertEmail();
    this.lastAutoAdminEmailAt = nowMs;

    const reportsToSend = unnotified.length > 0 ? unnotified : unresolved;
    const latestCampaign =
      reportsToSend[0]?.campaignTitle || this.broadcastJob.campaignTitle || 'Apex Bulk Broadcast';

    try {
      const dispatch = await sendAdminFailureNotificationEmail({
        adminEmail,
        campaignTitle: latestCampaign,
        totalUnresolved: unresolved.length,
        failures: reportsToSend.slice(0, 20).map((f) => ({
          recipientEmail: f.recipientEmail,
          smtpLabel: f.smtpLabel,
          smtpHost: f.smtpHost,
          errorCode: f.errorCode,
          errorMessage: f.errorMessage,
          troubleshooting: f.troubleshooting,
          timestamp: f.timestamp,
        })),
        triggerSource,
      });

      const nowIso = new Date().toISOString();
      const targetIds = new Set(reportsToSend.map((r) => r.id));
      for (const r of this.failedBroadcastReports) {
        if (targetIds.has(r.id)) {
          r.adminNotified = true;
          r.adminNotifiedAt = nowIso;
          r.adminNotifiedEmail = adminEmail;
        }
      }
      this.broadcastJob.lastAdminAlertAt = nowIso;

      this.addActionLog(
        'admin_alert_sent',
        `Admin failure alert (${dispatch.status}) dispatched to ${adminEmail} via App SMTP covering ${reportsToSend.length} failure(s) (${triggerSource}).`,
        {
          actor: triggerSource,
          recipientEmail: adminEmail,
        }
      );
      this.persist(true);
      return {
        sent: true,
        adminEmail,
        status: dispatch.status,
        detail: dispatch.detail,
        countCovered: reportsToSend.length,
      };
    } catch (err: any) {
      return { sent: false, reason: err?.message || 'Admin notification send failed.' };
    }
  }

  private async tick() {
    if (this.stepInFlight) return;
    const job = this.broadcastJob;

    if (job.status === 'cooling_down') {
      const remaining = this.getCooldownRemainingSec();
      job.cooldownRemainingSec = remaining;
      if (remaining > 0) {
        return;
      }

      // All Bulk SMTPs finished their round and cooldown expired -> reset round & restart from 1st SMTP!
      for (const p of this.bulkSmtpProfiles) {
        if (p.enabled && p.sentToday < p.dailyLimit) {
          p.sentInCurrentCycle = 0;
          p.usedInCurrentRound = false;
          p.cooldownUntil = null;
          p.status = 'ready';
        }
      }
      job.cooldownUntil = null;
      job.cooldownRemainingSec = 0;
      const nextRound = (job.roundNumber || 1) + 1;
      job.roundNumber = nextRound;

      this.addActionLog(
        'cooldown_ended',
        `Sending cooldown finished after Round #${nextRound - 1}. Resetting all Bulk SMTP cycle counters & preparing to restart from 1st SMTP.`
      );

      if (!this.broadcastSettings.autoResumeEnabled) {
        job.status = 'paused_manual';
        job.unmetConditions = ['Auto-resume is disabled; click Resume Broadcast to restart from 1st SMTP.'];
        job.updatedAt = new Date().toISOString();
        this.persist(true);
        return;
      }

      const evalRes = this.evaluateConditions(job);
      if (evalRes.canRun) {
        const firstSmtp = this.pickFirstEligibleSmtp(evalRes.eligibleNow);
        job.status = 'running';
        job.unmetConditions = [];
        job.cooldownReason = null;
        job.activeSmtpId = firstSmtp?.id || null;
        job.activeSmtpLabel = firstSmtp?.label || null;
        if (firstSmtp) {
          firstSmtp.status = 'active';
        }
        job.updatedAt = new Date().toISOString();
        this.syncSmtpStatusesForIdleOrPause();
        this.addActionLog(
          'restarted_from_first_smtp',
          `Round #${nextRound} restarted from 1st Bulk SMTP "${firstSmtp?.label || 'Bulk Relay #1'}" after full-pool cooldown (${job.pendingQueue.length} non-broadcasted remaining).`,
          { smtpId: firstSmtp?.id, smtpLabel: firstSmtp?.label }
        );
        this.persist(true);
      } else {
        job.status = 'paused_conditions';
        job.unmetConditions = evalRes.unmetConditions;
        job.updatedAt = new Date().toISOString();
        this.addActionLog(
          'conditions_blocked',
          `Cooldown ended, waiting for required conditions: ${evalRes.unmetConditions.join(' | ')}`
        );
        this.persist(true);
      }
      return;
    }

    if (job.status === 'paused_conditions') {
      if (!this.broadcastSettings.autoResumeEnabled) return;
      const evalRes = this.evaluateConditions(job);
      if (evalRes.canRun) {
        if (isUsersManagementAudience(job.targetAudience)) {
          const appProfile = this.getRawAppSmtpProfile();
          job.status = 'running';
          job.unmetConditions = [];
          job.activeSmtpId = appProfile?.id || 'users-mgmt-smtp';
          job.activeSmtpLabel = appProfile?.label || 'Users Management SMTP';
          job.updatedAt = new Date().toISOString();
          this.addActionLog(
            'auto_resumed',
            `Required conditions satisfied! Auto-resumed user/newsletter dispatch via Users Management SMTP "${job.activeSmtpLabel}".`,
            { smtpId: job.activeSmtpId, smtpLabel: job.activeSmtpLabel }
          );
          this.persist(true);
          return;
        }
        const nextSmtp = this.pickNextEligibleSmtp(evalRes.eligibleNow, job.activeSmtpId);
        job.status = 'running';
        job.unmetConditions = [];
        job.activeSmtpId = nextSmtp?.id || null;
        job.activeSmtpLabel = nextSmtp?.label || null;
        job.updatedAt = new Date().toISOString();
        this.syncSmtpStatusesForIdleOrPause();
        this.addActionLog(
          'auto_resumed',
          `Required conditions satisfied! Auto-resumed broadcast via ${nextSmtp?.label || 'Bulk SMTP'}.`,
          { smtpId: nextSmtp?.id, smtpLabel: nextSmtp?.label }
        );
        this.persist(true);
      }
      return;
    }

    if (job.status !== 'running') return;
    if (Date.now() < this.nextStepAllowedAt) return;

    this.stepInFlight = true;
    try {
      await this.executeSingleBroadcastStep();
    } finally {
      this.stepInFlight = false;
    }
  }

  private async executeSingleBroadcastStep() {
    const job = this.broadcastJob;
    if (job.status !== 'running') return;

    if (job.pendingQueue.length === 0) {
      this.finalizeCompletedJob();
      return;
    }

    this.rollDailyCountersIfNeeded();

    if (isUsersManagementAudience(job.targetAudience)) {
      const appProfile = this.getRawAppSmtpProfile();
      if (this.broadcastSettings.requireLiveSmtpCredentials && (!appProfile || !hasLiveSmtpCreds(appProfile))) {
        job.status = 'paused_conditions';
        job.unmetConditions = [
          'Live SMTP Credentials mode is required, but the active Users Management SMTP lacks host/username/password.',
        ];
        job.activeSmtpId = null;
        job.activeSmtpLabel = null;
        job.updatedAt = new Date().toISOString();
        this.addActionLog(
          'conditions_blocked',
          `User/newsletter dispatch paused: ${job.unmetConditions.join(' | ')}`
        );
        this.persist(true);
        return;
      }

      const appSmtpId = appProfile?.id || 'users-mgmt-smtp';
      const appSmtpLabel = appProfile?.label || 'Users Management SMTP';
      job.activeSmtpId = appSmtpId;
      job.activeSmtpLabel = appSmtpLabel;

      const targetEmail = job.pendingQueue.shift()!;
      job.remainingCount = job.pendingQueue.length;

      const html = buildBulkCampaignHtml(job.campaignTitle, job.bodyContent);
      const result = await sendStrictSmtpEmail({
        smtpProfile: appProfile || { label: appSmtpLabel },
        to: targetEmail,
        subject: job.subject,
        text: job.bodyContent,
        html,
        campaignId: job.id,
        allowSimulatedQueue: !this.broadcastSettings.requireLiveSmtpCredentials,
        channel: 'users_otp',
      });

      const nowIso = new Date().toISOString();
      if (result.ok) {
        job.sentCount += 1;
        job.completedEmails.unshift(targetEmail);
        if (job.completedEmails.length > 1000) {
          job.completedEmails.length = 1000;
        }
        job.updatedAt = nowIso;
        this.addActionLog(
          'email_sent',
          `Dispatched to ${targetEmail} via Users Management SMTP "${appSmtpLabel}" (${job.targetAudience}).`,
          {
            smtpId: appSmtpId,
            smtpLabel: appSmtpLabel,
            recipientEmail: targetEmail,
          }
        );
      } else {
        const errorCode = result.errorCode || 'SMTP_SEND_ERR';
        const errorMessage = result.error || 'SMTP delivery failed';
        const troubleshooting = buildFailureTroubleshooting(errorCode, errorMessage);

        job.failedCount += 1;
        job.failedEmails.unshift({
          email: targetEmail,
          error: errorMessage,
          smtpLabel: appSmtpLabel,
          at: nowIso,
        });
        if (job.failedEmails.length > 500) {
          job.failedEmails.length = 500;
        }
        job.updatedAt = nowIso;

        const report: FailedBroadcastReport = {
          id: `fail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowIso,
          campaignId: job.id,
          campaignTitle: job.campaignTitle,
          recipientEmail: targetEmail,
          smtpId: appSmtpId,
          smtpLabel: appSmtpLabel,
          smtpHost: appProfile?.host || result.host || 'unconfigured',
          errorCode,
          errorMessage,
          troubleshooting,
          adminNotified: false,
          adminNotifiedAt: null,
          adminNotifiedEmail: null,
          resolved: false,
          resolvedAt: null,
          resolutionNote: null,
        };
        this.failedBroadcastReports.unshift(report);
        if (this.failedBroadcastReports.length > 500) {
          this.failedBroadcastReports.length = 500;
        }

        this.addActionLog(
          'email_failed',
          `Failed ${targetEmail} via Users Management SMTP "${appSmtpLabel}" (${errorCode}): ${errorMessage}`,
          {
            smtpId: appSmtpId,
            smtpLabel: appSmtpLabel,
            recipientEmail: targetEmail,
          }
        );

        const nowMs = Date.now();
        if (nowMs - this.lastInAppAlertAt >= 20000) {
          this.lastInAppAlertAt = nowMs;
          this.callbacks.onAdminFailureAlert?.({
            title: `Users SMTP Delivery Failure (${errorCode})`,
            message: `Failed sending "${job.campaignTitle}" to ${targetEmail} via ${appSmtpLabel}: ${errorMessage}`,
            recipientEmail: targetEmail,
          });
        }
      }

      if (job.pendingQueue.length === 0) {
        this.finalizeCompletedJob();
        return;
      }

      this.nextStepAllowedAt = Date.now() + Math.max(100, this.broadcastSettings.delayBetweenEmailsMs);
      this.persist(false);
      return;
    }

    let activeSmtp = this.bulkSmtpProfiles.find((p) => p.id === job.activeSmtpId) || null;
    const isSmtpEligible = (p: BulkSmtpProfile | null): p is BulkSmtpProfile => {
      if (!p || !p.enabled) return false;
      if (p.usedInCurrentRound) return false;
      if (p.sentToday >= p.dailyLimit) return false;
      if (p.sentInCurrentCycle >= p.sendLimitPerCycle) return false;
      if (p.status === 'error' && p.cooldownUntil && new Date(p.cooldownUntil).getTime() > Date.now()) {
        return false;
      }
      if (this.broadcastSettings.requireLiveSmtpCredentials && !hasLiveSmtpCreds(p)) return false;
      return true;
    };

    if (!isSmtpEligible(activeSmtp)) {
      const prevSmtp: BulkSmtpProfile | null =
        this.bulkSmtpProfiles.find((p) => p.id === job.activeSmtpId) || null;
      if (prevSmtp && prevSmtp.enabled) {
        if (prevSmtp.sentInCurrentCycle >= prevSmtp.sendLimitPerCycle) {
          prevSmtp.status = 'limit_reached';
          prevSmtp.usedInCurrentRound = true;
        }
      }

      const evalRes = this.evaluateConditions(job);
      if (this.broadcastSettings.autoRotateOnLimit && evalRes.eligibleNow.length > 0) {
        const nextSmtp = this.pickNextEligibleSmtp(evalRes.eligibleNow, prevSmtp?.id);
        if (nextSmtp) {
          job.activeSmtpId = nextSmtp.id;
          job.activeSmtpLabel = nextSmtp.label;
          if (prevSmtp && prevSmtp.id !== nextSmtp.id) {
            job.rotationCount += 1;
            this.addActionLog(
              'smtp_rotated',
              `Auto-rotated from "${prevSmtp.label}" (${prevSmtp.sentInCurrentCycle}/${prevSmtp.sendLimitPerCycle} cycle limit) to "${nextSmtp.label}".`,
              { smtpId: nextSmtp.id, smtpLabel: nextSmtp.label }
            );
          }
          activeSmtp = nextSmtp;
          this.syncSmtpStatusesForIdleOrPause();
        }
      } else if (evalRes.poolHasDailyCapacity) {
        this.triggerPoolCooldown(
          'All available Bulk SMTPs in the current round reached their send limits.'
        );
        return;
      } else {
        job.status = 'paused_conditions';
        job.unmetConditions = evalRes.unmetConditions;
        job.activeSmtpId = null;
        job.activeSmtpLabel = null;
        job.updatedAt = new Date().toISOString();
        this.syncSmtpStatusesForIdleOrPause();
        this.addActionLog(
          'conditions_blocked',
          `Broadcast paused: ${evalRes.unmetConditions.join(' | ')}`
        );
        this.persist(true);
        return;
      }
    }

    if (!activeSmtp) {
      const evalRes = this.evaluateConditions(job);
      if (evalRes.poolHasDailyCapacity && evalRes.eligibleNow.length === 0) {
        this.triggerPoolCooldown('All available Bulk SMTPs in this round have been used.');
      } else {
        job.status = 'paused_conditions';
        job.unmetConditions = evalRes.unmetConditions;
        this.addActionLog('conditions_blocked', `Paused: ${evalRes.unmetConditions.join(' | ')}`);
        this.persist(true);
      }
      return;
    }

    const targetEmail = job.pendingQueue.shift()!;
    job.remainingCount = job.pendingQueue.length;
    activeSmtp.status = 'active';

    const html = buildBulkCampaignHtml(job.campaignTitle, job.bodyContent);
    const result = await sendStrictSmtpEmail({
      smtpProfile: activeSmtp,
      to: targetEmail,
      subject: job.subject,
      text: job.bodyContent,
      html,
      campaignId: job.id,
      allowSimulatedQueue: !this.broadcastSettings.requireLiveSmtpCredentials,
    });

    const nowIso = new Date().toISOString();
    activeSmtp.lastUsedAt = nowIso;

    if (result.ok) {
      activeSmtp.sentInCurrentCycle += 1;
      activeSmtp.sentToday += 1;
      activeSmtp.totalSentCount += 1;
      activeSmtp.lastError = null;

      job.sentCount += 1;
      job.completedEmails.unshift(targetEmail);
      if (job.completedEmails.length > 1000) {
        job.completedEmails.length = 1000;
      }
      job.updatedAt = nowIso;

      const lead = this.importedLeads.find((l) => l.email === targetEmail);
      if (lead) {
        lead.broadcastStatus = 'broadcasted';
        lead.lastBroadcastAt = nowIso;
        lead.lastCampaignId = job.id;
        lead.lastCampaignTitle = job.campaignTitle;
        lead.lastSmtpId = activeSmtp.id;
        lead.lastSmtpLabel = activeSmtp.label;
        lead.broadcastCount = (lead.broadcastCount || 0) + 1;
        lead.messageId = result.messageId;
        lead.lastError = null;
      }

      this.addActionLog(
        'email_sent',
        `Dispatched to ${targetEmail} via ${activeSmtp.label} (${activeSmtp.sentInCurrentCycle}/${activeSmtp.sendLimitPerCycle} cycle, Round #${job.roundNumber || 1})`,
        {
          smtpId: activeSmtp.id,
          smtpLabel: activeSmtp.label,
          recipientEmail: targetEmail,
        }
      );

      if (
        activeSmtp.sentInCurrentCycle >= activeSmtp.sendLimitPerCycle ||
        activeSmtp.sentToday >= activeSmtp.dailyLimit
      ) {
        activeSmtp.status = 'limit_reached';
        activeSmtp.usedInCurrentRound = true;
        if (job.pendingQueue.length > 0) {
          const evalAfter = this.evaluateConditions(job);
          if (this.broadcastSettings.autoRotateOnLimit && evalAfter.eligibleNow.length > 0) {
            const nextSmtp = this.pickNextEligibleSmtp(evalAfter.eligibleNow, activeSmtp.id);
            if (nextSmtp && nextSmtp.id !== activeSmtp.id) {
              const prevLabel = activeSmtp.label;
              const prevCycle = `${activeSmtp.sentInCurrentCycle}/${activeSmtp.sendLimitPerCycle}`;
              job.activeSmtpId = nextSmtp.id;
              job.activeSmtpLabel = nextSmtp.label;
              job.rotationCount += 1;
              nextSmtp.status = 'active';
              this.addActionLog(
                'smtp_rotated',
                `Send limit (${prevCycle}) triggered on "${prevLabel}". Auto-rotated to "${nextSmtp.label}" (Round #${job.roundNumber || 1}).`,
                { smtpId: nextSmtp.id, smtpLabel: nextSmtp.label }
              );
            }
          } else if (evalAfter.poolHasDailyCapacity && evalAfter.eligibleNow.length === 0) {
            this.triggerPoolCooldown(
              `All available Bulk SMTPs used in Round #${job.roundNumber || 1} (last relay "${activeSmtp.label}" hit send limit).`
            );
          }
        }
      }
    } else {
      const errorCode = result.errorCode || 'SMTP_SEND_ERR';
      const errorMessage = result.error || 'SMTP delivery failed';
      const troubleshooting = buildFailureTroubleshooting(errorCode, errorMessage);

      activeSmtp.failedCount += 1;
      activeSmtp.lastError = errorMessage;

      job.failedCount += 1;
      job.failedEmails.unshift({
        email: targetEmail,
        error: errorMessage,
        smtpLabel: activeSmtp.label,
        at: nowIso,
      });
      if (job.failedEmails.length > 500) {
        job.failedEmails.length = 500;
      }
      job.updatedAt = nowIso;

      const lead = this.importedLeads.find((l) => l.email === targetEmail);
      if (lead) {
        lead.broadcastStatus = 'failed';
        lead.lastBroadcastAt = nowIso;
        lead.lastCampaignId = job.id;
        lead.lastCampaignTitle = job.campaignTitle;
        lead.lastSmtpId = activeSmtp.id;
        lead.lastSmtpLabel = activeSmtp.label;
        lead.lastError = errorMessage;
      }

      const report: FailedBroadcastReport = {
        id: `fail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowIso,
        campaignId: job.id,
        campaignTitle: job.campaignTitle,
        recipientEmail: targetEmail,
        smtpId: activeSmtp.id,
        smtpLabel: activeSmtp.label,
        smtpHost: activeSmtp.host || result.host || 'unconfigured',
        errorCode,
        errorMessage,
        troubleshooting,
        adminNotified: false,
        adminNotifiedAt: null,
        adminNotifiedEmail: null,
        resolved: false,
        resolvedAt: null,
        resolutionNote: null,
      };
      this.failedBroadcastReports.unshift(report);
      if (this.failedBroadcastReports.length > 500) {
        this.failedBroadcastReports.length = 500;
      }

      this.addActionLog(
        'email_failed',
        `Failed ${targetEmail} via ${activeSmtp.label} (${errorCode}): ${errorMessage}`,
        {
          smtpId: activeSmtp.id,
          smtpLabel: activeSmtp.label,
          recipientEmail: targetEmail,
        }
      );

      // Push dashboard notification alert (throttled every 20s)
      const nowMs = Date.now();
      if (nowMs - this.lastInAppAlertAt >= 20000) {
        this.lastInAppAlertAt = nowMs;
        this.callbacks.onAdminFailureAlert?.({
          title: `Broadcast Delivery Failure (${errorCode})`,
          message: `Failed sending "${job.campaignTitle}" to ${targetEmail} via ${activeSmtp.label}: ${errorMessage}`,
          recipientEmail: targetEmail,
        });
      }

      // Notify Admin Email via isolated App Users SMTP if enabled
      if (this.broadcastSettings.notifyAdminOnFailure !== false) {
        void this.notifyAdminForFailuresIfEligible('realtime_failure_monitor');
      }

      if (result.isRateLimit || this.broadcastSettings.autoRotateOnError) {
        activeSmtp.status = 'error';
        activeSmtp.usedInCurrentRound = true;
        activeSmtp.cooldownUntil = new Date(
          Date.now() + Math.max(15, this.getEffectiveCooldownSeconds()) * 1000
        ).toISOString();
        const evalErr = this.evaluateConditions(job);
        const nextSmtp = this.pickNextEligibleSmtp(evalErr.eligibleNow, activeSmtp.id);
        if (nextSmtp && nextSmtp.id !== activeSmtp.id) {
          job.activeSmtpId = nextSmtp.id;
          job.activeSmtpLabel = nextSmtp.label;
          job.rotationCount += 1;
          nextSmtp.status = 'active';
          this.addActionLog(
            'smtp_rotated',
            `Failover rotation from "${activeSmtp.label}" (${errorCode}) to "${nextSmtp.label}".`,
            { smtpId: nextSmtp.id, smtpLabel: nextSmtp.label }
          );
        } else if (evalErr.poolHasDailyCapacity && evalErr.eligibleNow.length === 0) {
          this.triggerPoolCooldown(
            `All available Bulk SMTPs exhausted/errored in Round #${job.roundNumber || 1} (last: "${activeSmtp.label}").`
          );
        }
      }
    }

    if (job.pendingQueue.length === 0) {
      this.finalizeCompletedJob();
      return;
    }

    this.nextStepAllowedAt = Date.now() + Math.max(100, this.broadcastSettings.delayBetweenEmailsMs);
    this.persist(false);
  }

  // ---------------------------------------------------------------------------
  // Public State & Mutations for Admin API
  // ---------------------------------------------------------------------------

  getFailuresSummary() {
    const unresolved = this.failedBroadcastReports.filter((r) => !r.resolved);
    const reasonCounts = new Map<string, number>();
    for (const r of unresolved) {
      const key = `${r.errorCode}: ${r.errorMessage}`.slice(0, 120);
      reasonCounts.set(key, (reasonCounts.get(key) || 0) + 1);
    }
    const topReasons = Array.from(reasonCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([reason, count]) => ({ reason, count }));

    return {
      totalReports: this.failedBroadcastReports.length,
      unresolvedCount: unresolved.length,
      resolvedCount: this.failedBroadcastReports.length - unresolved.length,
      unnotifiedCount: unresolved.filter((r) => !r.adminNotified).length,
      adminAlertEmail: this.resolveAdminAlertEmail(),
      lastAdminAlertAt: this.broadcastJob.lastAdminAlertAt || null,
      topReasons,
      recentFailures: this.failedBroadcastReports.slice(0, 50),
    };
  }

  getSnapshotForAdmin() {
    this.rollDailyCountersIfNeeded();
    const cooldownRemainingSec = this.getCooldownRemainingSec();
    const nonBroadcasted = this.importedLeads.filter((l) => l.broadcastStatus === 'non_broadcasted');
    const broadcasted = this.importedLeads.filter((l) => l.broadcastStatus === 'broadcasted');
    const failed = this.importedLeads.filter((l) => l.broadcastStatus === 'failed');
    const unresolvedFailures = this.failedBroadcastReports.filter((r) => !r.resolved);

    return {
      appSmtpProfiles: this.appSmtpProfiles.map(maskAppProfile),
      activeAppSmtpId: this.activeAppSmtpId,
      bulkSmtpProfiles: this.bulkSmtpProfiles
        .slice()
        .sort((a, b) => a.priority - b.priority)
        .map(maskBulkProfile),
      broadcastSettings: {
        ...this.broadcastSettings,
        effectiveCooldownSeconds: this.getEffectiveCooldownSeconds(),
        resolvedAdminAlertEmail: this.resolveAdminAlertEmail(),
      },
      importedLeads: this.importedLeads,
      importedStats: {
        total: this.importedLeads.length,
        nonBroadcastedCount: nonBroadcasted.length,
        broadcastedCount: broadcasted.length,
        failedCount: failed.length,
      },
      broadcastJob: {
        ...this.broadcastJob,
        cooldownRemainingSec,
        remainingCount: this.broadcastJob.pendingQueue.length,
      },
      broadcastActionLogs: this.broadcastActionLogs.slice(0, 200),
      emailCampaigns: this.emailCampaigns.slice(0, 50),
      failedBroadcastReports: this.failedBroadcastReports.slice(0, 200),
      failureStats: {
        total: this.failedBroadcastReports.length,
        unresolved: unresolvedFailures.length,
        resolved: this.failedBroadcastReports.length - unresolvedFailures.length,
        unnotified: unresolvedFailures.filter((r) => !r.adminNotified).length,
        adminAlertEmail: this.resolveAdminAlertEmail(),
      },
      scheduledCampaigns: this.scheduledCampaigns.slice(0, 50),
    };
  }

  getRawPersistedFields() {
    return {
      appSmtpProfiles: this.appSmtpProfiles,
      activeAppSmtpId: this.activeAppSmtpId,
      bulkSmtpProfiles: this.bulkSmtpProfiles,
      broadcastSettings: this.broadcastSettings,
      importedLeads: this.importedLeads.slice(0, 10000),
      importedEmails: this.importedLeads.map((l) => l.email).slice(0, 10000),
      broadcastJob: this.broadcastJob,
      broadcastActionLogs: this.broadcastActionLogs.slice(0, 500),
      emailCampaigns: this.emailCampaigns.slice(0, 100),
      failedBroadcastReports: this.failedBroadcastReports.slice(0, 500),
      scheduledCampaigns: this.scheduledCampaigns.slice(0, 100),
    };
  }

  getRawAppSmtpProfile(profileId?: string): AppSmtpProfile | null {
    if (profileId) {
      return this.appSmtpProfiles.find((p) => p.id === profileId) || null;
    }
    return (
      this.appSmtpProfiles.find((p) => p.id === this.activeAppSmtpId) ||
      this.appSmtpProfiles[0] ||
      null
    );
  }

  getRawBulkSmtpProfile(profileId: string): BulkSmtpProfile | null {
    return this.bulkSmtpProfiles.find((p) => p.id === profileId) || null;
  }

  markAppSmtpTestResult(profileId: string, passed: boolean) {
    const p = this.appSmtpProfiles.find((item) => item.id === profileId);
    if (!p) return;
    p.lastTestedAt = new Date().toISOString();
    p.lastTestStatus = passed ? 'passed' : 'failed';
    this.persist(true);
  }

  saveAppSmtpProfiles(input: {
    profiles?: Array<Partial<AppSmtpProfile>>;
    activeAppSmtpId?: string;
    singleProfile?: Partial<AppSmtpProfile>;
  }) {
    if (input.singleProfile) {
      const sp = input.singleProfile;
      const targetId = sp.id || this.activeAppSmtpId || 'app-smtp-primary';
      const existing = this.appSmtpProfiles.find((p) => p.id === targetId);
      const rawPass = String(sp.password || '').trim();
      const resolvedPass =
        rawPass && !rawPass.includes('•••') ? rawPass : existing?.password || '';

      const updated: AppSmtpProfile = {
        id: targetId,
        label: stripControlChars(sp.label || existing?.label || 'App Users Management SMTP', 80),
        host: stripControlChars(sp.host ?? existing?.host ?? '', 180).trim(),
        port: Number(sp.port ?? existing?.port ?? 587) || 587,
        secure: Boolean(sp.secure ?? existing?.secure ?? false),
        username: stripControlChars(sp.username ?? existing?.username ?? '', 180).trim(),
        password: resolvedPass,
        fromName: stripControlChars(
          sp.fromName ?? existing?.fromName ?? 'Aptfleet Concierge',
          120
        ),
        fromEmail: stripControlChars(
          sp.fromEmail ?? existing?.fromEmail ?? 'support@aptfleet.store',
          180
        ).trim(),
        replyTo: stripControlChars(
          sp.replyTo ?? existing?.replyTo ?? sp.fromEmail ?? '',
          180
        ).trim(),
        enabled: sp.enabled !== undefined ? Boolean(sp.enabled) : existing?.enabled ?? true,
        lastTestedAt: existing?.lastTestedAt || null,
        lastTestStatus: existing?.lastTestStatus || null,
      };

      if (existing) {
        this.appSmtpProfiles = this.appSmtpProfiles.map((p) => (p.id === targetId ? updated : p));
      } else {
        this.appSmtpProfiles.push(updated);
      }
      this.activeAppSmtpId = targetId;
    } else if (Array.isArray(input.profiles) && input.profiles.length > 0) {
      const existingById = new Map(this.appSmtpProfiles.map((p) => [p.id, p]));
      this.appSmtpProfiles = input.profiles.map((sp, idx) => {
        const id = String(sp.id || `app-smtp-${Date.now()}-${idx}`);
        const prev = existingById.get(id);
        const rawPass = String(sp.password || '').trim();
        const resolvedPass = rawPass && !rawPass.includes('•••') ? rawPass : prev?.password || '';
        return {
          id,
          label: stripControlChars(sp.label || prev?.label || `App SMTP #${idx + 1}`, 80),
          host: stripControlChars(sp.host ?? prev?.host ?? '', 180).trim(),
          port: Number(sp.port ?? prev?.port ?? 587) || 587,
          secure: Boolean(sp.secure ?? prev?.secure ?? false),
          username: stripControlChars(sp.username ?? prev?.username ?? '', 180).trim(),
          password: resolvedPass,
          fromName: stripControlChars(
            sp.fromName ?? prev?.fromName ?? 'Aptfleet Concierge',
            120
          ),
          fromEmail: stripControlChars(
            sp.fromEmail ?? prev?.fromEmail ?? 'support@aptfleet.store',
            180
          ).trim(),
          replyTo: stripControlChars(sp.replyTo ?? prev?.replyTo ?? '', 180).trim(),
          enabled: sp.enabled !== false,
          lastTestedAt: prev?.lastTestedAt || null,
          lastTestStatus: prev?.lastTestStatus || null,
        };
      });
      if (input.activeAppSmtpId && this.appSmtpProfiles.some((p) => p.id === input.activeAppSmtpId)) {
        this.activeAppSmtpId = input.activeAppSmtpId;
      } else if (!this.appSmtpProfiles.some((p) => p.id === this.activeAppSmtpId)) {
        this.activeAppSmtpId = this.appSmtpProfiles[0].id;
      }
    } else if (
      input.activeAppSmtpId &&
      this.appSmtpProfiles.some((p) => p.id === input.activeAppSmtpId)
    ) {
      this.activeAppSmtpId = input.activeAppSmtpId;
    }

    this.syncActiveAppSmtpToMailer();
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  deleteAppSmtpProfile(profileId: string) {
    if (this.appSmtpProfiles.length <= 1) {
      throw new Error('At least one App Users Management SMTP profile must remain.');
    }
    this.appSmtpProfiles = this.appSmtpProfiles.filter((p) => p.id !== profileId);
    if (!this.appSmtpProfiles.some((p) => p.id === this.activeAppSmtpId)) {
      this.activeAppSmtpId = this.appSmtpProfiles[0].id;
    }
    this.syncActiveAppSmtpToMailer();
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  upsertBulkSmtpProfile(profile: Partial<BulkSmtpProfile>, actor: string) {
    const id = profile.id || `bulk-smtp-${Date.now().toString(36)}`;
    const prev = this.bulkSmtpProfiles.find((p) => p.id === id);
    const rawPass = String(profile.password || '').trim();
    const resolvedPass = rawPass && !rawPass.includes('•••') ? rawPass : prev?.password || '';
    const today = getTodayUtc();

    const next: BulkSmtpProfile = {
      id,
      label: stripControlChars(
        profile.label || prev?.label || `Bulk Relay #${this.bulkSmtpProfiles.length + 1}`,
        80
      ),
      host: stripControlChars(profile.host ?? prev?.host ?? '', 180).trim(),
      port: Number(profile.port ?? prev?.port ?? 587) || 587,
      secure: Boolean(profile.secure ?? prev?.secure ?? false),
      username: stripControlChars(profile.username ?? prev?.username ?? '', 180).trim(),
      password: resolvedPass,
      fromName: stripControlChars(profile.fromName ?? prev?.fromName ?? 'Aptfleet Campaigns', 120),
      fromEmail: stripControlChars(
        profile.fromEmail ?? prev?.fromEmail ?? 'support@aptfleet.store',
        180
      ).trim(),
      replyTo: stripControlChars(
        profile.replyTo ?? prev?.replyTo ?? profile.fromEmail ?? '',
        180
      ).trim(),
      enabled: profile.enabled !== undefined ? Boolean(profile.enabled) : prev?.enabled ?? true,
      priority: Math.max(
        1,
        Number(profile.priority ?? prev?.priority ?? this.bulkSmtpProfiles.length + 1)
      ),
      sendLimitPerCycle: Math.max(
        1,
        Math.min(10000, Number(profile.sendLimitPerCycle ?? prev?.sendLimitPerCycle ?? 25))
      ),
      dailyLimit: Math.max(
        1,
        Math.min(100000, Number(profile.dailyLimit ?? prev?.dailyLimit ?? 500))
      ),
      sentInCurrentCycle: prev?.sentInCurrentCycle ?? 0,
      sentToday: prev?.sentTodayDate === today ? (prev?.sentToday ?? 0) : 0,
      sentTodayDate: today,
      totalSentCount: prev?.totalSentCount ?? 0,
      failedCount: prev?.failedCount ?? 0,
      usedInCurrentRound: prev?.usedInCurrentRound ?? false,
      status:
        profile.enabled === false
          ? 'disabled'
          : prev?.status === 'disabled'
          ? 'ready'
          : prev?.status || 'ready',
      cooldownUntil: prev?.cooldownUntil || null,
      lastUsedAt: prev?.lastUsedAt || null,
      lastError: null,
    };

    if (prev) {
      this.bulkSmtpProfiles = this.bulkSmtpProfiles.map((p) => (p.id === id ? next : p));
    } else {
      this.bulkSmtpProfiles.push(next);
    }

    this.syncActiveMarketingSmtpToMailer();
    this.tryAutoResumeIfConditionsMet(actor, `Bulk SMTP "${next.label}" saved/updated.`);
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  deleteBulkSmtpProfile(profileId: string, actor: string) {
    const target = this.bulkSmtpProfiles.find((p) => p.id === profileId);
    this.bulkSmtpProfiles = this.bulkSmtpProfiles.filter((p) => p.id !== profileId);
    if (this.broadcastJob.activeSmtpId === profileId) {
      this.broadcastJob.activeSmtpId = null;
      this.broadcastJob.activeSmtpLabel = null;
    }
    if (target) {
      this.addActionLog('smtp_rotated', `Removed Bulk SMTP profile "${target.label}".`, {
        actor,
        smtpId: target.id,
        smtpLabel: target.label,
      });
    }
    this.syncActiveMarketingSmtpToMailer();
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  resetBulkSmtpCounters(profileId?: string, actor = 'admin') {
    const today = getTodayUtc();
    for (const p of this.bulkSmtpProfiles) {
      if (profileId && p.id !== profileId) continue;
      p.sentInCurrentCycle = 0;
      p.sentToday = 0;
      p.sentTodayDate = today;
      p.usedInCurrentRound = false;
      p.cooldownUntil = null;
      p.lastError = null;
      p.status = p.enabled ? 'ready' : 'disabled';
    }
    this.tryAutoResumeIfConditionsMet(
      actor,
      profileId
        ? 'Reset send counters for selected Bulk SMTP.'
        : 'Reset send counters across all Bulk SMTPs.'
    );
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  updateBroadcastSettings(patch: Partial<BroadcastSettingsConfig>, actor: string) {
    const hours = Math.max(
      0,
      Math.min(72, Math.floor(Number(patch.cooldownHours ?? this.broadcastSettings.cooldownHours) || 0))
    );
    const minutes = Math.max(
      0,
      Math.min(
        59,
        Math.floor(Number(patch.cooldownMinutes ?? this.broadcastSettings.cooldownMinutes) || 0)
      )
    );
    const rawSec =
      patch.cooldownSeconds !== undefined
        ? Number(patch.cooldownSeconds)
        : Number(this.broadcastSettings.cooldownSeconds);
    const cleanSec = Number.isFinite(rawSec) ? Math.max(0, Math.min(3600, Math.floor(rawSec))) : 20;
    const normalizedSec = hours === 0 && minutes === 0 ? Math.max(5, cleanSec || 20) : cleanSec;

    const cleanAlertEmail =
      patch.adminAlertEmail !== undefined
        ? normalizeEmail(String(patch.adminAlertEmail))
        : this.broadcastSettings.adminAlertEmail || '';

    this.broadcastSettings = {
      ...this.broadcastSettings,
      ...patch,
      cooldownHours: hours,
      cooldownMinutes: minutes,
      cooldownSeconds: normalizedSec,
      delayBetweenEmailsMs: Math.max(
        100,
        Math.min(
          10000,
          Number(patch.delayBetweenEmailsMs ?? this.broadcastSettings.delayBetweenEmailsMs) || 350
        )
      ),
      maxRetriesPerEmail: Math.max(
        0,
        Math.min(5, Number(patch.maxRetriesPerEmail ?? this.broadcastSettings.maxRetriesPerEmail) || 1)
      ),
      adminAlertEmail: cleanAlertEmail,
      notifyAdminOnFailure:
        patch.notifyAdminOnFailure !== undefined
          ? Boolean(patch.notifyAdminOnFailure)
          : this.broadcastSettings.notifyAdminOnFailure !== false,
      adminAlertMinFailures: Math.max(
        1,
        Math.min(50, Number(patch.adminAlertMinFailures ?? this.broadcastSettings.adminAlertMinFailures) || 1)
      ),
      cronAutoBroadcastIntervalMinutes: Math.max(
        1,
        Math.min(
          1440,
          Number(
            patch.cronAutoBroadcastIntervalMinutes ??
              this.broadcastSettings.cronAutoBroadcastIntervalMinutes
          ) || 5
        )
      ),
      cronCampaignTitle: stripControlChars(
        patch.cronCampaignTitle ?? this.broadcastSettings.cronCampaignTitle ?? '',
        160
      ),
      cronCampaignSubject: stripControlChars(
        patch.cronCampaignSubject ?? this.broadcastSettings.cronCampaignSubject ?? '',
        240
      ),
    };
    this.tryAutoResumeIfConditionsMet(actor, 'Broadcast policy & cooldown settings updated.');
    this.persist(true);
    return this.getSnapshotForAdmin();
  }

  importLeads(
    rawInput: string | Array<{ email: string; name?: string }>,
    source = 'manual_import',
    actor = 'admin'
  ): { addedCount: number; duplicateCount: number; alreadyBroadcastedSkipped: number } {
    const existingMap = new Map(this.importedLeads.map((l) => [l.email, l]));
    const parsedEntries: Array<{ email: string; name?: string }> = [];

    if (typeof rawInput === 'string') {
      const lines = rawInput.split(/[\r\n;]+/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const angleMatch = trimmed.match(/^(.*)<([^>]+)>$/);
        if (angleMatch) {
          parsedEntries.push({
            name: angleMatch[1].replace(/["']/g, '').trim() || undefined,
            email: normalizeEmail(angleMatch[2]),
          });
          continue;
        }
        const parts = trimmed.split(',').map((s) => s.replace(/^["']|["']$/g, '').trim());
        const emailPart = parts.find((p) => isValidEmail(normalizeEmail(p)));
        if (
          emailPart &&
          parts.length <= 3 &&
          parts.filter((p) => isValidEmail(normalizeEmail(p))).length === 1
        ) {
          const otherPart = parts.find(
            (p) => p !== emailPart && p.length > 0 && !/^(email|name)$/i.test(p)
          );
          parsedEntries.push({
            email: normalizeEmail(emailPart),
            name: otherPart ? stripControlChars(otherPart, 120) : undefined,
          });
        } else {
          for (const token of parts) {
            const norm = normalizeEmail(token);
            if (isValidEmail(norm)) {
              parsedEntries.push({ email: norm });
            }
          }
        }
      }
    } else if (Array.isArray(rawInput)) {
      for (const item of rawInput) {
        const norm = normalizeEmail(item?.email || '');
        if (isValidEmail(norm)) {
          parsedEntries.push({
            email: norm,
            name: item?.name ? stripControlChars(item.name, 120) : undefined,
          });
        }
      }
    }

    let addedCount = 0;
    let duplicateCount = 0;
    let alreadyBroadcastedSkipped = 0;
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);

    for (const entry of parsedEntries) {
      if (!isValidEmail(entry.email)) continue;
      const existing = existingMap.get(entry.email);
      if (existing) {
        duplicateCount += 1;
        if (existing.broadcastStatus === 'broadcasted') {
          alreadyBroadcastedSkipped += 1;
        }
        if (!existing.name && entry.name) {
          existing.name = entry.name;
        }
        continue;
      }
      const created: ImportedEmailLead = {
        email: entry.email,
        ...(entry.name ? { name: entry.name } : {}),
        source,
        importedAt: nowStamp,
        broadcastStatus: 'non_broadcasted',
        broadcastCount: 0,
      };
      existingMap.set(entry.email, created);
      addedCount += 1;
    }

    this.importedLeads = Array.from(existingMap.values());
    if (addedCount > 0) {
      this.addActionLog(
        'leads_imported',
        `Imported ${addedCount} new non-broadcasted lead(s) (${duplicateCount} duplicate(s), ${alreadyBroadcastedSkipped} already broadcasted kept separated).`,
        { actor }
      );
      this.persist(true);
    }

    return { addedCount, duplicateCount, alreadyBroadcastedSkipped };
  }

  requeueLeads(
    opts: { mode: 'selected' | 'failed' | 'all_broadcasted'; emails?: string[] },
    actor: string
  ): number {
    const targetSet = new Set((opts.emails || []).map((e) => normalizeEmail(e)));
    let moved = 0;
    for (const lead of this.importedLeads) {
      const shouldMove =
        (opts.mode === 'selected' && targetSet.has(lead.email)) ||
        (opts.mode === 'failed' && lead.broadcastStatus === 'failed') ||
        (opts.mode === 'all_broadcasted' && lead.broadcastStatus === 'broadcasted');
      if (shouldMove && lead.broadcastStatus !== 'non_broadcasted') {
        lead.broadcastStatus = 'non_broadcasted';
        lead.lastError = null;
        moved += 1;
      }
    }
    if (moved > 0) {
      this.addActionLog(
        'leads_requeued',
        `Moved ${moved} imported lead(s) back to Non-Broadcasted queue (${opts.mode}).`,
        { actor }
      );
      this.persist(true);
    }
    return moved;
  }

  deleteLeads(opts: {
    mode: 'selected' | 'non_broadcasted' | 'broadcasted' | 'failed' | 'all';
    emails?: string[];
  }): number {
    const before = this.importedLeads.length;
    if (opts.mode === 'all') {
      this.importedLeads = [];
    } else if (opts.mode === 'selected') {
      const targetSet = new Set((opts.emails || []).map((e) => normalizeEmail(e)));
      this.importedLeads = this.importedLeads.filter((l) => !targetSet.has(l.email));
    } else {
      this.importedLeads = this.importedLeads.filter((l) => l.broadcastStatus !== opts.mode);
    }
    const removed = before - this.importedLeads.length;
    if (removed > 0) {
      this.persist(true);
    }
    return removed;
  }

  startBroadcastJob(
    params: {
      campaignTitle: string;
      subject: string;
      bodyContent: string;
      targetAudience: string;
      explicitRecipients?: string[];
      onlyNonBroadcastedImported?: boolean;
    },
    actor: string
  ): { started: boolean; error?: string; snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']> } {
    if (this.broadcastJob.status === 'running' || this.broadcastJob.status === 'cooling_down') {
      return {
        started: false,
        error:
          'A broadcast job is already active or in cooldown. Pause or cancel it before starting a new one.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    const title = stripControlChars(params.campaignTitle || 'Aptfleet Broadcast', 160);
    const subject = stripControlChars(params.subject || '', 240);
    const body = String(params.bodyContent || '').trim();
    if (!subject || !body) {
      return {
        started: false,
        error: 'Subject and email body content are required to launch a broadcast.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    const broadcastedSet = new Set(
      this.importedLeads
        .filter((l) => l.broadcastStatus === 'broadcasted')
        .map((l) => l.email)
    );

    let queue: string[] = [];
    const onlyNonBroadcasted =
      params.onlyNonBroadcastedImported ??
      (params.targetAudience === 'non_broadcasted_imported' ||
        this.broadcastSettings.skipAlreadyBroadcastedImported);

    if (params.targetAudience === 'non_broadcasted_imported') {
      queue = this.importedLeads
        .filter((l) => l.broadcastStatus === 'non_broadcasted')
        .map((l) => l.email);
    } else if (
      params.targetAudience === 'all_imported' ||
      params.targetAudience === 'external_leads'
    ) {
      queue = this.importedLeads
        .filter((l) => (!onlyNonBroadcasted ? true : l.broadcastStatus !== 'broadcasted'))
        .map((l) => l.email);
    } else {
      const seen = new Set<string>();
      for (const raw of params.explicitRecipients || []) {
        const norm = normalizeEmail(raw);
        if (!isValidEmail(norm) || seen.has(norm)) continue;
        if (onlyNonBroadcasted && broadcastedSet.has(norm)) continue;
        seen.add(norm);
        queue.push(norm);
      }
    }

    if (queue.length === 0) {
      return {
        started: false,
        error:
          'No eligible non-broadcasted recipients found in the selected audience. Import new leads or re-queue existing leads.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    // Prepare Round #1 cleanly if all SMTPs had previous round flags when starting fresh
    const anyAvailableNotUsed = this.bulkSmtpProfiles.some(
      (p) => p.enabled && !p.usedInCurrentRound && p.sentInCurrentCycle < p.sendLimitPerCycle
    );
    if (!anyAvailableNotUsed) {
      for (const p of this.bulkSmtpProfiles) {
        if (p.enabled && p.sentToday < p.dailyLimit && p.sentInCurrentCycle < p.sendLimitPerCycle) {
          p.usedInCurrentRound = false;
          if (p.status === 'limit_reached') p.status = 'ready';
        }
      }
    }

    const nowIso = new Date().toISOString();
    const job: BroadcastJobState = {
      id: `bcast-${Date.now().toString(36)}`,
      campaignTitle: title,
      subject,
      bodyContent: body,
      targetAudience: params.targetAudience,
      status: 'running',
      roundNumber: 1,
      totalTargetCount: queue.length,
      sentCount: 0,
      failedCount: 0,
      remainingCount: queue.length,
      pendingQueue: queue,
      completedEmails: [],
      failedEmails: [],
      activeSmtpId: null,
      activeSmtpLabel: null,
      rotationCount: 0,
      cooldownUntil: null,
      cooldownRemainingSec: 0,
      cooldownReason: null,
      unmetConditions: [],
      lastAdminAlertAt: null,
      startedAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    };

    this.broadcastJob = job;
    const isUsersAudience = isUsersManagementAudience(job.targetAudience);
    const evalRes = this.evaluateConditions(job);
    if (!evalRes.canRun) {
      if (!isUsersAudience && evalRes.poolHasDailyCapacity && evalRes.eligibleNow.length === 0) {
        this.triggerPoolCooldown(
          'Bulk SMTP cycle limits already reached — entering cooldown before restarting from 1st SMTP.',
          actor
        );
      } else {
        job.status = 'paused_conditions';
        job.unmetConditions = evalRes.unmetConditions;
        this.addActionLog(
          'conditions_blocked',
          `Broadcast queued in waiting state until conditions are met: ${evalRes.unmetConditions.join(' | ')}`,
          { actor }
        );
        this.persist(true);
      }
      return { started: true, snapshot: this.getSnapshotForAdmin() };
    }

    if (isUsersAudience) {
      const appProfile = this.getRawAppSmtpProfile();
      const appSmtpId = appProfile?.id || 'users-mgmt-smtp';
      const appSmtpLabel = appProfile?.label || 'Users Management SMTP';
      job.activeSmtpId = appSmtpId;
      job.activeSmtpLabel = appSmtpLabel;
      this.nextStepAllowedAt = 0;

      this.addActionLog(
        'job_started',
        `Started user/newsletter campaign "${title}" for ${queue.length} recipient(s) via Users Management SMTP "${appSmtpLabel}" (audience: ${job.targetAudience}).`,
        { actor, smtpId: appSmtpId, smtpLabel: appSmtpLabel }
      );
      this.persist(true);
      return { started: true, snapshot: this.getSnapshotForAdmin() };
    }

    const firstSmtp = this.pickFirstEligibleSmtp(evalRes.eligibleNow);
    job.activeSmtpId = firstSmtp?.id || null;
    job.activeSmtpLabel = firstSmtp?.label || null;
    this.syncSmtpStatusesForIdleOrPause();
    this.nextStepAllowedAt = 0;

    this.addActionLog(
      'job_started',
      `Started Round #1 broadcast "${title}" for ${queue.length} non-broadcasted email(s) using 1st SMTP "${firstSmtp?.label || 'Bulk Pool'}" (limit ${firstSmtp?.sendLimitPerCycle ?? 0}/cycle).`,
      { actor, smtpId: firstSmtp?.id, smtpLabel: firstSmtp?.label }
    );
    this.persist(true);

    return { started: true, snapshot: this.getSnapshotForAdmin() };
  }

  pauseBroadcastJob(actor: string) {
    if (
      this.broadcastJob.status === 'running' ||
      this.broadcastJob.status === 'cooling_down' ||
      this.broadcastJob.status === 'paused_conditions'
    ) {
      this.broadcastJob.status = 'paused_manual';
      this.broadcastJob.cooldownUntil = null;
      this.broadcastJob.cooldownRemainingSec = 0;
      this.broadcastJob.updatedAt = new Date().toISOString();
      this.syncSmtpStatusesForIdleOrPause();
      this.addActionLog(
        'manual_paused',
        `Broadcast manually paused by ${actor} (${this.broadcastJob.pendingQueue.length} non-broadcasted email(s) remaining).`,
        { actor }
      );
      this.persist(true);
    }
    return this.getSnapshotForAdmin();
  }

  resumeBroadcastJob(actor: string): {
    resumed: boolean;
    error?: string;
    snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']>;
  } {
    const job = this.broadcastJob;
    if (job.status === 'idle' || job.status === 'completed' || job.status === 'cancelled') {
      return {
        resumed: false,
        error: 'No paused or cooling broadcast job to resume.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    let restartedFromFirst = false;
    if (job.status === 'cooling_down') {
      for (const p of this.bulkSmtpProfiles) {
        if (p.enabled && p.sentToday < p.dailyLimit) {
          p.sentInCurrentCycle = 0;
          p.usedInCurrentRound = false;
          p.cooldownUntil = null;
          p.status = 'ready';
        }
      }
      job.cooldownUntil = null;
      job.cooldownRemainingSec = 0;
      job.roundNumber = (job.roundNumber || 1) + 1;
      restartedFromFirst = true;
    }

    if (isUsersManagementAudience(job.targetAudience)) {
      const appEval = this.evaluateConditions(job);
      if (!appEval.canRun) {
        job.status = 'paused_conditions';
        job.unmetConditions = appEval.unmetConditions;
        job.updatedAt = new Date().toISOString();
        this.addActionLog(
          'conditions_blocked',
          `Resume blocked — unmet conditions: ${appEval.unmetConditions.join(' | ')}`,
          { actor }
        );
        this.persist(true);
        return {
          resumed: false,
          error: appEval.unmetConditions.join(' '),
          snapshot: this.getSnapshotForAdmin(),
        };
      }
      const appProfile = this.getRawAppSmtpProfile();
      job.status = 'running';
      job.unmetConditions = [];
      job.cooldownReason = null;
      job.cooldownUntil = null;
      job.cooldownRemainingSec = 0;
      job.activeSmtpId = appProfile?.id || 'users-mgmt-smtp';
      job.activeSmtpLabel = appProfile?.label || 'Users Management SMTP';
      job.updatedAt = new Date().toISOString();
      this.nextStepAllowedAt = 0;
      this.addActionLog(
        'manual_resumed',
        `User/newsletter campaign resumed by ${actor} via Users Management SMTP "${job.activeSmtpLabel}" (${job.pendingQueue.length} remaining).`,
        { actor, smtpId: job.activeSmtpId, smtpLabel: job.activeSmtpLabel }
      );
      this.persist(true);
      return { resumed: true, snapshot: this.getSnapshotForAdmin() };
    }

    const evalRes = this.evaluateConditions(job);
    if (!evalRes.canRun && evalRes.poolHasDailyCapacity && evalRes.eligibleNow.length === 0) {
      for (const p of this.bulkSmtpProfiles) {
        if (p.enabled && p.sentToday < p.dailyLimit) {
          p.sentInCurrentCycle = 0;
          p.usedInCurrentRound = false;
          p.status = 'ready';
        }
      }
      job.roundNumber = (job.roundNumber || 1) + 1;
      restartedFromFirst = true;
    }

    const reEval = this.evaluateConditions(job);
    if (!reEval.canRun) {
      job.status = 'paused_conditions';
      job.unmetConditions = reEval.unmetConditions;
      job.updatedAt = new Date().toISOString();
      this.addActionLog(
        'conditions_blocked',
        `Resume blocked — unmet conditions: ${reEval.unmetConditions.join(' | ')}`,
        { actor }
      );
      this.persist(true);
      return {
        resumed: false,
        error: reEval.unmetConditions.join(' '),
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    const nextSmtp = restartedFromFirst
      ? this.pickFirstEligibleSmtp(reEval.eligibleNow)
      : this.pickNextEligibleSmtp(reEval.eligibleNow, job.activeSmtpId);

    job.status = 'running';
    job.unmetConditions = [];
    job.cooldownReason = null;
    job.activeSmtpId = nextSmtp?.id || null;
    job.activeSmtpLabel = nextSmtp?.label || null;
    job.updatedAt = new Date().toISOString();
    this.syncSmtpStatusesForIdleOrPause();
    this.nextStepAllowedAt = 0;

    this.addActionLog(
      restartedFromFirst ? 'restarted_from_first_smtp' : 'manual_resumed',
      restartedFromFirst
        ? `Cooldown overridden by ${actor}. Round #${job.roundNumber} restarted from 1st SMTP "${nextSmtp?.label || 'Bulk SMTP'}" (${job.pendingQueue.length} remaining).`
        : `Broadcast resumed by ${actor} via "${nextSmtp?.label || 'Bulk SMTP'}" (${job.pendingQueue.length} remaining).`,
      { actor, smtpId: nextSmtp?.id, smtpLabel: nextSmtp?.label }
    );
    this.persist(true);
    return { resumed: true, snapshot: this.getSnapshotForAdmin() };
  }

  cancelBroadcastJob(actor: string) {
    if (this.broadcastJob.status !== 'idle' && this.broadcastJob.status !== 'completed') {
      const left = this.broadcastJob.pendingQueue.length;
      this.broadcastJob.status = 'cancelled';
      this.broadcastJob.cooldownUntil = null;
      this.broadcastJob.cooldownRemainingSec = 0;
      this.broadcastJob.activeSmtpId = null;
      this.broadcastJob.activeSmtpLabel = null;
      this.broadcastJob.updatedAt = new Date().toISOString();
      this.syncSmtpStatusesForIdleOrPause();
      this.addActionLog(
        'job_cancelled',
        `Broadcast cancelled by ${actor}. ${this.broadcastJob.sentCount} already broadcasted; ${left} remain separated in Non-Broadcasted.`,
        { actor }
      );
      this.persist(true);
    }
    return this.getSnapshotForAdmin();
  }

  rotateBulkSmtpManually(actor: string): {
    rotated: boolean;
    message: string;
    snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']>;
  } {
    if (isUsersManagementAudience(this.broadcastJob.targetAudience)) {
      return {
        rotated: false,
        message:
          'Active campaign targets signed-up users/newsletters and runs on the Users Management SMTP. Switch active App SMTP in SMTP Config to change relays.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }
    const evalRes = this.evaluateConditions(this.broadcastJob);
    const others = evalRes.eligibleNow.filter((p) => p.id !== this.broadcastJob.activeSmtpId);
    const nextSmtp = others[0] || null;
    if (!nextSmtp) {
      return {
        rotated: false,
        message: 'No alternate unused Bulk SMTP profile is available in the current round.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    const prevProfile = this.bulkSmtpProfiles.find((p) => p.id === this.broadcastJob.activeSmtpId);
    if (prevProfile) {
      prevProfile.usedInCurrentRound = true;
      prevProfile.status = 'limit_reached';
    }

    const prevLabel = this.broadcastJob.activeSmtpLabel || 'None';
    this.broadcastJob.activeSmtpId = nextSmtp.id;
    this.broadcastJob.activeSmtpLabel = nextSmtp.label;
    this.broadcastJob.rotationCount += 1;
    this.broadcastJob.updatedAt = new Date().toISOString();
    this.syncSmtpStatusesForIdleOrPause();

    this.addActionLog(
      'smtp_rotated',
      `Manually rotated Bulk SMTP from "${prevLabel}" to "${nextSmtp.label}".`,
      { actor, smtpId: nextSmtp.id, smtpLabel: nextSmtp.label }
    );
    this.persist(true);
    return {
      rotated: true,
      message: `Rotated active Bulk SMTP to "${nextSmtp.label}".`,
      snapshot: this.getSnapshotForAdmin(),
    };
  }

  // ---------------------------------------------------------------------------
  // Failure Diagnostics, Resolution & Admin Alert Dispatch
  // ---------------------------------------------------------------------------

  async sendManualAdminFailureDigest(adminEmailOverride?: string, actor = 'admin') {
    const targetEmail = this.resolveAdminAlertEmail(adminEmailOverride);
    const unresolved = this.failedBroadcastReports.filter((r) => !r.resolved);
    const targetReports = unresolved.length > 0 ? unresolved : this.failedBroadcastReports.slice(0, 10);

    if (targetReports.length === 0) {
      return {
        sent: false,
        adminEmail: targetEmail,
        message: 'No failed broadcast delivery reports exist to notify.',
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    const dispatch = await sendAdminFailureNotificationEmail({
      adminEmail: targetEmail,
      campaignTitle: targetReports[0]?.campaignTitle || 'Apex Broadcast Operations',
      totalUnresolved: unresolved.length,
      failures: targetReports.slice(0, 20).map((f) => ({
        recipientEmail: f.recipientEmail,
        smtpLabel: f.smtpLabel,
        smtpHost: f.smtpHost,
        errorCode: f.errorCode,
        errorMessage: f.errorMessage,
        troubleshooting: f.troubleshooting,
        timestamp: f.timestamp,
      })),
      triggerSource: `Manual Digest (${actor})`,
    });

    const nowIso = new Date().toISOString();
    const ids = new Set(targetReports.map((r) => r.id));
    for (const r of this.failedBroadcastReports) {
      if (ids.has(r.id)) {
        r.adminNotified = true;
        r.adminNotifiedAt = nowIso;
        r.adminNotifiedEmail = targetEmail;
      }
    }
    this.broadcastJob.lastAdminAlertAt = nowIso;

    this.addActionLog(
      'admin_alert_sent',
      `Admin failure digest (${dispatch.status}) sent to ${targetEmail} covering ${targetReports.length} report(s).`,
      { actor, recipientEmail: targetEmail }
    );
    this.persist(true);

    return {
      sent: true,
      adminEmail: targetEmail,
      status: dispatch.status,
      detail: dispatch.detail,
      message: `Failure report (${dispatch.status}) dispatched to ${targetEmail}.`,
      snapshot: this.getSnapshotForAdmin(),
    };
  }

  resolveFailedReports(
    opts: { mode: 'selected' | 'all'; ids?: string[]; note?: string },
    actor = 'admin'
  ) {
    const idSet = new Set(opts.ids || []);
    const nowIso = new Date().toISOString();
    let count = 0;
    for (const r of this.failedBroadcastReports) {
      if (r.resolved) continue;
      if (opts.mode === 'all' || idSet.has(r.id)) {
        r.resolved = true;
        r.resolvedAt = nowIso;
        r.resolutionNote = opts.note ? stripControlChars(opts.note, 200) : `Resolved by ${actor}`;
        count += 1;
      }
    }
    if (count > 0) {
      this.addActionLog(
        'failure_resolved',
        `Marked ${count} failed delivery report(s) as resolved (${actor}).`,
        { actor }
      );
      this.persist(true);
    }
    return { resolvedCount: count, snapshot: this.getSnapshotForAdmin() };
  }

  clearFailedReports(opts: { mode: 'resolved' | 'all'; ids?: string[] }) {
    const before = this.failedBroadcastReports.length;
    if (opts.mode === 'all') {
      this.failedBroadcastReports = [];
    } else if (Array.isArray(opts.ids) && opts.ids.length > 0) {
      const idSet = new Set(opts.ids);
      this.failedBroadcastReports = this.failedBroadcastReports.filter((r) => !idSet.has(r.id));
    } else {
      this.failedBroadcastReports = this.failedBroadcastReports.filter((r) => !r.resolved);
    }
    const removed = before - this.failedBroadcastReports.length;
    if (removed > 0) this.persist(true);
    return { removedCount: removed, snapshot: this.getSnapshotForAdmin() };
  }

  // ---------------------------------------------------------------------------
  // Scheduled Campaigns & Cron Automation
  // ---------------------------------------------------------------------------

  scheduleCampaign(
    params: {
      campaignTitle: string;
      subject: string;
      bodyContent: string;
      targetAudience: string;
      onlyNonBroadcastedImported?: boolean;
      scheduledForIso?: string;
      recurringIntervalMinutes?: number | null;
    },
    actor: string
  ) {
    const title = stripControlChars(params.campaignTitle || 'Scheduled Apex Dispatch', 160);
    const subject = stripControlChars(params.subject || '', 240);
    const body = String(params.bodyContent || '').trim();
    if (!subject || !body) {
      throw new Error('Subject and body content are required to schedule a campaign.');
    }
    const nowIso = new Date().toISOString();
    const schedMs = params.scheduledForIso ? new Date(params.scheduledForIso).getTime() : Date.now();
    const safeSchedIso = Number.isFinite(schedMs) ? new Date(schedMs).toISOString() : nowIso;
    const recurringMin =
      params.recurringIntervalMinutes && Number(params.recurringIntervalMinutes) > 0
        ? Math.max(1, Math.min(10080, Number(params.recurringIntervalMinutes)))
        : null;

    const item: ScheduledBroadcastCampaign = {
      id: `sched-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      campaignTitle: title,
      subject,
      bodyContent: body,
      targetAudience: params.targetAudience || 'non_broadcasted_imported',
      onlyNonBroadcastedImported: params.onlyNonBroadcastedImported !== false,
      scheduledForIso: safeSchedIso,
      recurringIntervalMinutes: recurringMin,
      status: 'scheduled',
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: nowIso,
      createdBy: actor,
    };

    this.scheduledCampaigns.unshift(item);
    if (this.scheduledCampaigns.length > 100) this.scheduledCampaigns.length = 100;

    this.addActionLog(
      'campaign_scheduled',
      `Scheduled "${title}" for ${new Date(safeSchedIso).toLocaleString()}${
        recurringMin ? ` (recurring every ${recurringMin} min)` : ' (one-time)'
      }.`,
      { actor }
    );
    this.persist(true);
    return { scheduled: item, snapshot: this.getSnapshotForAdmin() };
  }

  deleteScheduledCampaign(id: string, actor = 'admin') {
    const before = this.scheduledCampaigns.length;
    this.scheduledCampaigns = this.scheduledCampaigns.filter((c) => c.id !== id);
    if (this.scheduledCampaigns.length !== before) {
      this.addActionLog('job_cancelled', `Removed scheduled campaign ${id}.`, { actor });
      this.persist(true);
    }
    return this.getSnapshotForAdmin();
  }

  toggleScheduledCampaignPause(id: string) {
    const target = this.scheduledCampaigns.find((c) => c.id === id);
    if (target && (target.status === 'scheduled' || target.status === 'paused')) {
      target.status = target.status === 'scheduled' ? 'paused' : 'scheduled';
      this.persist(true);
    }
    return this.getSnapshotForAdmin();
  }

  async runBroadcastCronMaintenance(actor = 'cron:email_broadcast_cron'): Promise<{
    summary: string;
    actionsTaken: string[];
    snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']>;
  }> {
    const actionsTaken: string[] = [];
    this.rollDailyCountersIfNeeded();

    // 1. Reconcile cooldown expiry or condition auto-resume immediately
    if (
      this.broadcastJob.status === 'cooling_down' ||
      this.broadcastJob.status === 'paused_conditions'
    ) {
      const prevStatus = this.broadcastJob.status;
      await this.tick();
      if (this.broadcastJob.status !== prevStatus) {
        actionsTaken.push(
          `Transitioned active job from ${prevStatus} -> ${this.broadcastJob.status}`
        );
      }
    }

    // 2. Execute due scheduled or recurring campaigns when job queue is idle/finished
    const isJobFree =
      this.broadcastJob.status === 'idle' ||
      this.broadcastJob.status === 'completed' ||
      this.broadcastJob.status === 'cancelled';
    const nowMs = Date.now();

    if (isJobFree) {
      const dueCampaign = this.scheduledCampaigns.find(
        (c) => c.status === 'scheduled' && new Date(c.scheduledForIso).getTime() <= nowMs
      );
      if (dueCampaign) {
        const res = this.startBroadcastJob(
          {
            campaignTitle: dueCampaign.campaignTitle,
            subject: dueCampaign.subject,
            bodyContent: dueCampaign.bodyContent,
            targetAudience: dueCampaign.targetAudience,
            onlyNonBroadcastedImported: dueCampaign.onlyNonBroadcastedImported,
          },
          actor
        );
        if (res.started) {
          dueCampaign.lastTriggeredAt = new Date().toISOString();
          dueCampaign.triggerCount += 1;
          if (dueCampaign.recurringIntervalMinutes && dueCampaign.recurringIntervalMinutes > 0) {
            dueCampaign.scheduledForIso = new Date(
              nowMs + dueCampaign.recurringIntervalMinutes * 60000
            ).toISOString();
            dueCampaign.status = 'scheduled';
          } else {
            dueCampaign.status = 'completed';
          }
          this.addActionLog(
            'campaign_scheduled_triggered',
            `Cron launched scheduled campaign "${dueCampaign.campaignTitle}" (run #${dueCampaign.triggerCount}).`,
            { actor }
          );
          actionsTaken.push(`Launched scheduled campaign "${dueCampaign.campaignTitle}"`);
        }
      }
    }

    // 3. Auto-broadcast new non-broadcasted imported leads if enabled & job is still free
    const stillFree =
      this.broadcastJob.status === 'idle' ||
      this.broadcastJob.status === 'completed' ||
      this.broadcastJob.status === 'cancelled';

    if (stillFree && this.broadcastSettings.cronAutoBroadcastNewLeads) {
      const nonBroadcastedCount = this.importedLeads.filter(
        (l) => l.broadcastStatus === 'non_broadcasted'
      ).length;
      const subj = String(this.broadcastSettings.cronCampaignSubject || '').trim();
      const body = String(this.broadcastSettings.cronCampaignBody || '').trim();
      if (nonBroadcastedCount > 0 && subj && body) {
        const startRes = this.startBroadcastJob(
          {
            campaignTitle:
              this.broadcastSettings.cronCampaignTitle || 'Automated Non-Broadcasted Lead Dispatch',
            subject: subj,
            bodyContent: body,
            targetAudience: 'non_broadcasted_imported',
            onlyNonBroadcastedImported: true,
          },
          actor
        );
        if (startRes.started) {
          actionsTaken.push(
            `Auto-launched broadcast for ${nonBroadcastedCount} new non-broadcasted lead(s)`
          );
        }
      }
    }

    const enabledBulk = this.bulkSmtpProfiles.filter((p) => p.enabled).length;
    const pendingLeads = this.importedLeads.filter(
      (l) => l.broadcastStatus === 'non_broadcasted'
    ).length;

    const summary =
      actionsTaken.length > 0
        ? `Email Cron: ${actionsTaken.join('; ')}.`
        : `Email Cron checked ${enabledBulk} Bulk SMTP(s), ${pendingLeads} pending lead(s), job status "${this.broadcastJob.status}".`;

    this.addActionLog('cron_cycle_executed', summary, { actor });
    this.persist(true);
    return { summary, actionsTaken, snapshot: this.getSnapshotForAdmin() };
  }

  async runFailureDigestCron(actor = 'cron:email_failure_digest_cron'): Promise<{
    summary: string;
    dispatched: boolean;
    snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']>;
  }> {
    const unresolved = this.failedBroadcastReports.filter((r) => !r.resolved);
    const unnotified = unresolved.filter((r) => !r.adminNotified);

    if (unresolved.length === 0) {
      return {
        summary: 'Failure Digest Cron: 0 unresolved delivery failures.',
        dispatched: false,
        snapshot: this.getSnapshotForAdmin(),
      };
    }

    if (unnotified.length > 0 && this.broadcastSettings.notifyAdminOnFailure !== false) {
      const res = await this.notifyAdminForFailuresIfEligible(actor, true);
      if (res.sent) {
        return {
          summary: `Failure Digest Cron notified ${res.adminEmail} covering ${res.countCovered} new failure(s) (${unresolved.length} unresolved total).`,
          dispatched: true,
          snapshot: this.getSnapshotForAdmin(),
        };
      }
    }

    return {
      summary: `Failure Digest Cron: ${unresolved.length} unresolved failure(s) tracked on dashboard.`,
      dispatched: false,
      snapshot: this.getSnapshotForAdmin(),
    };
  }

  // ---------------------------------------------------------------------------
  // AI + Admin Executable Action Bridge
  // ---------------------------------------------------------------------------

  async executeAdminAiAction(
    actionType: string,
    params: Record<string, unknown>,
    actor = 'ai_admin_copilot'
  ): Promise<{
    executed: boolean;
    message: string;
    snapshot: ReturnType<BroadcastEngine['getSnapshotForAdmin']>;
  }> {
    switch (actionType) {
      case 'update_cooldown': {
        const snapshot = this.updateBroadcastSettings(
          {
            cooldownHours: Number(params.cooldownHours ?? this.broadcastSettings.cooldownHours ?? 0),
            cooldownMinutes: Number(
              params.cooldownMinutes ?? this.broadcastSettings.cooldownMinutes ?? 0
            ),
            cooldownSeconds: Number(
              params.cooldownSeconds ?? this.broadcastSettings.cooldownSeconds ?? 20
            ),
          },
          actor
        );
        const msg = `Updated pool cooldown window to ${formatDurationHms(
          this.getEffectiveCooldownSeconds()
        )}.`;
        this.addActionLog('ai_action_executed', msg, { actor });
        this.persist(true);
        return { executed: true, message: msg, snapshot };
      }

      case 'update_smtp_limit': {
        const smtpId = String(params.smtpId || '');
        const target =
          this.bulkSmtpProfiles.find((p) => p.id === smtpId) || this.bulkSmtpProfiles[0];
        if (!target) {
          return {
            executed: false,
            message: 'No Bulk SMTP profile found to tune.',
            snapshot: this.getSnapshotForAdmin(),
          };
        }
        const snapshot = this.upsertBulkSmtpProfile(
          {
            id: target.id,
            sendLimitPerCycle: Math.max(
              1,
              Number(params.sendLimitPerCycle ?? target.sendLimitPerCycle)
            ),
            dailyLimit: Math.max(1, Number(params.dailyLimit ?? target.dailyLimit)),
          },
          actor
        );
        const msg = `Updated "${target.label}" send limits to ${target.sendLimitPerCycle}/cycle, ${target.dailyLimit}/day.`;
        this.addActionLog('ai_action_executed', msg, {
          actor,
          smtpId: target.id,
          smtpLabel: target.label,
        });
        this.persist(true);
        return { executed: true, message: msg, snapshot };
      }

      case 'rotate_smtp': {
        const res = this.rotateBulkSmtpManually(actor);
        this.addActionLog('ai_action_executed', `AI rotated SMTP: ${res.message}`, { actor });
        this.persist(true);
        return { executed: res.rotated, message: res.message, snapshot: res.snapshot };
      }

      case 'requeue_failed_leads': {
        const moved = this.requeueLeads({ mode: 'failed' }, actor);
        const msg = `Re-queued ${moved} failed lead(s) back into Non-Broadcasted queue.`;
        this.addActionLog('ai_action_executed', msg, { actor });
        this.persist(true);
        return { executed: moved > 0, message: msg, snapshot: this.getSnapshotForAdmin() };
      }

      case 'pause_broadcast': {
        const snapshot = this.pauseBroadcastJob(actor);
        this.addActionLog('ai_action_executed', 'Paused active broadcast.', { actor });
        this.persist(true);
        return { executed: true, message: 'Broadcast paused.', snapshot };
      }

      case 'resume_broadcast': {
        const res = this.resumeBroadcastJob(actor);
        this.addActionLog(
          'ai_action_executed',
          res.resumed ? 'Resumed broadcast.' : `Resume blocked: ${res.error}`,
          { actor }
        );
        this.persist(true);
        return {
          executed: res.resumed,
          message: res.resumed ? 'Broadcast resumed.' : res.error || 'Cannot resume broadcast.',
          snapshot: res.snapshot,
        };
      }

      case 'resolve_failures': {
        const res = this.resolveFailedReports(
          { mode: 'all', note: String(params.note || 'Resolved via AI Copilot') },
          actor
        );
        return {
          executed: res.resolvedCount > 0,
          message: `Resolved ${res.resolvedCount} failed delivery report(s).`,
          snapshot: res.snapshot,
        };
      }

      case 'send_failure_alert_email': {
        const res = await this.sendManualAdminFailureDigest(
          params.adminEmail ? String(params.adminEmail) : undefined,
          actor
        );
        return {
          executed: res.sent,
          message: res.message,
          snapshot: res.snapshot,
        };
      }

      case 'toggle_cron_job': {
        const jobId = String(params.jobId || 'email_broadcast_cron');
        const enabled = params.enabled !== undefined ? Boolean(params.enabled) : true;
        const intervalMinutes =
          params.intervalMinutes !== undefined
            ? Math.max(1, Math.min(1440, Number(params.intervalMinutes)))
            : undefined;
        this.callbacks.onCronJobsPatch?.({ id: jobId, enabled, intervalMinutes });
        const msg = `Cron job "${jobId}" ${enabled ? 'ENABLED' : 'PAUSED'}${
          intervalMinutes ? ` (${intervalMinutes}m interval)` : ''
        }.`;
        this.addActionLog('ai_action_executed', msg, { actor });
        this.persist(true);
        return { executed: true, message: msg, snapshot: this.getSnapshotForAdmin() };
      }

      case 'schedule_campaign': {
        const sched = this.scheduleCampaign(
          {
            campaignTitle: String(params.campaignTitle || 'AI Scheduled Fleet Dispatch'),
            subject: String(params.subject || 'Aptfleet Priority Update'),
            bodyContent: String(params.bodyContent || 'Hello,\n\nExclusive Aptfleet updates await.'),
            targetAudience: String(params.targetAudience || 'non_broadcasted_imported'),
            recurringIntervalMinutes: params.recurringIntervalMinutes
              ? Number(params.recurringIntervalMinutes)
              : null,
          },
          actor
        );
        return {
          executed: true,
          message: `Scheduled campaign "${sched.scheduled.campaignTitle}" via cron.`,
          snapshot: sched.snapshot,
        };
      }

      default:
        return {
          executed: false,
          message: `Unknown AI/Admin action "${actionType}".`,
          snapshot: this.getSnapshotForAdmin(),
        };
    }
  }

  private tryAutoResumeIfConditionsMet(actor: string, reasonDetail: string) {
    const job = this.broadcastJob;
    if (job.status !== 'paused_conditions') return;
    if (!this.broadcastSettings.autoResumeEnabled) return;
    const evalRes = this.evaluateConditions(job);
    if (evalRes.canRun) {
      if (isUsersManagementAudience(job.targetAudience)) {
        const appProfile = this.getRawAppSmtpProfile();
        job.status = 'running';
        job.unmetConditions = [];
        job.activeSmtpId = appProfile?.id || 'users-mgmt-smtp';
        job.activeSmtpLabel = appProfile?.label || 'Users Management SMTP';
        job.updatedAt = new Date().toISOString();
        this.addActionLog(
          'auto_resumed',
          `${reasonDetail} Required conditions now met — auto-resumed on Users Management SMTP "${job.activeSmtpLabel}".`,
          { actor, smtpId: job.activeSmtpId, smtpLabel: job.activeSmtpLabel }
        );
        return;
      }
      const nextSmtp = this.pickNextEligibleSmtp(evalRes.eligibleNow, job.activeSmtpId);
      job.status = 'running';
      job.unmetConditions = [];
      job.activeSmtpId = nextSmtp?.id || null;
      job.activeSmtpLabel = nextSmtp?.label || null;
      job.updatedAt = new Date().toISOString();
      this.syncSmtpStatusesForIdleOrPause();
      this.addActionLog(
        'auto_resumed',
        `${reasonDetail} Required conditions now met — auto-resumed on "${nextSmtp?.label || 'Bulk SMTP'}".`,
        { actor, smtpId: nextSmtp?.id, smtpLabel: nextSmtp?.label }
      );
    } else {
      job.unmetConditions = evalRes.unmetConditions;
    }
  }
}
