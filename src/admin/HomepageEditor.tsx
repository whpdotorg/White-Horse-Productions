import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Images,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Video,
} from 'lucide-react';
import type {
  HomepageAtomicSavePayload,
  HomepageContent,
  HomepageContentInput,
  HomepageFeaturedVideoSettings,
  HomepageImageSlot,
  HomepageServiceItem,
  ImageObjectPosition,
  MediaRecord,
  PostRecord,
} from '../../worker/types.ts';
import {
  DEFAULT_HOMEPAGE_IMAGE_FALLBACKS,
  IMAGE_POSITION_OPTIONS,
  getCollageFallback,
} from '../data/homepageDefaults.ts';
import {SERVICES_CATALOG, type ServiceItem} from '../data/services.ts';
import {getYouTubeThumbnailUrl, parseEmbeddedMediaUrl} from '../utils/embeddedMedia.ts';
import {formatEventDateRange} from '../utils/eventDate.ts';
import {adminApi} from './adminApi.ts';
import {MediaLibraryView} from './MediaLibraryView.tsx';

interface HomepageEditorProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type PanelId =
  | 'hero'
  | 'video'
  | 'intro'
  | 'vision'
  | 'why-us'
  | 'services'
  | 'works';

type PickerTarget =
  | {kind: 'hero-multi'}
  | {kind: 'video-thumb'}
  | {kind: 'intro-primary'}
  | {kind: 'intro-bg'}
  | {kind: 'vision-collage'; index: number}
  | {kind: 'why-us-collage'; index: number}
  | {kind: 'service-image'; slug: string};

const VISION_SLOT_LABELS = [
  '01 · Wide Background Frame',
  '02 · Large Circular Foreground',
  '03 · Asymmetric Edge Card',
];

const WHY_US_SLOT_LABELS = [
  '01 · Centre Landscape Photo',
  '02 · Upper-Right Circular Photo',
  '03 · Lower-Left Rounded Card',
];

function slotToInput(slot: HomepageImageSlot) {
  return {
    media_id: slot.media?.id ?? slot.media_id ?? null,
    alt_text: slot.alt_text,
    position: slot.position,
    removed: Boolean(slot.removed && !slot.media_id),
    ...(slot.default_key ? {default_key: slot.default_key} : {}),
  };
}

function toVideoPayload(video: HomepageFeaturedVideoSettings) {
  return {
    enabled: video.enabled,
    video_url: video.video_url.trim(),
    heading: video.heading,
    description: video.description,
    thumbnail_media_id: video.thumbnail_media?.id ?? video.thumbnail_media_id ?? null,
    thumbnail_alt: video.thumbnail_alt,
    show_play_button: video.show_play_button,
  };
}

function toHomepagePayload(content: HomepageContent): HomepageContentInput {
  return {
    hero: {...content.hero},
    intro: {
      eyebrow: content.intro.eyebrow,
      heading: content.intro.heading,
      description: content.intro.description,
      supporting_text: content.intro.supporting_text,
      motto: content.intro.motto,
      cta_label: content.intro.cta_label,
      cta_href: content.intro.cta_href,
      primary_image: slotToInput(content.intro.primary_image),
      background_image: slotToInput(content.intro.background_image),
    },
    vision: {
      heading: content.vision.heading,
      description: content.vision.description,
      supporting_text: content.vision.supporting_text,
      collage: content.vision.collage.map(slotToInput),
    },
    why_us: {
      heading: content.why_us.heading,
      description: content.why_us.description,
      strengths: content.why_us.strengths.map((s, idx) => ({
        ...s,
        number: String(idx + 1).padStart(2, '0'),
      })),
      collage: content.why_us.collage.map(slotToInput),
    },
    services: {
      enabled: content.services.enabled,
      eyebrow: content.services.eyebrow,
      heading: content.services.heading,
      description: content.services.description,
      items: content.services.items.map((item) => ({
        slug: item.slug,
        enabled: item.enabled,
        description_override: item.description_override,
        image: slotToInput(item.image),
      })),
    },
    featured_works: {
      enabled: content.featured_works.enabled,
      eyebrow: content.featured_works.eyebrow,
      heading: content.featured_works.heading,
      description: content.featured_works.description,
      view_all_label: content.featured_works.view_all_label,
      post_ids: content.featured_works.post_ids,
    },
  };
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

function getPostLeadUrl(post: PostRecord): string | null {
  return post.gallery?.[0]?.url || post.featured_image?.url || null;
}

interface ImageSlotControlProps {
  label: string;
  hint?: string;
  slot: HomepageImageSlot;
  aspectClass?: string;
  fallbackUrl?: string | null;
  onPick: () => void;
  onRemove: () => void;
  onRestoreDefault?: () => void;
  onAltChange: (alt: string) => void;
  onPositionChange: (pos: ImageObjectPosition) => void;
  headerActions?: React.ReactNode;
}

const ImageSlotControl: React.FC<ImageSlotControlProps> = ({
  label,
  hint,
  slot,
  aspectClass = 'aspect-[16/10]',
  fallbackUrl,
  onPick,
  onRemove,
  onRestoreDefault,
  onAltChange,
  onPositionChange,
  headerActions,
}) => {
  const activeUrl = slot.url;
  const canRestore = Boolean(fallbackUrl && (slot.removed || (!slot.is_default && slot.media_id)));

  return (
    <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#F4F6FA]">{label}</p>
          {hint && <p className="mt-0.5 text-[11px] text-[#6C7C96]">{hint}</p>}
        </div>
        {headerActions && <div className="flex items-center gap-1">{headerActions}</div>}
      </div>

      <div className={`relative overflow-hidden rounded-lg border border-[#1b2844] bg-[#060911] ${aspectClass}`}>
        {activeUrl ? (
          <>
            <img
              src={activeUrl}
              alt={slot.alt_text || label}
              style={{objectPosition: slot.position || 'center'}}
              className="h-full w-full object-cover"
            />
            {slot.missing_media && (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-rose-950/95 px-2 py-0.5 text-[10px] font-medium text-rose-200 ring-1 ring-rose-500/50">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Missing media ({slot.media_id})
              </span>
            )}
            {slot.is_default && !slot.missing_media && (
              <span className="absolute right-2 bottom-2 rounded bg-[#060911]/90 px-2 py-0.5 text-[10px] font-medium text-[#E7C65A] ring-1 ring-[#D4AF37]/30">
                Default photo
              </span>
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-[#6C7C96]">
            <ImageIcon className="h-5 w-5 text-[#33466c]" aria-hidden="true" />
            <span>
              {slot.missing_media
                ? `Missing Media Library asset (${slot.media_id}). Replace or remove it.`
                : slot.removed
                  ? 'Image removed from this slot.'
                  : 'No image selected.'}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onPick}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3 text-[11px] font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/15"
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {activeUrl ? 'Replace' : 'Select / Upload'}
        </button>
        {activeUrl && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 px-2.5 text-[11px] text-rose-300 transition-colors hover:bg-rose-950/40"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Remove
          </button>
        )}
        {canRestore && onRestoreDefault && (
          <button
            type="button"
            onClick={onRestoreDefault}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1d2b48] px-2.5 text-[11px] text-[#A3B1C6] transition-colors hover:text-[#F4F6FA]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Restore Default
          </button>
        )}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-medium uppercase tracking-wider text-[#6C7C96]">
            Alt Text
          </label>
          <input
            type="text"
            maxLength={240}
            value={slot.alt_text}
            onChange={(e) => onAltChange(e.target.value)}
            placeholder="Describe image for accessibility"
            className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] placeholder-[#4e5f7a] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-[#6C7C96]">
            Position
          </label>
          <select
            value={slot.position || 'center'}
            onChange={(e) => onPositionChange(e.target.value as ImageObjectPosition)}
            className="mt-1 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-2 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
          >
            {IMAGE_POSITION_OPTIONS.map((opt: {value: ImageObjectPosition; label: string}) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({checked, onChange, label}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
      checked ? 'border-[#D4AF37] bg-[#D4AF37]' : 'border-[#2d3f63] bg-[#060911]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
        checked ? 'translate-x-6 bg-[#060911]' : 'translate-x-1 bg-[#6C7C96]'
      }`}
    />
  </button>
);

export const HomepageEditor: React.FC<HomepageEditorProps> = ({onNotify, onDirtyChange}) => {
  const [content, setContentState] = useState<HomepageContent | null>(null);
  const [heroMedia, setHeroMedia] = useState<MediaRecord[]>([]);
  const [video, setVideoState] = useState<HomepageFeaturedVideoSettings | null>(null);
  const [publishedPosts, setPublishedPosts] = useState<PostRecord[]>([]);
  const setContent = useCallback(
    (updater: HomepageContent | null | ((prev: HomepageContent) => HomepageContent)) => {
      setContentState((prev) => {
        if (typeof updater === 'function') {
          if (!prev) return prev;
          return updater(prev);
        }
        return updater;
      });
    },
    [],
  );
  const setVideo = useCallback(
    (
      updater:
        | HomepageFeaturedVideoSettings
        | null
        | ((prev: HomepageFeaturedVideoSettings) => HomepageFeaturedVideoSettings),
    ) => {
      setVideoState((prev) => {
        if (typeof updater === 'function') {
          if (!prev) return prev;
          return updater(prev);
        }
        return updater;
      });
    },
    [],
  );
  const [loadingHomepage, setLoadingHomepage] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [homepageError, setHomepageError] = useState<string | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [homepageLoaded, setHomepageLoaded] = useState(false);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewThumbStage, setPreviewThumbStage] = useState<'maxres' | 'hq' | 'none'>('maxres');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [workSearch, setWorkSearch] = useState('');
  const [openPanels, setOpenPanels] = useState<Record<PanelId, boolean>>({
    hero: true,
    video: false,
    intro: false,
    vision: false,
    'why-us': false,
    services: false,
    works: false,
  });

  const savingRef = useRef(false);
  const homepageUpdatedAtRef = useRef<string | null | undefined>(undefined);
  const heroUpdatedAtRef = useRef<string | null | undefined>(undefined);
  const videoUpdatedAtRef = useRef<string | null | undefined>(undefined);
  const baselineHomepageRef = useRef<string | null>(null);
  const baselineHeroIdsRef = useRef<string | null>(null);
  const baselineVideoRef = useRef<string | null>(null);

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const markDirty = useCallback(
    (next: boolean) => {
      setDirty(next);
      onDirtyChange?.(next);
    },
    [onDirtyChange],
  );

  const syncDirtyFromBaselines = useCallback(
    (
      nextContent: HomepageContent | null,
      nextHero: MediaRecord[],
      nextVideo: HomepageFeaturedVideoSettings | null,
    ) => {
      if (
        !nextContent ||
        !nextVideo ||
        baselineHomepageRef.current === null ||
        baselineHeroIdsRef.current === null ||
        baselineVideoRef.current === null
      ) {
        return;
      }
      const hpDirty = JSON.stringify(toHomepagePayload(nextContent)) !== baselineHomepageRef.current;
      const heroDirty = JSON.stringify(nextHero.map((m) => m.id)) !== baselineHeroIdsRef.current;
      const videoDirty = JSON.stringify(toVideoPayload(nextVideo)) !== baselineVideoRef.current;
      markDirty(hpDirty || heroDirty || videoDirty);
    },
    [markDirty],
  );

  useEffect(() => {
    syncDirtyFromBaselines(content, heroMedia, video);
  }, [content, heroMedia, video, syncDirtyFromBaselines]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const loadHomepageData = useCallback(async () => {
    setLoadingHomepage(true);
    setHomepageError(null);
    setHomepageLoaded(false);
    homepageUpdatedAtRef.current = undefined;
    heroUpdatedAtRef.current = undefined;
    videoUpdatedAtRef.current = undefined;
    try {
      const hpRes = await adminApi.getHomepage();
      if (!isMountedRef.current) return;
      const hp = hpRes.homepage;
      if (!hp || typeof hp !== 'object' || !hp.featured_video) {
        throw new Error('Server returned an incomplete homepage response.');
      }
      const nextHero = Array.isArray(hp.hero_media) ? hp.hero_media : [];
      const nextVideo = hp.featured_video;
      setContent(hp);
      setHeroMedia(nextHero);
      setVideo(nextVideo);
      homepageUpdatedAtRef.current = hp.updated_at ?? null;
      heroUpdatedAtRef.current = hp.hero_media_updated_at ?? null;
      videoUpdatedAtRef.current = nextVideo.updated_at ?? null;
      baselineHomepageRef.current = JSON.stringify(toHomepagePayload(hp));
      baselineHeroIdsRef.current = JSON.stringify(nextHero.map((m) => m.id));
      baselineVideoRef.current = JSON.stringify(toVideoPayload(nextVideo));
      setHomepageLoaded(true);
      markDirty(false);
    } catch (err) {
      if (!isMountedRef.current) return;
      const msg = err instanceof Error ? err.message : 'Unable to load homepage settings.';
      setContent(null);
      setHeroMedia([]);
      setVideo(null);
      baselineHomepageRef.current = null;
      baselineHeroIdsRef.current = null;
      baselineVideoRef.current = null;
      setHomepageError(msg);
      markDirty(false);
      onNotify(msg, 'error');
    } finally {
      if (isMountedRef.current) setLoadingHomepage(false);
    }
  }, [markDirty, onNotify]);

  const loadPostsData = useCallback(async () => {
    setLoadingPosts(true);
    setPostsError(null);
    setPostsLoaded(false);
    try {
      const postsRes = await adminApi.listPosts({status: 'published', limit: 100});
      if (!isMountedRef.current) return;
      setPublishedPosts(Array.isArray(postsRes.posts) ? postsRes.posts : []);
      setPostsLoaded(true);
    } catch (err) {
      if (!isMountedRef.current) return;
      const msg =
        err instanceof Error ? err.message : 'Unable to load published Works articles.';
      setPublishedPosts([]);
      setPostsError(msg);
      onNotify(msg, 'error');
    } finally {
      if (isMountedRef.current) setLoadingPosts(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadHomepageData();
    void loadPostsData();
    return () => {
      onDirtyChange?.(false);
    };
  }, [loadHomepageData, loadPostsData, onDirtyChange]);

  const tokensReady =
    homepageUpdatedAtRef.current !== undefined &&
    heroUpdatedAtRef.current !== undefined &&
    videoUpdatedAtRef.current !== undefined;
  const isReady = Boolean(homepageLoaded && postsLoaded && content && video && tokensReady);

  const dirtySections = useMemo(() => {
    if (
      !isReady ||
      !content ||
      !video ||
      baselineHomepageRef.current === null ||
      baselineHeroIdsRef.current === null ||
      baselineVideoRef.current === null
    ) {
      return {homepage: false, hero_media: false, featured_video: false};
    }
    return {
      homepage: JSON.stringify(toHomepagePayload(content)) !== baselineHomepageRef.current,
      hero_media: JSON.stringify(heroMedia.map((m) => m.id)) !== baselineHeroIdsRef.current,
      featured_video: JSON.stringify(toVideoPayload(video)) !== baselineVideoRef.current,
    };
  }, [isReady, content, heroMedia, video]);

  const parsedYouTube = useMemo(() => {
    const trimmed = video?.video_url.trim() || '';
    if (!trimmed) return null;
    const parsed = parseEmbeddedMediaUrl(trimmed);
    return parsed && parsed.provider === 'youtube' ? parsed : null;
  }, [video?.video_url]);

  const videoUrlInvalid = Boolean(video?.video_url.trim() && !parsedYouTube);

  useEffect(() => {
    setPreviewPlaying(false);
    setPreviewThumbStage('maxres');
  }, [parsedYouTube?.external_id, video?.thumbnail_url]);

  const togglePanel = (id: PanelId) => {
    setOpenPanels((prev) => ({...prev, [id]: !prev[id]}));
  };

  const allExpanded = Object.values(openPanels).every(Boolean);
  const handleToggleAllPanels = () => {
    const next = !allExpanded;
    setOpenPanels({
      hero: next,
      video: next,
      intro: next,
      vision: next,
      'why-us': next,
      services: next,
      works: next,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    if (!isReady || !content || !video || !tokensReady) {
      onNotify(
        'Homepage data is not fully loaded yet. Reload the editor before saving.',
        'error',
      );
      return;
    }

    const payload: HomepageAtomicSavePayload = {};
    if (dirtySections.homepage) {
      payload.homepage = toHomepagePayload(content);
      payload.expected_updated_at = homepageUpdatedAtRef.current;
    }
    if (dirtySections.hero_media) {
      payload.hero_media_ids = heroMedia.map((m) => m.id);
      payload.expected_hero_media_updated_at = heroUpdatedAtRef.current;
    }
    if (dirtySections.featured_video) {
      setVideoError(null);
      if (video.video_url.trim() && !parsedYouTube) {
        const msg =
          'Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).';
        setVideoError(msg);
        setOpenPanels((prev) => ({...prev, video: true}));
        onNotify(msg, 'error');
        return;
      }
      if (video.enabled && !video.video_url.trim()) {
        const msg = 'Add a valid YouTube URL before enabling the featured video section.';
        setVideoError(msg);
        setOpenPanels((prev) => ({...prev, video: true}));
        onNotify(msg, 'error');
        return;
      }
      payload.featured_video = toVideoPayload(video);
      payload.expected_featured_video_updated_at = videoUpdatedAtRef.current;
    }

    if (!payload.homepage && !payload.hero_media_ids && !payload.featured_video) {
      onNotify('No homepage changes to save.', 'success');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const res = await adminApi.saveHomepageBatch(payload);
      const fresh = res.homepage;
      const freshHero = Array.isArray(fresh.hero_media) ? fresh.hero_media : [];
      const freshVideo = fresh.featured_video;
      setContent(fresh);
      setHeroMedia(freshHero);
      setVideo(freshVideo);
      homepageUpdatedAtRef.current = fresh.updated_at ?? null;
      heroUpdatedAtRef.current = fresh.hero_media_updated_at ?? null;
      videoUpdatedAtRef.current = freshVideo.updated_at ?? null;
      baselineHomepageRef.current = JSON.stringify(toHomepagePayload(fresh));
      baselineHeroIdsRef.current = JSON.stringify(freshHero.map((m) => m.id));
      baselineVideoRef.current = JSON.stringify(toVideoPayload(freshVideo));
      markDirty(false);
      onNotify(
        res.savedSections.length > 0
          ? `Homepage saved and published (${res.savedSections.join(', ')}).`
          : 'Homepage saved and published.',
        'success',
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to save homepage changes.',
        'error',
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const applySingleMediaSelection = (media: MediaRecord) => {
    if (!pickerTarget || !isReady) return;
    if (pickerTarget.kind === 'video-thumb') {
      setVideo((prev) => ({
        ...prev,
        thumbnail_media_id: media.id,
        thumbnail_media: media,
        thumbnail_url: media.url,
        thumbnail_alt: prev.thumbnail_alt || media.alt_text || '',
      }));
    } else if (pickerTarget.kind === 'intro-primary') {
      setContent((prev) => ({
        ...prev,
        intro: {
          ...prev.intro,
          primary_image: {
            ...prev.intro.primary_image,
            media_id: media.id,
            media,
            url: media.url,
            alt_text: prev.intro.primary_image.alt_text || media.alt_text || media.filename,
            removed: false,
            is_default: false,
            missing_media: false,
          },
        },
      }));
    } else if (pickerTarget.kind === 'intro-bg') {
      setContent((prev) => ({
        ...prev,
        intro: {
          ...prev.intro,
          background_image: {
            ...prev.intro.background_image,
            media_id: media.id,
            media,
            url: media.url,
            alt_text: prev.intro.background_image.alt_text || media.alt_text || media.filename,
            removed: false,
            is_default: false,
            missing_media: false,
          },
        },
      }));
    } else if (pickerTarget.kind === 'vision-collage') {
      const idx = pickerTarget.index;
      setContent((prev) => ({
        ...prev,
        vision: {
          ...prev.vision,
          collage: prev.vision.collage.map((slot, i) =>
            i === idx
              ? {
                  ...slot,
                  media_id: media.id,
                  media,
                  url: media.url,
                  alt_text: slot.alt_text || media.alt_text || media.filename,
                  removed: false,
                  is_default: false,
                  missing_media: false,
                }
              : slot,
          ),
        },
      }));
    } else if (pickerTarget.kind === 'why-us-collage') {
      const idx = pickerTarget.index;
      setContent((prev) => ({
        ...prev,
        why_us: {
          ...prev.why_us,
          collage: prev.why_us.collage.map((slot, i) =>
            i === idx
              ? {
                  ...slot,
                  media_id: media.id,
                  media,
                  url: media.url,
                  alt_text: slot.alt_text || media.alt_text || media.filename,
                  removed: false,
                  is_default: false,
                  missing_media: false,
                }
              : slot,
          ),
        },
      }));
    } else if (pickerTarget.kind === 'service-image') {
      const targetSlug = pickerTarget.slug;
      setContent((prev) => ({
        ...prev,
        services: {
          ...prev.services,
          items: prev.services.items.map((item) =>
            item.slug === targetSlug
              ? {
                  ...item,
                  image: {
                    ...item.image,
                    media_id: media.id,
                    media,
                    url: media.url,
                    alt_text: item.image.alt_text || media.alt_text || item.title,
                    removed: false,
                    is_default: false,
                    missing_media: false,
                  },
                }
              : item,
          ),
        },
      }));
    }
    setPickerTarget(null);
    markDirty(true);
  };

  const applyHeroMultiSelection = (mediaItems: MediaRecord[]) => {
    setHeroMedia((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const added = mediaItems.filter((m) => !seen.has(m.id));
      return [...prev, ...added].slice(0, 20);
    });
    setPickerTarget(null);
    markDirty(true);
  };

  const remainingServices = useMemo<ServiceItem[]>(() => {
    if (!content) return [];
    const used = new Set(content.services.items.map((i) => i.slug));
    return SERVICES_CATALOG.filter((s: ServiceItem) => !used.has(s.slug));
  }, [content]);

  const addServiceToHomepage = (slug: string) => {
    const srv = SERVICES_CATALOG.find((s: ServiceItem) => s.slug === slug);
    if (!srv) return;
    const nextItem: HomepageServiceItem = {
      slug: srv.slug,
      enabled: true,
      description_override: '',
      title: srv.title,
      short_title: srv.shortTitle,
      default_description: srv.summary,
      resolved_description: srv.summary,
      image: {
        media_id: null,
        alt_text: srv.imageAlt,
        position: 'center',
        removed: false,
        media: null,
        url: srv.image,
        is_default: true,
      },
    };
    setContent((prev) => ({
      ...prev,
      services: {
        ...prev.services,
        items: [...prev.services.items, nextItem],
      },
    }));
    markDirty(true);
  };

  const publishedPostMap = useMemo(
    () => new Map(publishedPosts.map((p) => [p.id, p])),
    [publishedPosts],
  );

  const selectedWorksPosts = useMemo(() => {
    if (!content) return [];
    return content.featured_works.post_ids
      .map((id) => publishedPostMap.get(id) ?? content.featured_works.posts.find((p) => p.id === id))
      .filter((p): p is PostRecord => Boolean(p));
  }, [content, publishedPostMap]);

  const availableWorksPosts = useMemo(() => {
    if (!content) return [];
    const chosen = new Set(content.featured_works.post_ids);
    const q = workSearch.trim().toLowerCase();
    return publishedPosts.filter((p) => {
      if (chosen.has(p.id)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.categories.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [publishedPosts, content, workSearch]);

  const canSave = isReady && tokensReady && !saving && dirty;
  const dirtySectionLabels = [
    dirtySections.homepage ? 'Homepage Content' : null,
    dirtySections.hero_media ? 'Hero Carousel' : null,
    dirtySections.featured_video ? 'Featured Video' : null,
  ].filter((v): v is string => Boolean(v));

  if (loadingHomepage || loadingPosts) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 animate-pulse rounded-lg bg-[#0b1120]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />
        <p className="text-xs text-[#8fa0b8]">
          Loading persisted homepage settings and published Works...
        </p>
      </div>
    );
  }

  if (homepageError || postsError || !isReady || !content || !video) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-[#0b1120] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
          <div className="min-w-0 space-y-3">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Unable to load Homepage Editor
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Editing and saving are disabled until all persisted homepage data and concurrency
                tokens load cleanly. No default content has been substituted.
              </p>
            </div>
            {homepageError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                <strong className="font-semibold text-rose-100">Homepage data:</strong>{' '}
                {homepageError}
              </div>
            )}
            {postsError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                <strong className="font-semibold text-rose-100">Published Works:</strong>{' '}
                {postsError}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {homepageError && (
                <button
                  type="button"
                  onClick={() => void loadHomepageData()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Homepage
                </button>
              )}
              {postsError && (
                <button
                  type="button"
                  onClick={() => void loadPostsData()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#060911] px-4 text-xs font-semibold text-[#E7C65A] hover:bg-[#D4AF37]/15"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Works
                </button>
              )}
              {!homepageError && !postsError && (
                <button
                  type="button"
                  onClick={() => {
                    void loadHomepageData();
                    void loadPostsData();
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-4 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reload Editor
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const videoThumbPreviewUrl =
    video.thumbnail_url ||
    (parsedYouTube
      ? previewThumbStage === 'maxres'
        ? `https://i.ytimg.com/vi/${encodeURIComponent(parsedYouTube.external_id)}/maxresdefault.jpg`
        : previewThumbStage === 'hq'
          ? getYouTubeThumbnailUrl(parsedYouTube.external_id)
          : null
      : null);

  const renderPanelHeader = (
    id: PanelId,
    label: string,
    description: string,
    badge?: React.ReactNode,
  ) => {
    const isOpen = openPanels[id];
    return (
      <button
        type="button"
        onClick={() => togglePanel(id)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#10192e]/40 sm:px-6 sm:py-5"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-2xl">
              {label}
            </h2>
            {badge}
          </div>
          <p className="mt-1 text-xs text-[#8fa0b8]">{description}</p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-[#D4AF37] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#1b2844] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Central Page Editor
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            Homepage
          </h1>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Manage all copy, hero carousel, featured video, image collages, services, and featured
            works shown at <span className="font-mono text-[#E7C65A]">/</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleAllPanels}
            className="inline-flex h-10 items-center rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3.5 text-xs font-medium text-[#A3B1C6] hover:text-[#F4F6FA]"
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
          >
            Preview Homepage <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="submit"
            disabled={!canSave}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Saved'}
          </button>
        </div>
      </div>

      {/* A. HERO SECTION */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'hero',
          'A. Hero Section',
          'Main headline lines, description, call-to-action buttons, and layered hero gallery.',
          <span className="rounded-md bg-[#10192e] px-2 py-0.5 font-mono text-[10px] text-[#E7C65A]">
            {heroMedia.length} slide{heroMedia.length === 1 ? '' : 's'}
          </span>,
        )}
        {openPanels.hero && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Headline Line 1 <span className="font-normal text-[#6C7C96]">(White)</span>
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={content.hero.headline_line_1}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, headline_line_1: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Headline Line 2 <span className="font-normal text-[#D4AF37]">(Gold)</span>
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={content.hero.headline_line_2}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, headline_line_2: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-sm text-[#E7C65A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Supporting Description
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={content.hero.description}
                onChange={(e) => {
                  setContent((prev) => ({
                    ...prev,
                    hero: {...prev.hero, description: e.target.value},
                  }));
                  markDirty(true);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C65A]">
                  Primary CTA (Gold Button)
                </p>
                <input
                  type="text"
                  maxLength={60}
                  value={content.hero.primary_cta_label}
                  placeholder="Discuss Your Event"
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, primary_cta_label: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={200}
                  value={content.hero.primary_cta_href}
                  placeholder="/contact"
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, primary_cta_href: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#CBD5E1] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A3B1C6]">
                  Secondary CTA (Outlined Button)
                </p>
                <input
                  type="text"
                  maxLength={60}
                  value={content.hero.secondary_cta_label}
                  placeholder="Explore Our Services"
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, secondary_cta_label: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={200}
                  value={content.hero.secondary_cta_href}
                  placeholder="/services"
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      hero: {...prev.hero, secondary_cta_href: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#CBD5E1] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Hero Carousel Images */}
            <div className="rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FA]">
                    <Images className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                    Hero Carousel Photographs
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6C7C96]">
                    Layered images displayed beneath the hero headline. Stored in your Media
                    Library.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerTarget({kind: 'hero-multi'})}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/15"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add from Media Library
                </button>
              </div>

              {heroMedia.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-[#243456] px-4 py-6 text-center text-xs text-[#6C7C96]">
                  No hero carousel images selected. The hero remains clean and typography-led until
                  you add photographs.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {heroMedia.map((media, idx) => (
                    <div
                      key={media.id}
                      className="flex flex-col overflow-hidden rounded-lg border border-[#1b2844] bg-[#060911]"
                    >
                      <div className="relative aspect-[16/10] bg-[#060911]">
                        <img
                          src={media.url}
                          alt={media.alt_text || media.filename}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2 left-2 rounded bg-[#060911]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#E7C65A]">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-2.5">
                        <p className="truncate text-[11px] text-[#CBD5E1]">{media.filename}</p>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              setHeroMedia((prev) => moveItem(prev, idx, idx - 1));
                              markDirty(true);
                            }}
                            aria-label="Move slide earlier"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === heroMedia.length - 1}
                            onClick={() => {
                              setHeroMedia((prev) => moveItem(prev, idx, idx + 1));
                              markDirty(true);
                            }}
                            aria-label="Move slide later"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHeroMedia((prev) => prev.filter((item) => item.id !== media.id));
                              markDirty(true);
                            }}
                            aria-label="Remove from hero carousel"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-rose-300 hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* B. FEATURED VIDEO */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'video',
          'B. Featured Video',
          'YouTube showcase directly beneath the hero, with custom thumbnail and play-button overlay.',
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
              video.enabled && parsedYouTube
                ? 'bg-emerald-950/60 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-[#10192e] text-[#6C7C96]'
            }`}
          >
            {video.enabled && parsedYouTube ? 'Visible' : 'Hidden'}
          </span>,
        )}
        {openPanels.video && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1d2b48] bg-[#070b15] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Video className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-[#F4F6FA]">
                    Display Featured Video Section
                  </p>
                  <p className="text-[11px] text-[#6C7C96]">
                    When disabled or empty, the section collapses cleanly with no gap.
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={video.enabled}
                label="Enable featured video section"
                onChange={() => {
                  setVideoError(null);
                  setVideo((prev) => ({...prev, enabled: !prev.enabled}));
                  markDirty(true);
                }}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    YouTube Video URL
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="url"
                      placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                      value={video.video_url}
                      onChange={(e) => {
                        setVideo((prev) => ({...prev, video_url: e.target.value}));
                        if (videoError) setVideoError(null);
                        markDirty(true);
                      }}
                      className={`h-10 min-w-0 flex-1 rounded-lg border bg-[#060911] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:outline-none ${
                        videoUrlInvalid || videoError
                          ? 'border-rose-500/70'
                          : 'border-[#1d2b48] focus:border-[#D4AF37]'
                      }`}
                    />
                    {video.video_url && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideo((prev) => ({
                            ...prev,
                            enabled: false,
                            video_url: '',
                            youtube_id: null,
                            embed_url: null,
                          }));
                          setVideoError(null);
                          markDirty(true);
                        }}
                        aria-label="Clear YouTube URL"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#060911] text-[#A3B1C6] hover:border-rose-500/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {(videoUrlInvalid || videoError) && (
                    <p className="mt-1.5 text-[11px] text-rose-300">
                      {videoError ||
                        'Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Section Heading <span className="font-normal text-[#6C7C96]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="Our Work in Motion"
                    value={video.heading}
                    onChange={(e) => {
                      setVideo((prev) => ({...prev, heading: e.target.value}));
                      markDirty(true);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Short Description <span className="font-normal text-[#6C7C96]">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={320}
                    value={video.description}
                    onChange={(e) => {
                      setVideo((prev) => ({...prev, description: e.target.value}));
                      markDirty(true);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#1d2b48] bg-[#070b15] px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-[#CBD5E1]">Play-Button Overlay</p>
                    <p className="text-[11px] text-[#6C7C96]">
                      Shows the centered gold play button before click-to-play.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={video.show_play_button}
                    label="Show play button overlay"
                    onChange={() => {
                      setVideo((prev) => ({...prev, show_play_button: !prev.show_play_button}));
                      markDirty(true);
                    }}
                  />
                </div>

                <div className="space-y-2.5 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#CBD5E1]">
                        Custom Thumbnail{' '}
                        <span className="font-normal text-[#6C7C96]">(optional)</span>
                      </p>
                      <p className="text-[11px] text-[#6C7C96]">
                        Overrides the default YouTube thumbnail with a Media Library image.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPickerTarget({kind: 'video-thumb'})}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3 text-[11px] font-medium text-[#E7C65A]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {video.thumbnail_url ? 'Replace' : 'Select / Upload'}
                      </button>
                      {video.thumbnail_url && (
                        <button
                          type="button"
                          onClick={() => {
                            setVideo((prev) => ({
                              ...prev,
                              thumbnail_media_id: null,
                              thumbnail_media: null,
                              thumbnail_url: null,
                              thumbnail_alt: '',
                            }));
                            markDirty(true);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 px-2.5 text-[11px] text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  {video.thumbnail_url && (
                    <input
                      type="text"
                      maxLength={240}
                      value={video.thumbnail_alt}
                      onChange={(e) => {
                        setVideo((prev) => ({...prev, thumbnail_alt: e.target.value}));
                        markDirty(true);
                      }}
                      placeholder="Thumbnail alt text"
                      className="h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#CBD5E1]">Live Video Preview</span>
                  {parsedYouTube && (
                    <span className="font-mono text-[11px] text-[#6C7C96]">
                      ID: {parsedYouTube.external_id}
                    </span>
                  )}
                </div>
                <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#060911] p-1 ring-1 ring-[#1b2844]">
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#060911]">
                    {parsedYouTube ? (
                      previewPlaying ? (
                        <iframe
                          src={`${parsedYouTube.embed_url}${parsedYouTube.embed_url.includes('?') ? '&' : '?'}autoplay=1&playsinline=1`}
                          title="Homepage Featured Video Preview"
                          className="absolute inset-0 h-full w-full border-0"
                          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewPlaying(true)}
                          aria-label="Play video preview"
                          className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-[#060911]"
                        >
                          {videoThumbPreviewUrl ? (
                            <img
                              src={videoThumbPreviewUrl}
                              alt={video.thumbnail_alt || 'Video preview thumbnail'}
                              onLoad={(e) => {
                                if (
                                  !video.thumbnail_url &&
                                  previewThumbStage === 'maxres' &&
                                  e.currentTarget.naturalWidth > 0 &&
                                  e.currentTarget.naturalWidth <= 120
                                ) {
                                  setPreviewThumbStage('hq');
                                }
                              }}
                              onError={() => {
                                if (!video.thumbnail_url) {
                                  setPreviewThumbStage((prev) =>
                                    prev === 'maxres' ? 'hq' : 'none',
                                  );
                                }
                              }}
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          ) : (
                            <Film className="h-10 w-10 text-[#D4AF37]/45" aria-hidden="true" />
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-[#060911]/30 transition-colors duration-300 group-hover:bg-[#060911]/20"
                          />
                          {video.show_play_button && (
                            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5">
                              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E7C65A]/90 bg-[#060911]/70 text-[#E7C65A] shadow-[0_12px_32px_rgba(0,0,0,0.7),0_0_20px_rgba(212,175,55,0.2)] backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-[#F5DC86] group-hover:text-[#F5DC86] group-hover:shadow-[0_14px_36px_rgba(0,0,0,0.75),0_0_32px_rgba(212,175,55,0.4)]">
                                <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                              </span>
                              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F4F6FA] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                                Watch Video
                              </span>
                            </div>
                          )}
                        </button>
                      )
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                        <Film className="h-8 w-8 text-[#D4AF37]/40" aria-hidden="true" />
                        <p className="mt-2.5 text-xs text-[#6C7C96]">
                          Paste a valid YouTube URL to preview it here.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* C. INTRODUCTION / COMPANY OVERVIEW */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'intro',
          'C. Introduction / Company Overview',
          'Eyebrow, section heading, main copy, company motto, optional CTA, and dual layered photos.',
        )}
        {openPanels.intro && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow Text</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={content.intro.eyebrow}
                    onChange={(e) => {
                      setContent((prev) => ({
                        ...prev,
                        intro: {...prev.intro, eyebrow: e.target.value},
                      }));
                      markDirty(true);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={content.intro.heading}
                    onChange={(e) => {
                      setContent((prev) => ({
                        ...prev,
                        intro: {...prev.intro, heading: e.target.value},
                      }));
                      markDirty(true);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Main Description
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={content.intro.description}
                    onChange={(e) => {
                      setContent((prev) => ({
                        ...prev,
                        intro: {...prev.intro, description: e.target.value},
                      }));
                      markDirty(true);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Supporting Paragraph
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1500}
                    value={content.intro.supporting_text}
                    onChange={(e) => {
                      setContent((prev) => ({
                        ...prev,
                        intro: {...prev.intro, supporting_text: e.target.value},
                      }));
                      markDirty(true);
                    }}
                    className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Company Motto <span className="font-normal text-[#D4AF37]">(highlighted gold)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={content.intro.motto}
                    onChange={(e) => {
                      setContent((prev) => ({
                        ...prev,
                        intro: {...prev.intro, motto: e.target.value},
                      }));
                      markDirty(true);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs font-semibold text-[#E7C65A] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      CTA Label <span className="font-normal text-[#6C7C96]">(optional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="e.g. Discuss Your Event"
                      value={content.intro.cta_label}
                      onChange={(e) => {
                        setContent((prev) => ({
                          ...prev,
                          intro: {...prev.intro, cta_label: e.target.value},
                        }));
                        markDirty(true);
                      }}
                      className="mt-1.5 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      CTA Destination <span className="font-normal text-[#6C7C96]">(optional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="/contact"
                      value={content.intro.cta_href}
                      onChange={(e) => {
                        setContent((prev) => ({
                          ...prev,
                          intro: {...prev.intro, cta_href: e.target.value},
                        }));
                        markDirty(true);
                      }}
                      className="mt-1.5 h-9 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#CBD5E1] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-6">
                <ImageSlotControl
                  label="Circular Foreground Photograph"
                  hint="Main focal image framed in gold ring."
                  slot={content.intro.primary_image}
                  aspectClass="aspect-square max-w-[260px]"
                  fallbackUrl={DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_primary.url}
                  onPick={() => setPickerTarget({kind: 'intro-primary'})}
                  onRemove={() => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        primary_image: {
                          ...prev.intro.primary_image,
                          media_id: null,
                          media: null,
                          url: null,
                          removed: true,
                          is_default: false,
                          missing_media: false,
                        },
                      },
                    }));
                    markDirty(true);
                  }}
                  onRestoreDefault={() => {
                    const fb = DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_primary;
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        primary_image: {
                          media_id: null,
                          default_key: fb.key,
                          media: null,
                          url: fb.url,
                          alt_text: fb.alt_text,
                          position: fb.position,
                          removed: false,
                          is_default: true,
                          missing_media: false,
                        },
                      },
                    }));
                    markDirty(true);
                  }}
                  onAltChange={(alt) => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        primary_image: {...prev.intro.primary_image, alt_text: alt},
                      },
                    }));
                    markDirty(true);
                  }}
                  onPositionChange={(pos) => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        primary_image: {...prev.intro.primary_image, position: pos},
                      },
                    }));
                    markDirty(true);
                  }}
                />

                <ImageSlotControl
                  label="Supporting Background Photograph"
                  hint="Subtle rectangular photo layered behind the circular frame."
                  slot={content.intro.background_image}
                  aspectClass="aspect-[4/3] max-w-[320px]"
                  fallbackUrl={DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_background.url}
                  onPick={() => setPickerTarget({kind: 'intro-bg'})}
                  onRemove={() => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        background_image: {
                          ...prev.intro.background_image,
                          media_id: null,
                          media: null,
                          url: null,
                          removed: true,
                          is_default: false,
                          missing_media: false,
                        },
                      },
                    }));
                    markDirty(true);
                  }}
                  onRestoreDefault={() => {
                    const fb = DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_background;
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        background_image: {
                          media_id: null,
                          default_key: fb.key,
                          media: null,
                          url: fb.url,
                          alt_text: fb.alt_text,
                          position: fb.position,
                          removed: false,
                          is_default: true,
                          missing_media: false,
                        },
                      },
                    }));
                    markDirty(true);
                  }}
                  onAltChange={(alt) => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        background_image: {...prev.intro.background_image, alt_text: alt},
                      },
                    }));
                    markDirty(true);
                  }}
                  onPositionChange={(pos) => {
                    setContent((prev) => ({
                      ...prev,
                      intro: {
                        ...prev.intro,
                        background_image: {...prev.intro.background_image, position: pos},
                      },
                    }));
                    markDirty(true);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* D. VISION SECTION */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'vision',
          'D. Vision Section',
          'Vision statement, optional supporting text, and 3-image overlapping editorial collage.',
          <span className="rounded-md bg-[#10192e] px-2 py-0.5 font-mono text-[10px] text-[#E7C65A]">
            {content.vision.collage.filter((s) => Boolean(s.url)).length} active photo
            {content.vision.collage.filter((s) => Boolean(s.url)).length === 1 ? '' : 's'}
          </span>,
        )}
        {openPanels.vision && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">Section Heading</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.vision.heading}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      vision: {...prev.vision, heading: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Main Description</label>
                <textarea
                  rows={4}
                  maxLength={1500}
                  value={content.vision.description}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      vision: {...prev.vision, description: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Supporting Text <span className="font-normal text-[#6C7C96]">(optional)</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={1500}
                  value={content.vision.supporting_text}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      vision: {...prev.vision, supporting_text: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {content.vision.collage.map((slot, idx) => {
                const fb = getCollageFallback('vision', slot, idx);
                return (
                  <ImageSlotControl
                    key={`vision-slot-${slot.default_key ?? idx}-${idx}`}
                    label={VISION_SLOT_LABELS[idx] || `Collage Photo ${idx + 1}`}
                    slot={slot}
                    aspectClass={idx === 1 ? 'aspect-square' : 'aspect-[4/3]'}
                    fallbackUrl={fb?.url}
                    headerActions={
                      content.vision.collage.length > 1 ? (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                vision: {
                                  ...prev.vision,
                                  collage: moveItem(prev.vision.collage, idx, idx - 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move collage photo earlier"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === content.vision.collage.length - 1}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                vision: {
                                  ...prev.vision,
                                  collage: moveItem(prev.vision.collage, idx, idx + 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move collage photo later"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </>
                      ) : undefined
                    }
                    onPick={() => setPickerTarget({kind: 'vision-collage', index: idx})}
                    onRemove={() => {
                      setContent((prev) => ({
                        ...prev,
                        vision: {
                          ...prev.vision,
                          collage: prev.vision.collage.map((s, i) =>
                            i === idx
                              ? {
                                  ...s,
                                  media_id: null,
                                  media: null,
                                  url: null,
                                  removed: true,
                                  is_default: false,
                                  missing_media: false,
                                }
                              : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                    onRestoreDefault={
                      fb
                        ? () => {
                            setContent((prev) => ({
                              ...prev,
                              vision: {
                                ...prev.vision,
                                collage: prev.vision.collage.map((s, i) =>
                                  i === idx
                                    ? {
                                        media_id: null,
                                        default_key: fb.key,
                                        media: null,
                                        url: fb.url,
                                        alt_text: fb.alt_text,
                                        position: fb.position,
                                        removed: false,
                                        is_default: true,
                                        missing_media: false,
                                      }
                                    : s,
                                ),
                              },
                            }));
                            markDirty(true);
                          }
                        : undefined
                    }
                    onAltChange={(alt) => {
                      setContent((prev) => ({
                        ...prev,
                        vision: {
                          ...prev.vision,
                          collage: prev.vision.collage.map((s, i) =>
                            i === idx ? {...s, alt_text: alt} : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                    onPositionChange={(pos) => {
                      setContent((prev) => ({
                        ...prev,
                        vision: {
                          ...prev.vision,
                          collage: prev.vision.collage.map((s, i) =>
                            i === idx ? {...s, position: pos} : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* E. WHY US & EVENT ORBIT COLLAGE */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'why-us',
          'E. Why Us? & Event Orbit Collage',
          'Editable heading, description, numbered strengths, and the 3-image orbital collage.',
          <span className="rounded-md bg-[#10192e] px-2 py-0.5 font-mono text-[10px] text-[#E7C65A]">
            {content.why_us.strengths.length} strengths
          </span>,
        )}
        {openPanels['why-us'] && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="grid gap-4">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Section Heading</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.why_us.heading}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      why_us: {...prev.why_us, heading: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full max-w-md rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Description</label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={content.why_us.description}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      why_us: {...prev.why_us, description: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#F4F6FA]">Key Strengths</p>
                {content.why_us.strengths.length < 6 && (
                  <button
                    type="button"
                    onClick={() => {
                      setContent((prev) => ({
                        ...prev,
                        why_us: {
                          ...prev.why_us,
                          strengths: [
                            ...prev.why_us.strengths,
                            {
                              id: `strength-${Date.now()}`,
                              number: String(prev.why_us.strengths.length + 1).padStart(2, '0'),
                              title: 'New Strength',
                              description: '',
                            },
                          ],
                        },
                      }));
                      markDirty(true);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4AF37]/45 px-2.5 text-[11px] font-medium text-[#E7C65A]"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add Strength
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {content.why_us.strengths.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid gap-2.5 rounded-lg border border-[#1b2844] bg-[#060911] p-3 sm:grid-cols-12 sm:items-start"
                  >
                    <span className="font-mono text-xs text-[#D4AF37] sm:col-span-1 sm:pt-2.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={item.title}
                      placeholder="Strength title"
                      onChange={(e) => {
                        setContent((prev) => ({
                          ...prev,
                          why_us: {
                            ...prev.why_us,
                            strengths: prev.why_us.strengths.map((s, i) =>
                              i === idx ? {...s, title: e.target.value} : s,
                            ),
                          },
                        }));
                        markDirty(true);
                      }}
                      className="h-9 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-2.5 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none sm:col-span-4"
                    />
                    <input
                      type="text"
                      maxLength={360}
                      value={item.description}
                      placeholder="Short description"
                      onChange={(e) => {
                        setContent((prev) => ({
                          ...prev,
                          why_us: {
                            ...prev.why_us,
                            strengths: prev.why_us.strengths.map((s, i) =>
                              i === idx ? {...s, description: e.target.value} : s,
                            ),
                          },
                        }));
                        markDirty(true);
                      }}
                      className="h-9 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-2.5 text-xs text-[#CBD5E1] focus:border-[#D4AF37] focus:outline-none sm:col-span-5"
                    />
                    <div className="flex items-center justify-end gap-1 sm:col-span-2">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          setContent((prev) => ({
                            ...prev,
                            why_us: {
                              ...prev.why_us,
                              strengths: moveItem(prev.why_us.strengths, idx, idx - 1),
                            },
                          }));
                          markDirty(true);
                        }}
                        aria-label="Move strength up"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === content.why_us.strengths.length - 1}
                        onClick={() => {
                          setContent((prev) => ({
                            ...prev,
                            why_us: {
                              ...prev.why_us,
                              strengths: moveItem(prev.why_us.strengths, idx, idx + 1),
                            },
                          }));
                          markDirty(true);
                        }}
                        aria-label="Move strength down"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setContent((prev) => ({
                            ...prev,
                            why_us: {
                              ...prev.why_us,
                              strengths: prev.why_us.strengths.filter((_, i) => i !== idx),
                            },
                          }));
                          markDirty(true);
                        }}
                        aria-label="Remove strength"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {content.why_us.collage.map((slot, idx) => {
                const fb = getCollageFallback('why_us', slot, idx);
                return (
                  <ImageSlotControl
                    key={`why-us-slot-${slot.default_key ?? idx}-${idx}`}
                    label={WHY_US_SLOT_LABELS[idx] || `Orbit Photo ${idx + 1}`}
                    slot={slot}
                    aspectClass={idx === 1 ? 'aspect-square' : 'aspect-[16/10]'}
                    fallbackUrl={fb?.url}
                    headerActions={
                      content.why_us.collage.length > 1 ? (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                why_us: {
                                  ...prev.why_us,
                                  collage: moveItem(prev.why_us.collage, idx, idx - 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move orbit photo earlier"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === content.why_us.collage.length - 1}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                why_us: {
                                  ...prev.why_us,
                                  collage: moveItem(prev.why_us.collage, idx, idx + 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move orbit photo later"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </>
                      ) : undefined
                    }
                    onPick={() => setPickerTarget({kind: 'why-us-collage', index: idx})}
                    onRemove={() => {
                      setContent((prev) => ({
                        ...prev,
                        why_us: {
                          ...prev.why_us,
                          collage: prev.why_us.collage.map((s, i) =>
                            i === idx
                              ? {
                                  ...s,
                                  media_id: null,
                                  media: null,
                                  url: null,
                                  removed: true,
                                  is_default: false,
                                  missing_media: false,
                                }
                              : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                    onRestoreDefault={
                      fb
                        ? () => {
                            setContent((prev) => ({
                              ...prev,
                              why_us: {
                                ...prev.why_us,
                                collage: prev.why_us.collage.map((s, i) =>
                                  i === idx
                                    ? {
                                        media_id: null,
                                        default_key: fb.key,
                                        media: null,
                                        url: fb.url,
                                        alt_text: fb.alt_text,
                                        position: fb.position,
                                        removed: false,
                                        is_default: true,
                                        missing_media: false,
                                      }
                                    : s,
                                ),
                              },
                            }));
                            markDirty(true);
                          }
                        : undefined
                    }
                    onAltChange={(alt) => {
                      setContent((prev) => ({
                        ...prev,
                        why_us: {
                          ...prev.why_us,
                          collage: prev.why_us.collage.map((s, i) =>
                            i === idx ? {...s, alt_text: alt} : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                    onPositionChange={(pos) => {
                      setContent((prev) => ({
                        ...prev,
                        why_us: {
                          ...prev.why_us,
                          collage: prev.why_us.collage.map((s, i) =>
                            i === idx ? {...s, position: pos} : s,
                          ),
                        },
                      }));
                      markDirty(true);
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* F. SERVICES OVERVIEW */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'services',
          'F. Services Overview',
          'Select, reorder, and customize existing services showcased on the homepage.',
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
              content.services.enabled
                ? 'bg-emerald-950/60 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-[#10192e] text-[#6C7C96]'
            }`}
          >
            {content.services.enabled
              ? `${content.services.items.filter((i) => i.enabled).length} visible`
              : 'Hidden'}
          </span>,
        )}
        {openPanels.services && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1d2b48] bg-[#070b15] px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#F4F6FA]">
                  Show Services Overview on Homepage
                </p>
                <p className="text-[11px] text-[#6C7C96]">
                  Each card links directly to its dedicated page at{' '}
                  <span className="font-mono text-[#E7C65A]">/services/&lt;slug&gt;</span>.
                </p>
              </div>
              <ToggleSwitch
                checked={content.services.enabled}
                label="Show services overview on homepage"
                onChange={() => {
                  setContent((prev) => ({
                    ...prev,
                    services: {...prev.services, enabled: !prev.services.enabled},
                  }));
                  markDirty(true);
                }}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.services.eyebrow}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      services: {...prev.services, eyebrow: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Heading</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.services.heading}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      services: {...prev.services, heading: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  Supporting Description
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={content.services.description}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      services: {...prev.services, description: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {remainingServices.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#1d2b48] bg-[#070b15] p-3.5">
                <span className="text-[11px] font-medium text-[#A3B1C6]">Add service:</span>
                {remainingServices.map((srv: ServiceItem) => (
                  <button
                    key={srv.slug}
                    type="button"
                    onClick={() => addServiceToHomepage(srv.slug)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#0b1120] px-2.5 text-[11px] text-[#E7C65A] hover:bg-[#D4AF37]/15"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    {srv.shortTitle}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-4">
              {content.services.items.map((item, idx) => {
                const catalog = SERVICES_CATALOG.find((s: ServiceItem) => s.slug === item.slug);
                return (
                  <div
                    key={item.slug}
                    className="grid gap-4 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-5">
                      <ImageSlotControl
                        label={item.title}
                        hint={`/services/${item.slug}`}
                        slot={item.image}
                        aspectClass="aspect-[16/10]"
                        fallbackUrl={catalog?.image}
                        headerActions={
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                setContent((prev) => ({
                                  ...prev,
                                  services: {
                                    ...prev.services,
                                    items: moveItem(prev.services.items, idx, idx - 1),
                                  },
                                }));
                                markDirty(true);
                              }}
                              aria-label="Move service up"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                            >
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === content.services.items.length - 1}
                              onClick={() => {
                                setContent((prev) => ({
                                  ...prev,
                                  services: {
                                    ...prev.services,
                                    items: moveItem(prev.services.items, idx, idx + 1),
                                  },
                                }));
                                markDirty(true);
                              }}
                              aria-label="Move service down"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                            >
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </>
                        }
                        onPick={() => setPickerTarget({kind: 'service-image', slug: item.slug})}
                        onRemove={() => {
                          setContent((prev) => ({
                            ...prev,
                            services: {
                              ...prev.services,
                              items: prev.services.items.map((s) =>
                                s.slug === item.slug
                                  ? {
                                      ...s,
                                      image: {
                                        ...s.image,
                                        media_id: null,
                                        media: null,
                                        url: null,
                                        removed: true,
                                        is_default: false,
                                        missing_media: false,
                                      },
                                    }
                                  : s,
                              ),
                            },
                          }));
                          markDirty(true);
                        }}
                        onRestoreDefault={
                          catalog
                            ? () => {
                                setContent((prev) => ({
                                  ...prev,
                                  services: {
                                    ...prev.services,
                                    items: prev.services.items.map((s) =>
                                      s.slug === item.slug
                                        ? {
                                            ...s,
                                            image: {
                                              media_id: null,
                                              media: null,
                                              url: catalog.image,
                                              alt_text: catalog.imageAlt,
                                              position: 'center',
                                              removed: false,
                                              is_default: true,
                                              missing_media: false,
                                            },
                                          }
                                        : s,
                                    ),
                                  },
                                }));
                                markDirty(true);
                              }
                            : undefined
                        }
                        onAltChange={(alt) => {
                          setContent((prev) => ({
                            ...prev,
                            services: {
                              ...prev.services,
                              items: prev.services.items.map((s) =>
                                s.slug === item.slug
                                  ? {...s, image: {...s.image, alt_text: alt}}
                                  : s,
                              ),
                            },
                          }));
                          markDirty(true);
                        }}
                        onPositionChange={(pos) => {
                          setContent((prev) => ({
                            ...prev,
                            services: {
                              ...prev.services,
                              items: prev.services.items.map((s) =>
                                s.slug === item.slug
                                  ? {...s, image: {...s.image, position: pos}}
                                  : s,
                              ),
                            },
                          }));
                          markDirty(true);
                        }}
                      />
                    </div>
                    <div className="flex flex-col justify-between gap-4 lg:col-span-7">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <ToggleSwitch
                              checked={item.enabled}
                              label={`Toggle ${item.title} visibility`}
                              onChange={() => {
                                setContent((prev) => ({
                                  ...prev,
                                  services: {
                                    ...prev.services,
                                    items: prev.services.items.map((s) =>
                                      s.slug === item.slug ? {...s, enabled: !s.enabled} : s,
                                    ),
                                  },
                                }));
                                markDirty(true);
                              }}
                            />
                            <span className="text-xs text-[#CBD5E1]">
                              {item.enabled ? 'Visible on homepage' : 'Hidden from homepage'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                services: {
                                  ...prev.services,
                                  items: prev.services.items.filter((s) => s.slug !== item.slug),
                                },
                              }));
                              markDirty(true);
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 px-2.5 text-[11px] text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Remove
                          </button>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#CBD5E1]">
                            Homepage Description Override{' '}
                            <span className="font-normal text-[#6C7C96]">
                              (leave blank to use default service summary)
                            </span>
                          </label>
                          <textarea
                            rows={3}
                            maxLength={360}
                            value={item.description_override}
                            placeholder={item.default_description}
                            onChange={(e) => {
                              setContent((prev) => ({
                                ...prev,
                                services: {
                                  ...prev.services,
                                  items: prev.services.items.map((s) =>
                                    s.slug === item.slug
                                      ? {
                                          ...s,
                                          description_override: e.target.value,
                                          resolved_description:
                                            e.target.value || s.default_description,
                                        }
                                      : s,
                                  ),
                                },
                              }));
                              markDirty(true);
                            }}
                            className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] placeholder-[#52627c] focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>
                      </div>
                      <a
                        href={`/services/${encodeURIComponent(item.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#E7C65A] hover:underline"
                      >
                        View Service Page <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* G. WORKS / FEATURED PROJECTS */}
      <section className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
        {renderPanelHeader(
          'works',
          'G. Works / Featured Projects',
          'Select and reorder published Works articles to highlight on the homepage.',
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
              content.featured_works.enabled && selectedWorksPosts.length > 0
                ? 'bg-emerald-950/60 text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-[#10192e] text-[#6C7C96]'
            }`}
          >
            {selectedWorksPosts.length} selected
          </span>,
        )}
        {openPanels.works && (
          <div className="space-y-6 border-t border-[#1b2844]/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1d2b48] bg-[#070b15] px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#F4F6FA]">
                  Show Featured Works on Homepage
                </p>
                <p className="text-[11px] text-[#6C7C96]">
                  Uses your existing published Works articles and their featured images. Hides
                  automatically if no published articles are selected.
                </p>
              </div>
              <ToggleSwitch
                checked={content.featured_works.enabled}
                label="Show featured works on homepage"
                onChange={() => {
                  setContent((prev) => ({
                    ...prev,
                    featured_works: {
                      ...prev.featured_works,
                      enabled: !prev.featured_works.enabled,
                    },
                  }));
                  markDirty(true);
                }}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.featured_works.eyebrow}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      featured_works: {...prev.featured_works, eyebrow: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Heading</label>
                <input
                  type="text"
                  maxLength={120}
                  value={content.featured_works.heading}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      featured_works: {...prev.featured_works, heading: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Description</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={content.featured_works.description}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      featured_works: {...prev.featured_works, description: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">
                  &ldquo;View All&rdquo; Button Label
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={content.featured_works.view_all_label}
                  onChange={(e) => {
                    setContent((prev) => ({
                      ...prev,
                      featured_works: {...prev.featured_works, view_all_label: e.target.value},
                    }));
                    markDirty(true);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {/* Selected Works */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#F4F6FA]">
                Selected Works ({selectedWorksPosts.length})
              </p>
              {selectedWorksPosts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#243456] bg-[#070b15] px-4 py-6 text-center text-xs text-[#6C7C96]">
                  No published Works articles selected for the homepage yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedWorksPosts.map((post, idx) => {
                    const thumb = getPostLeadUrl(post);
                    return (
                      <div
                        key={post.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#1b2844] bg-[#060911]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={post.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#33466c]">
                                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#F4F6FA]">
                              {post.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#6C7C96]">
                              {post.categories[0]?.name || 'Works'}
                              {formatEventDateRange(post.event_start_date, post.event_end_date)
                                ? ` · ${formatEventDateRange(post.event_start_date, post.event_end_date)}`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                featured_works: {
                                  ...prev.featured_works,
                                  post_ids: moveItem(prev.featured_works.post_ids, idx, idx - 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move article up"
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedWorksPosts.length - 1}
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                featured_works: {
                                  ...prev.featured_works,
                                  post_ids: moveItem(prev.featured_works.post_ids, idx, idx + 1),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Move article down"
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#1d2b48] text-[#A3B1C6] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setContent((prev) => ({
                                ...prev,
                                featured_works: {
                                  ...prev.featured_works,
                                  post_ids: prev.featured_works.post_ids.filter(
                                    (id) => id !== post.id,
                                  ),
                                },
                              }));
                              markDirty(true);
                            }}
                            aria-label="Remove from homepage"
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-rose-500/35 text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Published Articles */}
            <div className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#CBD5E1]">
                  Add Published Works Articles
                </p>
                <input
                  type="search"
                  value={workSearch}
                  onChange={(e) => setWorkSearch(e.target.value)}
                  placeholder="Filter articles..."
                  className="h-8 w-full max-w-[220px] rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              {publishedPosts.length === 0 ? (
                <p className="text-xs text-[#6C7C96]">
                  No published Works articles found yet. Publish articles in All Posts to feature
                  them here.
                </p>
              ) : availableWorksPosts.length === 0 ? (
                <p className="text-xs text-[#6C7C96]">
                  All matching published articles are already selected.
                </p>
              ) : (
                <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {availableWorksPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        setContent((prev) => ({
                          ...prev,
                          featured_works: {
                            ...prev.featured_works,
                            post_ids: [...prev.featured_works.post_ids, post.id].slice(0, 12),
                          },
                        }));
                        markDirty(true);
                      }}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#1b2844] bg-[#060911] px-3 py-2.5 text-left transition-colors hover:border-[#D4AF37]/50"
                    >
                      <span className="min-w-0 truncate text-xs text-[#F4F6FA]">{post.title}</span>
                      <Plus className="h-3.5 w-3.5 shrink-0 text-[#E7C65A]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] px-5 py-4">
        <p className="text-xs text-[#A3B1C6]">
          {dirty
            ? `Unsaved edits: ${dirtySectionLabels.join(', ')}.`
            : 'All homepage changes are saved.'}
        </p>
        <div className="flex items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] px-3.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
          >
            Preview <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="submit"
            disabled={!canSave}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {pickerTarget && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8">
          <div className="mx-auto max-w-6xl rounded-2xl border border-[#1b2844] bg-[#060911] p-5 sm:p-6">
            {pickerTarget.kind === 'hero-multi' ? (
              <MediaLibraryView
                pickerMode
                multiSelect
                alreadySelectedIds={heroMedia.map((m) => m.id)}
                onSelectMultiple={applyHeroMultiSelection}
                onClosePicker={() => setPickerTarget(null)}
                onNotify={onNotify}
              />
            ) : (
              <MediaLibraryView
                pickerMode
                onSelectMedia={applySingleMediaSelection}
                onClosePicker={() => setPickerTarget(null)}
                onNotify={onNotify}
              />
            )}
          </div>
        </div>
      )}
    </form>
  );
};
