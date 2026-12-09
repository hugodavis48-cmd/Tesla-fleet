import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
} from 'lucide-react';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

export interface LightboxImageItem {
  url: string;
  title?: string;
  subtitle?: string;
  badge?: string;
}

interface ImageLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  images: LightboxImageItem[];
  initialIndex?: number;
  allowZoom?: boolean;
  showThumbnails?: boolean;
}

const ZOOM_STEPS = [
  { scale: 1, label: '100%', cls: 'scale-100' },
  { scale: 1.5, label: '150%', cls: 'scale-150' },
  { scale: 2, label: '200%', cls: 'scale-[2]' },
];

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  isOpen,
  onClose,
  images,
  initialIndex = 0,
  allowZoom = true,
  showThumbnails = true,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoomStepIndex, setZoomStepIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1))));
      setZoomStepIndex(0);
    }
  }, [isOpen, initialIndex, images.length]);

  useEffect(() => {
    if (!allowZoom && zoomStepIndex !== 0) {
      setZoomStepIndex(0);
    }
  }, [allowZoom, zoomStepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const hasMultiple = images.length > 1;
  const activeZoom = allowZoom ? ZOOM_STEPS[zoomStepIndex] || ZOOM_STEPS[0] : ZOOM_STEPS[0];

  const handlePrev = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    setZoomStepIndex(0);
  }, [hasMultiple, images.length]);

  const handleNext = useCallback(() => {
    if (!hasMultiple) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
    setZoomStepIndex(0);
  }, [hasMultiple, images.length]);

  const handleZoomIn = useCallback(() => {
    if (!allowZoom) return;
    setZoomStepIndex((i) => (i >= ZOOM_STEPS.length - 1 ? 0 : i + 1));
  }, [allowZoom]);

  const handleZoomOut = useCallback(() => {
    if (!allowZoom) return;
    setZoomStepIndex((i) => Math.max(0, i - 1));
  }, [allowZoom]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (allowZoom && (e.key === '+' || e.key === '=')) {
        setZoomStepIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1));
      }
      if (allowZoom && e.key === '-') {
        setZoomStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext, allowZoom]);

  if (!isOpen || images.length === 0) return null;

  const activeItem = images[currentIndex] || images[0];
  const safeActiveUrl = sanitizeDisplayUrl(activeItem.url, '/img-cybertruck-awd.jpg');

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || activeZoom.scale > 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null || !hasMultiple) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const dx = endX - touchStartX.current;
    const dy = endY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] flex flex-col bg-black/95 backdrop-blur-xl animate-in fade-in duration-200 select-none"
      role="dialog"
      aria-modal="true"
      aria-label={activeItem.title || 'Image lightbox viewer'}
      onClick={onClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-3 sm:py-4 border-b border-zinc-800/80 bg-zinc-950/90 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {activeItem.badge && (
              <span className="px-2 py-0.5 rounded bg-red-600/20 border border-red-500/40 text-red-400 text-[10px] font-mono font-bold uppercase shrink-0">
                {activeItem.badge}
              </span>
            )}
            <h3 className="font-heading font-bold text-xs sm:text-base text-white truncate">
              {activeItem.title || 'Media Preview'}
            </h3>
            {hasMultiple && (
              <span className="text-[10px] sm:text-[11px] font-mono text-zinc-400 shrink-0">
                {currentIndex + 1} / {images.length}
              </span>
            )}
          </div>
          {activeItem.subtitle && (
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate mt-0.5">{activeItem.subtitle}</p>
          )}
        </div>

        {/* Zoom & Close Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {allowZoom && (
            <>
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoomStepIndex <= 0}
                aria-label="Zoom out"
                className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white disabled:opacity-40 cursor-pointer transition"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono text-zinc-300 w-10 text-center hidden sm:inline-block">
                {activeZoom.label}
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer transition"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {zoomStepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setZoomStepIndex(0)}
                  aria-label="Reset zoom"
                  className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-xl bg-red-600/90 hover:bg-red-500 text-white cursor-pointer transition ml-0.5 sm:ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center p-2 sm:p-8 overflow-auto"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous image"
            className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-20 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-2xl bg-black/75 hover:bg-zinc-900 border border-zinc-700 text-white shadow-2xl cursor-pointer transition"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        )}

        <div
          className={`relative max-w-full max-h-full flex items-center justify-center origin-center transition-transform duration-200 ease-out ${activeZoom.cls}`}
          onClick={(e) => {
            e.stopPropagation();
            if (allowZoom) {
              setZoomStepIndex((i) => (i > 0 ? 0 : 1));
            }
          }}
        >
          <img
            src={safeActiveUrl}
            alt={activeItem.title || 'Expanded preview'}
            className={`max-h-[70vh] sm:max-h-[76vh] max-w-[94vw] sm:max-w-[84vw] w-auto h-auto object-contain rounded-xl sm:rounded-2xl border border-zinc-800 shadow-2xl bg-zinc-950 ${
              allowZoom ? (zoomStepIndex > 0 ? 'cursor-zoom-out' : 'cursor-zoom-in') : 'cursor-default'
            }`}
          />
          {allowZoom && zoomStepIndex === 0 && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 border border-zinc-700 text-[10px] font-mono text-zinc-300 absolute bottom-3 right-3 pointer-events-none">
              <Maximize2 className="w-3 h-3 text-red-400" />
              Click image to zoom
            </span>
          )}
        </div>

        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next image"
            className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-20 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-2xl bg-black/75 hover:bg-zinc-900 border border-zinc-700 text-white shadow-2xl cursor-pointer transition"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        )}
      </div>

      {/* Mobile Swipe Hint */}
      {hasMultiple && !showThumbnails && (
        <div className="sm:hidden text-center pb-3 text-[10px] font-mono text-zinc-500">
          Swipe left or right to browse
        </div>
      )}

      {/* Thumbnail Strip */}
      {hasMultiple && showThumbnails && (
        <div
          className="px-3 sm:px-4 py-2.5 sm:py-3 border-t border-zinc-800/80 bg-zinc-950/90 flex items-center gap-2 overflow-x-auto no-scrollbar justify-start sm:justify-center shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((item, idx) => {
            const active = idx === currentIndex;
            const thumbUrl = sanitizeDisplayUrl(item.url, '/img-cybertruck-awd.jpg');
            return (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  setZoomStepIndex(0);
                }}
                aria-label={`View ${item.title || `image ${idx + 1}`}`}
                className={`relative w-12 h-9 sm:w-16 sm:h-11 rounded-lg overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                  active ? 'border-red-500 scale-105 shadow-lg' : 'border-zinc-800 opacity-60 hover:opacity-100'
                }`}
              >
                <img src={thumbUrl} alt={item.title || ''} className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
