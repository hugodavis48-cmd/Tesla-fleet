import React, { useMemo, useState } from 'react';
import {
  FileDown,
  Plus,
  Search,
  Sparkles,
  Edit3,
  Trash2,
  Upload,
  Image as ImageIcon,
  Wand2,
  Megaphone,
  Lock,
  CheckCircle2,
  X,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  DollarSign,
  Download,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIGITAL_PRODUCT_CATEGORIES } from '../data/digitalProducts';
import type { DigitalProduct, DigitalProductCategory } from '../types';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

interface AdminDigitalProductsManagerProps {
  onNavigateTab?: (tab: string) => void;
}

interface ProductFormState {
  id?: string;
  title: string;
  subtitle: string;
  category: DigitalProductCategory;
  format: string;
  fileSizeLabel: string;
  version: string;
  priceUsd: string;
  originalPriceUsd: string;
  compatibility: string;
  description: string;
  highlightsText: string;
  whatsIncludedText: string;
  searchTagsText: string;
  previewImageUrl: string;
  downloadUrl: string;
  localFileName: string;
  sha256Checksum: string;
  licenseInstructions: string;
  isFeatured: boolean;
  isActive: boolean;
}

const EMPTY_FORM: ProductFormState = {
  title: '',
  subtitle: '',
  category: 'PDF Guides & Manuals',
  format: 'PDF',
  fileSizeLabel: '32.0 MB',
  version: 'v2026.1',
  priceUsd: '49',
  originalPriceUsd: '79',
  compatibility: 'Model S, Model 3 Highland, Model X, Model Y Juniper, Cybertruck',
  description: '',
  highlightsText: 'Field-verified engineering documentation\nInstant Dashboard Vault unlock\nLifetime version updates',
  whatsIncludedText: 'Master_Manual_v2026.pdf\nQuickStart_Checklist.pdf',
  searchTagsText: 'tesla, manual, ev diagnostics',
  previewImageUrl: '',
  downloadUrl: '',
  localFileName: '',
  sha256Checksum: '',
  licenseInstructions: 'Unlocked inside User Dashboard -> Digital Downloads immediately after payment.',
  isFeatured: false,
  isActive: true,
};

export const AdminDigitalProductsManager: React.FC<AdminDigitalProductsManagerProps> = ({
  onNavigateTab,
}) => {
  const {
    digitalProducts,
    adminUploadDigitalFile,
    adminUploadDigitalCoverImage,
    adminCreateDigitalProduct,
    adminUpdateDigitalProduct,
    adminDeleteDigitalProduct,
    adminAiGenerateDigitalProduct,
    adminRegenerateDigitalCover,
    adminAiPromoteDigitalProduct,
    refreshDigitalMarketplace,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingBinary, setIsUploadingBinary] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  // AI Generator state
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCategory, setAiCategory] = useState<DigitalProductCategory>('Diagnostics & CAN Tools');
  const [aiFormat, setAiFormat] = useState('ZIP / DBC');
  const [aiPriceUsd, setAiPriceUsd] = useState('79');
  const [aiUseImagen, setAiUseImagen] = useState(true);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [coverBusyId, setCoverBusyId] = useState<string | null>(null);

  // AI Promotion Modal state
  const [promoTarget, setPromoTarget] = useState<DigitalProduct | null>(null);
  const [promoGoal, setPromoGoal] = useState('Drive paid unlocks & Ambassador social shares');
  const [isGeneratingPromo, setIsGeneratingPromo] = useState(false);
  const [promoResult, setPromoResult] = useState<{
    emailSubject: string;
    emailHeadline: string;
    emailBody: string;
    socialPostX: string;
    socialPostTelegram: string;
    promoHook: string;
    aiPowered?: boolean;
    warning?: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const stats = useMemo(() => {
    const active = digitalProducts.filter((p) => p && p.isActive !== false).length;
    const totalSales = digitalProducts.reduce((s, p) => s + (Number(p.salesCount) || 0), 0);
    const estRevenue = digitalProducts.reduce(
      (s, p) => s + (Number(p.salesCount) || 0) * (Number(p.priceUsd) || 0),
      0
    );
    const totalShares = digitalProducts.reduce((s, p) => s + (Number(p.sharesCount) || 0), 0);
    return { total: digitalProducts.length, active, totalSales, estRevenue, totalShares };
  }, [digitalProducts]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return digitalProducts.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.subtitle} ${p.category} ${p.format}`.toLowerCase().includes(q);
    });
  }, [digitalProducts, catFilter, searchQuery]);

  const openEditModal = (prod?: DigitalProduct) => {
    if (!prod) {
      setEditingForm({ ...EMPTY_FORM });
      return;
    }
    setEditingForm({
      id: prod.id,
      title: prod.title ?? '',
      subtitle: prod.subtitle ?? '',
      category: prod.category ?? 'PDF Guides & Manuals',
      format: prod.format ?? 'PDF',
      fileSizeLabel: prod.fileSizeLabel ?? '24 MB',
      version: prod.version ?? 'v2026.1',
      priceUsd: String(prod.priceUsd ?? 49),
      originalPriceUsd: prod.originalPriceUsd ? String(prod.originalPriceUsd) : '',
      compatibility: prod.compatibility ?? '',
      description: prod.description ?? '',
      highlightsText: (prod.highlights || []).join('\n'),
      whatsIncludedText: (prod.whatsIncluded || []).join('\n'),
      searchTagsText: (prod.searchTags || []).join(', '),
      previewImageUrl: prod.previewImageUrl ?? '',
      downloadUrl: prod.downloadUrl ?? '',
      localFileName: prod.localFileName ?? '',
      sha256Checksum: prod.sha256Checksum ?? '',
      licenseInstructions: prod.licenseInstructions ?? '',
      isFeatured: Boolean(prod.isFeatured),
      isActive: prod.isActive !== false,
    });
  };

  const handleUploadBinaryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingForm) return;
    setIsUploadingBinary(true);
    try {
      const uploaded = await adminUploadDigitalFile(file);
      setEditingForm((prev) =>
        prev
          ? {
              ...prev,
              localFileName: uploaded.localFileName,
              fileSizeLabel: uploaded.sizeLabel || prev.fileSizeLabel,
              sha256Checksum: uploaded.sha256Checksum,
            }
          : prev
      );
      showToast(`Uploaded private asset "${uploaded.localFileName}" (${uploaded.sizeLabel})`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Private binary upload failed.', 'error');
    } finally {
      setIsUploadingBinary(false);
      e.target.value = '';
    }
  };

  const handleUploadCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingForm) return;
    setIsUploadingCover(true);
    try {
      const uploaded = await adminUploadDigitalCoverImage(file);
      setEditingForm((prev) => (prev ? { ...prev, previewImageUrl: uploaded.url } : prev));
      showToast('Cover artwork uploaded & attached!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Cover image upload failed.', 'error');
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (!editingForm.title.trim()) {
      showToast('Product title is required.', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const payload: Partial<DigitalProduct> = {
        title: editingForm.title.trim(),
        subtitle: editingForm.subtitle.trim(),
        category: editingForm.category,
        format: editingForm.format.trim() || 'PDF',
        fileSizeLabel: editingForm.fileSizeLabel.trim() || '25 MB',
        version: editingForm.version.trim() || 'v2026.1',
        priceUsd: Math.max(0.5, Number(editingForm.priceUsd) || 29),
        originalPriceUsd: editingForm.originalPriceUsd
          ? Math.max(1, Number(editingForm.originalPriceUsd))
          : undefined,
        compatibility: editingForm.compatibility.trim(),
        description: editingForm.description.trim(),
        highlights: editingForm.highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        whatsIncluded: editingForm.whatsIncludedText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        searchTags: editingForm.searchTagsText
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
        previewImageUrl: editingForm.previewImageUrl.trim() || undefined,
        downloadUrl: editingForm.downloadUrl.trim() || undefined,
        localFileName: editingForm.localFileName.trim() || undefined,
        sha256Checksum: editingForm.sha256Checksum.trim() || undefined,
        licenseInstructions: editingForm.licenseInstructions.trim(),
        isFeatured: editingForm.isFeatured,
        isActive: editingForm.isActive,
      };

      const res = editingForm.id
        ? await adminUpdateDigitalProduct(editingForm.id, payload)
        : await adminCreateDigitalProduct(payload);
      if (res.success) {
        setEditingForm(null);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) {
      showToast('Describe the digital product topic for AI to create.', 'error');
      return;
    }
    setIsAiGenerating(true);
    try {
      const res = await adminAiGenerateDigitalProduct({
        topicPrompt: aiTopic.trim(),
        category: aiCategory,
        format: aiFormat,
        priceUsd: Number(aiPriceUsd) || 79,
        generateImagenCover: aiUseImagen,
        saveImmediately: true,
      });
      if (res.success) {
        setAiTopic('');
        setShowAiPanel(false);
      }
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleOpenPromo = async (prod: DigitalProduct) => {
    setPromoTarget(prod);
    setPromoResult(null);
    setIsGeneratingPromo(true);
    try {
      const res = await adminAiPromoteDigitalProduct(prod.id, promoGoal);
      if (res.success) {
        setPromoResult({
          emailSubject: res.emailSubject || '',
          emailHeadline: res.emailHeadline || '',
          emailBody: res.emailBody || '',
          socialPostX: res.socialPostX || '',
          socialPostTelegram: res.socialPostTelegram || '',
          promoHook: res.promoHook || '',
          aiPowered: res.aiPowered,
          warning: res.warning,
        });
      }
    } finally {
      setIsGeneratingPromo(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 1600);
    showToast('Copied promotional copy!', 'success');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Top Action Bar */}
      <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-heading font-black text-xl text-white flex items-center gap-2">
            <FileDown className="w-5 h-5 text-red-400" />
            <span>Digital Downloadable Products &amp; AI Store Studio</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Create, edit, upload private pay-gated binaries/PDFs, auto-generate AI covers &amp; promo campaigns. Saved changes sync live immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refreshDigitalMarketplace()}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAiPanel((p) => !p)}
            className="px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Create Product</span>
          </button>
          <button
            type="button"
            onClick={() => openEditModal()}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Digital Release</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-500 block">Active Digital SKUs</span>
          <span className="font-heading font-black text-2xl text-white tabular-nums">
            {stats.active} / {stats.total}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-500 block">Verified Vault Unlocks</span>
          <span className="font-heading font-black text-2xl text-emerald-400 tabular-nums">
            {stats.totalSales.toLocaleString()}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-500 block">Estimated Gross Volume</span>
          <span className="font-heading font-black text-2xl text-amber-400 tabular-nums">
            ${stats.estRevenue.toLocaleString()}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
          <span className="text-[10px] font-mono uppercase text-zinc-500 block">Tracked Social Shares</span>
          <span className="font-heading font-black text-2xl text-sky-400 tabular-nums">
            {stats.totalShares.toLocaleString()}
          </span>
        </div>
      </div>

      {/* AI Digital Product Generator Panel */}
      {showAiPanel && (
        <form
          onSubmit={handleAiGenerate}
          className="p-6 rounded-3xl border border-indigo-500/40 bg-indigo-950/20 space-y-4 animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-indigo-400" />
              AI Digital Product &amp; Artwork Synthesizer
            </h4>
            <button
              type="button"
              onClick={() => setShowAiPanel(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="text-[11px] font-mono text-zinc-400 mb-1 block">
                Product Topic / Prompt
              </label>
              <input
                type="text"
                required
                value={aiTopic ?? ''}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g. Cybertruck 48V Architecture Pinout & Oscilloscope Diagnostic Kit"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Category</label>
              <select
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value as DigitalProductCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {DIGITAL_PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Format</label>
                <input
                  type="text"
                  value={aiFormat ?? ''}
                  onChange={(e) => setAiFormat(e.target.value)}
                  placeholder="PDF / ZIP"
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Price ($)</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={aiPriceUsd ?? ''}
                  onChange={(e) => setAiPriceUsd(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(aiUseImagen)}
                onChange={(e) => setAiUseImagen(e.target.checked)}
                className="rounded border-zinc-700"
              />
              <span>Generate custom product cover artwork &amp; technical spec slide</span>
            </label>

            <button
              type="submit"
              disabled={isAiGenerating}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAiGenerating ? 'Generating Product & Cover...' : 'Generate & Publish Now'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery ?? ''}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter catalog by title, format, or category..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-red-500"
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
        >
          <option value="All">All Categories ({digitalProducts.length})</option>
          {DIGITAL_PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredList.map((prod) => (
          <div
            key={prod.id}
            className="rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-[16/10] bg-zinc-900 border-b border-zinc-800">
                <img
                  src={sanitizeDisplayUrl(prod.previewImageUrl, `/digital-products/${prod.id}.svg`)}
                  alt={prod.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  disabled={coverBusyId === prod.id}
                  onClick={async () => {
                    setCoverBusyId(prod.id);
                    try {
                      await adminRegenerateDigitalCover(prod.id, true);
                    } finally {
                      setCoverBusyId(null);
                    }
                  }}
                  title="Regenerate AI Cover Artwork"
                  className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/80 hover:bg-indigo-600 border border-zinc-700 text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>{coverBusyId === prod.id ? 'Generating...' : 'AI Cover'}</span>
                </button>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                  <span className="truncate">
                    {prod.category} · {prod.format}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold ${
                      prod.isActive !== false
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {prod.isActive !== false ? 'LIVE' : 'PAUSED'}
                  </span>
                </div>

                <h4 className="font-heading font-bold text-sm text-white line-clamp-2">{prod.title}</h4>
                <p className="text-xs text-zinc-400 line-clamp-2">{prod.subtitle}</p>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="font-heading font-black text-lg text-white tabular-nums">
                    ${prod.priceUsd}
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Download className="w-3 h-3 text-emerald-400" />
                      {prod.salesCount || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <Share2 className="w-3 h-3 text-sky-400" />
                      {prod.sharesCount || 0}
                    </span>
                  </div>
                </div>

                <div className="text-[10px] font-mono text-zinc-500 flex items-center gap-1.5 pt-1">
                  <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {prod.localFileName
                      ? `Private File: ${prod.localFileName}`
                      : prod.downloadUrl
                      ? 'Gated External Cloud Link Attached'
                      : 'Licensed Auto-Vault Release Kit'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-3 border-t border-zinc-900 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => openEditModal(prod)}
                className="py-2 px-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => void handleOpenPromo(prod)}
                className="py-2 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>AI Promo</span>
              </button>
              <button
                type="button"
                onClick={() => void adminDeleteDigitalProduct(prod.id)}
                className="py-2 px-2.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {editingForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => !isSaving && setEditingForm(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h3 className="font-heading font-black text-lg text-white">
                {editingForm.id ? 'Edit Digital Downloadable Release' : 'New Digital Downloadable Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Title *</label>
                <input
                  type="text"
                  required
                  value={editingForm.title ?? ''}
                  onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Subtitle</label>
                <input
                  type="text"
                  value={editingForm.subtitle ?? ''}
                  onChange={(e) => setEditingForm({ ...editingForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Category</label>
                <select
                  value={editingForm.category}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, category: e.target.value as DigitalProductCategory })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                >
                  {DIGITAL_PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Format</label>
                  <input
                    type="text"
                    value={editingForm.format ?? ''}
                    onChange={(e) => setEditingForm({ ...editingForm, format: e.target.value })}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Size</label>
                  <input
                    type="text"
                    value={editingForm.fileSizeLabel ?? ''}
                    onChange={(e) => setEditingForm({ ...editingForm, fileSizeLabel: e.target.value })}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Version</label>
                  <input
                    type="text"
                    value={editingForm.version ?? ''}
                    onChange={(e) => setEditingForm({ ...editingForm, version: e.target.value })}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Price (USD)</label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.01"
                    value={editingForm.priceUsd ?? ''}
                    onChange={(e) => setEditingForm({ ...editingForm, priceUsd: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Compare At ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editingForm.originalPriceUsd ?? ''}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, originalPriceUsd: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Compatibility</label>
                <input
                  type="text"
                  value={editingForm.compatibility ?? ''}
                  onChange={(e) => setEditingForm({ ...editingForm, compatibility: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">Full Product Description</label>
                <textarea
                  rows={3}
                  value={editingForm.description ?? ''}
                  onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">
                  Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editingForm.highlightsText ?? ''}
                  onChange={(e) => setEditingForm({ ...editingForm, highlightsText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-zinc-400 mb-1 block">
                  Included Files / Deliverables (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editingForm.whatsIncludedText ?? ''}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, whatsIncludedText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-white"
                />
              </div>

              {/* Cover Artwork Upload */}
              <div className="sm:col-span-2 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-sky-400" />
                    Product Cover Image URL (Auto-generated if empty)
                  </span>
                  <label className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingCover ? 'Uploading...' : 'Upload JPG/PNG Cover'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleUploadCoverFile}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={editingForm.previewImageUrl ?? ''}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, previewImageUrl: e.target.value })
                  }
                  placeholder="/digital-products/dp-01.svg or https://..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white"
                />
              </div>

              {/* Pay-Gated Private Asset Upload & External Link */}
              <div className="sm:col-span-2 p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Lock className="w-4 h-4" />
                      Pay-Gated Private Asset &amp; Download Link
                    </span>
                    <span className="text-[11px] text-zinc-400 block">
                      Hidden from public users. Unlocked strictly for signed-in buyers after payment verification.
                    </span>
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingBinary ? 'Securing Binary...' : 'Upload Private File'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.zip,.xlsx,.xls,.csv,.svg,.dxf,.eps,.exe,.dmg,.apk,.json,.dbc,.txt,.md"
                      onChange={handleUploadBinaryFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {editingForm.localFileName && (
                  <div className="text-[11px] font-mono text-emerald-300 bg-zinc-950 px-3 py-2 rounded-xl border border-emerald-500/30 flex items-center justify-between">
                    <span className="truncate">Stored Privately: {editingForm.localFileName}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingForm({ ...editingForm, localFileName: '', sha256Checksum: '' })
                      }
                      className="text-rose-400 hover:text-rose-300 ml-2 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">
                    Private Cloud / External Mirror URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingForm.downloadUrl ?? ''}
                    onChange={(e) => setEditingForm({ ...editingForm, downloadUrl: e.target.value })}
                    placeholder="https://vault.example.com/private-pack.zip"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono text-zinc-400 mb-1 block">
                    Buyer License &amp; Activation Instructions
                  </label>
                  <input
                    type="text"
                    value={editingForm.licenseInstructions ?? ''}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, licenseInstructions: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingForm.isActive)}
                    onChange={(e) => setEditingForm({ ...editingForm, isActive: e.target.checked })}
                  />
                  <span>Active in Digital Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingForm.isFeatured)}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, isFeatured: e.target.checked })
                    }
                  />
                  <span>Featured / Best Seller Highlight</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSaving ? 'Saving Live...' : 'Save & Publish Live'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Promotion Studio Modal */}
      {promoTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setPromoTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">
                  AI Product Promotion Studio
                </span>
                <h3 className="font-heading font-black text-lg text-white mt-0.5">
                  Promote: {promoTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPromoTarget(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={promoGoal ?? ''}
                onChange={(e) => setPromoGoal(e.target.value)}
                placeholder="Campaign focus..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
              />
              <button
                type="button"
                disabled={isGeneratingPromo}
                onClick={() => void handleOpenPromo(promoTarget)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {isGeneratingPromo ? 'Synthesizing...' : 'Regenerate AI Pitch'}
              </button>
            </div>

            {isGeneratingPromo && !promoResult ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                Generating email subject, launch pitch, X thread &amp; Telegram drop copy...
              </div>
            ) : promoResult ? (
              <div className="space-y-4">
                {[
                  { id: 'subject', label: 'Email Campaign Subject', text: promoResult.emailSubject },
                  { id: 'body', label: 'Email Launch Pitch', text: promoResult.emailBody },
                  { id: 'x', label: 'X / Twitter Promo Post', text: promoResult.socialPostX },
                  { id: 'tg', label: 'Telegram / Discord Drop Alert', text: promoResult.socialPostTelegram },
                ].map((block) => (
                  <div key={block.id} className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold">
                        {block.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(block.id, block.text)}
                        className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === block.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === block.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-zinc-200 whitespace-pre-line">{block.text}</p>
                  </div>
                ))}

                {onNavigateTab && (
                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPromoTarget(null);
                        onNavigateTab('email_marketing');
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Email Marketing Suite</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPromoTarget(null);
                        onNavigateTab('social_auto_share');
                      }}
                      className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer"
                    >
                      Open Social Auto-Share
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
