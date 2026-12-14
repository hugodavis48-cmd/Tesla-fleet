import React, { useCallback, useEffect, useState } from 'react';
import {
  Database,
  RefreshCw,
  Download,
  FileArchive,
  CheckCircle2,
  AlertCircle,
  Save,
  Trash2,
  Plus,
  Edit3,
  Copy,
  HardDrive,
  Activity,
  Lock,
  Code2,
  X,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { getMemorySessionToken } from '../lib/sessionMemory';

interface SupabaseSyncLogEntry {
  id: string;
  timestamp: string;
  action: string;
  status: 'success' | 'warning' | 'error' | 'info';
  tableName?: string;
  recordsAffected: number;
  latencyMs: number;
  message: string;
}

interface SupabaseStatusResponse {
  success?: boolean;
  projectVersion?: string;
  configured: boolean;
  connected: boolean;
  enabled: boolean;
  supabaseUrl: string;
  jwksUrl: string;
  publishableKeyPreview: string;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  secretKeySource?: 'SUPABASE_SECRET_KEY' | 'SUPABASE_SERVICE_ROLE_KEY' | 'none';
  storageBucket: string;
  backupBucket: string;
  tablePrefix: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  storageBackupEnabled: boolean;
  mode: 'supabase' | 'local_json_fallback';
  lastConnectedAt: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  latencyMs: number | null;
  readyTables?: string[];
  missingTables?: string[];
  tableCounts: Record<string, number>;
  allowedTables: string[];
  recentLogs: SupabaseSyncLogEntry[];
  storageBackups?: Array<{ name: string; size?: number; createdAt?: string; publicUrl?: string }>;
  jwksReachable?: boolean;
  storageBucketsStatus?: {
    mediaBucketReady?: boolean;
    backupBucketReady?: boolean;
    mediaBucket?: { name: string; exists: boolean; public?: boolean };
    backupBucket?: { name: string; exists: boolean; public?: boolean };
  };
}

export const AdminDatabaseSupabaseManager: React.FC = () => {
  const { showToast } = useApp();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [status, setStatus] = useState<SupabaseStatusResponse | null>(null);
  const [logs, setLogs] = useState<SupabaseSyncLogEntry[]>([]);
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'warning' | 'error'>('all');
  const [liveMonitor, setLiveMonitor] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);

  // Editable non-secret config form
  const [enabled, setEnabled] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [storageBackupEnabled, setStorageBackupEnabled] = useState(true);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState(5);
  const [supabaseUrl, setSupabaseUrl] = useState('https://bvzgmajasahgrytqaepi.supabase.co');
  const [publishableKey, setPublishableKey] = useState('');
  const [jwksUrl, setJwksUrl] = useState(
    'https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json'
  );
  const [storageBucket, setStorageBucket] = useState('aptfleet-media');
  const [backupBucket, setBackupBucket] = useState('aptfleet-backups');

  // Schema & Record Explorer
  const [schemaSql, setSchemaSql] = useState('');
  const [showSchemaModal, setShowSchemaModal] = useState(false);
  const [selectedTable, setSelectedTable] = useState('aptfleet_site_state');
  const [tableRows, setTableRows] = useState<Record<string, any>[]>([]);
  const [tableSource, setTableSource] = useState<'supabase' | 'local'>('local');
  const [tableNote, setTableNote] = useState<string | null>(null);
  const [isLoadingTable, setIsLoadingTable] = useState(false);

  // Add / Edit Record modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordJsonDraft, setRecordJsonDraft] = useState('{\n  "id": "custom_record_1"\n}');
  const [isSavingRecord, setIsSavingRecord] = useState(false);

  // Interactive Schema Setup, Storage Bucket & One-Click RLS Validation
  const [migrationReport, setMigrationReport] = useState<{
    checkedAt: string;
    totalTables: number;
    migratedCount: number;
    missingCount: number;
    allMigrated: boolean;
    summary: string;
    tables: Array<{
      tableName: string;
      primaryKey: string;
      exists: boolean;
      rowCount: number;
      status: 'migrated' | 'missing' | 'unconfigured';
      detail: string;
    }>;
  } | null>(null);
  const [bucketReport, setBucketReport] = useState<{
    checkedAt: string;
    allReady: boolean;
    summary: string;
    mediaBucket: {
      name: string;
      exists: boolean;
      public: boolean | null;
      reachable: boolean;
      sampleObjectCount: number;
      createdNow: boolean;
      error: string | null;
    };
    backupBucket: {
      name: string;
      exists: boolean;
      public: boolean | null;
      reachable: boolean;
      createdNow: boolean;
      error: string | null;
    };
  } | null>(null);
  const [rlsReport, setRlsReport] = useState<{
    checkedAt: string;
    totalTables: number;
    protectedCount: number;
    emptyZeroAnonCount: number;
    exposedCount: number;
    missingCount: number;
    overallPass: boolean;
    summary: string;
    tables: Array<{
      tableName: string;
      tableExists: boolean;
      adminRowCount: number | null;
      anonRowCount: number | null;
      anonErrorCode: string | null;
      status: string;
      detail: string;
    }>;
  } | null>(null);
  const [isCheckingMigrations, setIsCheckingMigrations] = useState(false);
  const [isVerifyingBuckets, setIsVerifyingBuckets] = useState(false);
  const [isValidatingRls, setIsValidatingRls] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const fetchStatus = useCallback(async (hydrateForm = false) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/database/status', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) return;
      const data = (await res.json()) as SupabaseStatusResponse;
      setStatus(data);
      if (Array.isArray(data.recentLogs)) {
        setLogs(data.recentLogs);
      }
      if (hydrateForm) {
        setEnabled(data.enabled);
        setAutoSyncEnabled(data.autoSyncEnabled);
        setStorageBackupEnabled(data.storageBackupEnabled);
        setSyncIntervalMinutes(data.syncIntervalMinutes || 5);
        setSupabaseUrl(data.supabaseUrl || 'https://bvzgmajasahgrytqaepi.supabase.co');
        setJwksUrl(
          data.jwksUrl ||
            'https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json'
        );
        setStorageBucket(data.storageBucket || 'aptfleet-media');
        setBackupBucket(data.backupBucket || 'aptfleet-backups');
      }
    } catch {
      // ignore polling hiccup
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders]);

  const fetchTableRecords = useCallback(
    async (tableName: string) => {
      setIsLoadingTable(true);
      try {
        const res = await fetch(`/api/admin/database/records/${encodeURIComponent(tableName)}`, {
          credentials: 'include',
          headers: authHeaders(),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setTableRows(Array.isArray(data.rows) ? data.rows : []);
          setTableSource(data.source === 'supabase' ? 'supabase' : 'local');
          setTableNote(data.note || null);
        } else {
          showToast(data?.error || 'Failed to read table rows.', 'error');
        }
      } catch {
        showToast('Network error reading table records.', 'error');
      } finally {
        setIsLoadingTable(false);
      }
    },
    [authHeaders, showToast]
  );

  useEffect(() => {
    void fetchStatus(true);
    void fetchTableRecords('aptfleet_site_state');
  }, [fetchStatus, fetchTableRecords]);

  useEffect(() => {
    if (!liveMonitor) return;
    const id = window.setInterval(() => {
      void fetchStatus(false);
    }, 15000);
    return () => window.clearInterval(id);
  }, [liveMonitor, fetchStatus]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      const payload: Record<string, unknown> = {
        enabled,
        autoSyncEnabled,
        storageBackupEnabled,
        syncIntervalMinutes: Math.max(1, Math.min(1440, Number(syncIntervalMinutes) || 5)),
        supabaseUrl: supabaseUrl.trim(),
        jwksUrl: jwksUrl.trim(),
        storageBucket: storageBucket.trim(),
        backupBucket: backupBucket.trim(),
      };
      if (publishableKey.trim()) {
        payload.publishableKey = publishableKey.trim();
      }
      const res = await fetch('/api/admin/database/config', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.status) {
          setStatus(data.status);
          if (Array.isArray(data.status.recentLogs)) setLogs(data.status.recentLogs);
        }
        setPublishableKey('');
        showToast(data.message || 'Supabase setup saved and applied immediately!', 'success');
      } else {
        showToast(data.error || 'Failed to save Supabase configuration.', 'error');
      }
    } catch {
      showToast('Failed to contact Supabase config endpoint.', 'error');
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/admin/database/sync', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });
      const data = await res.json();
      if (data.status) {
        setStatus({ ...data.status, storageBackups: data.storageBackups || [] });
        if (Array.isArray(data.status.recentLogs)) setLogs(data.status.recentLogs);
      }
      if (res.ok && data.success) {
        showToast(data.message || 'Synced all records and Storage backup to Supabase.', 'success');
        void fetchTableRecords(selectedTable);
      } else {
        showToast(
          data.message || data.error || 'Local snapshot synced cleanly; configure SUPABASE_SECRET_KEY in .env to push remotely.',
          'info'
        );
      }
    } catch {
      showToast('Sync endpoint unreachable.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await fetch('/api/admin/database/logs/clear', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.logs)) {
        setLogs(data.logs);
        showToast('Sync log buffer cleared.', 'success');
      }
    } catch {
      showToast('Unable to clear sync logs.', 'error');
    }
  };

  const handleOpenSchema = async () => {
    try {
      const res = await fetch('/api/admin/database/schema', {
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.sql) {
        setSchemaSql(data.sql);
        setShowSchemaModal(true);
      }
    } catch {
      showToast('Could not load Supabase SQL schema.', 'error');
    }
  };

  const handleExportJson = async () => {
    setIsExportingJson(true);
    try {
      const res = await fetch('/api/admin/database/export', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('Database export failed.', 'error');
        return;
      }
      const payload = await res.json();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aptfleet-supabase-backup-v${payload.projectVersion || '2.4.0'}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Full database JSON backup downloaded.', 'success');
    } catch {
      showToast('Error exporting database JSON.', 'error');
    } finally {
      setIsExportingJson(false);
    }
  };

  const handleExportSql = async () => {
    try {
      const res = await fetch('/api/admin/database/export?format=sql', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('SQL schema export failed.', 'error');
        return;
      }
      const sqlText = await res.text();
      const blob = new Blob([sqlText], { type: 'application/sql' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aptfleet-supabase-schema-${new Date().toISOString().slice(0, 10)}.sql`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Supabase SQL schema downloaded.', 'success');
    } catch {
      showToast('Failed to download SQL schema.', 'error');
    }
  };

  const handleExportProjectZip = async () => {
    setIsExportingZip(true);
    try {
      const res = await fetch('/api/admin/project/export-zip', {
        credentials: 'include',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('Failed to generate project ZIP archive.', 'error');
        return;
      }
      const version = res.headers.get('X-Project-Version') || status?.projectVersion || '2.4.0';
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aptfleet-project-v${version}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Project archive v${version} (code + README + DB + schema) downloaded!`, 'success');
    } catch {
      showToast('Project ZIP export failed.', 'error');
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleSaveTableRecord = async () => {
    setIsSavingRecord(true);
    try {
      const parsed = JSON.parse(recordJsonDraft);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        showToast('Record must be a valid JSON object.', 'error');
        setIsSavingRecord(false);
        return;
      }
      const res = await fetch(`/api/admin/database/records/${encodeURIComponent(selectedTable)}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ record: parsed }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Record updated.', 'success');
        setIsRecordModalOpen(false);
        void fetchTableRecords(selectedTable);
        void fetchStatus(false);
      } else {
        showToast(data.error || 'Failed to save record.', 'error');
      }
    } catch {
      showToast('Invalid JSON syntax in record editor.', 'error');
    } finally {
      setIsSavingRecord(false);
    }
  };

  const getTablePkColumn = (tableName: string): string => {
    if (tableName === 'aptfleet_site_state') return 'state_key';
    if (tableName === 'aptfleet_users') return 'email';
    if (tableName === 'aptfleet_sessions') return 'token';
    return 'id';
  };

  const handleDeleteTableRecord = async (row: Record<string, any>) => {
    const idColumn = getTablePkColumn(selectedTable);
    const idVal = row[idColumn] ?? row.id ?? row.state_key ?? row.email ?? row.token ?? row.key;
    if (!idVal) {
      showToast('Cannot delete record without an identifier.', 'error');
      return;
    }
    try {
      const res = await fetch(
        `/api/admin/database/records/${encodeURIComponent(selectedTable)}/${encodeURIComponent(String(idVal))}?idColumn=${encodeURIComponent(idColumn)}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: authHeaders(),
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Record deleted.', 'success');
        void fetchTableRecords(selectedTable);
        void fetchStatus(false);
      } else {
        showToast(data.error || 'Failed to delete record.', 'error');
      }
    } catch {
      showToast('Failed to delete database record.', 'error');
    }
  };

  const handleCheckMigrations = async () => {
    setIsCheckingMigrations(true);
    try {
      const res = await fetch('/api/admin/database/validate-migrations', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.status) setStatus(data.status);
      if (res.ok && data.report) {
        setMigrationReport(data.report);
        showToast(
          data.report.summary || 'SQL migration status check completed.',
          data.report.allMigrated ? 'success' : 'info'
        );
      } else {
        showToast(data?.error || 'Migration status check failed.', 'error');
      }
    } catch {
      showToast('Failed to reach migration check endpoint.', 'error');
    } finally {
      setIsCheckingMigrations(false);
    }
  };

  const handleVerifyBuckets = async (ensureMediaBucket = false) => {
    setIsVerifyingBuckets(true);
    try {
      const res = await fetch('/api/admin/database/verify-buckets', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ ensureMediaBucket }),
      });
      const data = await res.json();
      if (data.status) setStatus(data.status);
      if (res.ok && data.report) {
        setBucketReport(data.report);
        showToast(
          data.report.summary || 'Storage bucket verification completed.',
          data.report.allReady ? 'success' : 'info'
        );
      } else {
        showToast(data?.error || 'Storage bucket check failed.', 'error');
      }
    } catch {
      showToast('Failed to reach bucket verification endpoint.', 'error');
    } finally {
      setIsVerifyingBuckets(false);
    }
  };

  const handleValidateRls = async () => {
    setIsValidatingRls(true);
    try {
      const res = await fetch('/api/admin/database/validate-rls', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.status) setStatus(data.status);
      if (res.ok && data.report) {
        setRlsReport(data.report);
        showToast(
          data.report.summary || 'One-click RLS validation completed.',
          data.report.overallPass ? 'success' : 'error'
        );
      } else {
        showToast(data?.error || 'RLS validation failed.', 'error');
      }
    } catch {
      showToast('Failed to reach RLS validation endpoint.', 'error');
    } finally {
      setIsValidatingRls(false);
    }
  };

  const allowedTables = status?.allowedTables || [
    'aptfleet_site_state',
    'aptfleet_users',
    'aptfleet_sessions',
    'aptfleet_deposit_requests',
    'aptfleet_deposit_records',
    'aptfleet_transaction_audits',
    'aptfleet_investments',
    'aptfleet_investment_activities',
    'aptfleet_blog_posts',
    'aptfleet_won_prizes',
    'aptfleet_newsletter_subscribers',
    'aptfleet_ai_logs',
  ];

  return (
    <div className="space-y-6">
      {/* Real-Time Supabase Monitor & Quick Actions Header */}
      <div
        className={`p-5 rounded-3xl border flex flex-col xl:flex-row xl:items-center justify-between gap-4 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
              <Database className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-heading font-bold flex items-center gap-2">
                <span>Supabase Database, Storage &amp; Project ZIP Export</span>
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-cyan-400 text-[10px] font-mono">
                  v{status?.projectVersion || '2.4.0'}
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                Server-verified via <code>@supabase/server</code>, <code>@supabase/supabase-js</code> &amp; JWKS asymmetric keys.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span
              className={`fleet-status-badge px-2.5 py-1 rounded-lg border font-mono font-semibold inline-flex items-center gap-1.5 ${
                status?.connected
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
              }`}
            >
              <span
                className={`fleet-status-dot w-2 h-2 rounded-full ${
                  status?.connected ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>
                {status?.connected
                  ? `Supabase Live (${status.latencyMs ?? 0} ms)`
                  : status?.enabled === false
                  ? 'Supabase Paused (Local Fallback)'
                  : 'Local Persistence Fallback Active'}
              </span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1.5 ${
                status?.hasSecretKey
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>
                {status?.secretKeySource === 'SUPABASE_SERVICE_ROLE_KEY'
                  ? 'SUPABASE_SERVICE_ROLE_KEY'
                  : 'SUPABASE_SECRET_KEY'}
                : {status?.hasSecretKey ? 'Configured in Server Secrets' : 'Missing in .env'}
              </span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1.5 ${
                (status?.readyTables?.length || 0) === (status?.allowedTables?.length || 12) &&
                status?.connected
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              }`}
            >
              <Database className="w-3 h-3" />
              <span>
                Schema: {status?.readyTables?.length ?? 0}/{status?.allowedTables?.length ?? 12} Tables
              </span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1.5 ${
                status?.jwksReachable
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>JWKS Auth: {status?.jwksReachable ? 'Verified' : 'Checking'}</span>
            </span>

            {status?.storageBucketsStatus && (
              <span
                className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1.5 ${
                  (status.storageBucketsStatus.mediaBucketReady ??
                    status.storageBucketsStatus.mediaBucket?.exists) &&
                  (status.storageBucketsStatus.backupBucketReady ??
                    status.storageBucketsStatus.backupBucket?.exists)
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                <HardDrive className="w-3 h-3" />
                <span>
                  Buckets:{' '}
                  {status.storageBucketsStatus.mediaBucketReady ??
                  status.storageBucketsStatus.mediaBucket?.exists
                    ? 'media OK'
                    : 'media pending'}{' '}
                  ·{' '}
                  {status.storageBucketsStatus.backupBucketReady ??
                  status.storageBucketsStatus.backupBucket?.exists
                    ? 'backups OK'
                    : 'backups pending'}
                </span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setLiveMonitor((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
                liveMonitor
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800'
              }`}
            >
              <Activity className={`w-3 h-3 ${liveMonitor ? 'animate-pulse' : ''}`} />
              <span>Monitor: {liveMonitor ? 'LIVE (15s)' : 'PAUSED'}</span>
            </button>
          </div>
        </div>

        {/* One-Click Sync & Export Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchStatus(false)}
            disabled={isLoading}
            className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Ping</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSyncNow()}
            disabled={isSyncing}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleOpenSchema()}
            className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-sky-400" />
            <span>SQL Schema</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            disabled={isExportingJson}
            className="px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>{isExportingJson ? 'Exporting...' : 'Export DB JSON'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportProjectZip()}
            disabled={isExportingZip}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-lg shadow-cyan-950/40"
          >
            <FileArchive className="w-3.5 h-3.5" />
            <span>
              {isExportingZip
                ? 'Bundling ZIP...'
                : `Export Project ZIP (v${status?.projectVersion || '2.4.0'})`}
            </span>
          </button>
        </div>
      </div>

      {status?.lastError && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Supabase Connection Notice</p>
            <p className="font-mono text-[11px] opacity-90">{status.lastError}</p>
          </div>
        </div>
      )}

      {/* Table Row Counts Strip */}
      {status && Object.keys(status.tableCounts || {}).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {Object.entries(status.tableCounts).map(([tbl, count]) => (
            <button
              key={tbl}
              type="button"
              onClick={() => {
                setSelectedTable(tbl);
                void fetchTableRecords(tbl);
              }}
              className={`text-left p-3 rounded-2xl border transition cursor-pointer ${
                selectedTable === tbl
                  ? 'bg-emerald-950/40 border-emerald-500/50'
                  : isLight
                  ? 'bg-white border-zinc-200 hover:border-zinc-300'
                  : 'bg-zinc-950/90 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <span className="text-[10px] font-mono text-zinc-400 block truncate">{tbl}</span>
              <span className="text-base font-mono font-bold text-white tabular-nums">
                {Number(count || 0).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Interactive Schema Setup: SQL Migrations, aptfleet-media Bucket & One-Click RLS Validation */}
      <div
        className={`p-5 rounded-3xl border space-y-5 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Interactive Schema Setup, Storage Buckets &amp; RLS Validation</span>
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              Verify PostgreSQL table migrations across all 12 <code>aptfleet_*</code> tables, confirm <code>{status?.storageBucket || 'aptfleet-media'}</code> storage bucket access, and run one-click Row Level Security isolation checks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCheckMigrations()}
              disabled={isCheckingMigrations}
              className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Database className={`w-3.5 h-3.5 ${isCheckingMigrations ? 'animate-spin' : ''}`} />
              <span>{isCheckingMigrations ? 'Checking Tables...' : 'Check SQL Migrations'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleVerifyBuckets(false)}
              disabled={isVerifyingBuckets}
              className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-cyan-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <HardDrive className={`w-3.5 h-3.5 ${isVerifyingBuckets ? 'animate-spin' : ''}`} />
              <span>{isVerifyingBuckets ? 'Verifying...' : `Verify ${status?.storageBucket || 'aptfleet-media'}`}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleValidateRls()}
              disabled={isValidatingRls}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${isValidatingRls ? 'animate-spin' : ''}`} />
              <span>{isValidatingRls ? 'Validating RLS...' : 'Validate RLS Now'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 text-xs">
          {/* Card 1: SQL Migration Readiness */}
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-white flex items-center gap-1.5">
                <Database className="w-4 h-4 text-sky-400" />
                <span>SQL Migration Status</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                  (migrationReport ? migrationReport.allMigrated : (status?.readyTables?.length || 0) === 12 && status?.connected)
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {migrationReport
                  ? `${migrationReport.migratedCount}/${migrationReport.totalTables} Ready`
                  : `${status?.readyTables?.length ?? 0}/${status?.allowedTables?.length ?? 12} Ready`}
              </span>
            </div>

            <p className="text-[11px] text-zinc-400 leading-snug">
              {migrationReport?.summary ||
                'Click "Check SQL Migrations" to audit every aptfleet_* table in PostgreSQL or inspect missing tables.'}
            </p>

            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 font-mono text-[10px]">
              {(migrationReport?.tables ||
                allowedTables.map((tableName) => {
                  const ready = status?.readyTables?.includes(tableName) ?? false;
                  return {
                    tableName,
                    primaryKey: getTablePkColumn(tableName),
                    exists: ready,
                    rowCount: Number(status?.tableCounts?.[tableName] ?? 0),
                    status: status?.hasSecretKey ? (ready ? 'migrated' : 'missing') : 'unconfigured',
                    detail: ready ? 'Table ready' : 'Pending SQL migration',
                  };
                })).map((tbl) => (
                <div
                  key={tbl.tableName}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2"
                >
                  <span className="text-zinc-200 truncate">{tbl.tableName}</span>
                  <span
                    className={
                      tbl.status === 'migrated'
                        ? 'text-emerald-400 shrink-0'
                        : tbl.status === 'missing'
                        ? 'text-rose-400 shrink-0'
                        : 'text-amber-400 shrink-0'
                    }
                  >
                    {tbl.status === 'migrated'
                      ? `OK (${tbl.rowCount})`
                      : tbl.status === 'missing'
                      ? 'Missing'
                      : 'Key Unset'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Storage Buckets (aptfleet-media & aptfleet-backups) */}
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-white flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-cyan-400" />
                <span>Storage Bucket Verification</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                  (bucketReport ? bucketReport.allReady : Boolean(status?.storageBucketsStatus?.mediaBucketReady))
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {bucketReport
                  ? bucketReport.allReady
                    ? 'Buckets Verified'
                    : 'Action Needed'
                  : status?.storageBucketsStatus?.mediaBucketReady
                  ? 'Media Ready'
                  : 'Pending Check'}
              </span>
            </div>

            <div className="space-y-2 text-[11px] font-mono">
              <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-200 font-bold">
                    {bucketReport?.mediaBucket.name || status?.storageBucket || 'aptfleet-media'}
                  </span>
                  <span
                    className={
                      (bucketReport
                        ? bucketReport.mediaBucket.reachable
                        : status?.storageBucketsStatus?.mediaBucketReady)
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {bucketReport
                      ? bucketReport.mediaBucket.reachable
                        ? `Reachable (${bucketReport.mediaBucket.public ? 'Public' : 'Private'})`
                        : bucketReport.mediaBucket.exists
                        ? 'List Error'
                        : 'Missing'
                      : status?.storageBucketsStatus?.mediaBucketReady
                      ? 'Ready'
                      : 'Unverified'}
                  </span>
                </div>
                {bucketReport?.mediaBucket.error && (
                  <p className="text-[10px] text-amber-300">{bucketReport.mediaBucket.error}</p>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-200 font-bold">
                    {bucketReport?.backupBucket.name || status?.backupBucket || 'aptfleet-backups'}
                  </span>
                  <span
                    className={
                      (bucketReport
                        ? bucketReport.backupBucket.reachable
                        : status?.storageBucketsStatus?.backupBucketReady)
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {bucketReport
                      ? bucketReport.backupBucket.reachable
                        ? `Reachable (${bucketReport.backupBucket.public ? 'Public' : 'Private'})`
                        : bucketReport.backupBucket.exists
                        ? 'List Error'
                        : 'Missing'
                      : status?.storageBucketsStatus?.backupBucketReady
                      ? 'Ready'
                      : 'Unverified'}
                  </span>
                </div>
                {bucketReport?.backupBucket.error && (
                  <p className="text-[10px] text-amber-300">{bucketReport.backupBucket.error}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleVerifyBuckets(true)}
              disabled={isVerifyingBuckets}
              className="w-full px-3 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              Verify &amp; Create Missing Buckets
            </button>
          </div>

          {/* Card 3: One-Click RLS Validation */}
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-heading font-bold text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>One-Click RLS Validation</span>
              </span>
              {rlsReport && (
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border inline-flex items-center gap-1 ${
                    rlsReport.overallPass
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {rlsReport.overallPass ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span>{rlsReport.overallPass ? 'RLS Verified' : `${rlsReport.exposedCount} Exposed`}</span>
                </span>
              )}
            </div>

            <p className="text-[11px] text-zinc-400 leading-snug">
              {rlsReport?.summary ||
                'Probes all 12 aptfleet_* tables using the unauthenticated publishable key vs server secret key to confirm Row Level Security blocks anonymous reads.'}
            </p>

            {rlsReport ? (
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 font-mono text-[10px]">
                {rlsReport.tables.map((row) => (
                  <div
                    key={row.tableName}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2"
                    title={row.detail}
                  >
                    <span className="text-zinc-200 truncate">{row.tableName}</span>
                    <span
                      className={
                        row.status === 'rls_protected'
                          ? 'text-emerald-400 shrink-0'
                          : row.status === 'rls_empty_verified_anon_zero'
                          ? 'text-cyan-300 shrink-0'
                          : row.status === 'exposed_public_read'
                          ? 'text-rose-400 shrink-0'
                          : 'text-amber-400 shrink-0'
                      }
                    >
                      {row.status === 'rls_protected'
                        ? 'Protected'
                        : row.status === 'rls_empty_verified_anon_zero'
                        ? '0 Anon Rows'
                        : row.status === 'exposed_public_read'
                        ? `Public (${row.anonRowCount})`
                        : row.status === 'table_missing'
                        ? 'Missing Table'
                        : 'Key Unset'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 text-[11px] text-zinc-400">
                Click &ldquo;Validate RLS Now&rdquo; above to run a non-destructive anonymous key isolation check on all 12 tables.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Config Form + Sync Log Viewer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Supabase Config Editor (Non-Secret Public Settings + Toggles) */}
        <form
          onSubmit={handleSaveConfig}
          className={`xl:col-span-6 p-5 rounded-3xl border space-y-4 ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/75 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Supabase Connection &amp; Auto-Sync Settings</span>
            </h4>
            <button
              type="button"
              onClick={() => setEnabled(!enabled)}
              className={`px-3 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-400'
              }`}
            >
              {enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
              <span>{enabled ? 'Enabled' : 'Disabled'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="text-zinc-400 block mb-1">Supabase Project URL (SUPABASE_URL)</label>
              <input
                type="url"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://bvzgmajasahgrytqaepi.supabase.co"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-zinc-400 block mb-1">
                Publishable Client Key (Public · {status?.publishableKeyPreview || 'unset'})
              </label>
              <input
                type="text"
                value={publishableKey}
                onChange={(e) => setPublishableKey(e.target.value)}
                placeholder="Leave blank to keep existing sb_publishable_... key"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-zinc-400 block mb-1">JWKS Discovery URL (Auth Verification)</label>
              <input
                type="url"
                value={jwksUrl}
                onChange={(e) => setJwksUrl(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Media Storage Bucket</label>
              <input
                type="text"
                value={storageBucket}
                onChange={(e) => setStorageBucket(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">JSON Backup Bucket</label>
              <input
                type="text"
                value={backupBucket}
                onChange={(e) => setBackupBucket(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div>
              <label className="text-zinc-400 block mb-1">Auto-Sync Interval (minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={syncIntervalMinutes}
                onChange={(e) => setSyncIntervalMinutes(Number(e.target.value) || 5)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Background Auto-Sync</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-zinc-200">
                <input
                  type="checkbox"
                  checked={storageBackupEnabled}
                  onChange={(e) => setStorageBackupEnabled(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Mirror Backups to Supabase Storage</span>
              </label>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-400 flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <code>SUPABASE_SECRET_KEY</code> is strictly read from server environment variables (<code>.env</code>) and is never sent to or editable from the browser.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={isSavingConfig}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingConfig ? 'Saving...' : 'Save & Apply Immediately'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportSql()}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>Download .sql Schema</span>
            </button>
          </div>
        </form>

        {/* Real-Time Sync Log Viewer & Storage Backups */}
        <div
          className={`xl:col-span-6 p-5 rounded-3xl border space-y-4 ${
            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/75 border-zinc-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading font-bold text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Live Supabase Sync Log</span>
            </h4>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'success', 'warning', 'error'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogFilter(lvl)}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-mono uppercase cursor-pointer ${
                    logFilter === lvl
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-bold'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void handleClearLogs()}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                Clear Logs
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {logs.filter((entry) => logFilter === 'all' || entry.status === logFilter).length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                No matching sync events logged yet. Click &ldquo;Sync Now&rdquo; to push a full snapshot.
              </p>
            ) : (
              logs
                .filter((entry) => logFilter === 'all' || entry.status === logFilter)
                .map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800/90 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono font-bold uppercase ${
                          entry.status === 'success'
                            ? 'text-emerald-400'
                            : entry.status === 'error'
                            ? 'text-rose-400'
                            : entry.status === 'warning'
                            ? 'text-amber-400'
                            : 'text-cyan-400'
                        }`}
                      >
                        [{entry.action}]
                      </span>
                      <span className="font-mono text-zinc-500">
                        {entry.latencyMs}ms · {entry.recordsAffected} rows ·{' '}
                        {entry.timestamp.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>
                    <p className="text-zinc-300 leading-snug">{entry.message}</p>
                  </div>
                ))
            )}
          </div>

          {/* Storage Backups list */}
          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <h5 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              <span>Supabase Storage Backups ({status?.backupBucket || 'aptfleet-backups'})</span>
            </h5>
            {status?.storageBackups && status.storageBackups.length > 0 ? (
              <div className="max-h-28 overflow-y-auto space-y-1.5">
                {status.storageBackups.map((bk) => (
                  <div
                    key={bk.name}
                    className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between text-[11px] font-mono"
                  >
                    <span className="text-zinc-200 truncate">{bk.name}</span>
                    <span className="text-zinc-400 shrink-0">
                      {bk.createdAt ? bk.createdAt.slice(0, 16).replace('T', ' ') : 'ready'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">
                Storage backup objects appear automatically after syncing with SUPABASE_SECRET_KEY configured.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Database Table Explorer & Record CRUD */}
      <div
        className={`p-5 rounded-3xl border space-y-4 ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/75 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" />
              <span>Database Table Explorer &amp; Record Editor</span>
              <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                Source: {tableSource}
              </span>
            </h4>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Inspect, add, modify, or delete rows inside allowlisted <code>aptfleet_*</code> Supabase tables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedTable}
              onChange={(e) => {
                setSelectedTable(e.target.value);
                void fetchTableRecords(e.target.value);
              }}
              className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
            >
              {allowedTables.map((tbl) => (
                <option key={tbl} value={tbl}>
                  {tbl}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void fetchTableRecords(selectedTable)}
              disabled={isLoadingTable}
              className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              {isLoadingTable ? 'Loading...' : 'Reload'}
            </button>

            <button
              type="button"
              onClick={() => {
                setRecordJsonDraft(
                  selectedTable === 'aptfleet_site_state'
                    ? '{\n  "state_key": "custom_config",\n  "payload_json": { "enabled": true }\n}'
                    : selectedTable === 'aptfleet_users'
                    ? '{\n  "email": "member@aptfleet.store",\n  "name": "Aptfleet Member",\n  "role": "customer",\n  "updated_at": "' + new Date().toISOString() + '"\n}'
                    : selectedTable === 'aptfleet_sessions'
                    ? '{\n  "token": "session_token_id",\n  "user_id": "usr-apex-001",\n  "updated_at": "' + new Date().toISOString() + '"\n}'
                    : '{\n  "id": "rec_custom_1",\n  "updated_at": "' + new Date().toISOString() + '"\n}'
                );
                setIsRecordModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add / Upsert Row</span>
            </button>
          </div>
        </div>

        {tableNote && (
          <p className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
            {tableNote}
          </p>
        )}

        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900/90 text-zinc-400 font-mono text-[11px]">
              <tr>
                <th className="py-2.5 px-3">Key / ID</th>
                <th className="py-2.5 px-3">Record Preview</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-zinc-500">
                    No records found in {selectedTable}.
                  </td>
                </tr>
              ) : (
                tableRows.slice(0, 40).map((row, idx) => {
                  const rowKey = String(
                    row.state_key || row.email || row.token || row.id || row.token_hash || `row-${idx}`
                  );
                  const preview = JSON.stringify(row).slice(0, 160);
                  return (
                    <tr key={rowKey} className="hover:bg-zinc-900/40">
                      <td className="py-2.5 px-3 font-mono text-emerald-300 whitespace-nowrap">
                        {rowKey}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-300 max-w-xl truncate">
                        {preview}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRecordJsonDraft(JSON.stringify(row, null, 2));
                            setIsRecordModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTableRecord(row)}
                          className="px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 text-[11px] text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record JSON Upsert Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h4 className="font-heading font-bold text-sm text-white">
                Upsert Record in <code>{selectedTable}</code>
              </h4>
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={12}
              value={recordJsonDraft}
              onChange={(e) => setRecordJsonDraft(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-3 font-mono text-xs text-emerald-300"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingRecord}
                onClick={() => void handleSaveTableRecord()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSavingRecord ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SQL Schema Modal */}
      {showSchemaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h4 className="font-heading font-bold text-sm text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-sky-400" />
                <span>Supabase SQL Schema (Run inside Supabase SQL Editor)</span>
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(schemaSql);
                    showToast('Supabase SQL schema copied to clipboard!', 'success');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy SQL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSchemaModal(false)}
                  className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="max-h-[65vh] overflow-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-[11px] font-mono text-emerald-300 leading-relaxed">
              {schemaSql}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
