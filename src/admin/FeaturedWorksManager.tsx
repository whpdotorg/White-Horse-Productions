import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Images,
  RefreshCw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import type {FeaturedWorksSlideItem, MediaRecord} from '../../worker/types.ts';
import {FeaturedWorksSlideshow} from '../components/FeaturedWorksSlideshow.tsx';
import {adminApi} from './adminApi.ts';
import {MediaLibraryView} from './MediaLibraryView.tsx';

interface FeaturedWorksManagerProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export const FeaturedWorksManager: React.FC<FeaturedWorksManagerProps> = ({
  onNotify,
  onDirtyChange,
}) => {
  const [slides, setSlides] = useState<FeaturedWorksSlideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);
  const updatedAtRef = useRef<string | null | undefined>(undefined);

  const markDirty = (val: boolean) => {
    setDirty(val);
    onDirtyChange?.(val);
  };

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const loadSlides = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setLoaded(false);
    updatedAtRef.current = undefined;
    try {
      const res = await adminApi.getFeaturedWorks();
      setSlides(res.slides || []);
      updatedAtRef.current = res.updated_at ?? null;
      setLoaded(true);
      markDirty(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load Featured Works.';
      setSlides([]);
      setLoadError(msg);
      onNotify(msg, 'error');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadSlides();
    return () => {
      onDirtyChange?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendMediaRecords = (records: MediaRecord[]) => {
    if (records.length === 0) return;
    setSlides((prev) => {
      const existing = new Set(prev.map((s) => s.mediaId));
      const added: FeaturedWorksSlideItem[] = [];
      for (const m of records) {
        if (existing.has(m.id)) continue;
        existing.add(m.id);
        added.push({
          mediaId: m.id,
          url: m.url,
          alt_text: m.alt_text || m.filename || 'Featured work photograph',
          title: '',
          caption: m.caption || '',
          enabled: true,
          width: m.width,
          height: m.height,
        });
      }
      if (added.length > 0) {
        markDirty(true);
      }
      return [...prev, ...added];
    });
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setUploading(true);
    const uploaded: MediaRecord[] = [];
    let failedCount = 0;

    for (const file of files) {
      try {
        const res = await adminApi.uploadMedia(file);
        uploaded.push(res.media);
      } catch {
        failedCount += 1;
      }
    }

    if (uploaded.length > 0) {
      appendMediaRecords(uploaded);
      onNotify(
        `Uploaded ${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} to the slideshow.`,
        'success',
      );
    }
    if (failedCount > 0) {
      onNotify(
        `${failedCount} file${failedCount === 1 ? '' : 's'} failed to upload.`,
        'error',
      );
    }
    setUploading(false);
  };

  const moveSlide = (from: number, to: number) => {
    if (from === to || to < 0 || to >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      if (!item) return prev;
      next.splice(to, 0, item);
      return next;
    });
    markDirty(true);
  };

  const updateSlideField = (
    mediaId: string,
    patch: Partial<Pick<FeaturedWorksSlideItem, 'title' | 'caption' | 'enabled'>>,
  ) => {
    setSlides((prev) => prev.map((s) => (s.mediaId === mediaId ? {...s, ...patch} : s)));
    markDirty(true);
  };

  const removeSlide = (mediaId: string) => {
    setSlides((prev) => prev.filter((s) => s.mediaId !== mediaId));
    markDirty(true);
  };

  const handleSave = async () => {
    if (savingRef.current) return;
    if (!loaded || updatedAtRef.current === undefined) {
      onNotify('Featured Works data has not finished loading. Retry before saving.', 'error');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await adminApi.updateFeaturedWorks(
        slides.map((s) => ({
          mediaId: s.mediaId,
          title: s.title,
          caption: s.caption,
          enabled: s.enabled,
        })),
        updatedAtRef.current,
      );
      setSlides(res.slides || []);
      updatedAtRef.current = res.updated_at ?? null;
      markDirty(false);
      onNotify('Featured Works slideshow saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save slideshow.', 'error');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const enabledSlides = slides.filter((s) => s.enabled);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />;
  }

  if (loadError || !loaded || updatedAtRef.current === undefined) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-[#0b1120] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
          <div className="space-y-3">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Unable to load Featured Works
              </h1>
              <p className="mt-1 text-xs text-rose-200">{loadError || 'Missing concurrency token.'}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadSlides()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canSave = loaded && updatedAtRef.current !== undefined && !saving && dirty;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[#1b2844] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Works Page Hero Slideshow
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            Featured Works
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A3B1C6]">
            Select event photographs, reorder them by dragging, toggle individual slides on or off,
            and add optional event titles or captions. Removing a slide never deletes the original
            file from your Media Library.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            disabled={enabledSlides.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-40"
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPreview ? 'Hide Preview' : 'Preview Slideshow'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Save Slideshow'}
          </button>
        </div>
      </div>

      {/* Live Preview Panel */}
      {showPreview && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#080d19] p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-medium text-[#E7C65A]">
              Live Preview ({enabledSlides.length} visible slide
              {enabledSlides.length === 1 ? '' : 's'})
            </p>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="text-xs text-[#6C7C96] hover:text-[#F4F6FA]"
            >
              Close
            </button>
          </div>
          {enabledSlides.length > 0 ? (
            <FeaturedWorksSlideshow slides={enabledSlides} />
          ) : (
            <p className="py-10 text-center text-xs text-[#6C7C96]">
              Enable at least one slide to preview the slideshow.
            </p>
          )}
        </div>
      )}

      {/* Upload / Media Library Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropActive(false);
          if (e.dataTransfer.files?.length) {
            void handleUploadFiles(e.dataTransfer.files);
          }
        }}
        className={`flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed px-6 py-6 transition-colors sm:flex-row ${
          dropActive
            ? 'border-[#D4AF37] bg-[#D4AF37]/10'
            : 'border-[#243456] bg-[#0b1120]/80'
        }`}
      >
        <div className="flex items-center gap-3.5 text-center sm:text-left">
          <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#060911] text-[#D4AF37] sm:flex">
            <Images className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#F4F6FA]">Add photographs to Featured Works</p>
            <p className="mt-0.5 text-xs text-[#6C7C96]">
              Drag and drop multiple images here, upload from your device, or pick existing photos
              from the Media Library.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading...' : 'Upload Photos'}
          </button>
          <button
            type="button"
            onClick={() => setShowMediaPicker(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/20"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Media Library
          </button>
        </div>
      </div>

      {/* Slides List */}
      {slides.length === 0 ? (
        <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] px-6 py-16 text-center">
          <Images className="mx-auto h-9 w-9 text-[#D4AF37]/45" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-[#F4F6FA]">
            No slides selected yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A3B1C6]">
            The Featured Works slideshow stays hidden on the public Works page until you add at
            least one enabled photograph.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 text-xs text-[#6C7C96]">
            <span>
              {slides.length} slide{slides.length === 1 ? '' : 's'} ({enabledSlides.length} visible
              on website)
            </span>
            {dirty && <span className="font-medium text-[#E7C65A]">Unsaved changes</span>}
          </div>

          {slides.map((slide, idx) => (
            <div
              key={slide.mediaId}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverIndex !== idx) setDragOverIndex(idx);
              }}
              onDragLeave={() => {
                if (dragOverIndex === idx) setDragOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  moveSlide(dragIndex, idx);
                }
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              className={`grid grid-cols-1 gap-4 rounded-2xl border bg-[#0b1120] p-4 transition-all sm:grid-cols-[auto_160px_1fr_auto] sm:items-start ${
                dragOverIndex === idx && dragIndex !== idx
                  ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]/50'
                  : slide.enabled
                    ? 'border-[#1b2844]'
                    : 'border-[#1b2844]/60 opacity-65'
              }`}
            >
              {/* Drag Handle & Order */}
              <div className="flex items-center gap-2 sm:flex-col sm:pt-1">
                <span
                  title="Drag to reorder"
                  className="cursor-grab text-[#6C7C96] hover:text-[#E7C65A] active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <span className="font-mono text-[11px] font-medium text-[#D4AF37] tabular-nums">
                  #{idx + 1}
                </span>
                <div className="ml-auto flex items-center gap-1 sm:ml-0 sm:flex-col">
                  <button
                    type="button"
                    disabled={idx === 0}
                    aria-label="Move slide earlier"
                    onClick={() => moveSlide(idx, idx - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slides.length - 1}
                    aria-label="Move slide later"
                    onClick={() => moveSlide(idx, idx + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Thumbnail */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]">
                <img
                  src={slide.url}
                  alt={slide.alt_text || slide.title || 'Slide thumbnail'}
                  className="h-full w-full object-cover"
                />
                {!slide.enabled && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#060911]/65 text-[11px] font-medium uppercase tracking-wider text-[#CBD5E1]">
                    Hidden
                  </div>
                )}
              </div>

              {/* Title & Caption Inputs */}
              <div className="min-w-0 space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#A3B1C6]">
                    Event Title <span className="font-normal text-[#6C7C96]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={slide.title}
                    placeholder="e.g. Akamai Digital India Leadership Summit"
                    onChange={(e) => updateSlideField(slide.mediaId, {title: e.target.value})}
                    className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A3B1C6]">
                    Caption <span className="font-normal text-[#6C7C96]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={slide.caption}
                    placeholder="Short line shown over the bottom of the photograph."
                    onChange={(e) => updateSlideField(slide.mediaId, {caption: e.target.value})}
                    className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Visibility Toggle & Remove */}
              <div className="flex items-center justify-end gap-2 sm:flex-col">
                <button
                  type="button"
                  onClick={() => updateSlideField(slide.mediaId, {enabled: !slide.enabled})}
                  title={slide.enabled ? 'Hide slide from slideshow' : 'Show slide in slideshow'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-medium transition-colors ${
                    slide.enabled
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/50'
                      : 'border-[#1d2b48] bg-[#060911] text-[#A3B1C6] hover:border-[#D4AF37]/50'
                  }`}
                >
                  {slide.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {slide.enabled ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => removeSlide(slide.mediaId)}
                  aria-label="Remove slide from slideshow"
                  title="Remove from slideshow (keeps Media Library file)"
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-500/35 px-3 text-[11px] text-rose-300 transition-colors hover:bg-rose-950/40"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Multi-Select Media Library Modal */}
      {showMediaPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select photographs for Featured Works slideshow"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowMediaPicker(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#060911]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1b2844] px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  Select Photographs
                </h2>
                <p className="text-xs text-[#A3B1C6]">
                  Choose one or more photographs from the Media Library to add to Featured Works.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close media library"
                onClick={() => setShowMediaPicker(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2b48] text-[#A3B1C6] hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <MediaLibraryView
                pickerMode
                multiSelect
                alreadySelectedIds={slides.map((s) => s.mediaId)}
                onSelectMultiple={(selected) => {
                  appendMediaRecords(selected);
                  setShowMediaPicker(false);
                }}
                onNotify={onNotify}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
