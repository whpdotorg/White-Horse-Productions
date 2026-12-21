import React, {useCallback, useEffect, useState} from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Image as ImageIcon,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CategoryRecord,
  EmbeddedMediaItem,
  MediaRecord,
  PostRecord,
  PostStatus,
  TipTapDoc,
} from '../../worker/types.ts';
import {formatEventDateRange} from '../utils/eventDate.ts';
import {adminApi, type UpsertPostPayload} from './adminApi.ts';
import {EmbeddedMediaManager} from './EmbeddedMediaManager.tsx';
import {MediaLibraryView} from './MediaLibraryView.tsx';
import {TipTapEditor} from './TipTapEditor.tsx';

interface PostEditorProps {
  postId?: string | null;
  defaultAuthor: string;
  onSaved: (post: PostRecord) => void;
  onDeleted: () => void;
  onBack: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type MediaPickerTarget = 'featured' | 'og' | 'gallery' | null;

const EMPTY_DOC: TipTapDoc = {
  type: 'doc',
  content: [{type: 'paragraph'}],
};

function toSlugDraft(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export const PostEditor: React.FC<PostEditorProps> = ({
  postId,
  defaultAuthor,
  onSaved,
  onDeleted,
  onBack,
  onNotify,
  onDirtyChange,
}) => {
  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);

  const [currentPostId, setCurrentPostId] = useState<string | null>(postId ?? null);
  const [status, setStatus] = useState<PostStatus>('draft');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [excerpt, setExcerpt] = useState('');
  const [contentJson, setContentJson] = useState<TipTapDoc>(EMPTY_DOC);

  const [featuredImage, setFeaturedImage] = useState<MediaRecord | null>(null);
  const [featuredAltDraft, setFeaturedAltDraft] = useState('');
  const [galleryItems, setGalleryItems] = useState<
    Array<{id: string; url: string; alt_text: string; caption: string}>
  >([]);
  const [embeddedMedia, setEmbeddedMedia] = useState<EmbeddedMediaItem[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [author, setAuthor] = useState(defaultAuthor);
  const [eventStartDate, setEventStartDate] = useState('');
  const [eventEndDate, setEventEndDate] = useState('');

  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [ogTitle, setOgTitle] = useState('');
  const [ogDescription, setOgDescription] = useState('');
  const [ogImage, setOgImage] = useState<MediaRecord | null>(null);
  const [allowIndexing, setAllowIndexing] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaPickerTarget>(null);
  const [confirmAction, setConfirmAction] = useState<'unpublish' | 'archive' | 'delete' | null>(null);
  const [previewInfo, setPreviewInfo] = useState<{
    relativePreviewUrl: string;
    expiresAt: string;
  } | null>(null);
  const [dirty, setDirty] = useState(false);

  const markDirty = useCallback(() => {
    setDirty(true);
    onDirtyChange?.(true);
  }, [onDirtyChange]);

  const clearDirty = useCallback(() => {
    setDirty(false);
    onDirtyChange?.(false);
  }, [onDirtyChange]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  // Load categories and existing post (if editing)
  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(Boolean(postId));
      try {
        const catRes = await adminApi.listCategories();
        if (!active) return;
        setCategories(catRes.categories);

        if (postId) {
          const postRes = await adminApi.getPost(postId);
          if (!active) return;
          const p = postRes.post;
          setCurrentPostId(p.id);
          setStatus(p.status);
          setTitle(p.title);
          setSlug(p.slug);
          setSlugTouched(true);
          setSlugStatus('available');
          setExcerpt(p.excerpt);
          setContentJson(p.content_json || EMPTY_DOC);
          setFeaturedImage(p.featured_image);
          setFeaturedAltDraft(p.featured_image?.alt_text || '');
          setGalleryItems(
            p.gallery.map((g) => ({
              id: g.mediaId,
              url: g.url,
              alt_text: g.alt_text,
              caption: g.caption,
            })),
          );
          setEmbeddedMedia(p.embedded_media || []);
          setSelectedCategoryIds(p.categories.map((c) => c.id));
          setAuthor(p.author || defaultAuthor);
          setEventStartDate(p.event_start_date || '');
          setEventEndDate(p.event_end_date || '');
          setSeoTitle(p.seo_title || '');
          setSeoDescription(p.seo_description || '');
          setCanonicalUrl(p.canonical_url || '');
          setOgTitle(p.og_title || '');
          setOgDescription(p.og_description || '');
          setOgImage(p.og_image);
          setAllowIndexing(p.allow_indexing);
          setIsFeatured(Boolean(p.is_featured));
          clearDirty();
        } else {
          setCurrentPostId(null);
          setStatus('draft');
          setTitle('');
          setSlug('');
          setSlugTouched(false);
          setSlugStatus('idle');
          setExcerpt('');
          setContentJson(EMPTY_DOC);
          setFeaturedImage(null);
          setFeaturedAltDraft('');
          setGalleryItems([]);
          setEmbeddedMedia([]);
          setSelectedCategoryIds([]);
          setAuthor(defaultAuthor);
          setEventStartDate('');
          setEventEndDate('');
          setSeoTitle('');
          setSeoDescription('');
          setCanonicalUrl('');
          setOgTitle('');
          setOgDescription('');
          setOgImage(null);
          setAllowIndexing(true);
          setIsFeatured(false);
          clearDirty();
        }
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Unable to load article.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, [postId, defaultAuthor, clearDirty, onNotify]);

  // Debounced slug uniqueness verification
  useEffect(() => {
    const clean = toSlugDraft(slug);
    if (!clean) {
      setSlugStatus('idle');
      return;
    }
    setSlugStatus('checking');
    const timer = window.setTimeout(async () => {
      try {
        const res = await adminApi.checkSlug(clean, currentPostId ?? undefined);
        setSlugStatus(res.available ? 'available' : 'taken');
      } catch {
        setSlugStatus('idle');
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [slug, currentPostId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(toSlugDraft(val));
    }
    markDirty();
  };

  const buildPayload = (targetStatus: PostStatus): UpsertPostPayload => {
    const startDate = eventStartDate.trim() || null;
    const rawEnd = eventEndDate.trim() || null;
    const endDate = startDate && rawEnd && rawEnd !== startDate ? rawEnd : null;

    return {
      title: title.trim(),
      slug: slug.trim() || undefined,
      excerpt: excerpt.trim(),
      content_json: contentJson,
      featured_image_id: featuredImage?.id ?? null,
      gallery_ids: galleryItems.map((g) => g.id),
      embedded_media: embeddedMedia,
      category_ids: selectedCategoryIds,
      status: targetStatus,
      author: author.trim() || defaultAuthor,
      seo_title: seoTitle.trim(),
      seo_description: seoDescription.trim(),
      canonical_url: canonicalUrl.trim(),
      og_title: ogTitle.trim(),
      og_description: ogDescription.trim(),
      og_image_id: ogImage?.id ?? null,
      allow_indexing: allowIndexing,
      is_featured: isFeatured,
      event_start_date: startDate,
      event_end_date: endDate,
    };
  };

  const persistFeaturedAltIfChanged = async () => {
    if (featuredImage && featuredAltDraft !== featuredImage.alt_text) {
      try {
        const updated = await adminApi.updateMedia(featuredImage.id, {
          alt_text: featuredAltDraft,
        });
        setFeaturedImage(updated.media);
      } catch {
        // Keep post save resilient
      }
    }
  };

  const saveArticle = async (targetStatus: PostStatus): Promise<PostRecord | null> => {
    if (!title.trim()) {
      onNotify('Please enter an article title before saving.', 'error');
      return null;
    }
    if (slugStatus === 'taken') {
      onNotify('The URL slug is already in use by another article.', 'error');
      return null;
    }
    if (eventEndDate.trim() && !eventStartDate.trim()) {
      onNotify('Please select an event start date before adding an end date.', 'error');
      return null;
    }
    if (eventStartDate.trim() && eventEndDate.trim() && eventEndDate.trim() < eventStartDate.trim()) {
      onNotify('Event end date cannot be earlier than the event start date.', 'error');
      return null;
    }

    setSaving(true);
    try {
      await persistFeaturedAltIfChanged();
      const payload = buildPayload(targetStatus);
      const res = currentPostId
        ? await adminApi.updatePost(currentPostId, payload)
        : await adminApi.createPost(payload);

      setCurrentPostId(res.post.id);
      setStatus(res.post.status);
      setSlug(res.post.slug);
      setSlugTouched(true);
      setSlugStatus('available');
      setEmbeddedMedia(res.post.embedded_media || []);
      setEventStartDate(res.post.event_start_date || '');
      setEventEndDate(res.post.event_end_date || '');
      clearDirty();
      onSaved(res.post);
      return res.post;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save article.', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    const nextStatus = status === 'published' ? 'published' : 'draft';
    const saved = await saveArticle(nextStatus);
    if (saved) {
      onNotify(
        saved.status === 'published' ? 'Saved changes to published article.' : 'Draft saved.',
        'success',
      );
    }
  };

  const handlePublish = async () => {
    const saved = await saveArticle('published');
    if (saved) {
      onNotify(`Published "${saved.title}".`, 'success');
    }
  };

  const handlePreview = async () => {
    let targetId = currentPostId;
    if (!targetId || dirty) {
      const saved = await saveArticle(status);
      if (!saved) return;
      targetId = saved.id;
    }
    try {
      const tokenRes = await adminApi.createPreviewToken(targetId);
      setPreviewInfo({
        relativePreviewUrl: tokenRes.relativePreviewUrl,
        expiresAt: tokenRes.expiresAt,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to generate preview link.', 'error');
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction || !currentPostId) {
      setConfirmAction(null);
      return;
    }
    const action = confirmAction;
    setConfirmAction(null);
    setSaving(true);
    try {
      if (action === 'unpublish') {
        const res = await adminApi.unpublishPost(currentPostId);
        setStatus(res.post.status);
        clearDirty();
        onSaved(res.post);
        onNotify('Article unpublished and returned to drafts.', 'success');
      } else if (action === 'archive') {
        const res = await adminApi.archivePost(currentPostId);
        setStatus(res.post.status);
        clearDirty();
        onSaved(res.post);
        onNotify('Article archived.', 'success');
      } else if (action === 'delete') {
        await adminApi.deletePost(currentPostId);
        clearDirty();
        onNotify('Article permanently deleted.', 'success');
        onDeleted();
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMediaSelected = (media: MediaRecord) => {
    if (mediaPickerTarget === 'featured') {
      setFeaturedImage(media);
      setFeaturedAltDraft(media.alt_text || '');
      markDirty();
    } else if (mediaPickerTarget === 'og') {
      setOgImage(media);
      markDirty();
    } else if (mediaPickerTarget === 'gallery') {
      if (!galleryItems.some((g) => g.id === media.id)) {
        setGalleryItems((prev) => [
          ...prev,
          {
            id: media.id,
            url: media.url,
            alt_text: media.alt_text,
            caption: media.caption,
          },
        ]);
        markDirty();
      }
    }
    setMediaPickerTarget(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 animate-pulse rounded-xl bg-[#0b1120]" />
        <div className="h-[520px] animate-pulse rounded-2xl bg-[#0b1120]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1d2b48] px-3 text-xs text-[#CBD5E1] hover:border-[#D4AF37]/50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Posts
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-[#D4AF37]">
                {status}
              </span>
              {dirty && (
                <span className="text-[11px] text-amber-300">· Unsaved changes</span>
              )}
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              {currentPostId ? 'Edit Article' : 'Create New Article'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraft}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#F4F6FA] hover:border-[#D4AF37]/50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {status === 'published' ? 'Save Changes' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePreview}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#10192e] px-4 text-xs font-medium text-[#E7C65A] hover:border-[#D4AF37]/50 disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" /> Preview
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {status === 'published' ? 'Update Published' : 'Publish Article'}
          </button>

          {currentPostId && status === 'published' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction('unpublish')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-500/40 px-3.5 text-xs text-amber-300 hover:bg-amber-950/40"
            >
              Unpublish
            </button>
          )}

          {currentPostId && status !== 'archived' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction('archive')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] px-3.5 text-xs text-[#A3B1C6] hover:text-[#F4F6FA]"
            >
              <Archive className="h-3.5 w-3.5" /> Archive
            </button>
          )}

          {currentPostId && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction('delete')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 text-xs text-rose-300 hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Editor Two-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Content Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">1. Article Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Architectural Stage Production at Bengaluru Tech Summit"
                className="mt-1.5 h-12 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-4 font-display text-2xl text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#CBD5E1]">2. URL Slug</label>
                <span className="font-mono text-[11px]">
                  {slugStatus === 'checking' && (
                    <span className="text-[#A3B1C6]">Checking availability...</span>
                  )}
                  {slugStatus === 'available' && (
                    <span className="text-emerald-400">Available</span>
                  )}
                  {slugStatus === 'taken' && (
                    <span className="text-rose-400">Already assigned to another post</span>
                  )}
                </span>
              </div>
              <div className="mt-1.5 flex items-center overflow-hidden rounded-lg border border-[#1d2b48] bg-[#060911] focus-within:border-[#D4AF37]">
                <span className="border-r border-[#1b2844] bg-[#090f1d] px-3 py-2.5 font-mono text-xs text-[#6C7C96]">
                  /blog/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    markDirty();
                  }}
                  placeholder="article-url-slug"
                  className="h-10 flex-1 bg-transparent px-3 font-mono text-xs text-[#F4F6FA] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  3. Short Excerpt
                </label>
                <span className="font-mono text-[11px] text-[#6C7C96] tabular-nums">
                  {excerpt.length} / 400
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={400}
                value={excerpt}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  markDirty();
                }}
                placeholder="Concise two-sentence summary displayed on blog cards and search previews..."
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-[#CBD5E1]">
                4. Main Article Content
              </label>
              <TipTapEditor
                value={contentJson}
                onChange={(doc) => {
                  setContentJson(doc);
                  markDirty();
                }}
                onNotify={onNotify}
              />
            </div>
          </div>

          {/* Gallery Manager */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  6. Article Image Gallery
                </h2>
                <p className="mt-0.5 text-xs text-[#A3B1C6]">
                  Optional showcase gallery rendered beneath the main story with lightbox zoom.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaPickerTarget('gallery')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/15"
              >
                <Plus className="h-3.5 w-3.5" /> Add Image
              </button>
            </div>

            {galleryItems.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[#1d2b48] p-6 text-center text-xs text-[#6C7C96]">
                No gallery images added yet.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {galleryItems.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="group relative overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]"
                  >
                    <img
                      src={item.url}
                      alt={item.alt_text || 'Gallery image'}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove from gallery"
                      onClick={() => {
                        setGalleryItems((prev) => prev.filter((_, i) => i !== idx));
                        markDirty();
                      }}
                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-rose-300 hover:bg-rose-600 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Embedded Media (Instagram & YouTube) */}
          <EmbeddedMediaManager
            items={embeddedMedia}
            onChange={(next) => {
              setEmbeddedMedia(next);
              markDirty();
            }}
          />
        </div>

        {/* Right Sidebar: Taxonomy, Media, Publishing, SEO */}
        <div className="space-y-6 lg:col-span-4">
          {/* Featured Image & Alt Text */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F6FA]">5. Featured Image</h3>
              <button
                type="button"
                onClick={() => setMediaPickerTarget('featured')}
                className="text-xs font-medium text-[#E7C65A] hover:underline"
              >
                {featuredImage ? 'Change' : 'Select Image'}
              </button>
            </div>

            {featuredImage ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]">
                  <img
                    src={featuredImage.url}
                    alt={featuredAltDraft || title}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFeaturedImage(null);
                      setFeaturedAltDraft('');
                      markDirty();
                    }}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBD5E1]">
                    14. Featured Image Alt Text
                  </label>
                  <input
                    type="text"
                    value={featuredAltDraft}
                    onChange={(e) => {
                      setFeaturedAltDraft(e.target.value);
                      markDirty();
                    }}
                    placeholder="Accessible description of featured image"
                    className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMediaPickerTarget('featured')}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#1d2b48] bg-[#060911]/60 py-8 text-xs text-[#A3B1C6] hover:border-[#D4AF37]/50"
              >
                <ImageIcon className="h-5 w-5 text-[#D4AF37]" />
                Choose Featured Photograph
              </button>
            )}
          </div>

          {/* Category, Author & Date */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F4F6FA]">Publishing Details</h3>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">7. Categories</label>
              <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-[#1d2b48] bg-[#060911] p-3">
                {categories.map((cat) => {
                  const checked = selectedCategoryIds.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center gap-2.5 text-xs text-[#CBD5E1] hover:text-[#F4F6FA]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedCategoryIds((prev) =>
                            e.target.checked
                              ? [...prev, cat.id]
                              : prev.filter((id) => id !== cat.id),
                          );
                          markDirty();
                        }}
                        className="h-4 w-4 accent-[#D4AF37]"
                      />
                      <span>{cat.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">8. Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => {
                  setAuthor(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#060911]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span className="text-xs font-medium text-[#CBD5E1]">9. Event Date</span>
                </div>
                {(eventStartDate || eventEndDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setEventStartDate('');
                      setEventEndDate('');
                      markDirty();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#6C7C96] transition-colors hover:text-[#F4F6FA]"
                  >
                    <X className="h-3 w-3" /> Clear
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="event-start-date"
                  className="block text-[11px] text-[#A3B1C6]"
                >
                  Event Start Date <span className="text-[#6C7C96]">(optional)</span>
                </label>
                <input
                  id="event-start-date"
                  type="date"
                  value={eventStartDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setEventStartDate(nextStart);
                    if (!nextStart) {
                      setEventEndDate('');
                    } else if (eventEndDate && eventEndDate < nextStart) {
                      setEventEndDate('');
                    }
                    markDirty();
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none [color-scheme:dark]"
                />
              </div>

              <div>
                <label
                  htmlFor="event-end-date"
                  className="block text-[11px] text-[#A3B1C6]"
                >
                  Event End Date <span className="text-[#6C7C96]">(optional, multi-day)</span>
                </label>
                <input
                  id="event-end-date"
                  type="date"
                  value={eventEndDate}
                  min={eventStartDate || undefined}
                  disabled={!eventStartDate}
                  onChange={(e) => {
                    setEventEndDate(e.target.value);
                    markDirty();
                  }}
                  className="mt-1 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 [color-scheme:dark]"
                />
              </div>

              {eventStartDate ? (
                <p className="text-[11px] text-[#A3B1C6]">
                  Display:{' '}
                  <span className="font-mono text-[#E7C65A]">
                    {formatEventDateRange(eventStartDate, eventEndDate)}
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-[#6C7C96]">
                  Leave empty for articles without a specific event date.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => {
                  setIsFeatured(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>Feature as Lead Blog Article</span>
            </label>
          </div>

          {/* SEO & Open Graph Panel */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-[#F4F6FA]">SEO &amp; Social Metadata</h3>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="font-medium text-[#CBD5E1]">10. SEO Title</label>
                <span className="font-mono text-[10px] text-[#6C7C96] tabular-nums">
                  {seoTitle.length} / 60
                </span>
              </div>
              <input
                type="text"
                maxLength={160}
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  markDirty();
                }}
                placeholder={title || 'SEO page title'}
                className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="font-medium text-[#CBD5E1]">11. SEO Meta Description</label>
                <span className="font-mono text-[10px] text-[#6C7C96] tabular-nums">
                  {seoDescription.length} / 160
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={320}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  markDirty();
                }}
                placeholder={excerpt || 'Meta description for search snippets'}
                className="mt-1 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">12. Canonical URL</label>
              <input
                type="url"
                value={canonicalUrl}
                onChange={(e) => {
                  setCanonicalUrl(e.target.value);
                  markDirty();
                }}
                placeholder="https://whitehorseproductions.org/blog/..."
                className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#CBD5E1]">13. Open Graph Image</label>
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget('og')}
                  className="text-[11px] font-medium text-[#E7C65A] hover:underline"
                >
                  {ogImage ? 'Change' : 'Choose'}
                </button>
              </div>
              {ogImage ? (
                <div className="relative mt-2 overflow-hidden rounded-lg border border-[#1d2b48]">
                  <img
                    src={ogImage.url}
                    alt={ogImage.alt_text || 'Open Graph preview'}
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setOgImage(null);
                      markDirty();
                    }}
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-[#6C7C96]">
                  Defaults to Featured Image when empty.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Open Graph Title</label>
              <input
                type="text"
                maxLength={160}
                value={ogTitle}
                onChange={(e) => {
                  setOgTitle(e.target.value);
                  markDirty();
                }}
                placeholder="Social card title override (optional)"
                className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Open Graph Description
              </label>
              <textarea
                rows={2}
                maxLength={320}
                value={ogDescription}
                onChange={(e) => {
                  setOgDescription(e.target.value);
                  markDirty();
                }}
                placeholder="Social card description override (optional)"
                className="mt-1 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={allowIndexing}
                onChange={(e) => {
                  setAllowIndexing(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 accent-[#D4AF37]"
              />
              <span>Allow search engine indexing &amp; include in sitemap.xml</span>
            </label>
          </div>
        </div>
      </div>

      {/* Media Picker Modal */}
      {mediaPickerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <MediaLibraryView
              pickerMode
              onSelectMedia={handleMediaSelected}
              onClosePicker={() => setMediaPickerTarget(null)}
              onNotify={onNotify}
            />
          </div>
        </div>
      )}

      {/* Preview Ready Modal */}
      {previewInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-[#E7C65A]">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  Expiring Preview Link Ready
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInfo(null)}
                className="text-[#6C7C96] hover:text-[#F4F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              This private preview URL renders unpublished content with{' '}
              <code className="text-[#E7C65A]">noindex</code> protection until{' '}
              <span className="font-mono">{new Date(previewInfo.expiresAt).toLocaleTimeString()}</span>.
            </p>
            <div className="mt-4 rounded-lg border border-[#1d2b48] bg-[#060911] p-3 font-mono text-[11px] break-all text-[#CBD5E1]">
              {previewInfo.relativePreviewUrl}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewInfo(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Close
              </button>
              <a
                href={previewInfo.relativePreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
              >
                Open Preview Tab <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              {confirmAction === 'delete'
                ? 'Delete Article Permanently?'
                : confirmAction === 'archive'
                  ? 'Archive This Article?'
                  : 'Unpublish Article?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              {confirmAction === 'delete'
                ? 'This permanently removes the article and its active preview tokens from the database.'
                : confirmAction === 'archive'
                  ? 'Archived articles are removed from the public blog and sitemap without deleting content.'
                  : 'Unpublishing moves this article back to Draft status and removes it from the public blog.'}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="h-10 rounded-lg border border-[#1d2b48] px-4 text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`h-10 rounded-lg px-4 text-xs font-semibold ${
                  confirmAction === 'delete'
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-[#D4AF37] text-[#060911] hover:bg-[#E7C65A]'
                }`}
              >
                Confirm {confirmAction.charAt(0).toUpperCase() + confirmAction.slice(1)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
