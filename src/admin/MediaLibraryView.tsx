import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ImagePlus,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {MediaRecord, MediaReferencesReport} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';

const MEDIA_PAGE_SIZE = 36;

interface MediaLibraryViewProps {
  pickerMode?: boolean;
  multiSelect?: boolean;
  alreadySelectedIds?: string[];
  onSelectMedia?: (media: MediaRecord) => void;
  onSelectMultiple?: (media: MediaRecord[]) => void;
  onClosePicker?: () => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  pickerMode = false,
  multiSelect = false,
  alreadySelectedIds = [],
  onSelectMedia,
  onSelectMultiple,
  onClosePicker,
  onNotify,
}) => {
  const [items, setItems] = useState<MediaRecord[]>([]);
  const [totalMedia, setTotalMedia] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const [multiSelected, setMultiSelected] = useState<MediaRecord[]>([]);
  const mediaRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<MediaRecord | null>(null);
  const [deleteRefs, setDeleteRefs] = useState<MediaReferencesReport | null>(null);
  const [refsLoading, setRefsLoading] = useState(false);
  const [refsError, setRefsError] = useState<string | null>(null);
  const [confirmRefsChecked, setConfirmRefsChecked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [heroMedia, setHeroMedia] = useState<MediaRecord[]>([]);
  const [heroLoading, setHeroLoading] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);
  const [heroSaving, setHeroSaving] = useState(false);
  const [draggingHeroId, setDraggingHeroId] = useState<string | null>(null);
  const [dragOverHeroId, setDragOverHeroId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const alreadySelectedSet = useMemo(
    () => new Set(alreadySelectedIds),
    [alreadySelectedIds],
  );
  const multiSelectedIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    multiSelected.forEach((item, index) => map.set(item.id, index));
    return map;
  }, [multiSelected]);

  const heroOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    heroMedia.forEach((item, index) => map.set(item.id, index));
    return map;
  }, [heroMedia]);

  const heroUpdatedAtRef = React.useRef<string | null | undefined>(undefined);

  const loadHeroMedia = useCallback(async () => {
    if (pickerMode) return;
    setHeroLoading(true);
    setHeroError(null);
    setHeroLoaded(false);
    heroUpdatedAtRef.current = undefined;
    try {
      const res = await adminApi.getHeroMedia();
      setHeroMedia(Array.isArray(res.media) ? res.media : []);
      heroUpdatedAtRef.current = res.updated_at ?? null;
      setHeroLoaded(true);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to load homepage hero selection.';
      setHeroMedia([]);
      setHeroError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setHeroLoading(false);
    }
  }, [pickerMode, onNotify]);

  const heroReady = !pickerMode && heroLoaded && heroUpdatedAtRef.current !== undefined && !heroError;

  const persistHeroOrder = useCallback(
    async (next: MediaRecord[], successMessage?: string) => {
      if (!heroReady || heroUpdatedAtRef.current === undefined) {
        onNotify?.('Hero carousel has not finished loading. Retry before saving.', 'error');
        return;
      }
      const previous = heroMedia;
      setHeroMedia(next);
      setHeroSaving(true);
      try {
        const res = await adminApi.updateHeroMedia(
          next.map((m) => m.id),
          heroUpdatedAtRef.current,
        );
        if (Array.isArray(res.media)) setHeroMedia(res.media);
        heroUpdatedAtRef.current = res.updated_at ?? null;
        if (successMessage) onNotify?.(successMessage, 'success');
      } catch (err) {
        setHeroMedia(previous);
        onNotify?.(
          err instanceof Error ? err.message : 'Unable to update homepage hero carousel.',
          'error',
        );
      } finally {
        setHeroSaving(false);
      }
    },
    [heroMedia, heroReady, onNotify],
  );

  const handleToggleHero = async (item: MediaRecord) => {
    if (heroSaving || !heroReady) return;
    const isFeatured = heroOrderMap.has(item.id);
    if (isFeatured) {
      const next = heroMedia.filter((m) => m.id !== item.id);
      await persistHeroOrder(next, `Removed "${item.filename}" from the hero carousel.`);
    } else {
      if (heroMedia.length >= 20) {
        onNotify?.('You can feature up to 20 images in the homepage hero carousel.', 'error');
        return;
      }
      const next = [...heroMedia, item];
      await persistHeroOrder(next, `Added "${item.filename}" to the hero carousel.`);
    }
  };

  const handleMoveHero = async (index: number, direction: -1 | 1) => {
    if (heroSaving || !heroReady) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= heroMedia.length) return;
    const next = [...heroMedia];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    await persistHeroOrder(next, 'Homepage hero carousel order saved.');
  };

  const handleDropHero = async (targetId: string) => {
    const sourceId = draggingHeroId;
    setDraggingHeroId(null);
    setDragOverHeroId(null);
    if (!sourceId || sourceId === targetId || heroSaving || !heroReady) return;
    const fromIndex = heroMedia.findIndex((m) => m.id === sourceId);
    const toIndex = heroMedia.findIndex((m) => m.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;
    const next = [...heroMedia];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    await persistHeroOrder(next, 'Homepage hero carousel order saved.');
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setDebouncedSearch('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadMediaPage = useCallback(
    async (query: string, pageToLoad: number, append: boolean) => {
      const requestId = ++mediaRequestIdRef.current;
      if (append) {
        setLoadingMore(true);
        setLoadMoreError(null);
      } else {
        setLoading(true);
        setMediaError(null);
        setLoadMoreError(null);
      }
      setFailedPage(null);

      try {
        const res = await adminApi.listMedia({
          search: query || undefined,
          page: pageToLoad,
          limit: MEDIA_PAGE_SIZE,
        });
        if (!isMountedRef.current || requestId !== mediaRequestIdRef.current) return;

        const incoming = Array.isArray(res.media) ? res.media : [];
        const total = Number.isFinite(res.total) ? res.total : incoming.length;
        const resolvedPage = Number.isFinite(res.page) && res.page >= 1 ? res.page : pageToLoad;
        const resolvedLimit =
          Number.isFinite(res.limit) && res.limit >= 1 ? res.limit : MEDIA_PAGE_SIZE;
        const totalPages =
          typeof res.totalPages === 'number' && Number.isFinite(res.totalPages)
            ? res.totalPages
            : Math.max(1, Math.ceil(total / resolvedLimit));
        const nextHasMore =
          typeof res.hasMore === 'boolean' ? res.hasMore : resolvedPage < totalPages;

        setItems((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((m) => m.id));
          const uniqueAdditions = incoming.filter((m) => !seen.has(m.id));
          return uniqueAdditions.length > 0 ? [...prev, ...uniqueAdditions] : prev;
        });
        setTotalMedia(total);
        setCurrentPage(resolvedPage);
        setHasMore(nextHasMore);
      } catch (err) {
        if (!isMountedRef.current || requestId !== mediaRequestIdRef.current) return;
        const message =
          err instanceof Error ? err.message : 'Unable to load media library.';
        setFailedPage(pageToLoad);
        if (append) {
          setLoadMoreError(message);
        } else {
          setItems([]);
          setTotalMedia(0);
          setCurrentPage(0);
          setHasMore(false);
          setMediaError(message);
        }
        onNotify?.(message, 'error');
      } finally {
        if (isMountedRef.current && requestId === mediaRequestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [onNotify],
  );

  useEffect(() => {
    void loadMediaPage(debouncedSearch, 1, false);
  }, [loadMediaPage, debouncedSearch]);

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    void loadMediaPage(debouncedSearch, currentPage + 1, true);
  };

  useEffect(() => {
    loadHeroMedia();
  }, [loadHeroMedia]);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    let uploadedCount = 0;
    try {
      for (const file of Array.from(files)) {
        if (file.size > 10 * 1024 * 1024) {
          onNotify?.(`${file.name} exceeds the 10 MB limit.`, 'error');
          continue;
        }
        const res = await adminApi.uploadMedia(file);
        uploadedCount += 1;
        setItems((prev) => [res.media, ...prev.filter((m) => m.id !== res.media.id)]);
        setTotalMedia((prev) => prev + 1);
        setSelected(res.media);
        setEditAlt(res.media.alt_text);
        setEditCaption(res.media.caption);
        if (pickerMode && multiSelect && !alreadySelectedSet.has(res.media.id)) {
          setMultiSelected((prev) =>
            prev.some((m) => m.id === res.media.id) ? prev : [...prev, res.media],
          );
        }
      }
      if (uploadedCount > 0) {
        onNotify?.(
          `Uploaded ${uploadedCount} image${uploadedCount === 1 ? '' : 's'} to media storage.`,
          'success',
        );
      }
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectCard = (item: MediaRecord) => {
    if (pickerMode && multiSelect) {
      if (!alreadySelectedSet.has(item.id)) {
        setMultiSelected((prev) =>
          prev.some((m) => m.id === item.id)
            ? prev.filter((m) => m.id !== item.id)
            : [...prev, item],
        );
      }
    }
    setSelected(item);
    setEditAlt(item.alt_text);
    setEditCaption(item.caption);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    try {
      const res = await adminApi.updateMedia(selected.id, {
        alt_text: editAlt,
        caption: editCaption,
      });
      setItems((prev) => prev.map((m) => (m.id === res.media.id ? res.media : m)));
      setHeroMedia((prev) => prev.map((m) => (m.id === res.media.id ? res.media : m)));
      setSelected(res.media);
      onNotify?.('Media metadata saved.', 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Unable to save metadata.', 'error');
    } finally {
      setSavingMeta(false);
    }
  };

  const openDeleteModal = useCallback(async (item: MediaRecord) => {
    setConfirmDelete(item);
    setDeleteRefs(null);
    setRefsError(null);
    setConfirmRefsChecked(false);
    setRefsLoading(true);
    try {
      const report = await adminApi.getMediaReferences(item.id);
      setDeleteRefs(report.references);
    } catch (err) {
      setRefsError(
        err instanceof Error ? err.message : 'Unable to check where this image is used.',
      );
    } finally {
      setRefsLoading(false);
    }
  }, []);

  const closeDeleteModal = () => {
    if (deleting) return;
    setConfirmDelete(null);
    setDeleteRefs(null);
    setRefsError(null);
    setConfirmRefsChecked(false);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || deleting) return;
    if (refsLoading || refsError || !deleteRefs) return;
    if (deleteRefs.total_references > 0 && !confirmRefsChecked) return;
    const target = confirmDelete;
    setDeleting(true);
    try {
      await adminApi.deleteMedia(target.id);
      setItems((prev) => prev.filter((m) => m.id !== target.id));
      setTotalMedia((prev) => Math.max(0, prev - 1));
      setMultiSelected((prev) => prev.filter((m) => m.id !== target.id));
      setHeroMedia((prev) => prev.filter((m) => m.id !== target.id));
      if (selected?.id === target.id) setSelected(null);
      setConfirmDelete(null);
      setDeleteRefs(null);
      setRefsError(null);
      setConfirmRefsChecked(false);
      await loadHeroMedia();
      onNotify?.(`Deleted "${target.filename}".`, 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Unable to delete media.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
            {pickerMode
              ? multiSelect
                ? 'Select Photos for Gallery'
                : 'Select Image from Media Library'
              : 'Media Library'}
          </h2>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            {pickerMode && multiSelect
              ? 'Click multiple photographs or upload several at once to add them to this article.'
              : 'Upload JPEG, PNG, WebP, or AVIF assets (max 10 MB) stored in Cloudflare R2.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or alt..."
              className="h-10 w-56 rounded-lg border border-[#1d2b48] bg-[#060911] pr-3 pl-9 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading...' : 'Upload Image'}
          </button>

          {pickerMode && multiSelect && onSelectMultiple && (
            <button
              type="button"
              disabled={multiSelected.length === 0}
              onClick={() => onSelectMultiple(multiSelected)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-40 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              Add Selected{multiSelected.length > 0 ? ` (${multiSelected.length})` : ''}
            </button>
          )}

          {pickerMode && onClosePicker && (
            <button
              type="button"
              onClick={onClosePicker}
              aria-label="Close media picker"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#060911] text-[#A3B1C6] hover:text-[#F4F6FA]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => handleUploadFiles(e.target.files)}
        />
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleUploadFiles(e.dataTransfer.files);
        }}
        className={`flex items-center justify-center rounded-xl border border-dashed px-6 py-5 text-center transition-colors ${
          dragOver
            ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#F8E7A6]'
            : 'border-[#1d2b48] bg-[#0b1120]/60 text-[#A3B1C6]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <ImagePlus className="h-4 w-4 text-[#D4AF37]" />
          <span>Drag &amp; drop event photography here, or click Upload Image above.</span>
        </div>
      </div>

      {/* Homepage Hero Carousel Management Panel */}
      {!pickerMode && (
        <section
          aria-label="Homepage Hero Carousel"
          className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#F4F6FA]">Homepage Hero Carousel</h3>
              </div>
              <p className="mt-1 text-xs text-[#A3B1C6]">
                Select and order photographs from the media library to feature in the layered
                homepage hero. Removing an image here keeps the original file in your library.
              </p>
            </div>
            <span className="font-mono text-[11px] font-medium text-[#D4AF37] tabular-nums whitespace-nowrap">
              {heroSaving
                ? 'Saving...'
                : heroMedia.length === 0
                  ? 'Using approved default hero image'
                  : `${heroMedia.length} selected`}
            </span>
          </div>

          {heroLoading ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="aspect-[16/10] animate-pulse rounded-lg border border-[#1b2844] bg-[#060911]"
                />
              ))}
            </div>
          ) : heroError ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/25 px-4 py-3 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>
                  Hero carousel controls are disabled until persisted state loads: {heroError}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void loadHeroMedia()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/40 bg-[#060911] px-3 text-xs font-medium text-rose-100 hover:bg-rose-950/50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : heroMedia.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-[#1d2b48] bg-[#060911]/60 px-4 py-5 text-center text-xs text-[#A3B1C6]">
              No hero images selected yet. Choose any uploaded photograph below and click{' '}
              <strong className="text-[#F4F6FA]">Add to Hero Carousel</strong> to populate the
              homepage gallery.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
              {heroMedia.map((item, index) => {
                const isFirst = index === 0;
                const isLast = index === heroMedia.length - 1;
                const isDragTarget = dragOverHeroId === item.id && draggingHeroId !== item.id;
                const positionLabel = String(index + 1).padStart(2, '0');

                return (
                  <div
                    key={item.id}
                    draggable={!heroSaving}
                    onDragStart={(e) => {
                      setDraggingHeroId(item.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverHeroId !== item.id) setDragOverHeroId(item.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverHeroId === item.id) setDragOverHeroId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropHero(item.id);
                    }}
                    onDragEnd={() => {
                      setDraggingHeroId(null);
                      setDragOverHeroId(null);
                    }}
                    className={`group relative overflow-hidden rounded-lg border bg-[#060911] transition-colors ${
                      isDragTarget
                        ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                        : 'border-[#1d2b48] hover:border-[#D4AF37]/50'
                    } ${draggingHeroId === item.id ? 'opacity-50' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCard(item)}
                      className="block aspect-[16/10] w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D4AF37]"
                      title={item.filename}
                    >
                      <img
                        src={item.url}
                        alt={item.alt_text || item.filename}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    </button>

                    <span className="pointer-events-none absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded bg-[#060911]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#D4AF37] tabular-nums">
                      <GripVertical
                        className="hidden h-2.5 w-2.5 text-[#A3B1C6] sm:inline"
                        aria-hidden="true"
                      />
                      {positionLabel}
                    </span>

                    <button
                      type="button"
                      disabled={heroSaving}
                      onClick={() => handleToggleHero(item)}
                      aria-label={`Remove ${item.filename} from homepage hero carousel`}
                      title="Remove from hero carousel (keeps original media)"
                      className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded bg-[#060911]/90 text-[#CBD5E1] transition-colors hover:bg-rose-950 hover:text-rose-200 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <div className="flex items-center justify-between gap-1 border-t border-[#1b2844] bg-[#0b1120] px-1.5 py-1">
                      <button
                        type="button"
                        disabled={isFirst || heroSaving}
                        onClick={() => handleMoveHero(index, -1)}
                        aria-label={`Move ${item.filename} left`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-0 truncate px-1 text-[10px] text-[#A3B1C6]">
                        {item.filename}
                      </span>
                      <button
                        type="button"
                        disabled={isLast || heroSaving}
                        onClick={() => handleMoveHero(index, 1)}
                        aria-label={`Move ${item.filename} right`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] disabled:opacity-35"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Grid + Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className={selected ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {!loading && !mediaError && totalMedia > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A3B1C6]">
              <span className="font-mono text-[11px] tabular-nums">
                Showing <strong className="text-[#F4F6FA]">{items.length}</strong> of{' '}
                <strong className="text-[#F4F6FA]">{totalMedia}</strong> media asset
                {totalMedia === 1 ? '' : 's'}
                {debouncedSearch ? (
                  <>
                    {' '}
                    matching <span className="text-[#E7C65A]">"{debouncedSearch}"</span>
                  </>
                ) : null}
              </span>
              {hasMore && (
                <span className="font-mono text-[11px] text-[#6C7C96] tabular-nums">
                  {Math.max(0, totalMedia - items.length)} more available
                </span>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/3] animate-pulse rounded-xl border border-[#1b2844] bg-[#0b1120]"
                />
              ))}
            </div>
          ) : mediaError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-500/40 bg-rose-950/20 p-10 text-center"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">
                  Unable to load Media Library
                </h3>
                <p className="max-w-md text-xs text-rose-200">{mediaError}</p>
              </div>
              <button
                type="button"
                onClick={() => void loadMediaPage(debouncedSearch, failedPage ?? 1, false)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-12 text-center text-sm text-[#A3B1C6]">
              {debouncedSearch ? (
                <div className="space-y-3">
                  <p>No media assets match "{debouncedSearch}".</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setDebouncedSearch('');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                'No media assets found. Upload an image to begin.'
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {items.map((item) => {
                  const isSelected = selected?.id === item.id;
                  const heroIndex = heroOrderMap.get(item.id);
                  const isHeroFeatured = heroIndex !== undefined;
                  const isAlreadyInGallery =
                    pickerMode && multiSelect && alreadySelectedSet.has(item.id);
                  const multiIndex =
                    pickerMode && multiSelect ? multiSelectedIndexMap.get(item.id) : undefined;
                  const isMultiPicked = multiIndex !== undefined;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectCard(item)}
                      className={`group relative cursor-pointer overflow-hidden rounded-xl border bg-[#060911] transition-all ${
                        isMultiPicked
                          ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/50'
                          : isAlreadyInGallery
                            ? 'border-[#1d2b48] opacity-60'
                            : isSelected
                              ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                              : 'border-[#1b2844] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={item.url}
                          alt={item.alt_text || item.filename}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <div className="border-t border-[#1b2844] bg-[#0b1120] px-3 py-2">
                        <p className="truncate text-xs font-medium text-[#F4F6FA]">
                          {item.filename}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#6C7C96] tabular-nums">
                          {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                          {formatFileSize(item.file_size)}
                        </p>
                      </div>
                      {!pickerMode && isHeroFeatured && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-[#060911]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#D4AF37] ring-1 ring-[#D4AF37]/50 tabular-nums">
                          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          Hero #{heroIndex + 1}
                        </span>
                      )}
                      {isAlreadyInGallery && (
                        <span className="absolute top-2 left-2 rounded bg-[#060911]/90 px-2 py-0.5 text-[10px] font-medium text-[#A3B1C6] ring-1 ring-[#243456]">
                          In gallery
                        </span>
                      )}
                      {isMultiPicked ? (
                        <span className="absolute top-2 right-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#D4AF37] px-1.5 font-mono text-[11px] font-bold text-[#060911] tabular-nums">
                          {multiIndex + 1}
                        </span>
                      ) : !multiSelect && isSelected ? (
                        <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37] text-[#060911]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {loadMoreError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/20 px-4 py-3 text-xs text-rose-200"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>Failed to load additional images: {loadMoreError}</span>
                  </div>
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() =>
                      void loadMediaPage(debouncedSearch, failedPage ?? currentPage + 1, true)
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/40 bg-[#060911] px-3 text-xs font-medium text-rose-100 hover:bg-rose-950/50 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              )}

              {hasMore ? (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMore}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/60 bg-[#10192e] px-5 text-xs font-semibold text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/15 disabled:opacity-60"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Loading more images...
                      </>
                    ) : (
                      <>
                        Load More
                        {totalMedia > items.length
                          ? ` (${totalMedia - items.length} remaining)`
                          : ''}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <p className="pt-1 text-center font-mono text-[11px] text-[#6C7C96] tabular-nums">
                  All {totalMedia} media asset{totalMedia === 1 ? '' : 's'} loaded.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Selected Media Details / Inspector */}
        {selected && (
          <aside className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-5 lg:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F4F6FA]">Asset Details</h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-[#6C7C96] hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-[#1b2844] bg-[#060911]">
              <img
                src={selected.url}
                alt={selected.alt_text || selected.filename}
                className="max-h-48 w-full object-contain"
              />
            </div>

            <div className="mt-3 space-y-1 font-mono text-[11px] text-[#A3B1C6] tabular-nums">
              <p className="truncate text-[#F4F6FA]">{selected.filename}</p>
              <p>
                {selected.mime_type} · {formatFileSize(selected.file_size)}
              </p>
              {selected.width && selected.height && (
                <p>
                  Dimensions: {selected.width} × {selected.height} px
                </p>
              )}
            </div>

            {pickerMode && !multiSelect && onSelectMedia && (
              <button
                type="button"
                onClick={() => onSelectMedia(selected)}
                className="mt-4 flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
              >
                Use Selected Image
              </button>
            )}

            {pickerMode && multiSelect && !alreadySelectedSet.has(selected.id) && (
              <button
                type="button"
                onClick={() => handleSelectCard(selected)}
                className={`mt-4 flex min-h-[40px] w-full items-center justify-center rounded-lg px-4 text-xs font-semibold transition-colors ${
                  multiSelectedIndexMap.has(selected.id)
                    ? 'border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F8E7A6] hover:bg-[#D4AF37]/25'
                    : 'bg-[#D4AF37] text-[#060911] hover:bg-[#E7C65A]'
                }`}
              >
                {multiSelectedIndexMap.has(selected.id)
                  ? `Selected (#${(multiSelectedIndexMap.get(selected.id) ?? 0) + 1}) — Click to Deselect`
                  : 'Select for Gallery'}
              </button>
            )}

            {!pickerMode && (() => {
              const featuredIndex = heroOrderMap.get(selected.id);
              const isFeatured = featuredIndex !== undefined;
              return (
                <button
                  type="button"
                  disabled={heroSaving || !heroReady}
                  onClick={() => handleToggleHero(selected)}
                  className={`mt-4 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border px-4 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    isFeatured
                      ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F8E7A6] hover:bg-[#D4AF37]/25'
                      : 'border-[#D4AF37] bg-[#D4AF37] text-[#060911] hover:bg-[#E7C65A]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isFeatured
                    ? `Remove from Hero Carousel (#${featuredIndex + 1})`
                    : 'Add to Hero Carousel'}
                </button>
              );
            })()}

            <form onSubmit={handleSaveMeta} className="mt-5 space-y-3 border-t border-[#1b2844] pt-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Alt Text</label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  placeholder="Describe the photograph for accessibility & SEO"
                  className="mt-1 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Caption</label>
                <textarea
                  rows={2}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  placeholder="Optional editorial caption"
                  className="mt-1 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingMeta}
                  className="inline-flex h-9 items-center rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/15 disabled:opacity-50"
                >
                  {savingMeta ? 'Saving...' : 'Save Metadata'}
                </button>

                {!pickerMode && (
                  <button
                    type="button"
                    onClick={() => void openDeleteModal(selected)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 text-xs font-medium text-rose-300 hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </form>
          </aside>
        )}
      </div>

      {/* Reference-Aware Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Media Asset?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              This will permanently remove{' '}
              <strong className="text-[#F4F6FA]">{confirmDelete.filename}</strong> from Cloudflare R2
              storage and detach any references atomically.
            </p>

            <div className="mt-4">
              {refsLoading ? (
                <div className="rounded-lg border border-[#1d2b48] bg-[#060911] px-4 py-3 text-xs text-[#A3B1C6]">
                  Checking where this image is currently used...
                </div>
              ) : refsError ? (
                <div className="space-y-2 rounded-lg border border-rose-500/40 bg-rose-950/25 px-4 py-3 text-xs text-rose-200">
                  <p>Cannot verify active references: {refsError}</p>
                  <button
                    type="button"
                    onClick={() => void openDeleteModal(confirmDelete)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/40 bg-[#060911] px-3 text-xs font-medium text-rose-100 hover:bg-rose-950/50"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Retry Check
                  </button>
                </div>
              ) : deleteRefs && deleteRefs.total_references > 0 ? (
                <div className="space-y-3 rounded-lg border border-amber-500/40 bg-amber-950/20 p-4 text-xs">
                  <div className="flex items-start gap-2 text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <p className="font-medium">
                      This image is currently referenced in {deleteRefs.total_references}{' '}
                      place{deleteRefs.total_references === 1 ? '' : 's'}. Deleting it will remove
                      those references immediately.
                    </p>
                  </div>
                  <ul className="max-h-40 space-y-1.5 overflow-y-auto pl-6 text-[11px] text-[#CBD5E1] list-disc">
                    {deleteRefs.homepage.map((slot) => (
                      <li key={`hp-${slot}`}>Homepage: {slot}</li>
                    ))}
                    {deleteRefs.hero_media.referenced && (
                      <li>
                        Hero Carousel (position
                        {deleteRefs.hero_media.positions.length === 1 ? '' : 's'}{' '}
                        {deleteRefs.hero_media.positions.map((p) => `#${p + 1}`).join(', ')})
                      </li>
                    )}
                    {deleteRefs.featured_video && <li>Homepage Featured Video thumbnail</li>}
                    {deleteRefs.featured_works.referenced && (
                      <li>
                        Featured Works slideshow (
                        {deleteRefs.featured_works.slides
                          .map((s) => `#${s.position + 1}${s.title ? ` ${s.title}` : ''}`)
                          .join(', ')}
                        )
                      </li>
                    )}
                    {deleteRefs.about &&
                      deleteRefs.about.map((refLabel) => (
                        <li key={`about-${refLabel}`}>{refLabel}</li>
                      ))}
                    {deleteRefs.posts.map((post) => (
                      <li key={`post-${post.id}`}>
                        Work "{post.title}" ({post.fields.join(', ')})
                      </li>
                    ))}
                    {deleteRefs.services.map((srv) => (
                      <li key={`srv-${srv.id}`}>
                        Service "{srv.title}" ({srv.fields.join(', ')})
                      </li>
                    ))}
                    {deleteRefs.service_categories.map((cat) => (
                      <li key={`cat-${cat.id}`}>Service Category "{cat.name}"</li>
                    ))}
                    {deleteRefs.services_page_settings && <li>Services Page Settings</li>}
                  </ul>
                  <label className="flex cursor-pointer items-start gap-2.5 border-t border-amber-500/25 pt-3 text-[11px] text-amber-100">
                    <input
                      type="checkbox"
                      checked={confirmRefsChecked}
                      onChange={(e) => setConfirmRefsChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-amber-500/50 bg-[#060911] accent-rose-600"
                    />
                    <span>
                      I understand this asset is in use and want to remove all listed references
                      and delete the file permanently.
                    </span>
                  </label>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-xs text-emerald-200">
                  No active Homepage, Works, or Services references found for this asset.
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={closeDeleteModal}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs font-medium text-[#CBD5E1] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleting ||
                  refsLoading ||
                  Boolean(refsError) ||
                  !deleteRefs ||
                  (deleteRefs.total_references > 0 && !confirmRefsChecked)
                }
                onClick={() => void handleConfirmDelete()}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
