import React, {useCallback, useEffect, useState} from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Film,
  Globe,
  Image as ImageIcon,
  Plus,
  Save,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EmbeddedMediaItem,
  MediaRecord,
  PortfolioMetric,
  PortfolioProjectRecord,
  PostStatus,
} from '../../worker/types.ts';
import {SERVICES_CATALOG} from '../data/services.ts';
import {adminApi, type UpsertPortfolioPayload} from './adminApi.ts';
import {EmbeddedMediaManager} from './EmbeddedMediaManager.tsx';
import {MediaLibraryView} from './MediaLibraryView.tsx';

interface PortfolioEditorProps {
  projectId?: string | null;
  onSaved: (project: PortfolioProjectRecord) => void;
  onDeleted: () => void;
  onBack: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type MediaPickerTarget = 'featured' | 'gallery' | 'video-poster' | null;

const PORTFOLIO_CATEGORIES = [
  'Corporate & MICE',
  'Brand Launches',
  'Concerts & Live Shows',
  'Cultural & Heritage',
];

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

export const PortfolioEditor: React.FC<PortfolioEditorProps> = ({
  projectId,
  onSaved,
  onDeleted,
  onBack,
  onNotify,
  onDirtyChange,
}) => {
  const [loading, setLoading] = useState(Boolean(projectId));
  const [saving, setSaving] = useState(false);

  const [currentId, setCurrentId] = useState<string | null>(projectId ?? null);
  const [status, setStatus] = useState<PostStatus>('draft');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(Boolean(projectId));
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [category, setCategory] = useState(PORTFOLIO_CATEGORIES[0]);
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [guests, setGuests] = useState('');
  const [summary, setSummary] = useState('');
  const [challenge, setChallenge] = useState('');
  const [execution, setExecution] = useState('');
  const [servicesExecuted, setServicesExecuted] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<PortfolioMetric[]>([
    {label: '', value: ''},
  ]);
  const [specsText, setSpecsText] = useState('');

  const [featuredImage, setFeaturedImage] = useState<MediaRecord | null>(null);
  const [galleryItems, setGalleryItems] = useState<
    Array<{id: string; url: string; alt_text: string; caption: string}>
  >([]);
  const [embeddedMedia, setEmbeddedMedia] = useState<EmbeddedMediaItem[]>([]);
  const [videoLabel, setVideoLabel] = useState('');
  const [videoDuration, setVideoDuration] = useState('');
  const [videoPoster, setVideoPoster] = useState<MediaRecord | null>(null);

  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState<number>(10);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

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

  useEffect(() => {
    let active = true;
    const loadProject = async () => {
      setLoading(Boolean(projectId));
      try {
        if (projectId) {
          const res = await adminApi.getPortfolioProject(projectId);
          if (!active) return;
          const p = res.project;
          setCurrentId(p.id);
          setStatus(p.status);
          setTitle(p.title);
          setSlug(p.slug);
          setSlugTouched(true);
          setSlugStatus('available');
          setCategory(p.category || PORTFOLIO_CATEGORIES[0]);
          setClientName(p.client_name || '');
          setLocation(p.location || '');
          setEventDate(p.event_date || '');
          setGuests(p.guests || '');
          setSummary(p.summary || '');
          setChallenge(p.challenge || '');
          setExecution(p.execution || '');
          setServicesExecuted(p.services_executed || []);
          setMetrics(p.metrics && p.metrics.length > 0 ? p.metrics : [{label: '', value: ''}]);
          setSpecsText((p.technical_specs || []).join('\n'));
          setFeaturedImage(p.featured_image);
          setGalleryItems(
            (p.gallery || []).map((g) => ({
              id: g.mediaId,
              url: g.url,
              alt_text: g.alt_text,
              caption: g.caption,
            })),
          );
          setEmbeddedMedia(p.embedded_media || []);
          setVideoLabel(p.video_label || '');
          setVideoDuration(p.video_duration || '');
          setVideoPoster(p.video_poster);
          setIsFeatured(Boolean(p.is_featured));
          setSortOrder(p.sort_order ?? 10);
          setSeoTitle(p.seo_title || '');
          setSeoDescription(p.seo_description || '');
          clearDirty();
        } else {
          setCurrentId(null);
          setStatus('draft');
          setTitle('');
          setSlug('');
          setSlugTouched(false);
          setSlugStatus('idle');
          setCategory(PORTFOLIO_CATEGORIES[0]);
          setClientName('');
          setLocation('');
          setEventDate('');
          setGuests('');
          setSummary('');
          setChallenge('');
          setExecution('');
          setServicesExecuted([]);
          setMetrics([{label: '', value: ''}]);
          setSpecsText('');
          setFeaturedImage(null);
          setGalleryItems([]);
          setEmbeddedMedia([]);
          setVideoLabel('');
          setVideoDuration('');
          setVideoPoster(null);
          setIsFeatured(false);
          setSortOrder(10);
          setSeoTitle('');
          setSeoDescription('');
          clearDirty();
        }
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Unable to load portfolio project.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProject();
    return () => {
      active = false;
    };
  }, [projectId, clearDirty, onNotify]);

  useEffect(() => {
    const clean = toSlugDraft(slug);
    if (!clean) {
      setSlugStatus('idle');
      return;
    }
    setSlugStatus('checking');
    const timer = window.setTimeout(async () => {
      try {
        const res = await adminApi.checkPortfolioSlug(clean, currentId ?? undefined);
        setSlugStatus(res.available ? 'available' : 'taken');
      } catch {
        setSlugStatus('idle');
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [slug, currentId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(toSlugDraft(val));
    }
    markDirty();
  };

  const buildPayload = (targetStatus: PostStatus): UpsertPortfolioPayload => {
    const cleanSpecs = specsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanMetrics = metrics
      .map((m) => ({label: m.label.trim(), value: m.value.trim()}))
      .filter((m) => m.label && m.value);

    return {
      title: title.trim(),
      slug: slug.trim() || undefined,
      category,
      client_name: clientName.trim(),
      location: location.trim(),
      event_date: eventDate.trim(),
      guests: guests.trim(),
      summary: summary.trim(),
      challenge: challenge.trim(),
      execution: execution.trim(),
      services_executed: servicesExecuted,
      metrics: cleanMetrics,
      technical_specs: cleanSpecs,
      featured_image_id: featuredImage?.id ?? null,
      gallery_ids: galleryItems.map((g) => g.id),
      embedded_media: embeddedMedia,
      video_label: videoLabel.trim(),
      video_duration: videoDuration.trim(),
      video_poster_id: videoPoster?.id ?? null,
      status: targetStatus,
      is_featured: isFeatured,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
      seo_title: seoTitle.trim(),
      seo_description: seoDescription.trim(),
    };
  };

  const saveProject = async (targetStatus: PostStatus): Promise<PortfolioProjectRecord | null> => {
    if (!title.trim()) {
      onNotify('Please enter a project title before saving.', 'error');
      return null;
    }
    if (slugStatus === 'taken') {
      onNotify('The URL slug is already assigned to another project.', 'error');
      return null;
    }

    setSaving(true);
    try {
      const payload = buildPayload(targetStatus);
      const res = currentId
        ? await adminApi.updatePortfolioProject(currentId, payload)
        : await adminApi.createPortfolioProject(payload);

      setCurrentId(res.project.id);
      setStatus(res.project.status);
      setSlug(res.project.slug);
      setSlugTouched(true);
      setSlugStatus('available');
      setEmbeddedMedia(res.project.embedded_media || []);
      clearDirty();
      onSaved(res.project);
      return res.project;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save project.', 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    const nextStatus = status === 'published' ? 'published' : 'draft';
    const saved = await saveProject(nextStatus);
    if (saved) {
      onNotify(
        saved.status === 'published'
          ? 'Saved changes to published project.'
          : 'Portfolio project draft saved.',
        'success',
      );
    }
  };

  const handlePublish = async () => {
    const saved = await saveProject('published');
    if (saved) {
      onNotify(`Published "${saved.title}" to Portfolio.`, 'success');
    }
  };

  const handlePreview = async () => {
    let targetId = currentId;
    if (!targetId || dirty) {
      const saved = await saveProject(status);
      if (!saved) return;
      targetId = saved.id;
    }
    try {
      const tokenRes = await adminApi.createPortfolioPreviewToken(targetId);
      setPreviewInfo({
        relativePreviewUrl: tokenRes.relativePreviewUrl,
        expiresAt: tokenRes.expiresAt,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to generate preview link.', 'error');
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction || !currentId) {
      setConfirmAction(null);
      return;
    }
    const action = confirmAction;
    setConfirmAction(null);
    setSaving(true);
    try {
      if (action === 'unpublish') {
        const res = await adminApi.updatePortfolioProject(currentId, {status: 'draft'});
        setStatus(res.project.status);
        clearDirty();
        onSaved(res.project);
        onNotify('Project moved back to drafts.', 'success');
      } else if (action === 'archive') {
        const res = await adminApi.updatePortfolioProject(currentId, {status: 'archived'});
        setStatus(res.project.status);
        clearDirty();
        onSaved(res.project);
        onNotify('Project archived.', 'success');
      } else if (action === 'delete') {
        await adminApi.deletePortfolioProject(currentId);
        clearDirty();
        onNotify('Portfolio project deleted.', 'success');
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
      markDirty();
    } else if (mediaPickerTarget === 'video-poster') {
      setVideoPoster(media);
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
            <ArrowLeft className="h-3.5 w-3.5" /> All Projects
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
              {currentId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}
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
            {status === 'published' ? 'Update Published' : 'Publish Project'}
          </button>

          {currentId && status === 'published' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction('unpublish')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-500/40 px-3.5 text-xs text-amber-300 hover:bg-amber-950/40"
            >
              Unpublish
            </button>
          )}

          {currentId && status !== 'archived' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmAction('archive')}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] px-3.5 text-xs text-[#A3B1C6] hover:text-[#F4F6FA]"
            >
              <Archive className="h-3.5 w-3.5" /> Archive
            </button>
          )}

          {currentId && (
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

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-4 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Project Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Akamai Digital India Leadership Summit"
                className="mt-1.5 h-12 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-4 font-display text-2xl text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#CBD5E1]">URL Slug</label>
                <span className="font-mono text-[11px]">
                  {slugStatus === 'checking' && (
                    <span className="text-[#A3B1C6]">Checking...</span>
                  )}
                  {slugStatus === 'available' && (
                    <span className="text-emerald-400">Available</span>
                  )}
                  {slugStatus === 'taken' && (
                    <span className="text-rose-400">Already assigned</span>
                  )}
                </span>
              </div>
              <div className="mt-1.5 flex items-center overflow-hidden rounded-lg border border-[#1d2b48] bg-[#060911] focus-within:border-[#D4AF37]">
                <span className="border-r border-[#1b2844] bg-[#090f1d] px-3 py-2.5 font-mono text-xs text-[#6C7C96]">
                  /portfolio/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    markDirty();
                  }}
                  placeholder="project-url-slug"
                  className="h-10 flex-1 bg-transparent px-3 font-mono text-xs text-[#F4F6FA] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Client Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. Akamai Technologies"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. Bengaluru, India"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Event Date / Engagement Label
                </label>
                <input
                  type="text"
                  value={eventDate}
                  onChange={(e) => {
                    setEventDate(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. 2024 Gala & Awards"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Audience Scale</label>
                <input
                  type="text"
                  value={guests}
                  onChange={(e) => {
                    setGuests(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. 600+ Delegates"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Project Summary</label>
              <textarea
                rows={3}
                maxLength={500}
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  markDirty();
                }}
                placeholder="Concise project overview displayed on portfolio cards and case study header..."
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Brief &amp; Production Objective
                </label>
                <textarea
                  rows={4}
                  maxLength={1200}
                  value={challenge}
                  onChange={(e) => {
                    setChallenge(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Execution &amp; Stage Delivery
                </label>
                <textarea
                  rows={4}
                  maxLength={1200}
                  value={execution}
                  onChange={(e) => {
                    setExecution(e.target.value);
                    markDirty();
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Technical &amp; Logistics Specifications (one per line)
              </label>
              <textarea
                rows={4}
                value={specsText}
                onChange={(e) => {
                  setSpecsText(e.target.value);
                  markDirty();
                }}
                placeholder="Seamless dual-wall fine-pitch LED canvas&#10;Gold edge-lit stepped stage platform"
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {/* Metrics Builder */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Production Highlights / Metrics
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMetrics((prev) => [...prev, {label: '', value: ''}]);
                  markDirty();
                }}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
              >
                <Plus className="h-3.5 w-3.5" /> Add Metric
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {metrics.map((m, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMetrics((prev) =>
                        prev.map((item, i) => (i === idx ? {...item, label: val} : item)),
                      );
                      markDirty();
                    }}
                    placeholder="Label (e.g. Stage Footprint)"
                    className="col-span-5 h-9 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={m.value}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMetrics((prev) =>
                        prev.map((item, i) => (i === idx ? {...item, value: val} : item)),
                      );
                      markDirty();
                    }}
                    placeholder="Value (e.g. 90° Wrap LED)"
                    className="col-span-6 h-9 rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove metric"
                    onClick={() => {
                      setMetrics((prev) => prev.filter((_, i) => i !== idx));
                      markDirty();
                    }}
                    className="col-span-1 flex h-9 items-center justify-center rounded-lg border border-[#1d2b48] text-rose-300 hover:bg-rose-950/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Multi-Image Gallery */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  Project Photo Gallery
                </h2>
                <p className="mt-0.5 text-xs text-[#A3B1C6]">
                  Multi-angle production photographs rendered on the portfolio grid and project case
                  study.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaPickerTarget('gallery')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/15"
              >
                <Plus className="h-3.5 w-3.5" /> Add Photo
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
                    className="relative overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]"
                  >
                    <img
                      src={item.url}
                      alt={item.alt_text || title}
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

        {/* Right Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          {/* Featured Image */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F6FA]">Primary Cover Image</h3>
              <button
                type="button"
                onClick={() => setMediaPickerTarget('featured')}
                className="text-xs font-medium text-[#E7C65A] hover:underline"
              >
                {featuredImage ? 'Change' : 'Select Image'}
              </button>
            </div>
            {featuredImage ? (
              <div className="relative overflow-hidden rounded-xl border border-[#1b2844]">
                <img
                  src={featuredImage.url}
                  alt={featuredImage.alt_text || title}
                  className="aspect-[16/10] w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFeaturedImage(null);
                    markDirty();
                  }}
                  className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMediaPickerTarget('featured')}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#1d2b48] bg-[#060911]/60 py-8 text-xs text-[#A3B1C6] hover:border-[#D4AF37]/50"
              >
                <ImageIcon className="h-5 w-5 text-[#D4AF37]" />
                Choose Cover Photograph
              </button>
            )}
          </div>

          {/* Classification & Ordering */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F4F6FA]">Classification &amp; Visibility</h3>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Event Category</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  markDirty();
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              >
                {PORTFOLIO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Services Executed</label>
              <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-[#1d2b48] bg-[#060911] p-3">
                {SERVICES_CATALOG.map((srv) => {
                  const checked = servicesExecuted.includes(srv.shortTitle);
                  return (
                    <label
                      key={srv.slug}
                      className="flex cursor-pointer items-center gap-2.5 text-xs text-[#CBD5E1]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setServicesExecuted((prev) =>
                            e.target.checked
                              ? [...prev, srv.shortTitle]
                              : prev.filter((item) => item !== srv.shortTitle),
                          );
                          markDirty();
                        }}
                        className="h-4 w-4 accent-[#D4AF37]"
                      />
                      <span>{srv.shortTitle}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Sort Order</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(Number(e.target.value) || 0);
                    markDirty();
                  }}
                  className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => {
                      setIsFeatured(e.target.checked);
                      markDirty();
                    }}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  <Star className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Featured on Home</span>
                </label>
              </div>
            </div>
          </div>

          {/* Stage Showreel Metadata */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-[#F4F6FA]">Stage Showreel (Optional)</h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Reel Label</label>
              <input
                type="text"
                value={videoLabel}
                onChange={(e) => {
                  setVideoLabel(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. 90° Wrap LED Stage Reel"
                className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Duration</label>
              <input
                type="text"
                value={videoDuration}
                onChange={(e) => {
                  setVideoDuration(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. 01:45"
                className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#CBD5E1]">Showreel Poster</label>
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget('video-poster')}
                  className="text-[11px] text-[#E7C65A] hover:underline"
                >
                  {videoPoster ? 'Change' : 'Select'}
                </button>
              </div>
              {videoPoster && (
                <div className="relative mt-2 overflow-hidden rounded-lg border border-[#1d2b48]">
                  <img
                    src={videoPoster.url}
                    alt="Showreel poster"
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setVideoPoster(null);
                      markDirty();
                    }}
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SEO Fields */}
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-[#F4F6FA]">SEO Metadata</h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">SEO Title</label>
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
              <label className="block text-xs font-medium text-[#CBD5E1]">
                SEO Meta Description
              </label>
              <textarea
                rows={3}
                maxLength={320}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  markDirty();
                }}
                placeholder={summary || 'Search snippet description'}
                className="mt-1 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Media Picker */}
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
                  Portfolio Preview Ready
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
              Valid until{' '}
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
                ? 'Delete Portfolio Project?'
                : confirmAction === 'archive'
                  ? 'Archive This Project?'
                  : 'Move Project to Drafts?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
              {confirmAction === 'delete'
                ? 'This permanently removes this production case study from D1.'
                : confirmAction === 'archive'
                  ? 'Archived projects are hidden from the public portfolio and sitemap.'
                  : 'Unpublishing returns this project to Draft status.'}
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
