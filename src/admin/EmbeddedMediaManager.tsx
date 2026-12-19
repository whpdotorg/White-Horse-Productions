import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Instagram,
  Link2,
  Plus,
  Trash2,
  Youtube,
} from 'lucide-react';
import type {
  EmbeddedMediaItem,
  EmbeddedMediaPlacement,
} from '../../worker/types.ts';
import {EmbeddedMediaCard} from '../components/EmbeddedMediaSection.tsx';
import {getEmbedTypeLabel, parseEmbeddedMediaUrl} from '../utils/embeddedMedia.ts';

interface EmbeddedMediaManagerProps {
  items: EmbeddedMediaItem[];
  onChange: (next: EmbeddedMediaItem[]) => void;
}

const PLACEMENT_OPTIONS: Array<{value: EmbeddedMediaPlacement; label: string}> = [
  {value: 'top', label: 'Top of page'},
  {value: 'inline', label: 'Within content'},
  {value: 'bottom', label: 'End of page'},
];

function createClientEmbedId(externalId: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `emb_${Date.now().toString(36)}_${rand}_${externalId.slice(0, 8)}`;
}

function reindex(list: EmbeddedMediaItem[]): EmbeddedMediaItem[] {
  return list.map((item, idx) => ({...item, sort_order: idx}));
}

export const EmbeddedMediaManager: React.FC<EmbeddedMediaManagerProps> = ({items, onChange}) => {
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewIds, setPreviewIds] = useState<Record<string, boolean>>({});
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleAdd = () => {
    const raw = urlInput.trim();
    if (!raw) {
      setError('Paste a public Instagram or YouTube link to add it.');
      return;
    }
    if (/[<>]/.test(raw)) {
      setError('Paste only the public URL — embed codes or HTML tags are not needed.');
      return;
    }
    if (items.length >= 20) {
      setError('You can add up to 20 embedded media items per entry.');
      return;
    }

    const parsed = parseEmbeddedMediaUrl(raw);
    if (!parsed) {
      setError(
        'Enter a valid Instagram post, Reel, or carousel link, or a YouTube video or Short link.',
      );
      return;
    }

    const newItem: EmbeddedMediaItem = {
      id: createClientEmbedId(parsed.external_id),
      provider: parsed.provider,
      media_type: parsed.media_type,
      url: parsed.url,
      embed_url: parsed.embed_url,
      external_id: parsed.external_id,
      caption: '',
      placement: 'inline',
      sort_order: items.length,
    };

    onChange(reindex([...items, newItem]));
    setUrlInput('');
    setError(null);
    setPreviewIds((prev) => ({...prev, [newItem.id]: false}));
  };

  const handleRemove = (id: string) => {
    onChange(reindex(items.filter((item) => item.id !== id)));
    setPreviewIds((prev) => {
      const next = {...prev};
      delete next[id];
      return next;
    });
  };

  const handleUpdate = (id: string, patch: Partial<EmbeddedMediaItem>) => {
    onChange(items.map((item) => (item.id === id ? {...item, ...patch} : item)));
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    const copy = [...items];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onChange(reindex(copy));
  };

  const togglePreview = (id: string) => {
    setPreviewIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  return (
    <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">Embedded Media</h2>
          {items.length > 0 && (
            <span className="font-mono text-xs text-[#A3B1C6] tabular-nums">
              {items.length} / 20
            </span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-[#A3B1C6]">
          Add public Instagram posts, Reels, or carousels, and YouTube videos or Shorts by pasting
          the link below. No embed codes required.
        </p>
      </div>

      {/* URL Input Row */}
      <div className="mt-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
            <input
              type="url"
              inputMode="url"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder="Paste Instagram or YouTube URL"
              aria-label="Paste Instagram or YouTube URL"
              className="h-11 w-full rounded-lg border border-[#1d2b48] bg-[#060911] pr-3 pl-9 text-sm text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/60 bg-[#D4AF37]/15 px-4 text-sm font-semibold text-[#E7C65A] transition-colors hover:bg-[#D4AF37] hover:text-[#060911]"
          >
            <Plus className="h-4 w-4" />
            Add Media
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs text-rose-300">
            {error}
          </p>
        )}
      </div>

      {/* Added Embeds List */}
      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#1d2b48] bg-[#060911]/50 p-6 text-center text-xs text-[#6C7C96]">
          No Instagram or YouTube links added yet.
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {items.map((item, idx) => {
            const isInstagram = item.provider === 'instagram';
            const canToggleCarousel =
              isInstagram && (item.media_type === 'post' || item.media_type === 'carousel');
            const isPreviewOpen = Boolean(previewIds[item.id]);
            const typeLabel = getEmbedTypeLabel(item.provider, item.media_type);
            const ProviderIcon = isInstagram ? Instagram : Youtube;

            return (
              <li
                key={item.id}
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
                    moveItem(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`overflow-hidden rounded-xl border bg-[#060911] transition-colors ${
                  dragOverIndex === idx && dragIndex !== idx
                    ? 'border-[#D4AF37]'
                    : 'border-[#1b2844]'
                } ${dragIndex === idx ? 'opacity-65' : ''}`}
              >
                {/* Header Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2844]/80 bg-[#090f1d] px-3 py-2.5 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      title="Drag to reorder"
                      className="hidden cursor-grab text-[#6C7C96] active:cursor-grabbing sm:inline-flex"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1d2b48] bg-[#0b1120] px-2.5 py-1 text-xs font-medium text-[#E7C65A]">
                      <ProviderIcon className="h-3.5 w-3.5" />
                      {typeLabel}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#6C7C96] hover:bg-[#10192e] hover:text-[#E7C65A]"
                      title="Open original link"
                      aria-label="Open original link"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label="Move up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1d2b48] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label="Move down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1d2b48] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePreview(item.id)}
                      aria-pressed={isPreviewOpen}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#1d2b48] px-2.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                    >
                      {isPreviewOpen ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label="Remove embedded media"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1d2b48] text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Metadata Fields */}
                <div className="space-y-3 p-3 sm:p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-medium text-[#A3B1C6]">
                        Caption (optional)
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={item.caption}
                        onChange={(e) => handleUpdate(item.id, {caption: e.target.value})}
                        placeholder="Add a brief description shown beneath the embed"
                        className="mt-1 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-[#A3B1C6]">
                        Placement
                      </label>
                      <select
                        value={item.placement}
                        onChange={(e) =>
                          handleUpdate(item.id, {
                            placement: e.target.value as EmbeddedMediaPlacement,
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                      >
                        {PLACEMENT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6C7C96]">
                    <span className="max-w-full truncate font-mono">{item.url}</span>

                    {canToggleCarousel && (
                      <div className="inline-flex overflow-hidden rounded-md border border-[#1d2b48] bg-[#0b1120]">
                        <button
                          type="button"
                          onClick={() => handleUpdate(item.id, {media_type: 'post'})}
                          className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            item.media_type === 'post'
                              ? 'bg-[#D4AF37]/20 text-[#E7C65A]'
                              : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                          }`}
                        >
                          Single Post
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdate(item.id, {media_type: 'carousel'})}
                          className={`border-l border-[#1d2b48] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            item.media_type === 'carousel'
                              ? 'bg-[#D4AF37]/20 text-[#E7C65A]'
                              : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                          }`}
                        >
                          Carousel
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline Live Preview */}
                  {isPreviewOpen && (
                    <div className="border-t border-[#1b2844]/80 pt-4">
                      <EmbeddedMediaCard item={item} eagerLoad />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
