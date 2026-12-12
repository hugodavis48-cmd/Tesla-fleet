import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Upload,
  Search,
  Eye,
  EyeOff,
  Star,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Layers,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { EbookItem, EvArtConceptItem, EvArtGalleryPlate } from '../types';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

interface AdminArtAndEbooksManagerProps {
  onNavigateTab?: (tab: string) => void;
}

const createDefaultSixPlates = (
  itemId: string,
  baseTitle: string,
  coverUrl?: string
): EvArtGalleryPlate[] => [
  {
    id: `${itemId}-plate-1`,
    plateNumber: 1,
    title: `${baseTitle} — Plate I: Hero Architectural Elevation`,
    cameraAngle: '3/4 Front Low-Angle 35mm',
    lightingNote: 'Dramatic studio rim & twilight reflection',
    imageUrl: coverUrl || `/ev-art/${itemId}-plate-1.svg`,
  },
  {
    id: `${itemId}-plate-2`,
    plateNumber: 2,
    title: `${baseTitle} — Plate II: Wind-Tunnel Aero Streamlines`,
    cameraAngle: 'Side Profile Elevation',
    lightingNote: 'Cyan laminar airflow tracers',
    imageUrl: `/ev-art/${itemId}-plate-2.svg`,
  },
  {
    id: `${itemId}-plate-3`,
    plateNumber: 3,
    title: `${baseTitle} — Plate III: Tri-Motor & 800V Chassis Cutaway`,
    cameraAngle: 'Isometric Structural X-Ray',
    lightingNote: 'Silicon-carbide inverter & solid-state cell glow',
    imageUrl: `/ev-art/${itemId}-plate-3.svg`,
  },
  {
    id: `${itemId}-plate-4`,
    plateNumber: 4,
    title: `${baseTitle} — Plate IV: Biometric Horizon Cockpit`,
    cameraAngle: 'Interior Driver Wide POV',
    lightingNote: 'OLED glass HUD & sculpted yoke ambient lighting',
    imageUrl: `/ev-art/${itemId}-plate-4.svg`,
  },
  {
    id: `${itemId}-plate-5`,
    plateNumber: 5,
    title: `${baseTitle} — Plate V: Forged Wheel & Caliper Macro`,
    cameraAngle: 'Macro Rim Close-Up',
    lightingNote: 'Brushed titanium & regen halo',
    imageUrl: `/ev-art/${itemId}-plate-5.svg`,
  },
  {
    id: `${itemId}-plate-6`,
    plateNumber: 6,
    title: `${baseTitle} — Plate VI: Rear Lightbar Departure`,
    cameraAngle: '3/4 Rear Tracking Shot',
    lightingNote: 'Volumetric laser tail trail on wet asphalt',
    imageUrl: `/ev-art/${itemId}-plate-6.svg`,
  },
];

export const AdminArtAndEbooksManager: React.FC<AdminArtAndEbooksManagerProps> = ({
  onNavigateTab,
}) => {
  const {
    evArtCatalog,
    ebooksCatalog,
    adminCreateEvArtItem,
    adminUpdateEvArtItem,
    adminDeleteEvArtItem,
    adminCreateEbookItem,
    adminUpdateEbookItem,
    adminDeleteEbookItem,
    adminUploadDigitalCoverImage,
    adminUploadDigitalFile,
    showToast,
  } = useApp();

  const [subTab, setSubTab] = useState<'ev_art' | 'ebooks'>('ev_art');
  const [artKindFilter, setArtKindFilter] = useState<'all' | 'ev_concept' | 'nft'>('all');
  const [ebookTopicFilter, setEbookTopicFilter] = useState<'All' | 'Success' | 'Financial' | 'Motivation'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // EV Art Editor State
  const [editingArt, setEditingArt] = useState<Partial<EvArtConceptItem> | null>(null);
  const [isNewArt, setIsNewArt] = useState(false);
  const [isSavingArt, setIsSavingArt] = useState(false);
  const [uploadingPlateIdx, setUploadingPlateIdx] = useState<number | 'cover' | null>(null);
  const [confirmDeleteArtId, setConfirmDeleteArtId] = useState<string | null>(null);

  // eBook Editor State
  const [editingBook, setEditingBook] = useState<Partial<EbookItem> | null>(null);
  const [isNewBook, setIsNewBook] = useState(false);
  const [isSavingBook, setIsSavingBook] = useState(false);
  const [isUploadingBookMedia, setIsUploadingBookMedia] = useState<'cover' | 'pdf' | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);

  const qLower = searchQuery.trim().toLowerCase();

  const filteredArt = useMemo(() => {
    return (evArtCatalog || []).filter((item) => {
      if (artKindFilter !== 'all' && item.kind !== artKindFilter) return false;
      if (!qLower) return true;
      return `${item.title} ${item.subtitle} ${item.innovationTheme} ${item.editionNumber || ''}`
        .toLowerCase()
        .includes(qLower);
    });
  }, [evArtCatalog, artKindFilter, qLower]);

  const filteredBooks = useMemo(() => {
    return (ebooksCatalog || []).filter((b) => {
      if (ebookTopicFilter !== 'All' && b.topic !== ebookTopicFilter) return false;
      if (!qLower) return true;
      return `${b.title} ${b.subtitle} ${b.author} ${b.topic}`.toLowerCase().includes(qLower);
    });
  }, [ebooksCatalog, ebookTopicFilter, qLower]);

  const openNewArtEditor = (kind: 'ev_concept' | 'nft') => {
    const draftId = `${kind === 'nft' ? 'nft' : 'art'}-${Date.now().toString(36)}`;
    const defaultCover = `/ev-art/${draftId}-plate-1.svg`;
    const baseTitle = kind === 'nft' ? 'New Collector EV NFT Edition' : 'New Ultra-HD EV Concept';
    setIsNewArt(true);
    setEditingArt({
      id: draftId,
      kind,
      title: baseTitle,
      subtitle:
        kind === 'nft'
          ? 'Unique 1/1 Holographic Collector Artwork · ERC-721 Verified'
          : 'Next-Generation Aerodynamic EV Study · 6 High-Res Plates',
      innovationTheme: kind === 'nft' ? 'Generative Telemetry & Prismatic Shader Art' : 'Active Aero & Solid-State Propulsion',
      description:
        'Custom collector showcase featuring 6 high-resolution studio elevations compiled into a downloadable PDF compendium.',
      specs: ['8K Studio Render', '6 Visual Plates', 'Active Aero Package', 'Collector PDF'],
      resolutionLabel: '8K UHD · 6 Plates',
      priceUsd: kind === 'nft' ? 49 : 29,
      originalPriceUsd: kind === 'nft' ? 79 : 49,
      editionNumber: kind === 'nft' ? 'NFT #011 / 1/1' : 'Series 11 / 100',
      tokenStandard: kind === 'nft' ? 'ERC-721 (1/1)' : undefined,
      rarity: kind === 'nft' ? 'Ultra Rare' : 'Collector Edition',
      provenanceHash:
        kind === 'nft' ? `0xAPEX${Date.now().toString(16).toUpperCase()}` : undefined,
      accentColor: kind === 'nft' ? '#a855f7' : '#06b6d4',
      coverImageUrl: defaultCover,
      plates: createDefaultSixPlates(draftId, baseTitle, defaultCover),
      isFeatured: true,
      isActive: true,
    });
  };

  const openEditArtEditor = (item: EvArtConceptItem) => {
    setIsNewArt(false);
    const clonedPlates =
      item.plates && item.plates.length > 0
        ? item.plates.map((p) => ({ ...p }))
        : createDefaultSixPlates(item.id, item.title, item.coverImageUrl);
    while (clonedPlates.length < 6) {
      const idx = clonedPlates.length + 1;
      clonedPlates.push({
        id: `${item.id}-plate-${idx}`,
        plateNumber: idx,
        title: `${item.title} — Plate ${idx}`,
        cameraAngle: 'Studio Elevation',
        lightingNote: 'High-contrast studio lighting',
        imageUrl: `/ev-art/${item.id}-plate-${idx}.svg`,
      });
    }
    setEditingArt({
      ...item,
      specs: [...(item.specs || [])],
      plates: clonedPlates.slice(0, 6),
    });
  };

  const handleArtCoverUpload = async (file: File) => {
    if (!editingArt) return;
    setUploadingPlateIdx('cover');
    try {
      const res = await adminUploadDigitalCoverImage(file);
      const nextPlates = [...(editingArt.plates || [])];
      if (nextPlates[0]) {
        nextPlates[0] = { ...nextPlates[0], imageUrl: res.url };
      }
      setEditingArt({ ...editingArt, coverImageUrl: res.url, plates: nextPlates });
      showToast('Uploaded custom artwork cover image!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingPlateIdx(null);
    }
  };

  const handlePlateImageUpload = async (plateIdx: number, file: File) => {
    if (!editingArt) return;
    setUploadingPlateIdx(plateIdx);
    try {
      const res = await adminUploadDigitalCoverImage(file);
      const nextPlates = [...(editingArt.plates || [])];
      if (nextPlates[plateIdx]) {
        nextPlates[plateIdx] = { ...nextPlates[plateIdx], imageUrl: res.url };
      }
      setEditingArt({
        ...editingArt,
        coverImageUrl: plateIdx === 0 ? res.url : editingArt.coverImageUrl,
        plates: nextPlates,
      });
      showToast(`Uploaded image for Plate #${plateIdx + 1}!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Plate image upload failed.', 'error');
    } finally {
      setUploadingPlateIdx(null);
    }
  };

  const handleSaveArt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArt?.title?.trim()) {
      showToast('Artwork title is required.', 'error');
      return;
    }
    setIsSavingArt(true);
    try {
      const fallbackId = editingArt.id || `${editingArt.kind === 'nft' ? 'nft' : 'art'}-${Date.now().toString(36)}`;
      const normalizedPlates = (editingArt.plates || []).slice(0, 6).map((p, idx) => ({
        ...p,
        plateNumber: idx + 1,
        imageUrl: p.imageUrl?.trim() || `/ev-art/${fallbackId}-plate-${idx + 1}.svg`,
      }));
      const payload: Partial<EvArtConceptItem> = {
        ...editingArt,
        priceUsd: Math.max(1, Number(editingArt.priceUsd || 25)),
        originalPriceUsd: editingArt.originalPriceUsd
          ? Math.max(1, Number(editingArt.originalPriceUsd))
          : undefined,
        coverImageUrl:
          editingArt.coverImageUrl?.trim() ||
          normalizedPlates[0]?.imageUrl ||
          `/ev-art/${fallbackId}-plate-1.svg`,
        plates: normalizedPlates,
      };

      const res = isNewArt
        ? await adminCreateEvArtItem(payload)
        : editingArt.id
        ? await adminUpdateEvArtItem(editingArt.id, payload)
        : { success: false, error: 'Missing item ID' };

      if (res.success) {
        setEditingArt(null);
      }
    } finally {
      setIsSavingArt(false);
    }
  };

  const openNewBookEditor = () => {
    const draftBookId = `ebook-${Date.now().toString(36)}`;
    setIsNewBook(true);
    setEditingBook({
      id: draftBookId,
      title: 'New Executive Wealth & Mindset Playbook',
      subtitle: 'Practical Systems for Capital Growth, Discipline & Asymmetric Execution',
      topic: 'Success',
      author: 'Apex Executive Press',
      pagesCount: 148,
      readingTimeLabel: '3.5 Hours Read',
      priceUsd: 29,
      originalPriceUsd: 49,
      description:
        'A tactical blueprint covering compounding wealth principles, operational leverage, and high-output daily discipline.',
      chapters: [
        'Chapter 1: Defining Asymmetric Targets',
        'Chapter 2: Cashflow & Capital Allocation Architecture',
        'Chapter 3: Deep Work & Anti-Fragile Habits',
        'Chapter 4: 90-Day Execution Roadmap',
      ],
      keyTakeaways: [
        'Weekly capital compounding scorecard template',
        'High-leverage decision matrix for founders & investors',
        'Daily focus protocol to eliminate low-value noise',
      ],
      accentColor: '#f59e0b',
      coverImageUrl: `/ebooks/${draftBookId}.svg`,
      rating: 4.9,
      reviewsCount: 18,
      isFeatured: true,
      isActive: true,
    });
  };

  const openEditBookEditor = (book: EbookItem) => {
    setIsNewBook(false);
    setEditingBook({
      ...book,
      chapters: [...(book.chapters || [])],
      keyTakeaways: [...(book.keyTakeaways || [])],
    });
  };

  const handleBookCoverUpload = async (file: File) => {
    if (!editingBook) return;
    setIsUploadingBookMedia('cover');
    try {
      const res = await adminUploadDigitalCoverImage(file);
      setEditingBook({ ...editingBook, coverImageUrl: res.url });
      showToast('Uploaded eBook cover artwork!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Cover upload failed.', 'error');
    } finally {
      setIsUploadingBookMedia(null);
    }
  };

  const handleBookPdfUpload = async (file: File) => {
    if (!editingBook) return;
    setIsUploadingBookMedia('pdf');
    try {
      const res = await adminUploadDigitalFile(file);
      setEditingBook({ ...editingBook, localFileName: res.localFileName });
      showToast(`Uploaded private PDF (${res.sizeLabel})!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'PDF upload failed.', 'error');
    } finally {
      setIsUploadingBookMedia(null);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook?.title?.trim()) {
      showToast('eBook title is required.', 'error');
      return;
    }
    setIsSavingBook(true);
    try {
      const fallbackBookId = editingBook.id || `ebook-${Date.now().toString(36)}`;
      const payload: Partial<EbookItem> = {
        ...editingBook,
        priceUsd: Math.max(12, Math.min(500, Number(editingBook.priceUsd || 24))),
        originalPriceUsd: editingBook.originalPriceUsd
          ? Math.max(12, Number(editingBook.originalPriceUsd))
          : undefined,
        pagesCount: Math.max(10, Number(editingBook.pagesCount || 120)),
        coverImageUrl: editingBook.coverImageUrl?.trim() || `/ebooks/${fallbackBookId}.svg`,
      };

      const res = isNewBook
        ? await adminCreateEbookItem(payload)
        : editingBook.id
        ? await adminUpdateEbookItem(editingBook.id, payload)
        : { success: false, error: 'Missing eBook ID' };

      if (res.success) {
        setEditingBook(null);
      }
    } finally {
      setIsSavingBook(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 text-xs">
      {/* Studio Top Bar */}
      <div className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-heading font-black text-lg sm:text-xl text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <span>EV Innovation Art, 1/1 NFTs &amp; eBooks ($12–$85) Studio</span>
          </h3>
          <p className="text-xs text-zinc-400">
            Create, edit, upload 6-plate imagery or PDF files, toggle visibility, and delete across EV Art Concepts, Collector NFTs, and Success/Financial/Motivation eBooks. Every change syncs automatically to the Digital Store PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('ev_art')}
            className={`px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 border transition cursor-pointer ${
              subTab === 'ev_art'
                ? 'bg-cyan-600 border-cyan-500 text-white shadow-lg'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>EV Art &amp; NFTs ({evArtCatalog.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('ebooks')}
            className={`px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 border transition cursor-pointer ${
              subTab === 'ebooks'
                ? 'bg-amber-500 border-amber-400 text-black shadow-lg'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>PDF eBooks ({ebooksCatalog.length})</span>
          </button>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('digital_products')}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Digital Store SKUs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter & Create Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'ev_art' ? (
            <>
              {(
                [
                  { id: 'all', label: `All (${evArtCatalog.length})` },
                  {
                    id: 'ev_concept',
                    label: `EV Art (${evArtCatalog.filter((x) => x.kind === 'ev_concept').length})`,
                  },
                  {
                    id: 'nft',
                    label: `NFTs (${evArtCatalog.filter((x) => x.kind === 'nft').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setArtKindFilter(f.id)}
                  className={`px-3 py-2 rounded-xl border font-bold cursor-pointer transition ${
                    artKindFilter === f.id
                      ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => openNewArtEditor('ev_concept')}
                className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add EV Concept</span>
              </button>
              <button
                type="button"
                onClick={() => openNewArtEditor('nft')}
                className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add 1/1 NFT Art</span>
              </button>
            </>
          ) : (
            <>
              {(['All', 'Success', 'Financial', 'Motivation'] as const).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setEbookTopicFilter(topic)}
                  className={`px-3 py-2 rounded-xl border font-bold cursor-pointer transition ${
                    ebookTopicFilter === topic
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {topic}
                </button>
              ))}
              <button
                type="button"
                onClick={openNewBookEditor}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New eBook ($12–$85)</span>
              </button>
            </>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={subTab === 'ev_art' ? 'Search EV art or NFTs...' : 'Search eBooks or authors...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* EV ART & NFTs GRID */}
      {subTab === 'ev_art' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredArt.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border bg-zinc-950 overflow-hidden flex flex-col justify-between ${
                item.isActive === false ? 'border-zinc-800/60 opacity-65' : 'border-zinc-800'
              }`}
            >
              <div>
                <div className="relative aspect-[16/10] bg-black overflow-hidden">
                  <img
                    src={sanitizeDisplayUrl(item.coverImageUrl, `/ev-art/${item.id}-plate-1.svg`)}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                        item.kind === 'nft'
                          ? 'bg-purple-600 text-white'
                          : 'bg-cyan-600 text-white'
                      }`}
                    >
                      {item.kind === 'nft' ? 'NFT 1/1' : 'EV ART'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/80 text-zinc-200 font-mono text-[10px]">
                      {(item.plates || []).length} Plates
                    </span>
                  </div>
                </div>

                {/* 6-plate mini bar */}
                <div className="px-3 py-2 bg-zinc-900/50 border-b border-zinc-900 grid grid-cols-6 gap-1">
                  {(item.plates || []).slice(0, 6).map((pl, idx) => (
                    <div key={pl.id || idx} className="aspect-[4/3] rounded overflow-hidden bg-black border border-zinc-800">
                      <img
                        src={sanitizeDisplayUrl(pl.imageUrl, `/ev-art/${item.id}-plate-${idx + 1}.svg`)}
                        alt={pl.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-heading font-bold text-sm text-white truncate">{item.title}</h4>
                    <span className="font-mono font-black text-emerald-400 tabular-nums shrink-0">
                      ${item.priceUsd}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 line-clamp-2">{item.subtitle}</p>
                  <p className="text-[10px] font-mono text-zinc-500 truncate">
                    SKU: {item.linkedDigitalProductId} · {item.editionNumber || 'Ed. 01'}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditArtEditor(item)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit &amp; 6 Plates</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void adminUpdateEvArtItem(item.id, { isActive: item.isActive === false })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      item.isActive === false
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                    }`}
                    title={item.isActive === false ? 'Show on site' : 'Hide from site'}
                  >
                    {item.isActive === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void adminUpdateEvArtItem(item.id, { isFeatured: !item.isFeatured })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      item.isFeatured
                        ? 'bg-amber-950/40 border-amber-500/40 text-amber-400'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                    }`}
                    title="Toggle Featured"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                </div>

                {confirmDeleteArtId === item.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        void adminDeleteEvArtItem(item.id);
                        setConfirmDeleteArtId(null);
                      }}
                      className="px-2 py-1 rounded bg-red-600 text-white font-bold text-[10px] cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteArtId(null)}
                      className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteArtId(item.id)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/60 border border-zinc-800 text-red-400 cursor-pointer"
                    title="Delete Art Item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EBOOKS GRID */}
      {subTab === 'ebooks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className={`rounded-2xl border bg-zinc-950 overflow-hidden flex flex-col justify-between ${
                book.isActive === false ? 'border-zinc-800/60 opacity-65' : 'border-zinc-800'
              }`}
            >
              <div>
                <div className="relative aspect-[16/10] bg-black overflow-hidden">
                  <img
                    src={sanitizeDisplayUrl(book.coverImageUrl, `/ebooks/${book.id}.svg`)}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-amber-500 text-black font-mono font-bold text-[10px] uppercase">
                      {book.topic}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/80 text-zinc-200 font-mono text-[10px]">
                      {book.pagesCount} Pages
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-heading font-bold text-sm text-white truncate">{book.title}</h4>
                    <span className="font-mono font-black text-emerald-400 tabular-nums shrink-0">
                      ${book.priceUsd}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 line-clamp-2">{book.subtitle}</p>
                  <p className="text-[10px] font-mono text-zinc-500 truncate">
                    By {book.author} · SKU: {book.linkedDigitalProductId}
                    {book.localFileName ? ' · Custom PDF Attached' : ''}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditBookEditor(book)}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit eBook &amp; PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void adminUpdateEbookItem(book.id, { isActive: book.isActive === false })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      book.isActive === false
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                    }`}
                  >
                    {book.isActive === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {confirmDeleteBookId === book.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        void adminDeleteEbookItem(book.id);
                        setConfirmDeleteBookId(null);
                      }}
                      className="px-2 py-1 rounded bg-red-600 text-white font-bold text-[10px] cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBookId(null)}
                      className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteBookId(book.id)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/60 border border-zinc-800 text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EV ART / NFT MODAL EDITOR */}
      {editingArt && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setEditingArt(null)}
        >
          <form
            onSubmit={handleSaveArt}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase text-cyan-400">
                  {isNewArt ? 'Create New Gallery Release' : `Editing ${editingArt.id}`} · Auto-Syncs to Store PDF
                </p>
                <h3 className="font-heading font-black text-base text-white">
                  {editingArt.title || 'EV Art / NFT Studio Editor'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingArt(null)}
                className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Artwork Kind</label>
                  <select
                    value={editingArt.kind || 'ev_concept'}
                    onChange={(e) =>
                      setEditingArt({ ...editingArt, kind: e.target.value as 'ev_concept' | 'nft' })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
                  >
                    <option value="ev_concept">EV Innovation Concept</option>
                    <option value="nft">1/1 Collector NFT Artwork</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">PDF Price ($ USD)*</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    required
                    value={editingArt.priceUsd ?? 29}
                    onChange={(e) => setEditingArt({ ...editingArt, priceUsd: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Rarity / Series</label>
                  <select
                    value={editingArt.rarity || 'Collector Edition'}
                    onChange={(e) =>
                      setEditingArt({
                        ...editingArt,
                        rarity: e.target.value as EvArtConceptItem['rarity'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
                  >
                    <option value="Collector Edition">Collector Edition</option>
                    <option value="Ultra Rare">Ultra Rare</option>
                    <option value="Legendary">Legendary</option>
                    <option value="Mythic 1/1">Mythic 1/1</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Artwork Title*</label>
                  <input
                    type="text"
                    required
                    value={editingArt.title || ''}
                    onChange={(e) => setEditingArt({ ...editingArt, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Edition / Series Label</label>
                  <input
                    type="text"
                    value={editingArt.editionNumber || ''}
                    onChange={(e) => setEditingArt({ ...editingArt, editionNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-zinc-300 font-semibold block mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editingArt.subtitle || ''}
                    onChange={(e) => setEditingArt({ ...editingArt, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Innovation Theme</label>
                  <input
                    type="text"
                    value={editingArt.innovationTheme || ''}
                    onChange={(e) => setEditingArt({ ...editingArt, innovationTheme: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-cyan-300"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Specs (comma-separated)</label>
                  <input
                    type="text"
                    value={(editingArt.specs || []).join(', ')}
                    onChange={(e) =>
                      setEditingArt({
                        ...editingArt,
                        specs: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-zinc-300 font-semibold block mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editingArt.description || ''}
                    onChange={(e) => setEditingArt({ ...editingArt, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
              </div>

              {/* Cover Upload */}
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-cyan-400" />
                    Hero Cover Image URL
                  </span>
                  <label className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-cyan-300 font-bold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPlateIdx === 'cover' ? 'Uploading...' : 'Upload Hero Cover'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleArtCoverUpload(f);
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={editingArt.coverImageUrl || ''}
                  onChange={(e) => setEditingArt({ ...editingArt, coverImageUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 font-mono"
                />
              </div>

              {/* All 6 Gallery Plates Editor */}
              <div className="space-y-3">
                <h4 className="font-heading font-bold text-sm text-white">
                  6 Gallery Plates (Rendered in Lightbox &amp; Compiled into Store PDF)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(editingArt.plates || []).slice(0, 6).map((plate, idx) => (
                    <div
                      key={plate.id || idx}
                      className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-cyan-400">Plate #{idx + 1}</span>
                        <label className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold flex items-center gap-1 cursor-pointer text-[11px]">
                          <Upload className="w-3 h-3" />
                          <span>{uploadingPlateIdx === idx ? 'Uploading...' : 'Upload Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handlePlateImageUpload(idx, f);
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        placeholder="Plate title"
                        value={plate.title}
                        onChange={(e) => {
                          const next = [...(editingArt.plates || [])];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setEditingArt({ ...editingArt, plates: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-white"
                      />
                      <input
                        type="text"
                        placeholder="Image URL"
                        value={plate.imageUrl}
                        onChange={(e) => {
                          const next = [...(editingArt.plates || [])];
                          next[idx] = { ...next[idx], imageUrl: e.target.value };
                          setEditingArt({ ...editingArt, plates: next });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 font-mono text-[11px]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Camera angle"
                          value={plate.cameraAngle}
                          onChange={(e) => {
                            const next = [...(editingArt.plates || [])];
                            next[idx] = { ...next[idx], cameraAngle: e.target.value };
                            setEditingArt({ ...editingArt, plates: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 text-[11px]"
                        />
                        <input
                          type="text"
                          placeholder="Lighting note"
                          value={plate.lightingNote}
                          onChange={(e) => {
                            const next = [...(editingArt.plates || [])];
                            next[idx] = { ...next[idx], lightingNote: e.target.value };
                            setEditingArt({ ...editingArt, plates: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingArt.isActive !== false}
                    onChange={(e) => setEditingArt({ ...editingArt, isActive: e.target.checked })}
                    className="accent-emerald-500 w-4 h-4"
                  />
                  <span>Active on Gallery &amp; Store</span>
                </label>
                <label className="inline-flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingArt.isFeatured)}
                    onChange={(e) => setEditingArt({ ...editingArt, isFeatured: e.target.checked })}
                    className="accent-amber-500 w-4 h-4"
                  />
                  <span>Featured</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingArt(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingArt}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingArt ? 'Saving...' : 'Save & Sync PDF'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* EBOOK MODAL EDITOR */}
      {editingBook && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setEditingBook(null)}
        >
          <form
            onSubmit={handleSaveBook}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono font-bold uppercase text-amber-400">
                  {isNewBook ? 'Create New eBook ($12–$85)' : `Editing ${editingBook.id}`} · Syncs to Store
                </p>
                <h3 className="font-heading font-black text-base text-white">
                  {editingBook.title || 'eBook Publisher Studio'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Topic Category</label>
                  <select
                    value={editingBook.topic || 'Success'}
                    onChange={(e) =>
                      setEditingBook({
                        ...editingBook,
                        topic: e.target.value as EbookItem['topic'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
                  >
                    <option value="Success">Success</option>
                    <option value="Financial">Financial</option>
                    <option value="Motivation">Motivation</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">
                    Price USD ($12 – $85)*
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={500}
                    required
                    value={editingBook.priceUsd ?? 29}
                    onChange={(e) => setEditingBook({ ...editingBook, priceUsd: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-emerald-400 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Pages Count</label>
                  <input
                    type="number"
                    min={10}
                    value={editingBook.pagesCount ?? 140}
                    onChange={(e) =>
                      setEditingBook({ ...editingBook, pagesCount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Book Title*</label>
                  <input
                    type="text"
                    required
                    value={editingBook.title || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">Author</label>
                  <input
                    type="text"
                    value={editingBook.author || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-zinc-300 font-semibold block mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editingBook.subtitle || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-zinc-300 font-semibold block mb-1">Synopsis / Description</label>
                  <textarea
                    rows={2}
                    value={editingBook.description || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
              </div>

              {/* Cover & Private PDF Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-amber-400" />
                      Cover Artwork
                    </span>
                    <label className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-bold cursor-pointer">
                      {isUploadingBookMedia === 'cover' ? 'Uploading...' : 'Upload Cover'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleBookCoverUpload(f);
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={editingBook.coverImageUrl || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, coverImageUrl: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 font-mono text-[11px]"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      Custom eBook PDF
                    </span>
                    <label className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
                      {isUploadingBookMedia === 'pdf' ? 'Uploading...' : 'Upload PDF'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleBookPdfUpload(f);
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-[11px] font-mono text-zinc-400 truncate">
                    {editingBook.localFileName
                      ? `Attached: ${editingBook.localFileName}`
                      : 'Built-in generated 3-page Executive PDF active'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">
                    Chapters (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={(editingBook.chapters || []).join('\n')}
                    onChange={(e) =>
                      setEditingBook({
                        ...editingBook,
                        chapters: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
                <div>
                  <label className="text-zinc-300 font-semibold block mb-1">
                    Key Takeaways (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={(editingBook.keyTakeaways || []).join('\n')}
                    onChange={(e) =>
                      setEditingBook({
                        ...editingBook,
                        keyTakeaways: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-zinc-200 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingBook.isActive !== false}
                  onChange={(e) => setEditingBook({ ...editingBook, isActive: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>Active on eBooks Page &amp; Store</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingBook}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSavingBook ? 'Saving...' : 'Save & Sync eBook'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
