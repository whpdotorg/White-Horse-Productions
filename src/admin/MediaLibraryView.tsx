import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Check, ImagePlus, Search, Trash2, Upload, X} from 'lucide-react';
import type {MediaRecord} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';

interface MediaLibraryViewProps {
  pickerMode?: boolean;
  onSelectMedia?: (media: MediaRecord) => void;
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
  onSelectMedia,
  onClosePicker,
  onNotify,
}) => {
  const [items, setItems] = useState<MediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<MediaRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async (query = '') => {
    setLoading(true);
    try {
      const res = await adminApi.listMedia({search: query || undefined, limit: 60});
      setItems(res.media);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Unable to load media library.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadMedia(search);
  }, [loadMedia, search]);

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
        setItems((prev) => [res.media, ...prev]);
        setSelected(res.media);
        setEditAlt(res.media.alt_text);
        setEditCaption(res.media.caption);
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
      setSelected(res.media);
      onNotify?.('Media metadata saved.', 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Unable to save metadata.', 'error');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    try {
      await adminApi.deleteMedia(target.id);
      setItems((prev) => prev.filter((m) => m.id !== target.id));
      if (selected?.id === target.id) setSelected(null);
      onNotify?.(`Deleted "${target.filename}".`, 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Unable to delete media.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
            {pickerMode ? 'Select Image from Media Library' : 'Media Library'}
          </h2>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Upload JPEG, PNG, WebP, or AVIF assets (max 10 MB) stored in Cloudflare R2.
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

      {/* Grid + Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className={selected ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/3] animate-pulse rounded-xl border border-[#1b2844] bg-[#0b1120]"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-12 text-center text-sm text-[#A3B1C6]">
              No media assets found. Upload an image to begin.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectCard(item)}
                    className={`group relative cursor-pointer overflow-hidden rounded-xl border bg-[#060911] transition-all ${
                      isSelected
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
                      />
                    </div>
                    <div className="border-t border-[#1b2844] bg-[#0b1120] px-3 py-2">
                      <p className="truncate text-xs font-medium text-[#F4F6FA]">{item.filename}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#6C7C96] tabular-nums">
                        {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                        {formatFileSize(item.file_size)}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37] text-[#060911]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                );
              })}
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

            {pickerMode && onSelectMedia && (
              <button
                type="button"
                onClick={() => onSelectMedia(selected)}
                className="mt-4 flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
              >
                Use Selected Image
              </button>
            )}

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
                    onClick={() => setConfirmDelete(selected)}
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

      {/* Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Delete Media Asset?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              This will permanently remove <strong className="text-[#F4F6FA]">{confirmDelete.filename}</strong>{' '}
              from Cloudflare R2 storage and detach it from any featured or gallery slots.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs font-medium text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-10 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
