import React, { useCallback, useEffect, useState } from 'react';
import {
  Gamepad2,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  Download,
  Settings,
  ShieldCheck,
  Coins,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  ToggleLeft,
  ToggleRight,
  Star,
  History,
  Save,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getMemorySessionToken } from '../lib/sessionMemory';
import type { GameCatalogItem, GamePlayAuditLog, GamesConfig, GameType } from '../types';

type SubTab = 'catalog' | 'gemini' | 'import' | 'settings' | 'logs';

interface AdminGamesStats {
  totalGames: number;
  activeGames: number;
  totalPlays: number;
  totalCoinsInCirculation: number;
  hasGeminiKey: boolean;
}

const EMPTY_GAME_FORM = {
  title: '',
  subtitle: '',
  description: '',
  type: 'external_url' as GameType,
  category: 'Arcade' as GameCatalogItem['category'],
  difficulty: 'Medium' as GameCatalogItem['difficulty'],
  accentColor: '#ef4444',
  coverImageUrl: '',
  externalUrl: '',
  rewardCoinsMin: 15,
  rewardCoinsMax: 60,
  minPlaySeconds: 12,
  cooldownSeconds: 15,
  maxDailyPlaysPerUser: 10,
  puzzleGridSize: 3 as 3 | 4,
  isFeatured: false,
  isActive: false,
};

export const AdminGamesManager: React.FC = () => {
  const { showToast, featureToggles, updateFeatureToggles } = useApp();
  const isGamesPageVisible = featureToggles?.enableGamesPage === true;
  const [subTab, setSubTab] = useState<SubTab>('catalog');
  const [games, setGames] = useState<GameCatalogItem[]>([]);
  const [config, setConfig] = useState<GamesConfig | null>(null);
  const [auditLogs, setAuditLogs] = useState<GamePlayAuditLog[]>([]);
  const [stats, setStats] = useState<AdminGamesStats>({
    totalGames: 0,
    activeGames: 0,
    totalPlays: 0,
    totalCoinsInCirculation: 0,
    hasGeminiKey: false,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Add / Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_GAME_FORM);
  const [isSaving, setIsSaving] = useState(false);

  // Gemini generator state
  const [aiType, setAiType] = useState<'millionaire_quiz' | 'memory_puzzle'>('millionaire_quiz');
  const [aiTheme, setAiTheme] = useState('Electric Vehicles, Clean Energy & Smart Investing');
  const [aiDifficulty, setAiDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [aiCount, setAiCount] = useState(10);
  const [aiPreview, setAiPreview] = useState<GameCatalogItem | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishingAi, setIsPublishingAi] = useState(false);

  // API / JSON import state
  const [importUrl, setImportUrl] = useState('');
  const [importJson, setImportJson] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<string | null>(null);

  // Settings draft
  const [cfgDraft, setCfgDraft] = useState<GamesConfig | null>(null);
  const [isSavingCfg, setIsSavingCfg] = useState(false);
  const [isTogglingAll, setIsTogglingAll] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    const tok = getMemorySessionToken();
    return tok ? { Authorization: `Bearer ${tok}` } : {};
  }, []);

  const loadAdminGames = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/games', { headers: authHeaders() });
      const data = await res.json();
      if (res.ok && data.success) {
        setGames(data.games || []);
        setConfig(data.config || null);
        setCfgDraft(data.config || null);
        setAuditLogs(data.auditLogs || []);
        if (data.stats) setStats(data.stats);
      } else {
        showToast(data.error || 'Failed to load games.', 'error');
      }
    } catch {
      showToast('Network error loading games studio.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders, showToast]);

  useEffect(() => {
    void loadAdminGames();
  }, [loadAdminGames]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_GAME_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (g: GameCatalogItem) => {
    setEditingId(g.id);
    setForm({
      title: g.title,
      subtitle: g.subtitle,
      description: g.description,
      type: g.type,
      category: g.category,
      difficulty: g.difficulty,
      accentColor: g.accentColor || '#ef4444',
      coverImageUrl: g.coverImageUrl || '',
      externalUrl: g.externalUrl || '',
      rewardCoinsMin: g.rewardCoinsMin,
      rewardCoinsMax: g.rewardCoinsMax,
      minPlaySeconds: g.minPlaySeconds,
      cooldownSeconds: g.cooldownSeconds,
      maxDailyPlaysPerUser: g.maxDailyPlaysPerUser,
      puzzleGridSize: g.puzzleGridSize || 3,
      isFeatured: g.isFeatured,
      isActive: g.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSaveGame = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const endpoint = editingId ? `/api/admin/games/${editingId}` : '/api/admin/games';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Could not save game.', 'error');
        return;
      }
      setGames(data.games || []);
      setIsModalOpen(false);
      showToast(editingId ? 'Game updated & synced live!' : 'New game published live!', 'success');
    } catch {
      showToast('Network error saving game.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (g: GameCatalogItem, field: 'isActive' | 'isFeatured') => {
    try {
      const res = await fetch(`/api/admin/games/${g.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ [field]: !g[field] }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGames(data.games || []);
        showToast(`${g.title} updated live.`, 'success');
      } else {
        showToast(data.error || 'Failed to update game.', 'error');
      }
    } catch {
      showToast('Network error updating game.', 'error');
    }
  };

  const handleDeleteGame = async (g: GameCatalogItem) => {
    if (pendingDeleteId !== g.id) {
      setPendingDeleteId(g.id);
      return;
    }
    setPendingDeleteId(null);
    try {
      const res = await fetch(`/api/admin/games/${g.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGames(data.games || []);
        showToast(`Deleted "${g.title}".`, 'info');
      } else {
        showToast(data.error || 'Delete failed.', 'error');
      }
    } catch {
      showToast('Network error deleting game.', 'error');
    }
  };

  const handleGenerateWithGemini = async () => {
    setIsGenerating(true);
    setAiError(null);
    setAiPreview(null);
    try {
      const res = await fetch('/api/admin/games/gemini-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          gameType: aiType,
          theme: aiTheme,
          difficulty: aiDifficulty,
          itemCount: aiCount,
          autoPublish: false,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.game) {
        setAiError(data.error || 'Gemini failed to generate a game.');
        return;
      }
      setAiPreview(data.game);
      showToast('Gemini generated a playable game preview!', 'success');
    } catch {
      setAiError('Network error contacting Gemini generator.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublishAiPreview = async () => {
    if (!aiPreview) return;
    setIsPublishingAi(true);
    try {
      const res = await fetch('/api/admin/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ ...aiPreview, isActive: true, isAiGenerated: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to publish generated game.', 'error');
        return;
      }
      setGames(data.games || []);
      setAiPreview(null);
      setSubTab('catalog');
      showToast(`"${aiPreview.title}" is now live on the Games Arcade!`, 'success');
    } catch {
      showToast('Network error publishing game.', 'error');
    } finally {
      setIsPublishingAi(false);
    }
  };

  const handleImportApi = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsImporting(true);
    setImportSummary(null);
    try {
      const body = importUrl.trim() ? { apiUrl: importUrl.trim() } : { rawJson: importJson.trim() };
      const res = await fetch('/api/admin/games/import-api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setImportSummary(`Error: ${data.error || 'Import failed.'}`);
        showToast(data.error || 'Import failed.', 'error');
        return;
      }
      setGames(data.games || []);
      setImportSummary(`Imported ${data.importedCount} game(s). Skipped ${data.skippedCount}.`);
      setImportUrl('');
      setImportJson('');
      showToast(`Imported ${data.importedCount} new game(s) live!`, 'success');
    } catch {
      setImportSummary('Network error during import.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfgDraft) return;
    setIsSavingCfg(true);
    try {
      const res = await fetch('/api/admin/games/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(cfgDraft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to save reward settings.', 'error');
        return;
      }
      setConfig(data.config);
      setCfgDraft(data.config);
      showToast('Games settings saved & synced to all users.', 'success');
    } catch {
      showToast('Network error saving settings.', 'error');
    } finally {
      setIsSavingCfg(false);
    }
  };

  const handleToggleConfigFlag = async (field: 'enabled' | 'showAdsOnGamesPage') => {
    const base = config || cfgDraft;
    if (!base) return;
    const nextVal = !base[field];
    setIsSavingCfg(true);
    try {
      const res = await fetch('/api/admin/games/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ ...base, [field]: nextVal }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to update toggle.', 'error');
        return;
      }
      setConfig(data.config);
      setCfgDraft(data.config);
      const label = field === 'enabled' ? 'Games Arcade engine' : 'Games page ads display';
      showToast(`${label} turned ${nextVal ? 'ON' : 'OFF'} & synced live.`, 'success');
    } catch {
      showToast('Network error updating toggle.', 'error');
    } finally {
      setIsSavingCfg(false);
    }
  };

  const handleToggleAllGames = async (isActive: boolean) => {
    setIsTogglingAll(true);
    try {
      const res = await fetch('/api/admin/games/toggle-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to toggle all games.', 'error');
        return;
      }
      setGames(data.games || []);
      setStats((prev) => ({
        ...prev,
        activeGames: (data.games || []).filter((g: GameCatalogItem) => g.isActive).length,
      }));
      showToast(`All games turned ${isActive ? 'ON (visible)' : 'OFF (hidden)'} & synced live.`, 'success');
    } catch {
      showToast('Network error updating games.', 'error');
    } finally {
      setIsTogglingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-black text-xl sm:text-2xl text-white flex items-center gap-2">
            <Gamepad2 className="w-6 h-6 text-amber-400" /> Games Arcade & AI Studio Manager
          </h2>
          <p className="text-xs text-zinc-400">
            Manage playable games, import via HTTPS API, generate new games with Gemini, and audit coin rewards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAdminGames()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Game
          </button>
        </div>
      </div>

      {/* Master On/Off Display Controls (Default OFF) */}
      <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Master Display Toggles (Default OFF)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Control public visibility for the Games page, playable arcade engine, ads on the games page, and individual games. Changes sync immediately to all users.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isTogglingAll || games.length === 0}
              onClick={() => void handleToggleAllGames(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              All Games ON
            </button>
            <button
              type="button"
              disabled={isTogglingAll || games.length === 0}
              onClick={() => void handleToggleAllGames(false)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              All Games OFF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = !isGamesPageVisible;
              updateFeatureToggles({ enableGamesPage: next });
              showToast(`Games Page (/games) turned ${next ? 'ON' : 'OFF'} across navigation & routes.`, 'success');
            }}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
              isGamesPageVisible
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-white">Games Page (/games)</div>
              <div className="text-[10px] opacity-80">{isGamesPageVisible ? 'Visible in menu & route' : 'Hidden from public'}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold shrink-0">
              {isGamesPageVisible ? <ToggleRight className="w-6 h-6 text-emerald-400" /> : <ToggleLeft className="w-6 h-6 text-zinc-500" />}
              {isGamesPageVisible ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            disabled={isSavingCfg || !config}
            onClick={() => void handleToggleConfigFlag('enabled')}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer disabled:opacity-50 ${
              config?.enabled
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-white">Games Play &amp; Rewards</div>
              <div className="text-[10px] opacity-80">{config?.enabled ? 'Users can play & earn coins' : 'Paused (OFF)'}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold shrink-0">
              {config?.enabled ? <ToggleRight className="w-6 h-6 text-emerald-400" /> : <ToggleLeft className="w-6 h-6 text-zinc-500" />}
              {config?.enabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            disabled={isSavingCfg || !config}
            onClick={() => void handleToggleConfigFlag('showAdsOnGamesPage')}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer disabled:opacity-50 ${
              config?.showAdsOnGamesPage
                ? 'bg-blue-500/10 border-blue-500/40 text-blue-200'
                : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-white">Games Page Ads</div>
              <div className="text-[10px] opacity-80">{config?.showAdsOnGamesPage ? 'Ad slots active on /games' : 'Ads hidden (OFF)'}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold shrink-0">
              {config?.showAdsOnGamesPage ? <ToggleRight className="w-6 h-6 text-blue-400" /> : <ToggleLeft className="w-6 h-6 text-zinc-500" />}
              {config?.showAdsOnGamesPage ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Total Games</span>
          <div className="font-mono font-black text-2xl text-white mt-1">
            {stats.activeGames} <span className="text-xs text-zinc-500">/ {stats.totalGames} live</span>
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Verified Plays</span>
          <div className="font-mono font-black text-2xl text-blue-400 mt-1">{stats.totalPlays.toLocaleString()}</div>
        </div>
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Coins Issued</span>
          <div className="font-mono font-black text-2xl text-amber-400 mt-1 flex items-center gap-1.5">
            <Coins className="w-5 h-5" /> {stats.totalCoinsInCirculation.toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Gemini Generator</span>
          <div
            className={`font-bold text-sm mt-2 flex items-center gap-1.5 ${
              stats.hasGeminiKey ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {stats.hasGeminiKey ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {stats.hasGeminiKey ? 'Connected' : 'Key Required'}
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-3">
        {(
          [
            { id: 'catalog', label: 'Games Catalog', icon: Gamepad2 },
            { id: 'gemini', label: 'Gemini Game Generator', icon: Sparkles },
            { id: 'import', label: 'Import API / JSON', icon: Download },
            { id: 'settings', label: 'Rewards & Limits', icon: Settings },
            { id: 'logs', label: `Audit Log (${auditLogs.length})`, icon: History },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-amber-500 text-black border-amber-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* CATALOG TAB */}
      {subTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {games.map((g) => (
            <div key={g.id} className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-white text-sm">{g.title}</h3>
                      {g.isAiGenerated && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-600/30 text-purple-300 border border-purple-500/40">
                          AI
                        </span>
                      )}
                      {g.isBuiltIn && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-600/30 text-blue-300 border border-blue-500/40">
                          BUILT-IN
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">{g.subtitle}</p>
                  </div>
                  <span
                    className="w-3 h-3 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: g.accentColor }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-zinc-400">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">{g.type}</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-amber-400">
                    {g.rewardCoinsMin}–{g.rewardCoinsMax} coins
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">{g.totalPlays} plays</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleQuickToggle(g, 'isActive')}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                      g.isActive ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                    title="Toggle live visibility"
                  >
                    {g.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                    {g.isActive ? 'Live' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickToggle(g, 'isFeatured')}
                    className={`p-1 rounded-lg border cursor-pointer ${
                      g.isFeatured
                        ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
                        : 'text-zinc-500 border-zinc-800 hover:text-zinc-300'
                    }`}
                    title="Toggle featured badge"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(g)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                    title="Edit game"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteGame(g)}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      pendingDeleteId === g.id
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-red-950/40 hover:bg-red-900/50 border-red-500/30 text-red-400'
                    }`}
                    title={pendingDeleteId === g.id ? 'Click again to confirm deletion' : 'Delete game'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {pendingDeleteId === g.id && <span>Confirm?</span>}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* GEMINI GENERATOR TAB */}
      {subTab === 'gemini' && (
        <div className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" /> Gemini On-Demand Game Generator
            </h3>
            <p className="text-xs text-zinc-400">
              Generate complete, structured Trivia Quiz Ladders or Memory Match Puzzle decks powered by server-side Gemini, preview every question or card, and publish live with one click.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">Game Template</label>
              <select
                value={aiType}
                onChange={(e) => {
                  const val = e.target.value as 'millionaire_quiz' | 'memory_puzzle';
                  setAiType(val);
                  setAiCount(val === 'millionaire_quiz' ? 10 : 6);
                }}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              >
                <option value="millionaire_quiz">Millionaire Quiz Ladder</option>
                <option value="memory_puzzle">Memory Match Puzzle</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">Difficulty</label>
              <select
                value={aiDifficulty}
                onChange={(e) => setAiDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">
                {aiType === 'millionaire_quiz' ? 'Questions (5–15)' : 'Unique Pairs (5–8)'}
              </label>
              <input
                type="number"
                min={5}
                max={aiType === 'millionaire_quiz' ? 15 : 8}
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => void handleGenerateWithGemini()}
                disabled={isGenerating}
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-zinc-700 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                {isGenerating ? 'Generating...' : 'Generate Game'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Theme / Prompt Topic</label>
            <input
              type="text"
              value={aiTheme}
              onChange={(e) => setAiTheme(e.target.value)}
              placeholder="e.g. Solid-State Batteries, Space Tech & Compounding Wealth"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
          </div>

          {aiError && (
            <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-xs text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {aiError}
            </div>
          )}

          {aiPreview && (
            <div className="rounded-2xl bg-zinc-900 border border-purple-500/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400">Preview Ready</div>
                  <h4 className="font-black text-lg text-white">{aiPreview.title}</h4>
                  <p className="text-xs text-zinc-400">{aiPreview.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handlePublishAiPreview()}
                  disabled={isPublishingAi}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isPublishingAi ? 'Publishing...' : 'Publish Live to Arcade'}
                </button>
              </div>
              {aiPreview.quizQuestions && (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {aiPreview.quizQuestions.map((q, i) => (
                    <div key={q.id || i} className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 text-xs space-y-1">
                      <div className="font-bold text-white">
                        Q{i + 1}: {q.question}
                      </div>
                      <div className="text-[11px] text-emerald-400">
                        Correct: {q.options[q.correctIndex]}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {aiPreview.memoryPairs && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {aiPreview.memoryPairs.map((p, i) => (
                    <div key={p.id || i} className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 text-center text-xs">
                      <div className="text-xl mb-1">{p.icon}</div>
                      <div className="font-bold text-white">{p.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* IMPORT API / JSON TAB */}
      {subTab === 'import' && (
        <form onSubmit={handleImportApi} className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Download className="w-5 h-5 text-cyan-400" /> Import Games via HTTPS API or JSON
            </h3>
            <p className="text-xs text-zinc-400">
              Provide a public HTTPS JSON endpoint returning a game object or array, or paste JSON directly below. External game URLs are automatically validated and run inside a restricted sandbox.
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-400 mb-1">External HTTPS Game Catalog API URL</label>
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://example.com/games-feed.json"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Or Paste Game JSON (Object or Array)</label>
            <textarea
              rows={7}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder={`{\n  "title": "Cyber Racer Mini",\n  "subtitle": "High-speed lane dodger",\n  "type": "external_url",\n  "externalUrl": "https://your-safe-game-host.example/",\n  "rewardCoinsMin": 15,\n  "rewardCoinsMax": 45\n}`}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-mono text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isImporting || (!importUrl.trim() && !importJson.trim())}
              className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-zinc-700 text-white text-xs font-black cursor-pointer"
            >
              {isImporting ? 'Validating & Importing...' : 'Import & Publish Games'}
            </button>
            {importSummary && <span className="text-xs text-zinc-300">{importSummary}</span>}
          </div>
        </form>
      )}

      {/* SETTINGS TAB */}
      {subTab === 'settings' && cfgDraft && (
        <form onSubmit={handleSaveConfig} className="rounded-3xl bg-zinc-950 border border-zinc-800 p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">Daily Coin Cap per User</label>
              <input
                type="number"
                min={10}
                max={10000}
                value={cfgDraft.dailyCoinCapPerUser}
                onChange={(e) => setCfgDraft({ ...cfgDraft, dailyCoinCapPerUser: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">Coin Value Reference (USD per Coin)</label>
              <input
                type="number"
                step="0.001"
                min={0.0001}
                max={1}
                value={cfgDraft.coinToUsdRate}
                onChange={(e) => setCfgDraft({ ...cfgDraft, coinToUsdRate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-zinc-400 mb-1">Global Session Cooldown (sec)</label>
              <input
                type="number"
                min={5}
                max={300}
                value={cfgDraft.minSessionCooldownSec}
                onChange={(e) => setCfgDraft({ ...cfgDraft, minSessionCooldownSec: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { key: 'enabled', label: 'Games Arcade Active' },
                { key: 'showAdsOnGamesPage', label: 'Show Ads on Games Page' },
                { key: 'requireEmailVerificationForCoins', label: 'Require Verified Email for Coins' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-3 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(cfgDraft[opt.key])}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, [opt.key]: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            disabled={isSavingCfg}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
          >
            <Save className="w-4 h-4" /> {isSavingCfg ? 'Saving...' : 'Save Reward Settings'}
          </button>
          {config?.updatedAt && (
            <div className="text-[11px] text-zinc-500">Last synced: {new Date(config.updatedAt).toLocaleString()}</div>
          )}
        </form>
      )}

      {/* AUDIT LOG TAB */}
      {subTab === 'logs' && (
        <div className="rounded-3xl bg-zinc-950 border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900 text-zinc-400 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Game</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Score / Outcome</th>
                  <th className="px-4 py-3">Coins</th>
                  <th className="px-4 py-3">Integrity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 text-zinc-200">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                      No completed game sessions recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-900/50">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                        {new Date(log.completedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">{log.userName || log.userEmail}</td>
                      <td className="px-4 py-2.5 font-semibold">{log.gameTitle}</td>
                      <td className="px-4 py-2.5 font-mono">{log.elapsedSeconds}s</td>
                      <td className="px-4 py-2.5">
                        {log.score}% · <span className="capitalize text-amber-300">{log.outcome}</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-amber-400">+{log.coinsAwarded}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE / EDIT GAME MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
          <form
            onSubmit={handleSaveGame}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-zinc-950 border border-zinc-800 p-5 sm:p-6 space-y-4 text-zinc-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{editingId ? 'Edit Game' : 'Add New Game'}</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Subtitle</label>
                <input
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as GameType })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                >
                  <option value="slide_puzzle">Slide Puzzle</option>
                  <option value="ludo">Ludo Board</option>
                  <option value="millionaire_quiz">Millionaire Quiz</option>
                  <option value="memory_puzzle">Memory Match</option>
                  <option value="external_url">External HTTPS Game</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as GameCatalogItem['category'] })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                >
                  <option value="Puzzle">Puzzle</option>
                  <option value="Board">Board</option>
                  <option value="Trivia">Trivia</option>
                  <option value="Strategy">Strategy</option>
                  <option value="Arcade">Arcade</option>
                  <option value="External">External</option>
                </select>
              </div>
              {form.type === 'external_url' && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-zinc-400 mb-1">External HTTPS URL</label>
                  <input
                    required
                    type="url"
                    value={form.externalUrl}
                    onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Min Coins</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={form.rewardCoinsMin}
                  onChange={(e) => setForm({ ...form, rewardCoinsMin: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Max Coins</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={form.rewardCoinsMax}
                  onChange={(e) => setForm({ ...form, rewardCoinsMax: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Min Play Seconds</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={form.minPlaySeconds}
                  onChange={(e) => setForm({ ...form, minPlaySeconds: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Max Daily Plays / User</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={form.maxDailyPlaysPerUser}
                  onChange={(e) => setForm({ ...form, maxDailyPlaysPerUser: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Cover Image URL</label>
                <input
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  placeholder="/promo-plaid.jpg"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-zinc-400 mb-1">Accent Color</label>
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="w-full h-9 rounded-xl bg-zinc-900 border border-zinc-700 cursor-pointer"
                />
              </div>
              <label className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2.5 text-xs font-semibold text-zinc-200 cursor-pointer">
                <span>Display Game on Page (ON/OFF)</span>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2.5 text-xs font-semibold text-zinc-200 cursor-pointer">
                <span>Featured Game Badge</span>
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer"
              >
                {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Game'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
