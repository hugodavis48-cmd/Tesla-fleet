import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AdNetworkPreset, AdNetworkType, AdUnitFormat, AdUnitItem, AdUnitPlacement } from '../types';
import {
  LayoutGrid,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Eye,
  MousePointerClick,
  Code2,
  Globe,
  Clock,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

const PLACEMENT_OPTIONS: { id: AdUnitPlacement; label: string; hint: string }[] = [
  { id: 'header', label: 'Header Leaderboard', hint: 'Below main navbar across public pages' },
  { id: 'footer', label: 'Footer Banner', hint: 'Above site footer on public pages' },
  { id: 'games', label: 'Games Arcade', hint: 'Top & bottom slots on /games & arcade views' },
  { id: 'blogs', label: 'Blogs & EV Briefings', hint: 'Inside news feed & reader articles' },
  { id: 'home', label: 'Home Portal', hint: 'Featured strip on the homepage' },
  { id: 'promotions', label: 'Promotions & Spins', hint: 'Spin wheel & scratch hub page' },
  { id: 'quests', label: 'Quest Center', hint: 'Task rewards & daily streak pages' },
  { id: 'stocks', label: 'Stocks & Fast ROI', hint: 'TSLA & APTF stock earnings hub' },
  { id: 'referrals', label: 'Refer & Earn', hint: 'Referral hub & commission tracker' },
  { id: 'coupons', label: 'Coupons & Deals', hint: 'Promo code & discount directory' },
  { id: 'vehicles', label: 'Vehicles Showroom', hint: 'Tesla car sales inventory view' },
  { id: 'investments', label: 'Fleet Staking & Yield', hint: 'Investments & ROI staking view' },
  { id: 'sidebar', label: 'Article Sidebar', hint: 'Desktop sidebar container' },
  { id: 'global', label: 'Global All-Slots', hint: 'Appears in every enabled slot' },
];

const EXCLUDABLE_TABS = [
  { id: 'admin', label: 'Admin Suite (/admin)' },
  { id: 'dashboard', label: 'User Dashboard' },
  { id: 'home', label: 'Home Portal' },
  { id: 'games', label: 'Games Arcade' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'stocks', label: 'Stocks & Fast-ROI' },
  { id: 'investment', label: 'Fleet Investments' },
  { id: 'promotions', label: 'Promotions & Spins' },
  { id: 'quests', label: 'Quest Center' },
  { id: 'referrals', label: 'Refer & Earn' },
  { id: 'coupons', label: 'Coupons Hub' },
  { id: 'blog', label: 'Blogs & News' },
  { id: 'shop', label: 'Hardware Shop' },
  { id: 'services', label: 'Service Bays' },
];

const NETWORK_PRESETS: { id: AdNetworkPreset; label: string; mapsTo: AdNetworkType }[] = [
  { id: 'google_adsense', label: 'Google AdSense', mapsTo: 'google_adsense' },
  { id: 'google_ads_tag', label: 'Google Ads Tag (AW/Display)', mapsTo: 'google_ads_tag' },
  { id: 'ezoic', label: 'Ezoic Display', mapsTo: 'third_party_script' },
  { id: 'mediavine', label: 'Mediavine', mapsTo: 'third_party_script' },
  { id: 'coinzilla', label: 'Coinzilla (Crypto/Finance)', mapsTo: 'third_party_script' },
  { id: 'bitmedia', label: 'Bitmedia', mapsTo: 'third_party_script' },
  { id: 'propellerads', label: 'PropellerAds', mapsTo: 'third_party_script' },
  { id: 'custom_sponsor', label: 'Direct Sponsor / Custom HTML', mapsTo: 'custom_banner_code' },
];

const NETWORK_LABELS: Record<AdNetworkType, string> = {
  google_adsense: 'Google AdSense',
  google_ads_tag: 'Google Ads Tag (AW / Display)',
  third_party_script: 'Third-Party Ad Network Code',
  custom_banner_code: 'Custom HTML / Direct Sponsor',
};

const FORMAT_LABELS: Record<AdUnitFormat, string> = {
  responsive: 'Responsive Auto',
  leaderboard_728x90: 'Leaderboard (728×90)',
  rectangle_300x250: 'Medium Rectangle (300×250)',
  skyscraper_160x600: 'Skyscraper (160×600)',
  in_article: 'In-Article Feed',
  native: 'Native Sponsor Card',
  mobile_320x100: 'Mobile Banner (320×100)',
};

const EMPTY_AD_FORM: Omit<AdUnitItem, 'id' | 'impressionsCount' | 'clicksCount' | 'createdAt' | 'updatedAt'> = {
  name: '',
  network: 'google_adsense',
  format: 'responsive',
  locations: ['blogs'],
  adClientId: '',
  adSlotId: '',
  htmlOrScriptCode: '',
  ctaUrl: '',
  fallbackImageUrl: '',
  fallbackHeadline: '',
  isEnabled: true,
  priority: 1,
  scheduleEnabled: false,
  startAt: '',
  endAt: '',
};

export const AdminAdsManager: React.FC = () => {
  const {
    adManagerConfig,
    updateAdManagerConfig,
    addAdUnit,
    updateAdUnit,
    deleteAdUnit,
    showToast,
  } = useApp();

  const [globalForm, setGlobalForm] = useState({
    googleAdsEnabled: Boolean(adManagerConfig.googleAdsEnabled),
    googleAdSensePublisherId: adManagerConfig.googleAdSensePublisherId ?? '',
    googleAdsConversionId: adManagerConfig.googleAdsConversionId ?? '',
    googleAutoAdsEnabled: Boolean(adManagerConfig.googleAutoAdsEnabled),
    thirdPartyAdsEnabled: Boolean(adManagerConfig.thirdPartyAdsEnabled),
    showAdLabel: adManagerConfig.showAdLabel !== false,
    excludedTabs: Array.isArray(adManagerConfig.excludedTabs) ? adManagerConfig.excludedTabs : ['admin'],
  });

  React.useEffect(() => {
    setGlobalForm({
      googleAdsEnabled: Boolean(adManagerConfig.googleAdsEnabled),
      googleAdSensePublisherId: adManagerConfig.googleAdSensePublisherId ?? '',
      googleAdsConversionId: adManagerConfig.googleAdsConversionId ?? '',
      googleAutoAdsEnabled: Boolean(adManagerConfig.googleAutoAdsEnabled),
      thirdPartyAdsEnabled: Boolean(adManagerConfig.thirdPartyAdsEnabled),
      showAdLabel: adManagerConfig.showAdLabel !== false,
      excludedTabs: Array.isArray(adManagerConfig.excludedTabs) ? adManagerConfig.excludedTabs : ['admin'],
    });
  }, [adManagerConfig]);

  const [locationFilter, setLocationFilter] = useState<'all' | AdUnitPlacement>('all');
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [unitForm, setUnitForm] = useState(EMPTY_AD_FORM);
  const [isSavingGlobal, setIsSavingGlobal] = useState(false);

  const stats = useMemo(() => {
    const units = adManagerConfig.adUnits || [];
    const activeCount = units.filter((u) => u.isEnabled).length;
    const impressions = units.reduce((sum, u) => sum + (u.impressionsCount || 0), 0);
    const clicks = units.reduce((sum, u) => sum + (u.clicksCount || 0), 0);
    const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : '0.00';
    return { total: units.length, activeCount, impressions, clicks, ctr };
  }, [adManagerConfig.adUnits]);

  const filteredUnits = useMemo(() => {
    const units = [...(adManagerConfig.adUnits || [])].sort((a, b) => (a.priority || 1) - (b.priority || 1));
    if (locationFilter === 'all') return units;
    return units.filter((u) => u.locations.includes(locationFilter) || u.locations.includes('global'));
  }, [adManagerConfig.adUnits, locationFilter]);

  const isPubIdValid =
    !globalForm.googleAdSensePublisherId.trim() ||
    /^ca-pub-\d{10,20}$/i.test(globalForm.googleAdSensePublisherId.trim());
  const isConvIdValid =
    !globalForm.googleAdsConversionId.trim() ||
    /^(AW|G|GT)-[A-Z0-9-]{4,32}$/i.test(globalForm.googleAdsConversionId.trim());

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPubIdValid) {
      showToast('Publisher ID must follow format ca-pub-1234567890123456.', 'error');
      return;
    }
    if (!isConvIdValid) {
      showToast('Google Ads / Tag ID must start with AW-, G-, or GT-.', 'error');
      return;
    }
    setIsSavingGlobal(true);
    await updateAdManagerConfig({
      googleAdsEnabled: globalForm.googleAdsEnabled,
      googleAdSensePublisherId: globalForm.googleAdSensePublisherId.trim(),
      googleAdsConversionId: globalForm.googleAdsConversionId.trim(),
      googleAutoAdsEnabled: globalForm.googleAutoAdsEnabled,
      thirdPartyAdsEnabled: globalForm.thirdPartyAdsEnabled,
      showAdLabel: globalForm.showAdLabel,
      excludedTabs: globalForm.excludedTabs,
    });
    setIsSavingGlobal(false);
  };

  const toggleExcludedTab = (tabId: string) => {
    setGlobalForm((prev) => {
      const exists = prev.excludedTabs.includes(tabId);
      return {
        ...prev,
        excludedTabs: exists ? prev.excludedTabs.filter((t) => t !== tabId) : [...prev.excludedTabs, tabId],
      };
    });
  };

  const openCreateModal = () => {
    setEditingUnitId(null);
    setUnitForm({
      ...EMPTY_AD_FORM,
      adClientId: globalForm.googleAdSensePublisherId || '',
      priority: (adManagerConfig.adUnits?.length || 0) + 1,
    });
    setIsUnitModalOpen(true);
  };

  const openEditModal = (unit: AdUnitItem) => {
    setEditingUnitId(unit.id);
    setUnitForm({
      name: unit.name ?? '',
      network: unit.network,
      format: unit.format,
      locations: Array.isArray(unit.locations) && unit.locations.length > 0 ? unit.locations : ['blogs'],
      adClientId: unit.adClientId ?? '',
      adSlotId: unit.adSlotId ?? '',
      htmlOrScriptCode: unit.htmlOrScriptCode ?? '',
      ctaUrl: unit.ctaUrl ?? '',
      fallbackImageUrl: unit.fallbackImageUrl ?? '',
      fallbackHeadline: unit.fallbackHeadline ?? '',
      isEnabled: Boolean(unit.isEnabled),
      priority: Number(unit.priority ?? 1),
      scheduleEnabled: Boolean(unit.scheduleEnabled),
      startAt: unit.startAt ?? '',
      endAt: unit.endAt ?? '',
    });
    setIsUnitModalOpen(true);
  };

  const toggleUnitLocation = (loc: AdUnitPlacement) => {
    setUnitForm((prev) => {
      const exists = prev.locations.includes(loc);
      const next = exists ? prev.locations.filter((l) => l !== loc) : [...prev.locations, loc];
      return { ...prev, locations: next.length > 0 ? next : [loc] };
    });
  };

  const handleSubmitUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitForm.name.trim()) {
      showToast('Please enter a name for the ad unit.', 'error');
      return;
    }
    if (unitForm.locations.length === 0) {
      showToast('Select at least one display location.', 'error');
      return;
    }
    if (editingUnitId) {
      await updateAdUnit(editingUnitId, unitForm);
    } else {
      await addAdUnit(unitForm);
    }
    setIsUnitModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 text-xs">
      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block">Google Ads Master</span>
          <div className="flex items-center justify-between mt-1">
            <span className={`font-heading font-black text-lg ${globalForm.googleAdsEnabled ? 'text-emerald-400' : 'text-zinc-400'}`}>
              {globalForm.googleAdsEnabled ? 'LIVE ON' : 'PAUSED OFF'}
            </span>
            <button
              type="button"
              onClick={() => {
                const nextVal = !globalForm.googleAdsEnabled;
                setGlobalForm((p) => ({ ...p, googleAdsEnabled: nextVal }));
                void updateAdManagerConfig({ googleAdsEnabled: nextVal });
              }}
              className="cursor-pointer text-zinc-300 hover:text-white"
              title="Toggle Google Ads Master Switch immediately"
            >
              {globalForm.googleAdsEnabled ? (
                <ToggleRight className="w-7 h-7 text-emerald-400" />
              ) : (
                <ToggleLeft className="w-7 h-7 text-zinc-500" />
              )}
            </button>
          </div>
          <span className="text-[10px] text-zinc-500 block mt-0.5">
            3rd-Party Network: {globalForm.thirdPartyAdsEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block">Configured Ad Units</span>
          <div className="font-heading font-black text-xl text-white mt-1 tabular-nums">
            {stats.activeCount} <span className="text-xs font-normal text-zinc-400">/ {stats.total} active</span>
          </div>
          <span className="text-[10px] text-zinc-500 block mt-0.5">Header, Footer, Blogs &amp; Hubs</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block">Served Impressions</span>
          <div className="font-heading font-black text-xl text-cyan-400 mt-1 tabular-nums flex items-center gap-1.5">
            <Eye className="w-4 h-4 shrink-0" />
            <span>{stats.impressions.toLocaleString()}</span>
          </div>
          <span className="text-[10px] text-zinc-500 block mt-0.5">Tracked across public placements</span>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block">Clicks &amp; Blended CTR</span>
          <div className="font-heading font-black text-xl text-amber-400 mt-1 tabular-nums flex items-center gap-1.5">
            <MousePointerClick className="w-4 h-4 shrink-0" />
            <span>{stats.clicks.toLocaleString()}</span>
            <span className="text-xs text-zinc-400 font-mono">({stats.ctr}%)</span>
          </div>
          <span className="text-[10px] text-zinc-500 block mt-0.5">Instant update on unit click</span>
        </div>
      </div>

      {/* Global Google AdSense & Third-Party Ads Control Panel */}
      <form onSubmit={handleSaveGlobalSettings} className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-amber-400" />
              <span>Google Ads &amp; Third-Party Ad Network Settings</span>
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Connect your Google AdSense publisher account or Google Ads tag, toggle visibility globally, and exclude sensitive portals. Updates live across all pages immediately on save.
            </p>
          </div>
          <button
            type="submit"
            disabled={isSavingGlobal}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSavingGlobal ? 'Saving...' : 'Save Global Ad Settings'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-zinc-300 font-semibold block mb-1">Google AdSense Publisher ID</label>
            <input
              type="text"
              placeholder="ca-pub-1234567890123456"
              value={globalForm.googleAdSensePublisherId ?? ''}
              onChange={(e) => setGlobalForm({ ...globalForm, googleAdSensePublisherId: e.target.value })}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border font-mono text-white ${
                isPubIdValid ? 'border-zinc-800 focus:border-amber-500' : 'border-rose-500'
              }`}
            />
            {!isPubIdValid && (
              <span className="text-[10px] text-rose-400 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Format: ca-pub- followed by 10–20 digits
              </span>
            )}
          </div>

          <div>
            <label className="text-zinc-300 font-semibold block mb-1">Google Ads / Conversion Tag ID (Optional)</label>
            <input
              type="text"
              placeholder="AW-123456789 or G-XXXXXXXXXX"
              value={globalForm.googleAdsConversionId ?? ''}
              onChange={(e) => setGlobalForm({ ...globalForm, googleAdsConversionId: e.target.value })}
              className={`w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border font-mono text-white ${
                isConvIdValid ? 'border-zinc-800 focus:border-amber-500' : 'border-rose-500'
              }`}
            />
            {!isConvIdValid && (
              <span className="text-[10px] text-rose-400 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Format: AW-..., G-..., or GT-...
              </span>
            )}
          </div>
        </div>

        {/* Toggle switches grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              key: 'googleAdsEnabled' as const,
              title: 'Google Ads Display',
              desc: 'Master ON/OFF switch for AdSense slots & script',
            },
            {
              key: 'googleAutoAdsEnabled' as const,
              title: 'Google Auto Ads',
              desc: 'Allow AdSense auto-placement script in head',
            },
            {
              key: 'thirdPartyAdsEnabled' as const,
              title: 'Third-Party & Partner Ads',
              desc: 'Render custom HTML/JS & partner ad units',
            },
            {
              key: 'showAdLabel' as const,
              title: 'Show "Sponsored" Tag',
              desc: 'Display clean disclosure badge above slots',
            },
          ].map((sw) => (
            <label
              key={sw.key}
              className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 cursor-pointer hover:border-zinc-700"
            >
              <div>
                <span className="text-white font-bold block">{sw.title}</span>
                <span className="text-[10px] text-zinc-400 leading-snug block mt-0.5">{sw.desc}</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(globalForm[sw.key])}
                onChange={(e) => setGlobalForm({ ...globalForm, [sw.key]: e.target.checked })}
                className="w-4 h-4 mt-0.5 accent-amber-500 cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>

        {/* Excluded Routes */}
        <div className="pt-2 border-t border-zinc-900 space-y-2">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block">
            Suppress All Ads on Selected Routes (Recommended: keep Admin &amp; Dashboard ad-free)
          </span>
          <div className="flex flex-wrap gap-2">
            {EXCLUDABLE_TABS.map((t) => {
              const checked = globalForm.excludedTabs.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleExcludedTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer transition ${
                    checked
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {checked ? `Excluded: ${t.label}` : t.label}
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* Ad Units List & Placement Management */}
      <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-cyan-400" />
              <span>Managed Ad Slots &amp; Third-Party Snippets ({filteredUnits.length})</span>
            </h4>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Third-party HTML/JS codes execute inside a sandboxed iframe to protect member tokens and cookies from XSS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value as 'all' | AdUnitPlacement)}
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-semibold"
            >
              <option value="all">All Placement Slots ({adManagerConfig.adUnits.length})</option>
              {PLACEMENT_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  Location: {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Ad Unit</span>
            </button>
          </div>
        </div>

        {filteredUnits.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-zinc-900/40 border border-zinc-800 text-zinc-400 space-y-2">
            <LayoutGrid className="w-8 h-8 mx-auto text-zinc-600" />
            <p className="font-semibold text-zinc-300">No ad units match this placement filter.</p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs cursor-pointer"
            >
              + Create First Ad Unit
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredUnits.map((unit) => {
              const ctr =
                unit.impressionsCount > 0
                  ? ((unit.clicksCount / unit.impressionsCount) * 100).toFixed(2)
                  : '0.00';
              return (
                <div
                  key={unit.id}
                  className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-sm text-white truncate">{unit.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          unit.isEnabled
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {unit.isEnabled ? 'ACTIVE' : 'DISABLED'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-cyan-300">
                        {NETWORK_LABELS[unit.network] || unit.network}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-amber-300">
                        {FORMAT_LABELS[unit.format] || unit.format}
                      </span>
                      {unit.scheduleEnabled && (
                        <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-[10px] font-mono text-violet-300 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Scheduled
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-zinc-400">
                      <span className="text-zinc-500">Locations:</span>
                      {unit.locations.map((loc) => (
                        <span key={loc} className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-200">
                          {loc}
                        </span>
                      ))}
                      {unit.adSlotId && <span className="ml-2 text-emerald-400">Slot #{unit.adSlotId}</span>}
                      {unit.fallbackHeadline && (
                        <span className="ml-2 text-zinc-400 truncate max-w-xs">
                          Fallback: &ldquo;{unit.fallbackHeadline}&rdquo;
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="flex items-center gap-4 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 font-mono text-[11px] tabular-nums">
                      <div>
                        <span className="text-zinc-500 block text-[9px]">IMPR</span>
                        <span className="text-white font-bold">{(unit.impressionsCount || 0).toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[9px]">CLICKS</span>
                        <span className="text-amber-400 font-bold">{(unit.clicksCount || 0).toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[9px]">CTR</span>
                        <span className="text-cyan-400 font-bold">{ctr}%</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void updateAdUnit(unit.id, { isEnabled: !unit.isEnabled })}
                      className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${
                        unit.isEnabled
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {unit.isEnabled ? 'Turn Off' : 'Turn On'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(unit)}
                      className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                      title="Edit ad unit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteAdUnit(unit.id)}
                      className="p-2 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-500/30 text-red-400 cursor-pointer"
                      title="Delete ad unit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Ad Unit Modal */}
      {isUnitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <form
            onSubmit={handleSubmitUnit}
            className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-white">
                  {editingUnitId ? 'Edit Ad Unit & Placement' : 'Create Google or Third-Party Ad Unit'}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Changes apply immediately across Header, Footer, Blogs, Home, Promotions, Vehicles, and Investments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUnitModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-300 font-semibold block mb-1">Ad Unit Title*</label>
                <input
                  type="text"
                  required
                  value={unitForm.name ?? ''}
                  onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                  placeholder="e.g. Blog Article Top Responsive Slot"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Ad Network / Provider</label>
                  <select
                    value={unitForm.networkPreset || unitForm.network}
                    onChange={(e) => {
                      const preset = NETWORK_PRESETS.find((p) => p.id === e.target.value);
                      if (preset) {
                        setUnitForm({
                          ...unitForm,
                          networkPreset: preset.id,
                          network: preset.mapsTo,
                        });
                      } else {
                        setUnitForm({ ...unitForm, network: e.target.value as AdNetworkType });
                      }
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                  >
                    {NETWORK_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Ad Format</label>
                  <select
                    value={unitForm.format}
                    onChange={(e) => setUnitForm({ ...unitForm, format: e.target.value as AdUnitFormat })}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                  >
                    {Object.entries(FORMAT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Placement Locations Multi-Select */}
            <div className="space-y-2">
              <label className="text-zinc-300 font-semibold block">Display Locations (Select 1 or more)*</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PLACEMENT_OPTIONS.map((loc) => {
                  const selected = unitForm.locations.includes(loc.id);
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => toggleUnitLocation(loc.id)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold block text-[11px]">{loc.label}</span>
                      <span className="text-[9px] text-zinc-500 block leading-tight">{loc.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Network Specific Fields */}
            {(unitForm.network === 'google_adsense' || unitForm.network === 'google_ads_tag') ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">AdSense Client ID (or Global Default)</label>
                  <input
                    type="text"
                    placeholder={globalForm.googleAdSensePublisherId || 'ca-pub-1234567890123456'}
                    value={unitForm.adClientId ?? ''}
                    onChange={(e) => setUnitForm({ ...unitForm, adClientId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Google Ad Slot ID</label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    value={unitForm.adSlotId ?? ''}
                    onChange={(e) => setUnitForm({ ...unitForm, adSlotId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                <div className="flex items-center justify-between">
                  <label className="text-zinc-300 font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Third-Party HTML / JavaScript Ad Code (Sandboxed Iframe)</span>
                  </label>
                  <span className="text-[10px] font-mono text-zinc-500">Isolated execution</span>
                </div>
                <textarea
                  rows={4}
                  value={unitForm.htmlOrScriptCode ?? ''}
                  onChange={(e) => setUnitForm({ ...unitForm, htmlOrScriptCode: e.target.value })}
                  placeholder="<script src='https://partner-ads.example.com/tag.js'></script><div id='ad-slot'></div>"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-cyan-300 font-mono text-[11px]"
                />
              </div>
            )}

            {/* Native / Fallback Promo Banner Option */}
            <div className="p-3.5 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-3">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">
                Fallback / Direct Partner Card (Rendered when script/AdSense ID is blank or as direct native unit)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Headline Copy</label>
                  <input
                    type="text"
                    value={unitForm.fallbackHeadline ?? ''}
                    onChange={(e) => setUnitForm({ ...unitForm, fallbackHeadline: e.target.value })}
                    placeholder="e.g. Zero Brokerage Tesla Allocation"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Destination Link / Tab URL</label>
                  <input
                    type="text"
                    value={unitForm.ctaUrl ?? ''}
                    onChange={(e) => setUnitForm({ ...unitForm, ctaUrl: e.target.value })}
                    placeholder="/?tab=promotions or https://..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="sm:col-span-2">
                  <label className="text-zinc-400 block mb-1">Optional Banner Image URL</label>
                  <input
                    type="text"
                    value={unitForm.fallbackImageUrl ?? ''}
                    onChange={(e) => setUnitForm({ ...unitForm, fallbackImageUrl: e.target.value })}
                    placeholder="/promo-cyberbeast.jpg"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Sort Priority</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={unitForm.priority ?? 1}
                    onChange={(e) => setUnitForm({ ...unitForm, priority: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                  />
                </div>
              </div>
              {unitForm.fallbackImageUrl && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={sanitizeDisplayUrl(unitForm.fallbackImageUrl, '/promo-cyberbeast.jpg')}
                    alt="Fallback preview"
                    className="w-16 h-10 object-cover rounded-lg border border-zinc-700"
                  />
                  {unitForm.ctaUrl && (
                    <span className="text-[10px] font-mono text-cyan-400 flex items-center gap-1">
                      <Globe className="w-3 h-3" /> {unitForm.ctaUrl} <ExternalLink className="w-3 h-3" />
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Scheduling & Active Toggle */}
            <div className="p-3.5 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(unitForm.isEnabled)}
                    onChange={(e) => setUnitForm({ ...unitForm, isEnabled: e.target.checked })}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className="text-white font-bold">Enable Unit Live Immediately</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(unitForm.scheduleEnabled)}
                    onChange={(e) => setUnitForm({ ...unitForm, scheduleEnabled: e.target.checked })}
                    className="w-4 h-4 accent-violet-500"
                  />
                  <span className="text-violet-300 font-semibold">Auto-Schedule Window (Cron)</span>
                </label>
              </div>

              {unitForm.scheduleEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-zinc-400 block mb-1">Start Date/Time</label>
                    <input
                      type="datetime-local"
                      value={unitForm.startAt ? unitForm.startAt.slice(0, 16) : ''}
                      onChange={(e) => setUnitForm({ ...unitForm, startAt: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1">End Date/Time</label>
                    <input
                      type="datetime-local"
                      value={unitForm.endAt ? unitForm.endAt.slice(0, 16) : ''}
                      onChange={(e) => setUnitForm({ ...unitForm, endAt: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsUnitModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
              >
                {editingUnitId ? 'Save Ad Unit Updates' : 'Create & Publish Ad Unit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
