import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  Monitor,
  Apple,
  Globe,
  Upload,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  BarChart3,
  Download,
  Sparkles,
  Link2,
  ToggleLeft,
  ToggleRight,
  Gift,
  FileCode2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppPlatformType, AppReleaseItem } from '../types';

const PLATFORM_LABELS: Record<AppPlatformType, string> = {
  android: 'Android App (.apk / Play)',
  ios: 'iOS / iPadOS App',
  pc: 'PC Computer Software (.exe / .msi / .dmg)',
  pc_exe: 'PC Computer Software (.exe / .msi / .dmg)',
  web: 'Website Web-App / PWA APK',
  web_apk: 'Website Web-App / PWA APK',
  other: 'Other Utility / Archive',
};

const PLATFORM_BADGE_COLORS: Record<AppPlatformType, string> = {
  android: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  ios: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  pc: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  pc_exe: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
  web: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  web_apk: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  other: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/50',
};

const emptyForm = () => ({
  title: '',
  platform: 'android' as AppPlatformType,
  version: 'v1.0.0',
  deliveryMode: 'file' as 'file' | 'url',
  fileUrl: '',
  externalUrl: '',
  fileName: '',
  fileSizeBytes: 0,
  shortGuideText: '',
  requiredActionsText: 'Download and install the app, open it, sign in with your Apex Tesla Hub account, and tap Claim Reward.',
  requireTaskCompletion: true,
  actionStepsText: [
    'Verify member email with 6-digit OTP code',
    'Download & install official package',
    'Open app, sign in & verify installation',
  ].join('\n'),
  rewardUsd: 5,
  rewardSpins: 15,
  isActive: true,
  rewardsEnabled: true,
  showInPopup: true,
});

export const AdminAppsManager: React.FC = () => {
  const {
    appReleases,
    appPopupConfig,
    appDownloadLogs,
    uploadAppBinary,
    createAppRelease,
    updateAppRelease,
    deleteAppRelease,
    saveAppPopupConfig,
    fetchAppAnalytics,
    showToast,
  } = useApp();

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPopup, setSavingPopup] = useState(false);
  const [popupDraft, setPopupDraft] = useState(appPopupConfig);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void fetchAppAnalytics();
  }, []);

  useEffect(() => {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (activeEl && activeEl.closest('[data-apps-popup-form="true"]')) return;
    setPopupDraft(appPopupConfig);
  }, [appPopupConfig]);

  const analyticsSummary = useMemo(() => {
    return appReleases.reduce(
      (acc, app) => ({
        downloads: acc.downloads + (Number(app.downloadsCount) || 0),
        completions: acc.completions + (Number(app.completionsCount) || 0),
        usdPaid: acc.usdPaid + (Number(app.totalUsdPaid) || 0),
        spinsGranted: acc.spinsGranted + (Number(app.totalSpinsGranted) || 0),
      }),
      { downloads: 0, completions: 0, usdPaid: 0, spinsGranted: 0 }
    );
  }, [appReleases]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadAppBinary(file);
      setForm((prev) => ({
        ...prev,
        deliveryMode: 'file',
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileSizeBytes: uploaded.fileSizeBytes,
        platform: uploaded.platform || prev.platform,
      }));
      showToast(`Uploaded ${uploaded.fileName} cleanly!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'File upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('App / Software title is required.', 'error');
      return;
    }
    if (form.deliveryMode === 'file' && !form.fileUrl.trim()) {
      showToast('Please upload an APK/IPA/EXE/ZIP file or switch to External Link URL.', 'error');
      return;
    }
    if (form.deliveryMode === 'url' && !form.externalUrl.trim()) {
      showToast('Please enter a valid download/launch URL.', 'error');
      return;
    }
    setSaving(true);
    const guideText = form.shortGuideText.trim();
    const requiredActionLabel = form.requiredActionsText.trim();
    const actionSteps = form.actionStepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const { actionStepsText: _omitStepsText, ...restForm } = form;
    const payload: Omit<
      AppReleaseItem,
      'id' | 'downloadsCount' | 'completionsCount' | 'totalUsdPaid' | 'totalSpinsGranted' | 'createdAt' | 'updatedAt'
    > = {
      ...restForm,
      name: form.title.trim(),
      description: guideText,
      guideText,
      shortGuideText: guideText,
      requiredActionLabel,
      requiredActionsText: requiredActionLabel,
      requireLoginOrAction: requiredActionLabel,
      requireTaskCompletion: form.requireTaskCompletion !== false,
      actionSteps,
      rewardUsd: Math.max(0, Number(form.rewardUsd) || 0),
      rewardSpins: Math.max(0, Math.round(Number(form.rewardSpins) ?? 15)),
      rewardFreeSpins: Math.max(0, Math.round(Number(form.rewardSpins) ?? 15)),
      rewardsEnabled: form.rewardsEnabled !== false,
    };
    const res = editingId
      ? await updateAppRelease(editingId, payload)
      : await createAppRelease(payload);
    setSaving(false);
    if (res.success) {
      setEditingId(null);
      setForm(emptyForm());
      void fetchAppAnalytics();
    }
  };

  const handleStartEdit = (app: AppReleaseItem) => {
    setEditingId(app.id);
    const normalizedMode: 'file' | 'url' =
      app.deliveryMode === 'url' || app.deliveryMode === 'external_url' ? 'url' : 'file';
    setForm({
      title: app.title || app.name || '',
      platform: app.platform,
      version: app.version,
      deliveryMode: normalizedMode,
      fileUrl: app.fileUrl || '',
      externalUrl: app.externalUrl || '',
      fileName: app.fileName || '',
      fileSizeBytes: Number(app.fileSizeBytes || 0),
      shortGuideText: app.shortGuideText || app.guideText || '',
      requiredActionsText: app.requiredActionsText || app.requiredActionLabel || app.requireLoginOrAction || '',
      requireTaskCompletion: app.requireTaskCompletion !== false,
      actionStepsText:
        Array.isArray(app.actionSteps) && app.actionSteps.length > 0
          ? app.actionSteps.join('\n')
          : [
              'Verify member email with 6-digit OTP code',
              'Download & install official package',
              'Open app, sign in & verify installation',
            ].join('\n'),
      rewardUsd: Number(app.rewardUsd || 0),
      rewardSpins: Number(app.rewardSpins ?? app.rewardFreeSpins ?? 15),
      isActive: Boolean(app.isActive),
      rewardsEnabled: app.rewardsEnabled !== false,
      showInPopup: app.showInPopup !== false,
    });
  };

  const handleSavePopup = async () => {
    setSavingPopup(true);
    await saveAppPopupConfig(popupDraft);
    setSavingPopup(false);
  };

  const renderPlatformIcon = (platform: AppPlatformType) => {
    if (platform === 'android') return <Smartphone className="w-4 h-4 text-emerald-400" />;
    if (platform === 'ios') return <Apple className="w-4 h-4 text-sky-400" />;
    if (platform === 'pc_exe' || platform === 'pc') return <Monitor className="w-4 h-4 text-indigo-400" />;
    if (platform === 'web_apk' || platform === 'web') return <Globe className="w-4 h-4 text-amber-400" />;
    return <FileCode2 className="w-4 h-4 text-zinc-300" />;
  };

  return (
    <div className="space-y-6">
      {/* Analytics KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
            <span>Total App Downloads</span>
            <Download className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-heading font-extrabold text-white">
            {analyticsSummary.downloads.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
            <span>Completed &amp; Verified Tasks</span>
            <Check className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-heading font-extrabold text-white">
            {analyticsSummary.completions.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
            <span>Fixed USD Rewards Paid</span>
            <Gift className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-heading font-extrabold text-emerald-400">
            ${analyticsSummary.usdPaid.toFixed(2)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
            <span>Free Spins Granted</span>
            <Sparkles className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-heading font-extrabold text-rose-400">
            {analyticsSummary.spinsGranted.toLocaleString()} Spins
          </p>
        </div>
      </div>

      {/* OS-Targeted Popup Master Controls */}
      <div
        data-apps-popup-form="true"
        className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-400" />
              <span>OS-Targeted Smart App Popup Display</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              When active, Android users see ONLY Android APK files, iOS users see ONLY iOS builds, and PC/Mac visitors see ONLY Computer Software (.exe/.dmg) builds.
            </p>
          </div>
          <button
            type="button"
            disabled={savingPopup}
            onClick={async () => {
              const nextDraft = { ...popupDraft, enabled: !popupDraft.enabled };
              setPopupDraft(nextDraft);
              setSavingPopup(true);
              await saveAppPopupConfig(nextDraft);
              setSavingPopup(false);
            }}
            className={`px-4 py-2 min-h-[44px] rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition shrink-0 disabled:opacity-50 ${
              popupDraft.enabled
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-zinc-950 border-zinc-700 text-zinc-400'
            }`}
          >
            {popupDraft.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
            <span>{popupDraft.enabled ? 'Popup Active' : 'Popup Disabled'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Popup Headline</label>
            <input
              type="text"
              value={popupDraft.headline}
              onChange={(e) => setPopupDraft((p) => ({ ...p, headline: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Popup Subheadline</label>
            <input
              type="text"
              value={popupDraft.subheadline ?? popupDraft.subtitle ?? ''}
              onChange={(e) =>
                setPopupDraft((p) => ({ ...p, subheadline: e.target.value, subtitle: e.target.value }))
              }
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(popupDraft.showToNewUsers ?? popupDraft.showForNewUsers)}
                onChange={(e) =>
                  setPopupDraft((p) => ({
                    ...p,
                    showToNewUsers: e.target.checked,
                    showForNewUsers: e.target.checked,
                  }))
                }
                className="rounded border-zinc-700"
              />
              <span>Show to New / Guest Visitors</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(popupDraft.showToExistingUsers ?? popupDraft.showForExistingUsers)}
                onChange={(e) =>
                  setPopupDraft((p) => ({
                    ...p,
                    showToExistingUsers: e.target.checked,
                    showForExistingUsers: e.target.checked,
                  }))
                }
                className="rounded border-zinc-700"
              />
              <span>Show to Existing Logged-In Users</span>
            </label>
          </div>
          <button
            type="button"
            onClick={handleSavePopup}
            disabled={savingPopup}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {savingPopup ? 'Saving...' : 'Save Popup Configuration'}
          </button>
        </div>
      </div>

      {/* Create / Edit App Release Form */}
      <form onSubmit={handleSubmit} className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-red-400" />
            <span>{editingId ? 'Edit App / Software Release' : 'Upload or Link New App / Software'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm());
              }}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">App / Software Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Apex Tesla Android App v4.2"
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Target Platform / File Type</label>
            <select
              value={form.platform}
              onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as AppPlatformType }))}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white"
            >
              {Object.entries(PLATFORM_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Release Version</label>
            <input
              type="text"
              value={form.version}
              onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
              placeholder="v4.2.0"
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-200">Delivery Mode</span>
              <div className="inline-flex rounded-xl bg-zinc-900 p-1 border border-zinc-800 text-xs">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, deliveryMode: 'file' }))}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    form.deliveryMode === 'file' ? 'bg-red-600 text-white' : 'text-zinc-400'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, deliveryMode: 'url' }))}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    form.deliveryMode === 'url' ? 'bg-red-600 text-white' : 'text-zinc-400'
                  }`}
                >
                  External URL
                </button>
              </div>
            </div>

            {form.deliveryMode === 'file' ? (
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".apk,.ipa,.exe,.dmg,.msi,.zip,.deb,.appimage,.mobileconfig"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-dashed border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-emerald-400" />
                  <span>
                    {uploading
                      ? 'Uploading App Binary...'
                      : 'Upload .apk, .ipa, .exe, .dmg, .msi, .zip (Max 50 MB)'}
                  </span>
                </button>
                {form.fileUrl && (
                  <p className="text-[11px] font-mono text-emerald-400 truncate">
                    Ready: {form.fileName || form.fileUrl}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" /> External Store / Mirror / PWA URL
                </label>
                <input
                  type="url"
                  value={form.externalUrl}
                  onChange={(e) => setForm((f) => ({ ...f, externalUrl: e.target.value }))}
                  placeholder="https://apps.apex-tesla.io/download"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
                />
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Fixed USD Reward ($)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={form.rewardUsd}
                onChange={(e) => setForm((f) => ({ ...f, rewardUsd: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-emerald-400 font-mono font-bold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Free Spins Reward</label>
              <input
                type="number"
                min={0}
                step={1}
                value={form.rewardSpins}
                onChange={(e) => setForm((f) => ({ ...f, rewardSpins: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-rose-400 font-mono font-bold"
              />
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-4 text-xs text-zinc-300 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                <span>Active in Dashboard Apps Tab</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInPopup}
                  onChange={(e) => setForm((f) => ({ ...f, showInPopup: e.target.checked }))}
                />
                <span>Eligible for OS Auto-Popup</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.requireTaskCompletion}
                  onChange={(e) => setForm((f) => ({ ...f, requireTaskCompletion: e.target.checked }))}
                />
                <span>Require Task Completion Before Claim</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-emerald-300 font-semibold">
                <input
                  type="checkbox"
                  checked={form.rewardsEnabled !== false}
                  onChange={(e) => setForm((f) => ({ ...f, rewardsEnabled: e.target.checked }))}
                />
                <span>Enable Promo Rewards (1× per Version; Bump Version to Unlock Update Bonus)</span>
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">Short User Guide Text</label>
            <textarea
              rows={3}
              value={form.shortGuideText}
              onChange={(e) => setForm((f) => ({ ...f, shortGuideText: e.target.value }))}
              placeholder="Explain what this app does and quick installation notes..."
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Required Checklist Steps (one step per line, 3–5 steps)
            </label>
            <textarea
              rows={3}
              value={form.actionStepsText}
              onChange={(e) => setForm((f) => ({ ...f, actionStepsText: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving Release...' : editingId ? 'Update App Release' : 'Publish App Release'}
          </button>
        </div>
      </form>

      {/* Catalog List */}
      <div className="p-5 rounded-3xl bg-zinc-900/80 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <span>Published Apps, APKs &amp; Software ({appReleases.length})</span>
          </h3>
          <button
            type="button"
            onClick={() => void fetchAppAnalytics()}
            className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Analytics
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {appReleases.map((app) => (
            <div key={app.id} className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                    {renderPlatformIcon(app.platform)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-white truncate">{app.title}</h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                        {app.version}
                      </span>
                    </div>
                    <span
                      className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                        PLATFORM_BADGE_COLORS[app.platform]
                      }`}
                    >
                      {PLATFORM_LABELS[app.platform]}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(app)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                    title="Edit release"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteAppRelease(app.id)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-red-950/60 text-red-400 cursor-pointer"
                    title="Delete release"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">{app.shortGuideText || app.guideText}</p>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[11px] bg-zinc-900/70 p-2.5 rounded-xl border border-zinc-800/80 tabular-nums">
                <div>
                  <span className="text-zinc-500 block text-[10px]">Downloads</span>
                  <span className="font-mono font-bold text-white">{app.downloadsCount ?? app.downloadCount ?? 0}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px]">Tasks Started</span>
                  <span className="font-mono font-bold text-amber-300">{app.tasksStartedCount ?? 0}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px]">Verified / Claimed</span>
                  <span className="font-mono font-bold text-sky-400">
                    {app.tasksVerifiedCount ?? app.completionsCount ?? 0} / {app.completionsCount || 0}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px]">Reward</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ${app.rewardUsd} + {app.rewardSpins ?? app.rewardFreeSpins ?? 15}⚡
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[10px]">Rewards / Gate</span>
                  <button
                    type="button"
                    onClick={() => void updateAppRelease(app.id, { rewardsEnabled: app.rewardsEnabled === false })}
                    className={`font-bold text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                      app.rewardsEnabled !== false
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    {app.rewardsEnabled !== false ? 'Rewards ON (1×/ver)' : 'Rewards OFF'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Download & Reward Analytics Log */}
        {appDownloadLogs.length > 0 && (
          <div className="pt-2 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Recent User App Engagements &amp; Rewards ({appDownloadLogs.length})
            </h4>
            <div className="max-h-56 overflow-y-auto rounded-2xl border border-zinc-800 divide-y divide-zinc-800/80 bg-zinc-950">
              {appDownloadLogs.slice(0, 20).map((log) => {
                const actionKey =
                  log.action ||
                  (log.eventType === 'completed_reward' ? 'reward_claimed' : log.eventType || 'download');
                const usdAmt = Number(log.usdAwarded ?? log.rewardUsd ?? 0);
                const spinsAmt = Number(log.spinsAwarded ?? log.rewardSpins ?? 0);
                return (
                  <div key={log.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          actionKey === 'reward_claimed' || actionKey === 'completed_reward'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {actionKey.replace('_', ' ')}
                      </span>
                      <span className="font-semibold text-white truncate">{log.appTitle}</span>
                      <span className="text-zinc-500 font-mono text-[11px]">{log.detectedOs || log.deviceOs}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-zinc-400 font-mono">
                      {log.userEmail && <span>{log.userEmail}</span>}
                      {(actionKey === 'reward_claimed' || actionKey === 'completed_reward') && (
                        <span className="text-emerald-400 font-bold">
                          +${usdAmt} · +{spinsAmt} Spins
                        </span>
                      )}
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
