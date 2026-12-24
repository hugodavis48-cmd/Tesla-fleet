import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  BellRing,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  ListChecks,
  Mail,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Timer,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import {
  AppSmtpProfile,
  BroadcastActionEvent,
  BroadcastJobState,
  BroadcastSettingsConfig,
  BulkSmtpProfile,
  CronDispatchedEmail,
  CronJobId,
  EmailCampaign,
  EmailTemplate,
  FailedBroadcastReport,
  ImportedEmailLead,
  NewsletterSubscriber,
  ScheduledBroadcastCampaign,
  TestEmailResult,
} from '../types';
import { AdminNewsletterManager } from './AdminNewsletterManager';

export type SuiteSubTab =
  | 'broadcast'
  | 'smtp'
  | 'leads'
  | 'automation'
  | 'failures'
  | 'tracking'
  | 'newsletter';

interface AdminEmailMarketingSuiteProps {
  prebuiltTemplates: EmailTemplate[];
  initialSubTab?: SuiteSubTab;
  onClearInitialSubTab?: () => void;
  onFailureSummaryChanged?: () => void;
}

type LeadSegmentTab = 'all' | 'non_broadcasted' | 'broadcasted' | 'failed';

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
  adminAlertEmail: '',
  notifyAdminOnFailure: true,
  adminAlertMinFailures: 1,
  cronAutoBroadcastNewLeads: false,
  cronAutoRotateAndResume: true,
  cronAutoBroadcastIntervalMinutes: 30,
  cronCampaignTitle: 'Aptfleet Automated Dispatch',
  cronCampaignSubject: 'Exclusive Aptfleet Owner & Fleet Update',
  cronCampaignBody: '',
  aiAutoOptimizeEnabled: false,
};

function formatHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0 || h > 0) parts.push(`${m}m`);
  parts.push(`${sec}s`);
  return parts.join(' ');
}

function getEffectiveCooldownSec(cfg: Partial<BroadcastSettingsConfig>): number {
  const h = Math.max(0, Number(cfg.cooldownHours || 0));
  const m = Math.max(0, Number(cfg.cooldownMinutes || 0));
  const s = Math.max(0, Number(cfg.cooldownSeconds || 0));
  return Math.max(5, h * 3600 + m * 60 + s);
}

const EMPTY_BULK_FORM: Partial<BulkSmtpProfile> = {
  label: '',
  host: '',
  port: 587,
  secure: false,
  username: '',
  password: '',
  fromName: 'Aptfleet Campaigns',
  fromEmail: '',
  replyTo: '',
  enabled: true,
  priority: 1,
  sendLimitPerCycle: 25,
  dailyLimit: 500,
};

const EMPTY_APP_SMTP_FORM: Partial<AppSmtpProfile> = {
  label: 'App Transactional Relay',
  host: '',
  port: 587,
  secure: false,
  username: '',
  password: '',
  fromName: 'Aptfleet Concierge',
  fromEmail: 'support@aptfleet.store',
  replyTo: 'support@aptfleet.store',
  enabled: true,
};

export const AdminEmailMarketingSuite: React.FC<AdminEmailMarketingSuiteProps> = ({
  prebuiltTemplates,
  initialSubTab,
  onClearInitialSubTab,
  onFailureSummaryChanged,
}) => {
  const {
    allUsers,
    newsletterSubscribers,
    emailCampaigns: contextCampaigns,
    currentUser,
    sessionToken,
    showToast,
    importEmailList,
    cronJobsConfig,
    updateCronJobsConfig,
    runCronJobById,
    toggleCronJobEnabled,
    refreshCronStatus,
    syncExternalMailerUpdates,
  } = useApp();

  const [subTab, setSubTab] = useState<SuiteSubTab>(initialSubTab || 'broadcast');
  const [isLoadingState, setIsLoadingState] = useState(false);

  // Server-backed Multi-SMTP & Broadcast State
  const [appSmtpProfiles, setAppSmtpProfiles] = useState<AppSmtpProfile[]>([]);
  const [activeAppSmtpId, setActiveAppSmtpId] = useState<string>('app-smtp-primary');
  const [bulkSmtpProfiles, setBulkSmtpProfiles] = useState<BulkSmtpProfile[]>([]);
  const [broadcastSettings, setBroadcastSettings] = useState<BroadcastSettingsConfig>(
    DEFAULT_BROADCAST_SETTINGS
  );
  const [importedLeads, setImportedLeads] = useState<ImportedEmailLead[]>([]);
  const [broadcastJob, setBroadcastJob] = useState<BroadcastJobState | null>(null);
  const [actionLogs, setActionLogs] = useState<BroadcastActionEvent[]>([]);
  const [serverCampaigns, setServerCampaigns] = useState<EmailCampaign[]>([]);
  const [mailerLogs, setMailerLogs] = useState<CronDispatchedEmail[]>([]);
  const [failedReports, setFailedReports] = useState<FailedBroadcastReport[]>([]);
  const [failureStats, setFailureStats] = useState<{
    total: number;
    unresolved: number;
    resolved: number;
    unnotified: number;
    adminAlertEmail: string;
  }>({
    total: 0,
    unresolved: 0,
    resolved: 0,
    unnotified: 0,
    adminAlertEmail: '',
  });
  const [scheduledCampaigns, setScheduledCampaigns] = useState<ScheduledBroadcastCampaign[]>([]);
  const [smtpEnvSummary, setSmtpEnvSummary] = useState<{
    configured: boolean;
    host: string;
    port: number;
    secure: boolean;
    fromEmail: string;
  } | null>(null);

  // App SMTP Editor & Test
  const [selectedAppProfileId, setSelectedAppProfileId] = useState<string>('app-smtp-primary');
  const [appSmtpForm, setAppSmtpForm] = useState<Partial<AppSmtpProfile>>(EMPTY_APP_SMTP_FORM);
  const [isCreatingAppSmtp, setIsCreatingAppSmtp] = useState(false);
  const [isSavingAppSmtp, setIsSavingAppSmtp] = useState(false);
  const [testRecipient, setTestRecipient] = useState(currentUser?.email || 'admin@aptfleet.store');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<TestEmailResult | null>(null);

  // Bulk SMTP Editor & Test
  const [editingBulkId, setEditingBulkId] = useState<string | null>(null);
  const [isAddingBulkSmtp, setIsAddingBulkSmtp] = useState(false);
  const [bulkForm, setBulkForm] = useState<Partial<BulkSmtpProfile>>(EMPTY_BULK_FORM);
  const [isSavingBulkSmtp, setIsSavingBulkSmtp] = useState(false);
  const [testingBulkId, setTestingBulkId] = useState<string | null>(null);

  // Broadcast Policy Settings Draft
  const [policyDraft, setPolicyDraft] = useState<BroadcastSettingsConfig>(
    DEFAULT_BROADCAST_SETTINGS
  );
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);

  // Cron Automation & Scheduled Campaigns State
  const [cronIntervalsDraft, setCronIntervalsDraft] = useState<Record<string, number>>({});
  const [isRunningCronNow, setIsRunningCronNow] = useState(false);
  const [scheduleTitle, setScheduleTitle] = useState('Scheduled Non-Broadcasted Lead Blast');
  const [scheduleSubject, setScheduleSubject] = useState(
    prebuiltTemplates[0]?.subject || '⚡ Priority Aptfleet VIP Invitation'
  );
  const [scheduleBody, setScheduleBody] = useState(prebuiltTemplates[0]?.content || '');
  const [scheduleAudience, setScheduleAudience] = useState('non_broadcasted_imported');
  const [scheduleOnlyNonBroadcasted, setScheduleOnlyNonBroadcasted] = useState(true);
  const [scheduleForLocal, setScheduleForLocal] = useState('');
  const [scheduleRecurringMin, setScheduleRecurringMin] = useState<number>(0);
  const [isCreatingSchedule, setIsCreatingSchedule] = useState(false);

  // Failure Alerting & Resolution Controls
  const [isNotifyingAdmin, setIsNotifyingAdmin] = useState(false);
  const [isResolvingFailures, setIsResolvingFailures] = useState(false);

  // Campaign Composer & AI Copywriter
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate>(prebuiltTemplates[0]);
  const [campaignTitle, setCampaignTitle] = useState(prebuiltTemplates[0]?.name || 'Aptfleet Dispatch');
  const [campaignSubject, setCampaignSubject] = useState(prebuiltTemplates[0]?.subject || '');
  const [campaignContent, setCampaignContent] = useState(prebuiltTemplates[0]?.content || '');
  const [campaignAudience, setCampaignAudience] = useState<string>('non_broadcasted_imported');
  const [campaignInterestFilter, setCampaignInterestFilter] = useState<
    NewsletterSubscriber['interestCategory'] | 'All'
  >('All');
  const [onlyNonBroadcastedImported, setOnlyNonBroadcastedImported] = useState(true);
  const [isStartingBroadcast, setIsStartingBroadcast] = useState(false);

  const [aiPrompt, setAiPrompt] = useState(
    'Write an exclusive invitation highlighting 20% off Cybertruck Satin Stealth wraps and fleet staking yields.'
  );
  const [aiTone, setAiTone] = useState('Luxury & High-Octane');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    subject: string;
    previewText: string;
    body: string;
    optimalSendTip?: string;
  } | null>(null);

  // Gemini AI Broadcast Ops Copilot
  const [aiQuestion, setAiQuestion] = useState(
    'Analyze delivery failures, optimize multi-SMTP rotation limits & H/M/S cooldowns, and recommend automation actions.'
  );
  const [isRunningAiCopilot, setIsRunningAiCopilot] = useState(false);
  const [aiCopilotError, setAiCopilotError] = useState<string | null>(null);
  const [aiCopilotResult, setAiCopilotResult] = useState<{
    healthGrade: string;
    summary: string;
    rootCauseAnalysis: string[];
    recommendedActions: {
      title: string;
      rationale: string;
      actionType: string;
      params: Record<string, unknown>;
      riskLevel: string;
    }[];
    modelUsed?: string;
  } | null>(null);
  const [executingAiActionIdx, setExecutingAiActionIdx] = useState<number | null>(null);

  // Imported Leads Manager
  const [leadSegment, setLeadSegment] = useState<LeadSegmentTab>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [rawLeadsInput, setRawLeadsInput] = useState('');
  const [isImportingLeads, setIsImportingLeads] = useState(false);
  const [selectedLeadEmails, setSelectedLeadEmails] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tracking Filters
  const [logActionFilter, setLogActionFilter] = useState<string>('all');
  const [logSearch, setLogSearch] = useState('');
  const [confirmClearSegment, setConfirmClearSegment] = useState<LeadSegmentTab | null>(null);

  // Local 1-second tick for live cooldown countdown smoothness
  const [localCooldownSec, setLocalCooldownSec] = useState(0);

  const authHeaders = useCallback(
    (json = true): Record<string, string> => {
      const tok = sessionToken || getMemorySessionToken();
      return {
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
      };
    },
    [sessionToken]
  );

  // Deep-link sync from AdminDashboard failure alert banner or Users SMTP link
  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  // Keep cron intervals draft synced immediately when cronJobsConfig changes across pages
  useEffect(() => {
    setCronIntervalsDraft((prev) => {
      const next = { ...prev };
      for (const job of cronJobsConfig) {
        next[job.id] = job.intervalMinutes;
      }
      return next;
    });
  }, [cronJobsConfig]);

  const applyServerSnapshot = useCallback(
    (data: any) => {
      if (!data || typeof data !== 'object') return;
      if (Array.isArray(data.appSmtpProfiles)) {
        setAppSmtpProfiles(data.appSmtpProfiles);
      }
      if (typeof data.activeAppSmtpId === 'string') {
        setActiveAppSmtpId(data.activeAppSmtpId);
      }
      if (Array.isArray(data.bulkSmtpProfiles)) {
        setBulkSmtpProfiles(data.bulkSmtpProfiles);
      }
      if (data.broadcastSettings && typeof data.broadcastSettings === 'object') {
        setBroadcastSettings(data.broadcastSettings);
        setPolicyDraft((prev) => ({ ...prev, ...data.broadcastSettings }));
      }
      if (Array.isArray(data.importedLeads)) {
        setImportedLeads(data.importedLeads);
      }
      if (data.broadcastJob && typeof data.broadcastJob === 'object') {
        setBroadcastJob(data.broadcastJob);
        setLocalCooldownSec(Number(data.broadcastJob.cooldownRemainingSec || 0));
      }
      if (Array.isArray(data.broadcastActionLogs)) {
        setActionLogs(data.broadcastActionLogs);
      }
      if (Array.isArray(data.emailCampaigns)) {
        setServerCampaigns(data.emailCampaigns);
      }
      if (Array.isArray(data.failedBroadcastReports)) {
        setFailedReports(data.failedBroadcastReports);
      }
      if (data.failureStats && typeof data.failureStats === 'object') {
        setFailureStats(data.failureStats);
        onFailureSummaryChanged?.();
      }
      if (Array.isArray(data.scheduledCampaigns)) {
        setScheduledCampaigns(data.scheduledCampaigns);
      }
      if (data.smtpSummary) {
        setSmtpEnvSummary(data.smtpSummary);
      }

      // Immediate cross-page state propagation into AppContext without page reload
      const patch: {
        smtpConfig?: any;
        importedEmails?: string[];
        emailCampaigns?: EmailCampaign[];
        cronJobs?: any[];
      } = {};
      if (Array.isArray(data.appSmtpProfiles)) {
        const activeId = data.activeAppSmtpId || activeAppSmtpId;
        const primary =
          data.appSmtpProfiles.find((p: AppSmtpProfile) => p.id === activeId) ||
          data.appSmtpProfiles[0];
        if (primary) {
          patch.smtpConfig = {
            host: primary.host,
            port: primary.port,
            secure: primary.secure,
            username: primary.username,
            password: '',
            hasPassword: Boolean(primary.hasPassword),
            fromName: primary.fromName,
            fromEmail: primary.fromEmail,
            replyTo: primary.replyTo,
            enabled: primary.enabled,
            bulkSmtpProfiles: Array.isArray(data.bulkSmtpProfiles)
              ? data.bulkSmtpProfiles
              : undefined,
            broadcastSettings: data.broadcastSettings || undefined,
          };
        }
      }
      if (Array.isArray(data.importedLeads)) {
        patch.importedEmails = data.importedLeads.map((l: ImportedEmailLead) => l.email);
      }
      if (Array.isArray(data.emailCampaigns)) {
        patch.emailCampaigns = data.emailCampaigns;
      }
      if (Array.isArray(data.jobs)) {
        patch.cronJobs = data.jobs;
      }
      if (
        patch.smtpConfig ||
        patch.importedEmails ||
        patch.emailCampaigns ||
        patch.cronJobs
      ) {
        syncExternalMailerUpdates(patch);
      }
    },
    [activeAppSmtpId, onFailureSummaryChanged, syncExternalMailerUpdates]
  );

  const fetchSuiteState = useCallback(
    async (quiet = false) => {
      if (!quiet) setIsLoadingState(true);
      try {
        const [stateRes, logsRes] = await Promise.all([
          fetch('/api/mailer/state', {
            credentials: 'include',
            headers: authHeaders(false),
          }),
          fetch('/api/mailer/logs', {
            credentials: 'include',
            headers: authHeaders(false),
          }),
        ]);
        if (stateRes.ok) {
          const data = await stateRes.json();
          applyServerSnapshot(data);
        }
        if (logsRes.ok) {
          const logData = await logsRes.json();
          if (Array.isArray(logData.logs)) setMailerLogs(logData.logs);
          if (logData.smtpSummary) setSmtpEnvSummary(logData.smtpSummary);
        }
      } catch {
        // non-fatal
      } finally {
        if (!quiet) setIsLoadingState(false);
      }
    },
    [authHeaders, applyServerSnapshot]
  );

  useEffect(() => {
    void fetchSuiteState(false);
  }, [fetchSuiteState]);

  // Listen for live SSE sync notifications affecting SMTP or email broadcasts
  useEffect(() => {
    const onLiveSync = (evt: Event) => {
      const detail = (evt as CustomEvent<{ scopes?: string[] }>).detail;
      const scopes = Array.isArray(detail?.scopes) ? detail.scopes : [];
      if (scopes.includes('smtp')) {
        void fetchSuiteState(true);
      }
    };
    window.addEventListener('apex:live-sync', onLiveSync);
    return () => window.removeEventListener('apex:live-sync', onLiveSync);
  }, [fetchSuiteState]);

  // Keep App SMTP editor synced with selected profile when not creating new
  useEffect(() => {
    if (isCreatingAppSmtp || appSmtpProfiles.length === 0) return;
    const target =
      appSmtpProfiles.find((p) => p.id === selectedAppProfileId) ||
      appSmtpProfiles.find((p) => p.id === activeAppSmtpId) ||
      appSmtpProfiles[0];
    if (target) {
      setSelectedAppProfileId(target.id);
      setAppSmtpForm({
        ...target,
        password: target.hasPassword ? '••••••••' : '',
      });
    }
  }, [appSmtpProfiles, activeAppSmtpId, selectedAppProfileId, isCreatingAppSmtp]);

  // Live polling while broadcast job is running, cooling down, or waiting on conditions
  const jobActiveStatus = broadcastJob?.status;
  useEffect(() => {
    if (
      jobActiveStatus !== 'running' &&
      jobActiveStatus !== 'cooling_down' &&
      jobActiveStatus !== 'paused_conditions'
    ) {
      return;
    }
    const poll = setInterval(() => {
      void fetchSuiteState(true);
    }, 1500);
    return () => clearInterval(poll);
  }, [jobActiveStatus, fetchSuiteState]);

  // Smooth 1s countdown while cooling_down
  useEffect(() => {
    if (broadcastJob?.status !== 'cooling_down') return;
    const timer = setInterval(() => {
      setLocalCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [broadcastJob?.status]);

  // Derived auto-separated counts
  const leadStats = useMemo(() => {
    let nonBroadcasted = 0;
    let broadcasted = 0;
    let failed = 0;
    for (const l of importedLeads) {
      if (l.broadcastStatus === 'broadcasted') broadcasted += 1;
      else if (l.broadcastStatus === 'failed') failed += 1;
      else nonBroadcasted += 1;
    }
    return {
      total: importedLeads.length,
      nonBroadcasted,
      broadcasted,
      failed,
    };
  }, [importedLeads]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return importedLeads.filter((l) => {
      if (leadSegment !== 'all' && l.broadcastStatus !== leadSegment) return false;
      if (!q) return true;
      return (
        l.email.toLowerCase().includes(q) ||
        (l.name || '').toLowerCase().includes(q) ||
        (l.lastSmtpLabel || '').toLowerCase().includes(q) ||
        (l.lastCampaignTitle || '').toLowerCase().includes(q)
      );
    });
  }, [importedLeads, leadSegment, leadSearch]);

  const filteredActionLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return actionLogs.filter((ev) => {
      if (logActionFilter !== 'all' && ev.actionType !== logActionFilter) return false;
      if (!q) return true;
      return (
        ev.detail.toLowerCase().includes(q) ||
        (ev.recipientEmail || '').toLowerCase().includes(q) ||
        (ev.smtpLabel || '').toLowerCase().includes(q) ||
        ev.actionType.toLowerCase().includes(q)
      );
    });
  }, [actionLogs, logActionFilter, logSearch]);

  const combinedCampaigns = useMemo(() => {
    const map = new Map<string, EmailCampaign>();
    for (const c of serverCampaigns) map.set(c.id, c);
    for (const c of contextCampaigns) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [serverCampaigns, contextCampaigns]);

  const activeSubscribers = useMemo(
    () => newsletterSubscribers.filter((s) => s.status === 'active'),
    [newsletterSubscribers]
  );

  const enabledBulkSmtps = useMemo(
    () => bulkSmtpProfiles.filter((p) => p.enabled),
    [bulkSmtpProfiles]
  );

  // ---------------------------------------------------------------------------
  // Handlers: App Users Management SMTP
  // ---------------------------------------------------------------------------
  const handleSaveAppSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAppSmtp(true);
    try {
      const payloadId = isCreatingAppSmtp
        ? `app-smtp-${Date.now().toString(36)}`
        : selectedAppProfileId || 'app-smtp-primary';
      const res = await fetch('/api/mailer/app-smtp', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          singleProfile: {
            ...appSmtpForm,
            id: payloadId,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || 'Failed to save App Users SMTP.', 'error');
        return;
      }
      applyServerSnapshot(data);
      setIsCreatingAppSmtp(false);
      setSelectedAppProfileId(payloadId);
      showToast('App Users Management SMTP saved and activated.', 'success');
    } catch {
      showToast('Network error saving App SMTP configuration.', 'error');
    } finally {
      setIsSavingAppSmtp(false);
    }
  };

  const handleActivateAppSmtp = async (profileId: string) => {
    setSelectedAppProfileId(profileId);
    setIsCreatingAppSmtp(false);
    try {
      const res = await fetch('/api/mailer/app-smtp', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ activeAppSmtpId: profileId }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast('Switched active App Users Management SMTP relay.', 'success');
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteAppSmtp = async (profileId: string) => {
    try {
      const res = await fetch(`/api/mailer/app-smtp/${encodeURIComponent(profileId)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(false),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || 'Cannot remove App SMTP profile.', 'error');
        return;
      }
      applyServerSnapshot(data);
      showToast('Removed App SMTP profile.', 'info');
    } catch {
      showToast('Failed to remove App SMTP profile.', 'error');
    }
  };

  const handleTestSmtp = async (poolType: 'app' | 'bulk', profileId?: string, overrideConfig?: Partial<AppSmtpProfile>) => {
    if (!testRecipient || !testRecipient.includes('@')) {
      showToast('Enter a valid recipient email address for live SMTP verification.', 'error');
      return;
    }
    if (poolType === 'bulk' && profileId) {
      setTestingBulkId(profileId);
    } else {
      setIsSendingTest(true);
    }
    try {
      const res = await fetch('/api/mailer/test', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          poolType,
          profileId,
          smtpConfig: overrideConfig,
          testEmail: testRecipient,
        }),
      });
      const data = await res.json();
      setLastTestResult({
        success: Boolean(data.delivered),
        delivered: Boolean(data.delivered),
        status: data.delivered ? 'delivered' : 'failed',
        message: data.message || (data.delivered ? 'Delivered' : 'Failed'),
        failureReason: data.failureReason,
        failureCode: data.failureCode,
        failureCategory: data.failureCategory,
        troubleshooting: data.troubleshooting,
        smtpLog: data.smtpLog,
        messageId: data.messageId,
        recipient: testRecipient,
        host: data.host,
        port: data.port,
        timestamp: data.timestamp,
      });
      if (data.delivered) {
        showToast(`SMTP handshake passed — delivered to ${testRecipient}!`, 'success');
      } else {
        showToast(`SMTP test failed: ${data.failureReason || 'Check credentials'}`, 'error');
      }
      void fetchSuiteState(true);
    } catch (err: any) {
      showToast(`SMTP test request failed: ${err?.message || 'Network error'}`, 'error');
    } finally {
      setIsSendingTest(false);
      setTestingBulkId(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Bulk Broadcast SMTP Pool
  // ---------------------------------------------------------------------------
  const handleSaveBulkSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBulkSmtp(true);
    try {
      const res = await fetch('/api/mailer/bulk-smtps', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          profile: {
            ...bulkForm,
            ...(editingBulkId ? { id: editingBulkId } : {}),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || 'Failed to save Bulk SMTP profile.', 'error');
        return;
      }
      applyServerSnapshot(data);
      setIsAddingBulkSmtp(false);
      setEditingBulkId(null);
      setBulkForm(EMPTY_BULK_FORM);
      showToast('Bulk Broadcast SMTP profile saved to rotation pool!', 'success');
    } catch {
      showToast('Failed to save Bulk SMTP profile.', 'error');
    } finally {
      setIsSavingBulkSmtp(false);
    }
  };

  const handleToggleBulkEnabled = async (profile: BulkSmtpProfile) => {
    try {
      const res = await fetch('/api/mailer/bulk-smtps', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          profile: {
            id: profile.id,
            enabled: !profile.enabled,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(
          `"${profile.label}" ${!profile.enabled ? 'enabled' : 'disabled'} in rotation pool.`,
          'info'
        );
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteBulkSmtp = async (profile: BulkSmtpProfile) => {
    try {
      const res = await fetch(`/api/mailer/bulk-smtps/${encodeURIComponent(profile.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(false),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(`Deleted "${profile.label}" from Bulk SMTP pool.`, 'info');
      }
    } catch {
      // ignore
    }
  };

  const handleResetBulkCounters = async (profileId?: string) => {
    try {
      const res = await fetch('/api/mailer/bulk-smtps/reset-counters', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ profileId }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(
          profileId ? 'Reset cycle & daily counters for SMTP profile.' : 'Reset counters for all Bulk SMTP profiles.',
          'success'
        );
      }
    } catch {
      // ignore
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Broadcast Policy, Leads Import & Auto-Separation
  // ---------------------------------------------------------------------------
  const handleSaveBroadcastPolicy = async () => {
    setIsSavingPolicy(true);
    try {
      const res = await fetch('/api/mailer/broadcast-settings', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ broadcastSettings: policyDraft }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast('Broadcast rotation, cooldown & auto-resume rules saved!', 'success');
      } else {
        showToast(data?.error || 'Failed to save broadcast policy.', 'error');
      }
    } catch {
      showToast('Failed to save broadcast policy.', 'error');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleImportLeadsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawLeadsInput.trim()) {
      showToast('Paste email addresses or CSV rows to import.', 'error');
      return;
    }
    setIsImportingLeads(true);
    try {
      const res = await fetch('/api/mailer/imported-leads/import', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ rawText: rawLeadsInput, source: 'paste_import' }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        // Also keep AppContext string list synced
        const splitEmails = rawLeadsInput
          .split(/[\n,;]+/)
          .map((item) => item.trim())
          .filter((item) => item.includes('@'));
        if (splitEmails.length > 0) importEmailList(splitEmails);
        setRawLeadsInput('');
        showToast(
          `Imported ${data.addedCount || 0} new non-broadcasted lead(s) (${data.duplicateCount || 0} duplicates, ${data.alreadyBroadcastedSkipped || 0} already broadcasted kept separated).`,
          'success'
        );
      } else {
        showToast(data?.error || 'Failed to import leads.', 'error');
      }
    } catch {
      showToast('Network error importing leads.', 'error');
    } finally {
      setIsImportingLeads(false);
    }
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setIsImportingLeads(true);
      const res = await fetch('/api/mailer/imported-leads/import', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ rawText: text, source: `csv:${file.name.slice(0, 32)}` }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(
          `CSV "${file.name}": Added ${data.addedCount || 0} new non-broadcasted lead(s), skipped ${data.duplicateCount || 0} duplicate(s).`,
          'success'
        );
      } else {
        showToast(data?.error || 'CSV import failed.', 'error');
      }
    } catch {
      showToast('Failed to read uploaded CSV file.', 'error');
    } finally {
      setIsImportingLeads(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRequeueLeads = async (mode: 'selected' | 'failed' | 'all_broadcasted') => {
    try {
      const res = await fetch('/api/mailer/imported-leads/requeue', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          mode,
          emails: mode === 'selected' ? Array.from(selectedLeadEmails) : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        setSelectedLeadEmails(new Set());
        showToast(
          `Moved ${data.movedCount || 0} lead(s) back to Non-Broadcasted queue.`,
          'success'
        );
      }
    } catch {
      showToast('Failed to re-queue leads.', 'error');
    }
  };

  const handleDeleteLeads = async (mode: 'selected' | LeadSegmentTab) => {
    try {
      const res = await fetch('/api/mailer/imported-leads', {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          mode,
          emails: mode === 'selected' ? Array.from(selectedLeadEmails) : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        setSelectedLeadEmails(new Set());
        setConfirmClearSegment(null);
        showToast(`Removed ${data.removedCount || 0} imported lead(s).`, 'info');
      }
    } catch {
      showToast('Failed to remove leads.', 'error');
    }
  };

  const handleExportLeadsCsv = (segment: LeadSegmentTab) => {
    const rows =
      segment === 'all'
        ? importedLeads
        : importedLeads.filter((l) => l.broadcastStatus === segment);
    if (rows.length === 0) {
      showToast(`No ${segment.replace('_', ' ')} leads to export.`, 'error');
      return;
    }
    const header =
      'Email,Name,BroadcastStatus,LastCampaign,LastSmtp,LastBroadcastAt,BroadcastCount,LastError';
    const csvRows = rows.map((l) =>
      [
        `"${l.email.replace(/"/g, '""')}"`,
        `"${(l.name || '').replace(/"/g, '""')}"`,
        `"${l.broadcastStatus}"`,
        `"${(l.lastCampaignTitle || '').replace(/"/g, '""')}"`,
        `"${(l.lastSmtpLabel || '').replace(/"/g, '""')}"`,
        `"${l.lastBroadcastAt || ''}"`,
        `"${l.broadcastCount}"`,
        `"${(l.lastError || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...csvRows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apex-leads-${segment}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length} ${segment.replace('_', ' ')} lead(s).`, 'success');
  };

  // ---------------------------------------------------------------------------
  // Handlers: Broadcast Job Control
  // ---------------------------------------------------------------------------
  const resolveExplicitRecipientsForAudience = (): string[] | undefined => {
    const filteredSubs = activeSubscribers.filter((s) => {
      if (campaignInterestFilter === 'All') return true;
      return s.interestCategory === campaignInterestFilter || s.interestCategory === 'All Updates';
    });
    if (campaignAudience === 'non_broadcasted_imported' || campaignAudience === 'external_leads') {
      return undefined;
    }
    if (campaignAudience === 'all_users') {
      return allUsers.map((u) => u.email);
    }
    if (campaignAudience === 'plaid_members') {
      return allUsers
        .filter((u) => u.tier === 'Plaid Member' || u.tier === 'Founders Club')
        .map((u) => u.email);
    }
    if (campaignAudience === 'newsletter_subscribers') {
      return filteredSubs.map((s) => s.email);
    }
    if (campaignAudience === 'all_registered_and_subscribers') {
      return Array.from(
        new Set([...allUsers.map((u) => u.email), ...filteredSubs.map((s) => s.email)])
      );
    }
    // custom_list / combined
    return Array.from(
      new Set([
        ...allUsers.map((u) => u.email),
        ...filteredSubs.map((s) => s.email),
        ...importedLeads.map((l) => l.email),
      ])
    );
  };

  const handleStartBroadcast = async () => {
    setIsStartingBroadcast(true);
    try {
      const explicitRecipients = resolveExplicitRecipientsForAudience();
      const res = await fetch('/api/mailer/broadcast/start', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          campaignTitle,
          subject: campaignSubject,
          bodyContent: campaignContent,
          targetAudience: campaignAudience,
          explicitRecipients,
          onlyNonBroadcastedImported,
        }),
      });
      const data = await res.json();
      applyServerSnapshot(data);
      if (!res.ok) {
        showToast(data?.error || 'Could not start broadcast.', 'error');
        return;
      }
      const isUsersAudience = [
        'all_users',
        'plaid_members',
        'newsletter_subscribers',
        'all_registered_and_subscribers',
      ].includes(campaignAudience);
      showToast(
        isUsersAudience
          ? `Campaign "${campaignTitle}" launched via Users Management SMTP!`
          : `Broadcast "${campaignTitle}" launched across Bulk Marketing SMTP pool!`,
        'success'
      );
    } catch {
      showToast('Failed to start broadcast job.', 'error');
    } finally {
      setIsStartingBroadcast(false);
    }
  };

  const handleBroadcastControl = async (action: 'pause' | 'resume' | 'cancel' | 'rotate-smtp') => {
    try {
      const res = await fetch(`/api/mailer/broadcast/${action}`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      applyServerSnapshot(data);
      if (!res.ok) {
        showToast(data?.error || data?.message || `Action ${action} blocked.`, 'error');
        return;
      }
      if (data?.message) showToast(data.message, 'info');
      else showToast(`Broadcast ${action} executed.`, 'success');
    } catch {
      showToast(`Failed to execute ${action}.`, 'error');
    }
  };

  // AI Marketing Copywriter
  const handleGenerateAiCopy = async () => {
    setIsGeneratingAi(true);
    setAiError(null);
    try {
      const res = await fetch('/api/gemini/marketing', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          objective: aiPrompt,
          audience: campaignAudience,
          campaignType: 'Tesla Bulk Broadcast',
          specialOffer: aiTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || 'Gemini AI Copywriter is currently unavailable.';
        setAiError(msg);
        showToast(msg, 'error');
        return;
      }
      if (data.subject && data.body) {
        setAiResult({
          subject: data.subject,
          previewText: data.previewText || '',
          body: data.body,
          optimalSendTip: data.optimalSendTip,
        });
      } else if (data.text) {
        setAiResult({
          subject: `⚡ ${campaignTitle} — VIP Tesla Member Dispatch`,
          previewText: 'Generated via Gemini AI Copywriter',
          body: data.text,
          optimalSendTip: data.optimalSendTip,
        });
      }
    } catch {
      setAiError('Unable to reach AI marketing generator right now.');
      showToast('Unable to reach AI marketing generator right now.', 'error');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Failure Reporting & Admin Notification Handlers
  const handleNotifyAdminFailures = async () => {
    setIsNotifyingAdmin(true);
    try {
      const res = await fetch('/api/mailer/failures/notify-admin', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          adminEmail: policyDraft.adminAlertEmail || failureStats.adminAlertEmail || undefined,
        }),
      });
      const data = await res.json();
      applyServerSnapshot(data);
      if (res.ok && data.success) {
        showToast(data.message || 'Admin failure incident report emailed!', 'success');
      } else {
        showToast(data?.message || data?.error || 'Failure digest email could not be sent.', 'error');
      }
    } catch {
      showToast('Network error sending admin failure alert email.', 'error');
    } finally {
      setIsNotifyingAdmin(false);
    }
  };

  const handleResolveFailures = async (mode: 'all' | 'selected', ids?: string[]) => {
    setIsResolvingFailures(true);
    try {
      const res = await fetch('/api/mailer/failures/resolve', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ mode, ids, note: 'Resolved by Admin in Failure Reports console' }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(`Marked ${data.resolvedCount || 0} failure report(s) resolved.`, 'success');
      } else {
        showToast(data?.error || 'Could not resolve failures.', 'error');
      }
    } catch {
      showToast('Network error resolving failures.', 'error');
    } finally {
      setIsResolvingFailures(false);
    }
  };

  const handleClearFailures = async (mode: 'resolved' | 'all') => {
    try {
      const res = await fetch('/api/mailer/failures', {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast(`Cleared ${data.removedCount || 0} failure log entry(s).`, 'info');
      }
    } catch {
      showToast('Failed to clear failure logs.', 'error');
    }
  };

  // Cron Automation & Scheduled Campaigns Handlers
  const handleRunEmailCronNow = async (includeFailureDigest = true) => {
    setIsRunningCronNow(true);
    try {
      const res = await fetch('/api/mailer/cron/run', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ includeFailureDigest }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        await refreshCronStatus();
        showToast(data.summary || 'Email automation cron cycle completed.', 'success');
      } else {
        showToast(data?.error || 'Cron execution failed.', 'error');
      }
    } catch {
      showToast('Failed to trigger email cron job.', 'error');
    } finally {
      setIsRunningCronNow(false);
    }
  };

  const handleSaveCronInterval = async (jobId: CronJobId) => {
    const minutes = Math.max(1, Number(cronIntervalsDraft[jobId]) || 15);
    const nextJobs = cronJobsConfig.map((j) =>
      j.id === jobId ? { ...j, intervalMinutes: minutes } : j
    );
    await updateCronJobsConfig(nextJobs);
    await refreshCronStatus();
    showToast(`Saved ${minutes}m interval & updated cron engine immediately.`, 'success');
  };

  const handleScheduleCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleSubject.trim() || !scheduleBody.trim()) {
      showToast('Provide both subject line and campaign body.', 'error');
      return;
    }
    setIsCreatingSchedule(true);
    try {
      const scheduledForIso = scheduleForLocal
        ? new Date(scheduleForLocal).toISOString()
        : new Date().toISOString();
      const res = await fetch('/api/mailer/scheduled-campaigns', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({
          campaignTitle: scheduleTitle,
          subject: scheduleSubject,
          bodyContent: scheduleBody,
          targetAudience: scheduleAudience,
          onlyNonBroadcastedImported: scheduleOnlyNonBroadcasted,
          scheduledForIso,
          recurringIntervalMinutes: scheduleRecurringMin > 0 ? scheduleRecurringMin : null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast('Broadcast campaign queued for automated Cron execution!', 'success');
      } else {
        showToast(data?.error || 'Failed to schedule broadcast campaign.', 'error');
      }
    } catch {
      showToast('Network error scheduling campaign.', 'error');
    } finally {
      setIsCreatingSchedule(false);
    }
  };

  const handleToggleScheduledCampaign = async (id: string) => {
    try {
      const res = await fetch(`/api/mailer/scheduled-campaigns/${encodeURIComponent(id)}/toggle`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.ok) applyServerSnapshot(data);
    } catch {
      // ignore
    }
  };

  const handleDeleteScheduledCampaign = async (id: string) => {
    try {
      const res = await fetch(`/api/mailer/scheduled-campaigns/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(false),
      });
      const data = await res.json();
      if (res.ok) {
        applyServerSnapshot(data);
        showToast('Removed scheduled campaign.', 'info');
      }
    } catch {
      showToast('Could not delete scheduled campaign.', 'error');
    }
  };

  // Gemini AI Broadcast Operations Copilot
  const handleAskAiCopilot = async () => {
    setIsRunningAiCopilot(true);
    setAiCopilotError(null);
    try {
      const res = await fetch('/api/gemini/broadcast-copilot', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ adminQuestion: aiQuestion }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || 'Gemini Broadcast Copilot unavailable.';
        setAiCopilotError(msg);
        showToast(msg, 'error');
        return;
      }
      setAiCopilotResult({
        healthGrade: data.healthGrade || 'B',
        summary: data.summary || '',
        rootCauseAnalysis: Array.isArray(data.rootCauseAnalysis) ? data.rootCauseAnalysis : [],
        recommendedActions: Array.isArray(data.recommendedActions) ? data.recommendedActions : [],
        modelUsed: data.modelUsed,
      });
    } catch {
      setAiCopilotError('Failed to reach Gemini Broadcast Copilot endpoint.');
      showToast('Failed to reach Gemini Broadcast Copilot endpoint.', 'error');
    } finally {
      setIsRunningAiCopilot(false);
    }
  };

  const handleExecuteAiAction = async (
    idx: number,
    actionType: string,
    params: Record<string, unknown>
  ) => {
    setExecutingAiActionIdx(idx);
    try {
      const res = await fetch('/api/mailer/ai-execute-action', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
        body: JSON.stringify({ actionType, params }),
      });
      const data = await res.json();
      applyServerSnapshot(data);
      await refreshCronStatus();
      if (res.ok && data.success) {
        showToast(data.message || `AI action "${actionType}" applied immediately!`, 'success');
      } else {
        showToast(data?.message || data?.error || 'Could not execute AI action.', 'error');
      }
    } catch {
      showToast('Network error executing AI recommendation.', 'error');
    } finally {
      setExecutingAiActionIdx(null);
    }
  };

  const activeAppSmtp =
    appSmtpProfiles.find((p) => p.id === activeAppSmtpId) || appSmtpProfiles[0] || null;

  const progressPct =
    broadcastJob && broadcastJob.totalTargetCount > 0
      ? Math.min(
          100,
          Math.round(
            ((broadcastJob.sentCount + broadcastJob.failedCount) / broadcastJob.totalTargetCount) *
              100
          )
        )
      : 0;

  return (
    <div className="space-y-6 w-full">
      {/* Executive Command Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-red-950/40 via-zinc-950 to-zinc-950 border border-red-500/30 shadow-xl space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-white font-heading font-black text-lg sm:text-xl">
              <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400">
                <Mail className="w-5 h-5" />
              </div>
              <span>Enterprise Multi-SMTP Broadcast &amp; Lead Engine</span>
            </div>
            <p className="text-xs text-zinc-400 max-w-3xl leading-relaxed">
              Two-channel SMTP isolation: <strong className="text-cyan-300">Users Management SMTP</strong> runs all signed-up user functions (6-digit email OTP verification, password reset OTP, signup welcomes), newsletters, deposits, withdrawals, ROI maturities, shipment updates &amp; alerts, while the <strong className="text-amber-300">Bulk Marketing Broadcast SMTP Pool</strong> handles external/imported lead rotation campaigns.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <div className="px-3 py-2 rounded-2xl bg-zinc-900/90 border border-cyan-500/30">
              <span className="text-[10px] text-cyan-400 block">USERS MGMT SMTP</span>
              <span className="text-emerald-400 font-bold truncate max-w-[160px] block">
                {activeAppSmtp?.host || smtpEnvSummary?.host || 'Configured'}
              </span>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-zinc-900/90 border border-amber-500/30">
              <span className="text-[10px] text-amber-400 block">BULK MARKETING POOL</span>
              <span className="text-amber-300 font-bold tabular-nums">
                {enabledBulkSmtps.length}/{bulkSmtpProfiles.length} Active
              </span>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-zinc-900/90 border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block">NON-BROADCASTED</span>
              <span className="text-cyan-400 font-bold tabular-nums">
                {leadStats.nonBroadcasted} Pending
              </span>
            </div>
            <div className="px-3 py-2 rounded-2xl bg-zinc-900/90 border border-zinc-800">
              <span className="text-[10px] text-zinc-500 block">BROADCASTED</span>
              <span className="text-emerald-400 font-bold tabular-nums">
                {leadStats.broadcasted} Sent
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('failures')}
              className={`px-3 py-2 rounded-2xl border text-left transition cursor-pointer ${
                failureStats.unresolved > 0
                  ? 'bg-rose-950/60 border-rose-500/50 hover:border-rose-400'
                  : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
              }`}
              title="Inspect failed deliveries & admin notifications"
            >
              <span className="text-[10px] text-zinc-400 block">FAILURES</span>
              <span
                className={`font-bold tabular-nums ${
                  failureStats.unresolved > 0 ? 'text-rose-400' : 'text-zinc-300'
                }`}
              >
                {failureStats.unresolved} Open
              </span>
            </button>
            <button
              type="button"
              onClick={() => void fetchSuiteState(false)}
              disabled={isLoadingState}
              className="p-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition cursor-pointer"
              title="Refresh Broadcast & SMTP State"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingState ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Sub-Navigation Bar (touch-scrollable on mobile) */}
        <div className="flex items-center gap-2 pt-2 pb-1 sm:pb-0 sm:flex-wrap overflow-x-auto no-scrollbar border-t border-zinc-800/80">
          {[
            {
              id: 'broadcast' as SuiteSubTab,
              label: 'Broadcast & AI Ops',
              icon: Send,
              badge:
                broadcastJob && broadcastJob.status !== 'idle'
                  ? broadcastJob.status.replace('_', ' ').toUpperCase()
                  : undefined,
            },
            {
              id: 'smtp' as SuiteSubTab,
              label: 'SMTP Channels (OTP + Marketing)',
              icon: Server,
              badge: `${bulkSmtpProfiles.length} Pool`,
            },
            {
              id: 'leads' as SuiteSubTab,
              label: 'Imported Leads',
              icon: FileSpreadsheet,
              badge: `${leadStats.nonBroadcasted} / ${leadStats.total}`,
            },
            {
              id: 'automation' as SuiteSubTab,
              label: 'Automation & Cron',
              icon: CalendarClock,
              badge: `${scheduledCampaigns.filter((c) => c.status === 'scheduled').length} Queued`,
            },
            {
              id: 'failures' as SuiteSubTab,
              label: 'Failure Reports & Alerts',
              icon: ShieldAlert,
              badge: failureStats.unresolved > 0 ? `${failureStats.unresolved} Alert` : `${failureStats.total}`,
              alert: failureStats.unresolved > 0,
            },
            {
              id: 'tracking' as SuiteSubTab,
              label: 'Trackability & Audit',
              icon: History,
              badge: `${actionLogs.length}`,
            },
            {
              id: 'newsletter' as SuiteSubTab,
              label: 'Newsletter',
              icon: Database,
              badge: `${activeSubscribers.length}`,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-red-600 text-white shadow-lg shadow-red-950/40'
                    : (tab as any).alert
                    ? 'bg-rose-950/50 text-rose-200 hover:text-white border border-rose-500/40'
                    : 'bg-zinc-900/90 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      active
                        ? 'bg-black/30 text-white'
                        : (tab as any).alert
                        ? 'bg-rose-600 text-white font-bold'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* LIVE BROADCAST EXECUTION MONITOR (Visible whenever a job has started) */}
      {broadcastJob && broadcastJob.status !== 'idle' && (
        <div
          className={`p-5 rounded-3xl border shadow-xl space-y-4 ${
            broadcastJob.status === 'running'
              ? 'bg-emerald-950/20 border-emerald-500/40'
              : broadcastJob.status === 'cooling_down'
              ? 'bg-amber-950/20 border-amber-500/40'
              : broadcastJob.status === 'paused_conditions'
              ? 'bg-rose-950/25 border-rose-500/40'
              : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase border ${
                    broadcastJob.status === 'running'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                      : broadcastJob.status === 'cooling_down'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : broadcastJob.status === 'paused_conditions'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : broadcastJob.status === 'completed'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                  }`}
                >
                  {broadcastJob.status === 'cooling_down'
                    ? `POOL COOLDOWN • RESTARTS SMTP #1 IN ${formatHms(localCooldownSec)}`
                    : broadcastJob.status.replace('_', ' ')}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-[10px] font-mono text-cyan-300">
                  ROUND #{broadcastJob.roundNumber || 1}
                </span>
                <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                  {broadcastJob.campaignTitle}
                </h4>
              </div>
              <p className="text-xs text-zinc-400 font-mono">
                Active Relay:{' '}
                <strong className="text-white">
                  {broadcastJob.activeSmtpLabel || 'Standby / Cooldown'}
                </strong>{' '}
                • Rotations: <strong className="text-amber-400">{broadcastJob.rotationCount}</strong>{' '}
                • Sent: <strong className="text-emerald-400">{broadcastJob.sentCount}</strong> /{' '}
                {broadcastJob.totalTargetCount} • Remaining Non-Broadcasted:{' '}
                <strong className="text-cyan-400">{broadcastJob.remainingCount}</strong>
                {broadcastJob.failedCount > 0 && (
                  <>
                    {' '}
                    • Failed: <strong className="text-rose-400">{broadcastJob.failedCount}</strong>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {broadcastJob.status === 'running' && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleBroadcastControl('rotate-smtp')}
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Rotate SMTP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBroadcastControl('pause')}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                </>
              )}
              {(broadcastJob.status === 'paused_manual' ||
                broadcastJob.status === 'paused_conditions' ||
                broadcastJob.status === 'cooling_down') && (
                <button
                  type="button"
                  onClick={() => void handleBroadcastControl('resume')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {broadcastJob.status === 'cooling_down'
                      ? 'Override Cooldown & Restart SMTP #1'
                      : 'Resume Broadcast'}
                  </span>
                </button>
              )}
              {(broadcastJob.status === 'running' ||
                broadcastJob.status === 'cooling_down' ||
                broadcastJob.status === 'paused_manual' ||
                broadcastJob.status === 'paused_conditions') && (
                <button
                  type="button"
                  onClick={() => void handleBroadcastControl('cancel')}
                  className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-950 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              )}
            </div>
          </div>

          {/* Round-Robin SMTP Pipeline Visualizer */}
          {enabledBulkSmtps.length > 0 && (
            <div className="p-3 rounded-2xl bg-black/50 border border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                <span>
                  ROUND-ROBIN RELAY SEQUENCE (cycles #1 → #{enabledBulkSmtps.length}, cools down{' '}
                  {formatHms(getEffectiveCooldownSec(broadcastSettings))}, then restarts from #1)
                </span>
                <span className="text-emerald-400">
                  {enabledBulkSmtps.filter((p) => !p.usedInCurrentRound).length}/{enabledBulkSmtps.length} unused this round
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                {enabledBulkSmtps.map((smtp, idx) => {
                  const isActive = broadcastJob.activeSmtpId === smtp.id;
                  const used = Boolean(smtp.usedInCurrentRound);
                  return (
                    <React.Fragment key={smtp.id}>
                      <div
                        className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                            : used
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                        }`}
                      >
                        <span className="text-[10px] text-zinc-400">#{idx + 1}</span>
                        <span className="truncate max-w-[120px]">{smtp.label}</span>
                        <span className="text-[10px] opacity-80">
                          ({smtp.sentInCurrentCycle}/{smtp.sendLimitPerCycle})
                        </span>
                      </div>
                      {idx < enabledBulkSmtps.length - 1 && (
                        <span className="text-zinc-600">→</span>
                      )}
                    </React.Fragment>
                  );
                })}
                <span className="text-zinc-600">→</span>
                <div
                  className={`px-2.5 py-1 rounded-xl border ${
                    broadcastJob.status === 'cooling_down'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Cooldown ({formatHms(getEffectiveCooldownSec(broadcastSettings))}) → Restart #1
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-zinc-400">
              <span>{progressPct}% processed</span>
              <span>
                {broadcastJob.cooldownReason
                  ? broadcastJob.cooldownReason
                  : broadcastJob.status === 'completed'
                  ? 'All queued emails separated & processed'
                  : 'Auto-separating broadcasted vs non-broadcasted leads in real time'}
              </span>
            </div>
          </div>

          {/* Condition Blocker Details */}
          {broadcastJob.unmetConditions && broadcastJob.unmetConditions.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-black/60 border border-rose-500/35 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-rose-300 font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Required Conditions Pending (
                  {broadcastSettings.autoResumeEnabled ? 'Auto-Resume Armed' : 'Manual Resume'}):
                </span>
              </div>
              <ul className="list-disc pl-5 text-zinc-300 space-y-0.5 font-mono text-[11px]">
                {broadcastJob.unmetConditions.map((cond, idx) => (
                  <li key={idx}>{cond}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 1: BROADCAST & CAMPAIGNS                                       */}
      {/* ===================================================================== */}
      {subTab === 'broadcast' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left 8 Cols: Templates, Gemini AI & Campaign Composer */}
            <div className="xl:col-span-8 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                    <h4 className="font-heading font-black text-base text-white">
                      Bulk Email Broadcast Composer
                    </h4>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Dispatches across your multi-SMTP Bulk Pool with per-SMTP limits, rotation, cooldown, and automatic lead separation.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {prebuiltTemplates.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplate(tmpl);
                        setCampaignTitle(tmpl.name);
                        setCampaignSubject(tmpl.subject);
                        setCampaignContent(tmpl.content);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                        selectedTemplate?.id === tmpl.id
                          ? 'bg-red-600 text-white'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Copywriter */}
              <div className="p-4 rounded-2xl bg-zinc-900/70 border border-red-500/20 space-y-3">
                <div className="flex items-center gap-2 text-red-400 text-[11px] font-bold font-mono uppercase">
                  <Bot className="w-4 h-4" />
                  <span>Gemini AI Broadcast Copywriter</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Describe the offer or fleet announcement..."
                    className="md:col-span-7 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                  <select
                    value={aiTone}
                    onChange={(e) => setAiTone(e.target.value)}
                    className="md:col-span-3 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="Luxury & High-Octane">Luxury &amp; High-Octane</option>
                    <option value="Urgent FOMO & Flash Sale">Urgent FOMO &amp; Flash</option>
                    <option value="Technical Engineering">Technical Engineering</option>
                    <option value="VIP Private Concierge">VIP Concierge</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleGenerateAiCopy()}
                    disabled={isGeneratingAi}
                    className="md:col-span-2 py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingAi ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Generate</span>
                  </button>
                </div>

                {aiError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiResult && (
                  <div className="p-3.5 rounded-xl bg-black border border-zinc-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-amber-400 font-mono font-bold text-[11px]">
                        AI DRAFT READY
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCampaignSubject(aiResult.subject);
                          setCampaignContent(aiResult.body);
                          showToast('AI copy applied to composer.', 'success');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Apply to Broadcast
                      </button>
                    </div>
                    <div className="text-white font-semibold">{aiResult.subject}</div>
                    <div className="text-zinc-400 whitespace-pre-line text-[11px] max-h-28 overflow-y-auto">
                      {aiResult.body}
                    </div>
                    {aiResult.optimalSendTip && (
                      <div className="text-[11px] text-cyan-300 font-mono pt-1 border-t border-zinc-800/70">
                        Optimal Send Tip: {aiResult.optimalSendTip}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Audience & Content Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Campaign Title</label>
                  <input
                    type="text"
                    value={campaignTitle}
                    onChange={(e) => setCampaignTitle(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Target Audience</label>
                  <select
                    value={campaignAudience}
                    onChange={(e) => setCampaignAudience(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                  >
                    <option value="non_broadcasted_imported">
                      Non-Broadcasted Imported Leads Only ({leadStats.nonBroadcasted} pending)
                    </option>
                    <option value="all_imported">
                      All Imported Leads ({leadStats.total} total)
                    </option>
                    <option value="all_registered_and_subscribers">
                      Registered Users + Newsletter ({allUsers.length + activeSubscribers.length})
                    </option>
                    <option value="newsletter_subscribers">
                      Newsletter Mailing List ({activeSubscribers.length})
                    </option>
                    <option value="all_users">Registered Users ({allUsers.length})</option>
                    <option value="plaid_members">Founders &amp; Plaid Members</option>
                    <option value="custom_list">
                      Combined Master ({allUsers.length + activeSubscribers.length + leadStats.total})
                    </option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Newsletter Segment</label>
                  <select
                    value={campaignInterestFilter}
                    onChange={(e) =>
                      setCampaignInterestFilter(
                        e.target.value as NewsletterSubscriber['interestCategory'] | 'All'
                      )
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                  >
                    <option value="All">All Segments</option>
                    <option value="All Updates">All Updates</option>
                    <option value="Service & Wraps">Service &amp; Wraps</option>
                    <option value="Fleet & Yield">Fleet &amp; Yield</option>
                    <option value="Vehicle Drops & Promos">Vehicle Drops &amp; Promos</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="text-zinc-300 block mb-1 font-medium">Email Subject Line</label>
                <input
                  type="text"
                  value={campaignSubject}
                  onChange={(e) => setCampaignSubject(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="text-xs">
                <label className="text-zinc-300 block mb-1 font-medium">
                  Broadcast Content (Plain Text / HTML Summary)
                </label>
                <textarea
                  rows={7}
                  value={campaignContent}
                  onChange={(e) => setCampaignContent(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white font-mono leading-relaxed focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-zinc-800">
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyNonBroadcastedImported}
                    onChange={(e) => setOnlyNonBroadcastedImported(e.target.checked)}
                    className="rounded bg-zinc-900 border-zinc-700 text-red-600"
                  />
                  <span>Auto-skip already broadcasted imported leads (prevent duplicates)</span>
                </label>

                <button
                  type="button"
                  onClick={() => void handleStartBroadcast()}
                  disabled={
                    isStartingBroadcast ||
                    broadcastJob?.status === 'running' ||
                    broadcastJob?.status === 'cooling_down'
                  }
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
                >
                  {isStartingBroadcast ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Launch Multi-SMTP Broadcast</span>
                </button>
              </div>
            </div>

            {/* Right 4 Cols: Rotation, Cooldown & Auto-Resume Policy Controls */}
            <div className="xl:col-span-4 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-amber-400" />
                    <h4 className="font-heading font-bold text-sm text-white">
                      Rotation, Cooldown &amp; Resume Policy
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800">
                    AUTO ENGINE
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-zinc-300 font-semibold flex items-center gap-1.5">
                        <Timer className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pool Cooldown Window (H / M / S)</span>
                      </label>
                      <span className="text-[11px] font-mono text-cyan-400 font-bold">
                        {formatHms(getEffectiveCooldownSec(policyDraft))}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-0.5">Hours</span>
                        <input
                          type="number"
                          min={0}
                          max={72}
                          value={policyDraft.cooldownHours ?? 0}
                          onChange={(e) =>
                            setPolicyDraft({
                              ...policyDraft,
                              cooldownHours: Math.max(0, Math.min(72, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-0.5">Minutes</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={policyDraft.cooldownMinutes ?? 0}
                          onChange={(e) =>
                            setPolicyDraft({
                              ...policyDraft,
                              cooldownMinutes: Math.max(0, Math.min(59, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-0.5">Seconds</span>
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={policyDraft.cooldownSeconds ?? 20}
                          onChange={(e) =>
                            setPolicyDraft({
                              ...policyDraft,
                              cooldownSeconds: Math.max(0, Math.min(59, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        { label: '30s', h: 0, m: 0, s: 30 },
                        { label: '15m', h: 0, m: 15, s: 0 },
                        { label: '1h', h: 1, m: 0, s: 0 },
                        { label: '2h 30m', h: 2, m: 30, s: 0 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setPolicyDraft({
                              ...policyDraft,
                              cooldownHours: preset.h,
                              cooldownMinutes: preset.m,
                              cooldownSeconds: preset.s,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-zinc-300 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-zinc-500 leading-relaxed">
                      Triggers once all enabled Bulk SMTPs finish their round, then restarts cleanly from SMTP #1.
                    </p>
                  </div>

                  <div>
                    <label className="text-zinc-400 block mb-1">Send Delay Between Emails (ms)</label>
                    <input
                      type="number"
                      min={100}
                      max={10000}
                      step={50}
                      value={policyDraft.delayBetweenEmailsMs}
                      onChange={(e) =>
                        setPolicyDraft({
                          ...policyDraft,
                          delayBetweenEmailsMs: Math.max(100, Number(e.target.value) || 350),
                        })
                      }
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {[
                    {
                      key: 'autoRotateOnLimit' as const,
                      label: 'Auto-rotate SMTP when per-SMTP send limit triggers',
                    },
                    {
                      key: 'autoRotateOnError' as const,
                      label: 'Auto-failover rotate on SMTP rate-limit / relay error',
                    },
                    {
                      key: 'autoResumeEnabled' as const,
                      label: 'Auto-resume & restart from 1st SMTP after full-pool cooldown',
                    },
                    {
                      key: 'skipAlreadyBroadcastedImported' as const,
                      label: 'Auto-separate & skip broadcasted imported emails',
                    },
                    {
                      key: 'cronAutoRotateAndResume' as const,
                      label: 'Allow Cron Engine to auto-recover stalled jobs & cooldowns',
                    },
                    {
                      key: 'aiAutoOptimizeEnabled' as const,
                      label: 'Enable AI Ops Copilot diagnostics & 1-click optimizations',
                    },
                    {
                      key: 'requireLiveSmtpCredentials' as const,
                      label: 'Strict mode: require live SMTP passwords (pause if missing)',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-start gap-2.5 p-2 rounded-xl bg-zinc-900/70 border border-zinc-800/80 cursor-pointer hover:border-zinc-700"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(policyDraft[item.key])}
                        onChange={(e) =>
                          setPolicyDraft({ ...policyDraft, [item.key]: e.target.checked })
                        }
                        className="mt-0.5 rounded bg-zinc-950 border-zinc-700 text-red-600"
                      />
                      <span className="text-zinc-200 leading-snug">{item.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleSaveBroadcastPolicy()}
                  disabled={isSavingPolicy}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isSavingPolicy ? 'Saving Rules...' : 'Save Rotation & Cooldown Rules'}
                </button>
              </div>

              {/* Active Bulk Pool Quick Status */}
              <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-zinc-400">
                    Bulk Pool Cycle Snapshot
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubTab('smtp')}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Manage SMTPs
                  </button>
                </div>
                {bulkSmtpProfiles.length === 0 ? (
                  <p className="text-zinc-500">No Bulk SMTP profiles configured.</p>
                ) : (
                  <div className="space-y-1.5">
                    {bulkSmtpProfiles.slice(0, 5).map((p, idx) => (
                      <div key={p.id} className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-zinc-200 truncate max-w-[160px]">
                          #{idx + 1} {p.label}
                        </span>
                        <span
                          className={
                            !p.enabled
                              ? 'text-zinc-500'
                              : p.status === 'active'
                              ? 'text-emerald-400 font-bold'
                              : p.status === 'limit_reached' || p.status === 'cooldown'
                              ? 'text-amber-400'
                              : 'text-cyan-400'
                          }
                        >
                          {p.sentInCurrentCycle}/{p.sendLimitPerCycle} • {p.usedInCurrentRound ? 'round done' : p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* GEMINI AI BROADCAST OPS COPILOT (Executable AI Admin Actions) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-cyan-950/30 via-zinc-950 to-zinc-950 border border-cyan-500/35 space-y-4 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-black text-base text-white">
                    AI Broadcast Operations Copilot &amp; Admin Executor
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Diagnoses live SMTP delivery failures, recommends H/M/S cooldowns, cron intervals, and executes 1-click admin remediations.
                  </p>
                </div>
              </div>
              {aiCopilotResult && (
                <span className="px-3 py-1 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 font-mono text-xs font-bold">
                  Health Grade: {aiCopilotResult.healthGrade}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask AI Ops Copilot to audit SMTP failures, rotation, or cron intervals..."
                className="md:col-span-9 bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={() => void handleAskAiCopilot()}
                disabled={isRunningAiCopilot}
                className="md:col-span-3 py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isRunningAiCopilot ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
                <span>Analyze &amp; Recommend</span>
              </button>
            </div>

            {aiCopilotError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{aiCopilotError}</span>
              </div>
            )}

            {aiCopilotResult && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-black/50 border border-zinc-800 space-y-2">
                  <p className="text-xs text-zinc-200 leading-relaxed">{aiCopilotResult.summary}</p>
                  {aiCopilotResult.rootCauseAnalysis.length > 0 && (
                    <ul className="list-disc pl-5 text-[11px] font-mono text-amber-300 space-y-0.5">
                      {aiCopilotResult.rootCauseAnalysis.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {aiCopilotResult.recommendedActions.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {aiCopilotResult.recommendedActions.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-white">{act.title}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                                act.riskLevel === 'high'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : act.riskLevel === 'medium'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {act.riskLevel}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 leading-relaxed">{act.rationale}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleExecuteAiAction(idx, act.actionType, act.params)}
                          disabled={executingAiActionIdx === idx}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {executingAiActionIdx === idx ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Zap className="w-3.5 h-3.5" />
                          )}
                          <span>Execute AI Action ({act.actionType})</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Past Campaigns Performance */}
          <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3">
            <h4 className="font-heading font-bold text-sm sm:text-base text-white">
              Recent Broadcast Campaigns
            </h4>
            <div className="divide-y divide-zinc-800">
              {combinedCampaigns.slice(0, 10).map((camp) => (
                <div
                  key={camp.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white block">{camp.title}</span>
                    <span className="text-[11px] text-zinc-400 font-mono">{camp.subject}</span>
                    <span className="text-[10px] text-zinc-500 block font-mono">
                      Dispatched: {camp.sentAt} • Audience: {camp.targetAudience} ({camp.recipientsCount} sent)
                    </span>
                  </div>
                  <div className="flex items-center gap-4 font-mono shrink-0">
                    <div>
                      <span className="text-[10px] text-zinc-500 block">OPEN</span>
                      <span className="text-emerald-400 font-bold">{camp.openRate}%</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">CLICK</span>
                      <span className="text-amber-400 font-bold">{camp.clickRate}%</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      SENT
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 2: SMTP ARCHITECTURE (SEPARATE APP SMTP + BULK POOL)           */}
      {/* ===================================================================== */}
      {subTab === 'smtp' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* LEFT 5 COLS: Dedicated App Users Management SMTP */}
          <div className="xl:col-span-5 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-cyan-500/30 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Users Management SMTP
                  </h4>
                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-mono text-[9px] font-bold uppercase">
                    Users, Newsletters &amp; Alerts
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Runs all signed-up user functions (6-digit email OTP verification, password reset OTP, signup welcomes), member &amp; subscriber newsletters, deposits, withdrawals, automated ROI maturities, won-vehicle shipment updates, and system/asset alerts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingAppSmtp(true);
                  setAppSmtpForm({
                    ...EMPTY_APP_SMTP_FORM,
                    label: `App SMTP #${appSmtpProfiles.length + 1}`,
                  });
                }}
                className="px-2.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add App SMTP</span>
              </button>
            </div>

            {/* Saved App SMTP Profiles Switcher */}
            {appSmtpProfiles.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase text-zinc-400 block">
                  Saved App Transactional Relays ({appSmtpProfiles.length})
                </span>
                <div className="space-y-2">
                  {appSmtpProfiles.map((prof) => {
                    const isActive = prof.id === activeAppSmtpId;
                    const isSelected = !isCreatingAppSmtp && prof.id === selectedAppProfileId;
                    return (
                      <div
                        key={prof.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs transition ${
                          isSelected
                            ? 'bg-cyan-950/30 border-cyan-500/50'
                            : 'bg-zinc-900/70 border-zinc-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreatingAppSmtp(false);
                            setSelectedAppProfileId(prof.id);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white truncate">{prof.label}</span>
                            {isActive && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                                ACTIVE APP RELAY
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-400 font-mono block truncate">
                            {prof.host || '(no host)'}:{prof.port} • {prof.fromEmail}
                          </span>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => void handleActivateAppSmtp(prof.id)}
                              className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-cyan-600 text-zinc-200 hover:text-white text-[10px] font-semibold cursor-pointer"
                            >
                              Set Active
                            </button>
                          )}
                          {appSmtpProfiles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteAppSmtp(prof.id)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 cursor-pointer"
                              title="Delete App SMTP"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* App SMTP Form */}
            <form onSubmit={handleSaveAppSmtp} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-zinc-300 block mb-1 font-medium">Profile Label</label>
                  <input
                    type="text"
                    required
                    value={appSmtpForm.label || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, label: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">SMTP Host</label>
                  <input
                    type="text"
                    required
                    value={appSmtpForm.host || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, host: e.target.value })}
                    placeholder="smtp.mailgun.org"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Port</label>
                  <input
                    type="number"
                    required
                    value={appSmtpForm.port || 587}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, port: Number(e.target.value) })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Username</label>
                  <input
                    type="text"
                    required
                    value={appSmtpForm.username || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, username: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">Password / Key</label>
                  <input
                    type="password"
                    value={appSmtpForm.password || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, password: e.target.value })}
                    placeholder={appSmtpForm.hasPassword ? '•••••••• (saved on server)' : 'Enter SMTP password'}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">From Name</label>
                  <input
                    type="text"
                    required
                    value={appSmtpForm.fromName || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, fromName: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 block mb-1 font-medium">From Email</label>
                  <input
                    type="email"
                    required
                    value={appSmtpForm.fromEmail || ''}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, fromEmail: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(appSmtpForm.secure)}
                    onChange={(e) => setAppSmtpForm({ ...appSmtpForm, secure: e.target.checked })}
                    className="rounded bg-zinc-900 border-zinc-700"
                  />
                  <span>SSL/TLS (465)</span>
                </label>
                <div className="flex items-center gap-2">
                  {isCreatingAppSmtp && (
                    <button
                      type="button"
                      onClick={() => setIsCreatingAppSmtp(false)}
                      className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSavingAppSmtp}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isSavingAppSmtp ? 'Saving...' : 'Save App Users SMTP'}
                  </button>
                </div>
              </div>
            </form>

            {/* Live SMTP Test Bar (Shared for App & Bulk Tests) */}
            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3 text-xs">
              <span className="font-mono font-bold text-white uppercase text-[11px] block">
                Live SMTP Verification Recipient
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder="test@domain.com"
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleTestSmtp('app', isCreatingAppSmtp ? undefined : selectedAppProfileId, appSmtpForm)
                  }
                  disabled={isSendingTest}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSendingTest ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Test App SMTP</span>
                </button>
              </div>

              {lastTestResult && (
                <div
                  className={`p-3 rounded-xl border space-y-1.5 ${
                    lastTestResult.delivered
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>
                      {lastTestResult.delivered ? 'DELIVERED (250 OK)' : 'DELIVERY FAILED'} —{' '}
                      {lastTestResult.host}:{lastTestResult.port}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLastTestResult(null)}
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {lastTestResult.failureReason && (
                    <p className="text-[11px] font-mono text-white">
                      {lastTestResult.failureCode}: {lastTestResult.failureReason}
                    </p>
                  )}
                  {lastTestResult.smtpLog && (
                    <pre className="p-2 rounded bg-black/70 text-[10px] font-mono text-zinc-300 whitespace-pre-wrap max-h-24 overflow-y-auto">
                      {lastTestResult.smtpLog}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 7 COLS: Bulk Emails Broadcast Multi-SMTP Pool */}
          <div className="xl:col-span-7 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-amber-500/30 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-amber-400 shrink-0" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Bulk Marketing Broadcast SMTP Pool
                  </h4>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[9px] font-bold uppercase">
                    External Leads &amp; Bulk
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Dedicated to external &amp; imported lead bulk marketing broadcast campaigns with automatic per-relay send limits, round-robin rotation, failover, and cooldown protection — keeping member emails isolated.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleResetBulkCounters(undefined)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Counters</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBulkId(null);
                    setBulkForm({
                      ...EMPTY_BULK_FORM,
                      label: `Bulk Relay #${bulkSmtpProfiles.length + 1}`,
                      priority: bulkSmtpProfiles.length + 1,
                    });
                    setIsAddingBulkSmtp(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Bulk SMTP</span>
                </button>
              </div>
            </div>

            {/* Add / Edit Bulk SMTP Drawer */}
            {(isAddingBulkSmtp || editingBulkId) && (
              <form
                onSubmit={handleSaveBulkSmtp}
                className="p-4 rounded-2xl bg-zinc-900/90 border border-amber-500/40 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="font-bold text-amber-300 uppercase font-mono text-[11px]">
                    {editingBulkId ? 'Edit Bulk Broadcast SMTP' : 'New Bulk Broadcast SMTP Relay'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingBulkSmtp(false);
                      setEditingBulkId(null);
                    }}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-zinc-300 block mb-1">Relay Label</label>
                    <input
                      type="text"
                      required
                      value={bulkForm.label || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, label: e.target.value })}
                      placeholder="e.g. SendGrid Marketing Node #3"
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">Rotation Priority</label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={bulkForm.priority ?? 1}
                      onChange={(e) =>
                        setBulkForm({ ...bulkForm, priority: Number(e.target.value) || 1 })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-zinc-300 block mb-1">SMTP Host</label>
                    <input
                      type="text"
                      required
                      value={bulkForm.host || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, host: e.target.value })}
                      placeholder="smtp.sendgrid.net"
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">Port</label>
                    <input
                      type="number"
                      required
                      value={bulkForm.port ?? 587}
                      onChange={(e) => setBulkForm({ ...bulkForm, port: Number(e.target.value) })}
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">Username</label>
                    <input
                      type="text"
                      required
                      value={bulkForm.username || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, username: e.target.value })}
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">Password / API Key</label>
                    <input
                      type="password"
                      value={bulkForm.password || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, password: e.target.value })}
                      placeholder={
                        bulkForm.hasPassword ? '•••••••• (preserved)' : 'Enter SMTP password'
                      }
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">From Email</label>
                    <input
                      type="email"
                      required
                      value={bulkForm.fromEmail || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, fromEmail: e.target.value })}
                      placeholder="support@aptfleet.store"
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">From Name</label>
                    <input
                      type="text"
                      value={bulkForm.fromName || ''}
                      onChange={(e) => setBulkForm({ ...bulkForm, fromName: e.target.value })}
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-amber-300 block mb-1 font-semibold">
                      Send Limit / Cycle (Rotate After)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      required
                      value={bulkForm.sendLimitPerCycle ?? 25}
                      onChange={(e) =>
                        setBulkForm({
                          ...bulkForm,
                          sendLimitPerCycle: Math.max(1, Number(e.target.value) || 25),
                        })
                      }
                      className="w-full bg-black border border-amber-500/50 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-300 block mb-1">Daily Safety Cap</label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      required
                      value={bulkForm.dailyLimit ?? 500}
                      onChange={(e) =>
                        setBulkForm({
                          ...bulkForm,
                          dailyLimit: Math.max(1, Number(e.target.value) || 500),
                        })
                      }
                      className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(bulkForm.secure)}
                        onChange={(e) => setBulkForm({ ...bulkForm, secure: e.target.checked })}
                      />
                      <span>SSL/TLS (465)</span>
                    </label>
                    <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bulkForm.enabled !== false}
                        onChange={(e) => setBulkForm({ ...bulkForm, enabled: e.target.checked })}
                      />
                      <span>Enabled in Pool</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingBulkSmtp}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isSavingBulkSmtp ? 'Saving...' : 'Save Bulk SMTP'}
                  </button>
                </div>
              </form>
            )}

            {/* Bulk SMTP Pool Cards */}
            <div className="space-y-3">
              {bulkSmtpProfiles.map((profile) => {
                const cyclePct = Math.min(
                  100,
                  Math.round(
                    (profile.sentInCurrentCycle / Math.max(1, profile.sendLimitPerCycle)) * 100
                  )
                );
                const dailyPct = Math.min(
                  100,
                  Math.round((profile.sentToday / Math.max(1, profile.dailyLimit)) * 100)
                );
                return (
                  <div
                    key={profile.id}
                    className={`p-4 rounded-2xl border space-y-3 transition ${
                      profile.status === 'active'
                        ? 'bg-emerald-950/20 border-emerald-500/50'
                        : !profile.enabled
                        ? 'bg-zinc-900/40 border-zinc-800/70 opacity-75'
                        : 'bg-zinc-900/70 border-zinc-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">
                            #{profile.priority}
                          </span>
                          <span className="font-heading font-bold text-sm text-white truncate">
                            {profile.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold border ${
                              profile.status === 'active'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : profile.status === 'ready'
                                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                                : profile.status === 'limit_reached' || profile.status === 'cooldown'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : profile.status === 'error'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            {profile.status.replace('_', ' ')}
                          </span>
                          {profile.hasPassword ? (
                            <span className="text-[10px] font-mono text-emerald-400">
                              Credentials Saved
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-amber-400">
                              Queue Mode (No Password)
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 font-mono mt-0.5 truncate">
                          {profile.host}:{profile.port} • User: {profile.username || '—'} • From:{' '}
                          {profile.fromEmail}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-[11px]">
                        <button
                          type="button"
                          onClick={() => void handleTestSmtp('bulk', profile.id)}
                          disabled={testingBulkId === profile.id}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          {testingBulkId === profile.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3" />
                          )}
                          <span>Test</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingBulkSmtp(false);
                            setEditingBulkId(profile.id);
                            setBulkForm({
                              ...profile,
                              password: profile.hasPassword ? '••••••••' : '',
                            });
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                          title="Edit Bulk SMTP"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResetBulkCounters(profile.id)}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 cursor-pointer"
                          title="Reset Cycle & Daily Counters"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleBulkEnabled(profile)}
                          className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                            profile.enabled
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {profile.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBulkSmtp(profile)}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-900/60 text-zinc-400 hover:text-rose-300 cursor-pointer"
                          title="Delete Bulk SMTP"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Cycle Limit & Daily Cap Bars */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono">
                      <div className="space-y-1">
                        <div className="flex justify-between text-zinc-400">
                          <span>Cycle Limit (Auto-Rotate)</span>
                          <span className="text-white font-bold">
                            {profile.sentInCurrentCycle} / {profile.sendLimitPerCycle}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              cyclePct >= 100 ? 'bg-amber-500' : 'bg-cyan-500'
                            }`}
                            style={{ width: `${cyclePct}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-zinc-400">
                          <span>Daily Cap • Total Lifetime: {profile.totalSentCount}</span>
                          <span className="text-white font-bold">
                            {profile.sentToday} / {profile.dailyLimit}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              dailyPct >= 100 ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${dailyPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {profile.lastError && (
                      <div className="text-[11px] font-mono text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-xl px-3 py-1.5">
                        Last Relay Error: {profile.lastError}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 3: IMPORTED EMAILS (AUTO-SEPARATED)                            */}
      {/* ===================================================================== */}
      {subTab === 'leads' && (
        <div className="space-y-6">
          {/* Import Box + Auto-Separation Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-red-500" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Import External Email Leads (CSV / TXT / Paste)
                  </h4>
                </div>
                <label className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Upload .CSV / .TXT</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleCsvFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <form onSubmit={handleImportLeadsSubmit} className="space-y-3 text-xs">
                <textarea
                  rows={5}
                  value={rawLeadsInput}
                  onChange={(e) => setRawLeadsInput(e.target.value)}
                  placeholder={
                    'Paste emails, CSV rows (email,name), or "Name <email@domain.com>"...\nelon.fan@tesla-club.org, Elon Fan\ndriver99@plaid-racing.io'
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-2xl p-3.5 text-white font-mono placeholder-zinc-600 focus:outline-none focus:border-red-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-zinc-400">
                    New leads enter <strong className="text-cyan-400">Non-Broadcasted</strong>. Already broadcasted emails remain safely separated.
                  </span>
                  <button
                    type="submit"
                    disabled={isImportingLeads}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isImportingLeads ? 'Importing...' : 'Import & Auto-Separate Leads'}
                  </button>
                </div>
              </form>
            </div>

            {/* Auto-Separated Segment Overview */}
            <div className="lg:col-span-5 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl flex flex-col justify-between">
              <div className="space-y-1 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Auto-Separated Imported Queues
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Broadcasted leads are automatically separated from pending non-broadcasted leads after every send.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setLeadSegment('non_broadcasted')}
                  className="p-3.5 rounded-2xl bg-cyan-950/25 border border-cyan-500/30 text-left hover:border-cyan-400 transition cursor-pointer"
                >
                  <span className="text-[10px] font-mono text-cyan-300 block">NON-BROADCASTED</span>
                  <span className="text-2xl font-heading font-black text-white tabular-nums">
                    {leadStats.nonBroadcasted}
                  </span>
                  <span className="text-[11px] text-zinc-400 block">Ready in pending queue</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeadSegment('broadcasted')}
                  className="p-3.5 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 text-left hover:border-emerald-400 transition cursor-pointer"
                >
                  <span className="text-[10px] font-mono text-emerald-300 block">BROADCASTED</span>
                  <span className="text-2xl font-heading font-black text-white tabular-nums">
                    {leadStats.broadcasted}
                  </span>
                  <span className="text-[11px] text-zinc-400 block">Successfully dispatched</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeadSegment('failed')}
                  className="p-3.5 rounded-2xl bg-rose-950/25 border border-rose-500/30 text-left hover:border-rose-400 transition cursor-pointer"
                >
                  <span className="text-[10px] font-mono text-rose-300 block">FAILED / RETRY</span>
                  <span className="text-2xl font-heading font-black text-white tabular-nums">
                    {leadStats.failed}
                  </span>
                  <span className="text-[11px] text-zinc-400 block">Click to inspect &amp; requeue</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCampaignAudience('non_broadcasted_imported');
                    setSubTab('broadcast');
                  }}
                  className="p-3.5 rounded-2xl bg-red-950/30 border border-red-500/40 text-left hover:bg-red-950/50 transition cursor-pointer flex flex-col justify-between"
                >
                  <span className="text-[10px] font-mono text-red-300 block">QUICK LAUNCH</span>
                  <span className="text-xs font-bold text-white flex items-center gap-1 mt-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Broadcast Pending</span>
                  </span>
                  <span className="text-[11px] text-zinc-400">Target {leadStats.nonBroadcasted} leads</span>
                </button>
              </div>
            </div>
          </div>

          {/* Lead Segment Table & Controls */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
                {[
                  { id: 'all' as LeadSegmentTab, label: `All (${leadStats.total})` },
                  {
                    id: 'non_broadcasted' as LeadSegmentTab,
                    label: `Non-Broadcasted (${leadStats.nonBroadcasted})`,
                  },
                  {
                    id: 'broadcasted' as LeadSegmentTab,
                    label: `Broadcasted (${leadStats.broadcasted})`,
                  },
                  { id: 'failed' as LeadSegmentTab, label: `Failed (${leadStats.failed})` },
                ].map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setLeadSegment(seg.id);
                      setSelectedLeadEmails(new Set());
                    }}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                      leadSegment === seg.id
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {seg.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Filter email, SMTP, campaign..."
                    className="bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleExportLeadsCsv(leadSegment)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                {leadStats.failed > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleRequeueLeads('failed')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-semibold cursor-pointer"
                  >
                    Re-queue Failed ({leadStats.failed})
                  </button>
                )}
                {selectedLeadEmails.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleRequeueLeads('selected')}
                      className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                    >
                      Move {selectedLeadEmails.size} to Non-Broadcasted
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLeads('selected')}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                    >
                      Delete ({selectedLeadEmails.size})
                    </button>
                  </>
                )}
                {leadSegment !== 'all' && filteredLeads.length > 0 && (
                  confirmClearSegment === leadSegment ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleDeleteLeads(leadSegment)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearSegment(null)}
                        className="px-2 py-1.5 rounded-xl bg-zinc-800 text-zinc-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearSegment(leadSegment)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-rose-950 border border-zinc-700 text-rose-300 cursor-pointer"
                    >
                      Clear Segment
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-zinc-900/40 border border-zinc-800 text-xs text-zinc-400">
                No imported email leads in this segment.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 max-h-[440px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800 sticky top-0">
                    <tr>
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={
                            filteredLeads.length > 0 &&
                            filteredLeads.every((l) => selectedLeadEmails.has(l.email))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedLeadEmails(new Set(filteredLeads.map((l) => l.email)));
                            } else {
                              setSelectedLeadEmails(new Set());
                            }
                          }}
                        />
                      </th>
                      <th className="p-3">Lead Email &amp; Name</th>
                      <th className="p-3">Broadcast Status</th>
                      <th className="p-3">SMTP Relay Used</th>
                      <th className="p-3">Last Campaign &amp; Note</th>
                      <th className="p-3 text-right">Last Broadcast / Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {filteredLeads.slice(0, 300).map((lead) => (
                      <tr key={lead.email} className="hover:bg-zinc-900/40">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedLeadEmails.has(lead.email)}
                            onChange={(e) => {
                              const next = new Set(selectedLeadEmails);
                              if (e.target.checked) next.add(lead.email);
                              else next.delete(lead.email);
                              setSelectedLeadEmails(next);
                            }}
                          />
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-white block">{lead.email}</span>
                          {lead.name && (
                            <span className="text-[11px] text-zinc-400">{lead.name}</span>
                          )}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono uppercase font-bold border ${
                              lead.broadcastStatus === 'broadcasted'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : lead.broadcastStatus === 'failed'
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                            }`}
                          >
                            {lead.broadcastStatus.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-zinc-300">
                          {lead.lastSmtpLabel || '—'}
                        </td>
                        <td className="p-3 text-zinc-300">
                          <span className="block truncate max-w-[220px]">
                            {lead.lastCampaignTitle || `Imported (${lead.source})`}
                          </span>
                          {lead.lastError && (
                            <span className="text-[10px] text-rose-400 font-mono block truncate max-w-[220px]">
                              {lead.lastError}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right font-mono text-[11px] text-zinc-400">
                          {lead.lastBroadcastAt
                            ? `${new Date(lead.lastBroadcastAt).toLocaleString()} (${lead.broadcastCount}×)`
                            : `Pending (${lead.importedAt})`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 4: CRON AUTOMATION & SCHEDULED CAMPAIGNS                       */}
      {/* ===================================================================== */}
      {subTab === 'automation' && (
        <div className="space-y-6">
          {/* Email Cron Jobs Live Control */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-cyan-500/30 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-cyan-400" />
                  <h4 className="font-heading font-bold text-base text-white">
                    Automated Email Marketing Cron Jobs
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Automates scheduled campaigns, SMTP rotation recovery, H/M/S cooldown completion &amp; restart from 1st SMTP, and failure incident digests. Changes take effect immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRunEmailCronNow(true)}
                disabled={isRunningCronNow}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRunningCronNow ? 'animate-spin' : ''}`} />
                <span>Run All Email Crons Now</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {cronJobsConfig
                .filter(
                  (j) => j.id === 'email_broadcast_cron' || j.id === 'email_failure_digest_cron'
                )
                .map((job) => (
                  <div
                    key={job.id}
                    className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{job.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                              job.enabled
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                            }`}
                          >
                            {job.enabled ? 'ENABLED' : 'PAUSED'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">{job.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleCronJobEnabled(job.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          job.enabled
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {job.enabled ? 'Pause Cron' : 'Enable Cron'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-zinc-400">Interval (min):</span>
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        value={cronIntervalsDraft[job.id] ?? job.intervalMinutes}
                        onChange={(e) =>
                          setCronIntervalsDraft({
                            ...cronIntervalsDraft,
                            [job.id]: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-20 bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveCronInterval(job.id)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold cursor-pointer"
                      >
                        Save Interval
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await runCronJobById(job.id);
                          await fetchSuiteState(true);
                          showToast(res.summary, res.success ? 'success' : 'error');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 font-semibold cursor-pointer"
                      >
                        Trigger Once
                      </button>
                    </div>

                    <div className="text-[11px] font-mono text-zinc-400 pt-2 border-t border-zinc-800/80 flex flex-wrap justify-between gap-2">
                      <span>Runs: {job.runsCount}</span>
                      <span>
                        Last Run:{' '}
                        {(() => {
                          if (!job.lastRunAt || job.lastRunAt === 'Never' || job.lastRunAt === 'Standby') return 'Never';
                          const parsed = new Date(job.lastRunAt);
                          return Number.isNaN(parsed.getTime()) ? 'Never' : parsed.toLocaleString();
                        })()}
                      </span>
                    </div>
                    {job.lastSummary && (
                      <div className="text-[11px] text-zinc-300 bg-black/50 p-2 rounded-xl border border-zinc-800/70">
                        {job.lastSummary}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>

          {/* Auto-Broadcast New Leads Policy & Scheduled Campaign Creator */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left 5 cols: Auto-Broadcast New Non-Broadcasted Leads Policy */}
            <div className="xl:col-span-5 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
                <Bot className="w-5 h-5 text-amber-400" />
                <h4 className="font-heading font-bold text-sm text-white">
                  Auto-Broadcast New Imported Leads Policy
                </h4>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(policyDraft.cronAutoBroadcastNewLeads)}
                  onChange={(e) =>
                    setPolicyDraft({
                      ...policyDraft,
                      cronAutoBroadcastNewLeads: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded bg-zinc-950 border-zinc-700 text-red-600"
                />
                <span className="text-zinc-200 leading-relaxed">
                  Automatically broadcast to newly imported non-broadcasted leads whenever Email Cron runs and no job is active.
                </span>
              </label>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-zinc-400 block mb-1">Auto-Campaign Title</label>
                  <input
                    type="text"
                    value={policyDraft.cronCampaignTitle || ''}
                    onChange={(e) =>
                      setPolicyDraft({ ...policyDraft, cronCampaignTitle: e.target.value })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Auto-Campaign Subject</label>
                  <input
                    type="text"
                    value={policyDraft.cronCampaignSubject || ''}
                    onChange={(e) =>
                      setPolicyDraft({ ...policyDraft, cronCampaignSubject: e.target.value })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Auto-Campaign Body</label>
                  <textarea
                    rows={4}
                    value={policyDraft.cronCampaignBody || ''}
                    onChange={(e) =>
                      setPolicyDraft({ ...policyDraft, cronCampaignBody: e.target.value })
                    }
                    placeholder="Message sent automatically to newly imported non-broadcasted leads..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white font-mono"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleSaveBroadcastPolicy()}
                disabled={isSavingPolicy}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {isSavingPolicy ? 'Saving Automation Rules...' : 'Save Auto-Broadcast Cron Rules'}
              </button>
            </div>

            {/* Right 7 cols: Schedule & Recurring Broadcast Campaigns */}
            <div className="xl:col-span-7 p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-heading font-bold text-sm text-white">
                    Schedule One-Time or Recurring Broadcast Campaign
                  </h4>
                </div>
              </div>

              <form onSubmit={handleScheduleCampaign} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-zinc-400 block mb-1">Campaign Title</label>
                    <input
                      type="text"
                      required
                      value={scheduleTitle}
                      onChange={(e) => setScheduleTitle(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Target Audience</label>
                    <select
                      value={scheduleAudience}
                      onChange={(e) => setScheduleAudience(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="non_broadcasted_imported">Non-Broadcasted Imported Leads</option>
                      <option value="all_imported">All Imported Leads</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Run At (Local Time, blank = next cron)</label>
                    <input
                      type="datetime-local"
                      value={scheduleForLocal}
                      onChange={(e) => setScheduleForLocal(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">Repeat Every (min, 0 = once)</label>
                    <input
                      type="number"
                      min={0}
                      max={43200}
                      value={scheduleRecurringMin}
                      onChange={(e) =>
                        setScheduleRecurringMin(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    value={scheduleSubject}
                    onChange={(e) => setScheduleSubject(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Email Body</label>
                  <textarea
                    rows={4}
                    required
                    value={scheduleBody}
                    onChange={(e) => setScheduleBody(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-white font-mono"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scheduleOnlyNonBroadcasted}
                      onChange={(e) => setScheduleOnlyNonBroadcasted(e.target.checked)}
                      className="rounded bg-zinc-900 border-zinc-700 text-red-600"
                    />
                    <span>Skip already broadcasted leads</span>
                  </label>
                  <button
                    type="submit"
                    disabled={isCreatingSchedule}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isCreatingSchedule ? 'Scheduling...' : 'Queue Scheduled Campaign'}</span>
                  </button>
                </div>
              </form>

              {/* Queued Campaigns List */}
              <div className="space-y-2 pt-3 border-t border-zinc-800">
                <div className="text-xs font-bold text-zinc-300">
                  Scheduled Campaigns Queue ({scheduledCampaigns.length})
                </div>
                {scheduledCampaigns.length === 0 ? (
                  <p className="text-xs text-zinc-500">No scheduled or recurring campaigns queued yet.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {scheduledCampaigns.map((sc) => (
                      <div
                        key={sc.id}
                        className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{sc.campaignTitle}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                                sc.status === 'scheduled'
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : sc.status === 'completed'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {sc.status}
                            </span>
                            {sc.recurringIntervalMinutes && sc.recurringIntervalMinutes > 0 && (
                              <span className="text-[10px] font-mono text-amber-300">
                                Every {sc.recurringIntervalMinutes}m
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-400 font-mono block">
                            Next Run: {new Date(sc.scheduledForIso).toLocaleString()} • Runs: {sc.triggerCount}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleScheduledCampaign(sc.id)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-200 cursor-pointer"
                          >
                            {sc.status === 'paused' ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteScheduledCampaign(sc.id)}
                            className="p-1.5 rounded-lg bg-zinc-950 hover:bg-rose-950 border border-rose-500/30 text-rose-300 cursor-pointer"
                            title="Delete scheduled campaign"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 5: FAILURE REPORTS & ADMIN EMAIL ALERTS                        */}
      {/* ===================================================================== */}
      {subTab === 'failures' && (
        <div className="space-y-6">
          {/* Admin Alert Config & Immediate Dispatch */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-rose-500/35 space-y-5 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <BellRing className="w-5 h-5 text-rose-400" />
                  <h4 className="font-heading font-bold text-base text-white">
                    Failed Broadcast Diagnostics &amp; Admin Email Notification
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Every failed delivery logs its SMTP relay, error code, exact failure reason, troubleshooting tip, and dispatches incident alerts via your isolated App Users SMTP.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleNotifyAdminFailures()}
                  disabled={isNotifyingAdmin}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isNotifyingAdmin ? 'Emailing Admin...' : 'Notify Admin Email Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRequeueLeads('failed')}
                  disabled={leadStats.failed === 0}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Re-queue Failed ({leadStats.failed})</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleResolveFailures('all')}
                  disabled={isResolvingFailures || failureStats.unresolved === 0}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark All Resolved</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearFailures('resolved')}
                  className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs cursor-pointer"
                >
                  Clear Resolved
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-xs">
              <div className="md:col-span-5">
                <label className="text-zinc-400 block mb-1">Admin Alert Notification Email</label>
                <input
                  type="email"
                  value={policyDraft.adminAlertEmail ?? failureStats.adminAlertEmail ?? ''}
                  onChange={(e) =>
                    setPolicyDraft({ ...policyDraft, adminAlertEmail: e.target.value })
                  }
                  placeholder={failureStats.adminAlertEmail || 'admin@aptfleet.store'}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-zinc-400 block mb-1">Min Failures Before Email</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={policyDraft.adminAlertMinFailures ?? 1}
                  onChange={(e) =>
                    setPolicyDraft({
                      ...policyDraft,
                      adminAlertMinFailures: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="md:col-span-3">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={policyDraft.notifyAdminOnFailure !== false}
                    onChange={(e) =>
                      setPolicyDraft({ ...policyDraft, notifyAdminOnFailure: e.target.checked })
                    }
                    className="rounded bg-zinc-950 border-zinc-700 text-red-600"
                  />
                  <span className="text-zinc-200">Auto-email admin on failure</span>
                </label>
              </div>
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={() => void handleSaveBroadcastPolicy()}
                  disabled={isSavingPolicy}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold cursor-pointer"
                >
                  Save Alert Config
                </button>
              </div>
            </div>

            {/* Failure Reports Diagnostic Table */}
            {failedReports.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-zinc-900/50 border border-zinc-800 text-xs text-zinc-400">
                No failed email broadcasts logged. Delivery failures will appear here with root-cause reasons and remediation advice.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 max-h-[460px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800 sticky top-0">
                    <tr>
                      <th className="p-3">Time</th>
                      <th className="p-3">Recipient</th>
                      <th className="p-3">Bulk SMTP &amp; Host</th>
                      <th className="p-3">Failure Reason &amp; Fix</th>
                      <th className="p-3">Admin Email</th>
                      <th className="p-3 text-right">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {failedReports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-zinc-900/40 align-top">
                        <td className="p-3 text-[10px] font-mono text-zinc-400 whitespace-nowrap">
                          {new Date(rep.timestamp).toLocaleString()}
                        </td>
                        <td className="p-3 font-mono text-white">
                          <span className="block">{rep.recipientEmail}</span>
                          <span className="text-[10px] text-zinc-500">{rep.campaignTitle}</span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-zinc-300">
                          <span className="block font-semibold">{rep.smtpLabel}</span>
                          <span className="text-[10px] text-zinc-500">{rep.smtpHost || 'N/A'}</span>
                        </td>
                        <td className="p-3 space-y-1 max-w-sm">
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold">
                            {rep.errorCode}
                          </span>
                          <p className="text-rose-200 text-[11px] font-mono break-words">
                            {rep.errorMessage}
                          </p>
                          <p className="text-[11px] text-cyan-300 flex items-start gap-1">
                            <Wrench className="w-3 h-3 mt-0.5 shrink-0" />
                            <span>{rep.troubleshooting}</span>
                          </p>
                        </td>
                        <td className="p-3 font-mono text-[10px]">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              rep.adminNotified
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {rep.adminNotified ? 'Notified' : 'Pending Digest'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {rep.resolved ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px]">
                              Resolved
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleResolveFailures('selected', [rep.id])}
                              className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-emerald-950 border border-emerald-500/40 text-emerald-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 4: TRACKABILITY & AUDIT TRAIL                                  */}
      {/* ===================================================================== */}
      {subTab === 'tracking' && (
        <div className="space-y-6">
          {/* Broadcast Action Trackability Timeline */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-amber-400" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Broadcast Actions Trackability &amp; Rotation Audit Trail
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Real-time ledger of every broadcast start, SMTP auto-rotation, send-limit trigger, cooldown window, condition block, auto-resume, and lead dispatch.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search email, SMTP, detail..."
                    className="bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-white focus:outline-none"
                  />
                </div>
                <select
                  value={logActionFilter}
                  onChange={(e) => setLogActionFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-1.5 text-zinc-200 focus:outline-none"
                >
                  <option value="all">All Actions</option>
                  <option value="email_sent">Email Sent</option>
                  <option value="email_failed">Email Failed</option>
                  <option value="smtp_rotated">SMTP Rotated</option>
                  <option value="restarted_from_first_smtp">Restarted From 1st SMTP</option>
                  <option value="cooldown_started">Cooldown Started</option>
                  <option value="cooldown_ended">Cooldown Ended</option>
                  <option value="auto_resumed">Auto Resumed</option>
                  <option value="conditions_blocked">Conditions Blocked</option>
                  <option value="admin_alert_sent">Admin Alert Sent</option>
                  <option value="cron_cycle_executed">Cron Cycle Executed</option>
                  <option value="campaign_scheduled">Campaign Scheduled</option>
                  <option value="campaign_scheduled_triggered">Scheduled Campaign Triggered</option>
                  <option value="ai_action_executed">AI Action Executed</option>
                  <option value="failure_resolved">Failure Resolved</option>
                  <option value="leads_imported">Leads Imported</option>
                  <option value="leads_requeued">Leads Requeued</option>
                  <option value="job_completed">Job Completed</option>
                </select>
              </div>
            </div>

            {filteredActionLogs.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-zinc-900/50 border border-zinc-800 text-xs text-zinc-400">
                No broadcast action events recorded yet. Import leads or launch a multi-SMTP broadcast to see live action tracking.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 max-h-[420px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800 sticky top-0">
                    <tr>
                      <th className="p-3">Time</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">SMTP / Actor</th>
                      <th className="p-3">Recipient</th>
                      <th className="p-3">Action Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70 font-mono">
                    {filteredActionLogs.slice(0, 150).map((ev) => (
                      <tr key={ev.id} className="hover:bg-zinc-900/40">
                        <td className="p-3 text-zinc-400 text-[10px] whitespace-nowrap">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap ${
                              ev.actionType === 'email_sent' ||
                              ev.actionType === 'job_completed' ||
                              ev.actionType === 'auto_resumed' ||
                              ev.actionType === 'restarted_from_first_smtp' ||
                              ev.actionType === 'failure_resolved'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : ev.actionType === 'smtp_rotated' ||
                                  ev.actionType === 'cooldown_started' ||
                                  ev.actionType === 'cooldown_ended' ||
                                  ev.actionType === 'cron_cycle_executed' ||
                                  ev.actionType === 'campaign_scheduled_triggered'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : ev.actionType === 'email_failed' ||
                                  ev.actionType === 'conditions_blocked' ||
                                  ev.actionType === 'job_cancelled' ||
                                  ev.actionType === 'admin_alert_sent'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            }`}
                          >
                            {ev.actionType.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-3 text-[11px] text-zinc-300">
                          {ev.smtpLabel || ev.actor}
                        </td>
                        <td className="p-3 text-[11px] text-white">
                          {ev.recipientEmail || '—'}
                        </td>
                        <td className="p-3 text-[11px] text-zinc-300 font-sans">{ev.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* App Users Management Transactional Dispatch Log */}
          <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                    Unified Two-Channel SMTP Dispatch Log
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Live audit log tagging every outbound email by isolated channel (<span className="text-cyan-300 font-semibold">Users Mgmt SMTP</span> vs <span className="text-amber-300 font-semibold">Bulk Broadcast Pool</span>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchSuiteState(false)}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {mailerLogs.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400">
                No email dispatches logged in this session yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 max-h-[340px] overflow-y-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800 sticky top-0">
                    <tr>
                      <th className="p-3">Channel &amp; Type</th>
                      <th className="p-3">Recipient</th>
                      <th className="p-3">Subject &amp; Relay Detail</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Dispatched At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70 font-mono">
                    {mailerLogs.slice(0, 50).map((log) => {
                      const isUsersChannel = log.channel !== 'marketing_continuous';
                      return (
                      <tr key={log.id} className="hover:bg-zinc-900/40">
                        <td className="p-3 space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[9px] uppercase font-bold border ${
                              isUsersChannel
                                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            }`}
                          >
                            {isUsersChannel ? 'USERS MGMT SMTP' : 'BULK BROADCAST'}
                          </span>
                          <span className="block px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] uppercase text-zinc-200 font-bold w-fit">
                            {log.type.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-3 text-white break-all max-w-[180px]">{log.recipient}</td>
                        <td className="p-3 text-zinc-300">
                          <span className="block truncate max-w-xs">{log.subject}</span>
                          {(log.smtpLabel || log.host) && (
                            <span className="text-[10px] text-zinc-400 block truncate max-w-xs">
                              Relay: {log.smtpLabel ? `${log.smtpLabel} · ` : ''}{log.host || 'default'}
                            </span>
                          )}
                          {log.detail && (
                            <span className="text-[10px] text-zinc-500 block truncate max-w-xs">
                              {log.detail}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              log.status === 'delivered'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : log.status === 'queued'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="p-3 text-right text-zinc-400 text-[10px] whitespace-nowrap">
                          {new Date(log.dispatchedAt).toLocaleString()}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBTAB 5: NEWSLETTER MAILING LIST                                     */}
      {/* ===================================================================== */}
      {subTab === 'newsletter' && (
        <AdminNewsletterManager
          onSelectForBulkSend={() => {
            setCampaignAudience('all_registered_and_subscribers');
            setSubTab('broadcast');
          }}
        />
      )}
    </div>
  );
};
