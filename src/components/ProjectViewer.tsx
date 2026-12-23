import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, ChevronLeft, ChevronRight, Share2, X} from 'lucide-react';
import type {PostGalleryItem, PostRecord, TipTapDoc, TipTapNode} from '../../worker/types.ts';
import type {PageRoute} from '../types.ts';
import {formatEventDateRange, getEventDateTimeAttr} from '../utils/eventDate.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {EmbeddedMediaSection} from './EmbeddedMediaSection.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {TipTapRenderer} from './TipTapRenderer.tsx';

interface ProjectViewerProps {
  slug: string;
  previewToken?: string | null;
  /** Optional cached post data from the Works grid for instant initial paint. */
  initialPost?: PostRecord | null;
  onClose: () => void;
  onOpenProject: (slug: string, cached?: PostRecord | null) => void;
  onSelectCategory?: (categorySlug: string | null) => void;
  onNavigate?: (page: PageRoute) => void;
}

const SWIPE_THRESHOLD_PX = 44;
const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

const MobileGalleryImage: React.FC<{
  item: PostGalleryItem;
  fallbackTitle: string;
  isFirst: boolean;
}> = ({item, fallbackTitle, isFirst}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={item.alt_text || fallbackTitle}
        className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-[4px] border border-[#C9A85B]/15 bg-[#080d19] p-6 text-center"
      >
        <p className="font-[family-name:var(--font-display)] text-lg font-medium text-[#F4F0E8]">
          {fallbackTitle}
        </p>
        <p className="mt-1 font-[family-name:var(--font-body)] text-xs text-[#A5A5AD]">
          Image unavailable
        </p>
      </div>
    );
  }

  return (
    <img
      src={item.url}
      alt={item.alt_text || fallbackTitle}
      width={item.width && item.width > 0 ? item.width : undefined}
      height={item.height && item.height > 0 ? item.height : undefined}
      loading={isFirst ? 'eager' : 'lazy'}
      decoding={isFirst ? 'sync' : 'async'}
      fetchPriority={isFirst ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="block h-auto w-full rounded-[4px] bg-[#080d19] object-contain"
    />
  );
};

function buildSlideshowImages(post: PostRecord | null): PostGalleryItem[] {
  if (!post) return [];
  const seen = new Set<string>();
  const slides: PostGalleryItem[] = [];

  const pushUnique = (item: PostGalleryItem) => {
    const cleanUrl = (item.url || '').trim();
    if (!cleanUrl || seen.has(cleanUrl)) return;
    seen.add(cleanUrl);
    slides.push({...item, url: cleanUrl});
  };

  if (Array.isArray(post.gallery) && post.gallery.length > 0) {
    for (const item of post.gallery) {
      if (item?.url) pushUnique(item);
    }
  }

  if (slides.length === 0 && post.featured_image?.url) {
    pushUnique({
      mediaId: post.featured_image.id,
      url: post.featured_image.url,
      alt_text: post.featured_image.alt_text || '',
      caption: post.featured_image.caption || '',
      width: post.featured_image.width,
      height: post.featured_image.height,
    });
  }

  return slides;
}

function getLeadThumbnail(post: PostRecord): {url: string; alt: string} | null {
  if (post.featured_image?.url) {
    return {
      url: post.featured_image.url,
      alt: post.featured_image.alt_text || post.title,
    };
  }
  const firstGallery = post.gallery?.find((g) => Boolean(g?.url));
  if (firstGallery?.url) {
    return {
      url: firstGallery.url,
      alt: firstGallery.alt_text || post.title,
    };
  }
  return null;
}

function hasNodeContent(node: TipTapNode | undefined): boolean {
  if (!node || typeof node !== 'object') return false;
  if (node.type === 'image' && typeof node.attrs?.src === 'string' && node.attrs.src.trim()) {
    return true;
  }
  if (typeof node.text === 'string' && node.text.trim().length > 0) {
    return true;
  }
  if (Array.isArray(node.content)) {
    return node.content.some(hasNodeContent);
  }
  return false;
}

function hasRichTextContent(doc: TipTapDoc | null | undefined): boolean {
  if (!doc || !Array.isArray(doc.content)) return false;
  return doc.content.some(hasNodeContent);
}

function extractPlainText(doc: TipTapDoc | null | undefined): string {
  if (!doc || !Array.isArray(doc.content)) return '';
  const parts: string[] = [];
  const walk = (node: TipTapNode | undefined) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.text === 'string') parts.push(node.text);
    if (Array.isArray(node.content)) {
      node.content.forEach(walk);
    }
  };
  doc.content.forEach(walk);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function formatCounter(index: number, total: number): string {
  const pad = total >= 10 ? 2 : 1;
  return `${String(index + 1).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
}

export const ProjectViewer: React.FC<ProjectViewerProps> = ({
  slug,
  previewToken,
  initialPost = null,
  onClose,
  onOpenProject,
  onSelectCategory,
  onNavigate,
}) => {
  const isMobile = useIsMobileViewport();
  const [post, setPost] = useState<PostRecord | null>(
    initialPost && initialPost.slug === slug ? initialPost : null,
  );
  const [relatedPosts, setRelatedPosts] = useState<PostRecord[]>([]);
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(!(initialPost && initialPost.slug === slug));
  const [notFound, setNotFound] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev' | 'none'>('none');
  const [copied, setCopied] = useState(false);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const touchRef = useRef<{startX: number; startY: number; endX: number; endY: number} | null>(
    null,
  );

  // Sync cached post immediately when slug changes, then fetch fresh record
  useEffect(() => {
    let active = true;
    const hasMatchingInitial = Boolean(initialPost && initialPost.slug === slug);
    if (hasMatchingInitial && initialPost) {
      setPost(initialPost);
      setLoading(false);
    } else {
      setPost(null);
      setLoading(true);
    }
    setRelatedPosts([]);
    setNotFound(false);
    setCurrentIndex(0);
    setSlideDirection('none');
    setCopied(false);

    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0;
    }

    const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : '';
    fetch(`/api/public/posts/${encodeURIComponent(slug)}${qs}`, {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'not_found' : 'error');
        }
        return res.json();
      })
      .then((data: {post: PostRecord; isPreview?: boolean; relatedPosts?: PostRecord[]}) => {
        if (!active) return;
        setPost(data.post);
        setIsPreview(Boolean(data.isPreview));
        setRelatedPosts(Array.isArray(data.relatedPosts) ? data.relatedPosts : []);

        const mediaObj = data.post.og_image?.url
          ? data.post.og_image
          : data.post.featured_image?.url
            ? data.post.featured_image
            : data.post.gallery?.[0] || null;
        applyClientMeta({
          title: data.post.seo_title || `${data.post.title} — White Horse Productions`,
          description: data.post.seo_description || data.post.excerpt || data.post.title,
          canonicalPath: `/blog/${data.post.slug}`,
          ogImage: mediaObj?.url || undefined,
          ogImageAlt: mediaObj ? mediaObj.alt_text || data.post.title : undefined,
        });
      })
      .catch(() => {
        if (!active) return;
        if (!hasMatchingInitial) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, previewToken, initialPost]);

  // Freeze background page scrolling (both html & body for iOS Safari reliability)
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({preventScroll: true});
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus({preventScroll: true});
      }
    };
  }, []);

  const slides = useMemo(() => buildSlideshowImages(post), [post]);
  const total = slides.length;
  const hasMultiple = total > 1;
  const safeIndex = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const activeSlide = slides[safeIndex] || null;

  // Compute distinct previous & next indices without duplicating slides
  const prevIndex = total >= 3 ? (safeIndex - 1 + total) % total : null;
  const nextIndex = total >= 2 ? (safeIndex + 1) % total : null;
  const prevSlide = prevIndex !== null ? slides[prevIndex] : null;
  const nextSlide = nextIndex !== null ? slides[nextIndex] : null;

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setSlideDirection('prev');
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setSlideDirection('next');
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Preload adjacent slides only on desktop slideshow mode
  useEffect(() => {
    if (isMobile || total <= 1) return;
    const indicesToPreload = new Set<number>();
    indicesToPreload.add((safeIndex + 1) % total);
    indicesToPreload.add((safeIndex - 1 + total) % total);
    if (total > 3) {
      indicesToPreload.add((safeIndex + 2) % total);
    }

    indicesToPreload.forEach((idx) => {
      const targetUrl = slides[idx]?.url;
      if (!targetUrl) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = targetUrl;
    });
  }, [isMobile, safeIndex, total, slides]);

  // Keyboard navigation: Escape always; Left/Right only on desktop slideshow mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (!isMobile && hasMultiple && e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (!isMobile && hasMultiple && e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobile, onClose, hasMultiple, goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      endX: touch.clientX,
      endY: touch.clientY,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch || !touchRef.current) return;
    touchRef.current.endX = touch.clientX;
    touchRef.current.endY = touch.clientY;
  };

  const handleTouchEnd = () => {
    const gesture = touchRef.current;
    touchRef.current = null;
    if (!gesture || !hasMultiple) return;

    const deltaX = gesture.endX - gesture.startX;
    const deltaY = gesture.endY - gesture.startY;
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  const handleCopyLink = async () => {
    try {
      const cleanUrl = `${window.location.origin}/blog/${encodeURIComponent(slug)}`;
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const eventDateLabel = post
    ? formatEventDateRange(post.event_start_date, post.event_end_date)
    : '';
  const hasCategories = Boolean(post && post.categories.length > 0);
  const authorValue = post?.author?.trim() || '';
  const hasMetadata = Boolean(eventDateLabel || hasCategories || authorValue);

  const excerptText = post?.excerpt?.trim() || '';
  const hasRichBody = Boolean(post && hasRichTextContent(post.content_json));
  const bodyPlainText = useMemo(
    () => (hasRichBody ? extractPlainText(post?.content_json) : ''),
    [hasRichBody, post?.content_json],
  );
  // Show excerpt when present unless it duplicates the rich-text body verbatim
  const showExcerpt = Boolean(
    excerptText &&
      (!hasRichBody ||
        excerptText.replace(/\s+/g, ' ').trim().toLowerCase() !== bodyPlainText.toLowerCase()),
  );
  const hasDescription = showExcerpt || hasRichBody;
  const hasEmbedded = Boolean(post?.embedded_media && post.embedded_media.length > 0);

  const slideAnimClass =
    slideDirection === 'next'
      ? 'viewer-slide-next'
      : slideDirection === 'prev'
        ? 'viewer-slide-prev'
        : 'viewer-stage-enter';

  const mobileViewerNode = (
    <div
      ref={scrollerRef}
      role="dialog"
      aria-modal="true"
      aria-label={post ? `${post.title} project gallery` : 'Project gallery'}
      className="viewer-fade-enter fixed inset-0 z-[100] h-dvh w-full overflow-y-auto overflow-x-hidden overscroll-contain bg-[#050810]"
    >
      {/* 1. Compact Sticky Top Bar — Close only, no slideshow controls or counter */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#C9A85B]/15 bg-[#050810]/92 px-4 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
            Project Archive
          </span>
          {isPreview && post && (
            <span className="shrink-0 font-[family-name:var(--font-body)] text-[10px] uppercase tracking-[0.12em] text-[#A5A5AD]">
              · Preview
            </span>
          )}
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close project viewer"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A85B]/40 bg-[#060911]/85 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Loading State */}
      {loading && (
        <div className="px-4 py-6">
          <div className="h-7 w-3/4 animate-pulse rounded bg-[#0b1120]/80" />
          <div className="mt-2.5 h-3 w-40 animate-pulse rounded bg-[#0b1120]/60" />
          <div className="mt-5 aspect-[16/10] w-full animate-pulse rounded-[4px] bg-[#0b1120]/80" />
          <div className="mt-4 aspect-[4/3] w-full animate-pulse rounded-[4px] bg-[#0b1120]/60" />
        </div>
      )}

      {/* Not Found State */}
      {!loading && (notFound || !post) && (
        <div className="flex min-h-[65dvh] flex-col items-center justify-center px-6 text-center">
          <p className="editorial-eyebrow">Works Archive</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-[#F4F0E8]">
            Project Not Found
          </h1>
          <p className="mt-3 max-w-sm font-[family-name:var(--font-body)] text-sm text-[#A5A5AD]">
            This project may have been unpublished, archived, or its preview link may have expired.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-7 inline-flex min-h-[44px] items-center rounded-[4px] border border-[#C9A85B]/50 px-6 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B]"
          >
            Return to Works
          </button>
        </div>
      )}

      {/* Main Vertically Stacked Mobile Content */}
      {!loading && post && (
        <article className="px-4 pt-5 pb-14">
          {/* 2. Single Project Title */}
          <h1 className="font-[family-name:var(--font-display)] text-[28px] font-semibold leading-[1.15] tracking-[-0.01em] text-[#F4F0E8] [text-wrap:balance]">
            {post.title}
          </h1>

          {/* 3. Gallery Count Label (hidden if 0 images) */}
          {total > 0 && (
            <p className="mt-2 font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
              Project Gallery · {total} {total === 1 ? 'Photo' : 'Photos'}
            </p>
          )}

          {/* 4. Complete Vertical Photo Gallery */}
          {total > 0 && (
            <section
              aria-label={`${post.title} photographs`}
              className="mt-5 space-y-4"
            >
              {slides.map((item, idx) => (
                <figure key={`${item.mediaId}-${idx}`} className="w-full">
                  <MobileGalleryImage
                    item={item}
                    fallbackTitle={post.title}
                    isFirst={idx === 0}
                  />
                  {item.caption && item.caption.trim() && (
                    <figcaption className="mt-2 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[#A5A5AD]">
                      {item.caption.trim()}
                    </figcaption>
                  )}
                </figure>
              ))}
            </section>
          )}

          {/* 5. Project Information */}
          {(hasDescription || hasMetadata || hasEmbedded) && (
            <section
              aria-label="Project information"
              className="mt-8 border-t border-[#C9A85B]/20 pt-6"
            >
              {hasDescription && (
                <div className="mb-6">
                  {showExcerpt && (
                    <p className="font-[family-name:var(--font-body)] text-[15px] leading-[1.7] text-[#D5D2D0]">
                      {excerptText}
                    </p>
                  )}
                  {hasRichBody && (
                    <div
                      className={`${showExcerpt ? 'mt-5' : ''} font-[family-name:var(--font-body)]`}
                    >
                      <TipTapRenderer doc={post.content_json} />
                    </div>
                  )}
                </div>
              )}

              {hasMetadata && (
                <dl className="divide-y divide-[#C9A85B]/15 border-y border-[#C9A85B]/15">
                  {eventDateLabel && (
                    <div className="py-3.5">
                      <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Event Date
                      </dt>
                      <dd className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8] tabular-nums">
                        <time dateTime={getEventDateTimeAttr(post.event_start_date)}>
                          {eventDateLabel}
                        </time>
                      </dd>
                    </div>
                  )}

                  {hasCategories && (
                    <div className="py-3.5">
                      <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Event Category
                      </dt>
                      <dd className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                        {post.categories.map((cat, idx) => (
                          <React.Fragment key={cat.id}>
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-[#A5A5AD]">
                                ·
                              </span>
                            )}
                            {onSelectCategory ? (
                              <button
                                type="button"
                                onClick={() => onSelectCategory(cat.slug)}
                                className="text-[#F4F0E8] transition-colors hover:text-[#C9A85B]"
                              >
                                {cat.name}
                              </button>
                            ) : (
                              <span>{cat.name}</span>
                            )}
                          </React.Fragment>
                        ))}
                      </dd>
                    </div>
                  )}

                  {authorValue && (
                    <div className="py-3.5">
                      <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Production
                      </dt>
                      <dd className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                        {authorValue}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {hasEmbedded && (
                <div className="mt-7 space-y-7">
                  <EmbeddedMediaSection items={post.embedded_media} placement="top" />
                  <EmbeddedMediaSection
                    items={post.embedded_media}
                    placement="inline"
                    heading="Event Highlights"
                  />
                  <EmbeddedMediaSection
                    items={post.embedded_media}
                    placement="bottom"
                    heading="More Event Media"
                  />
                </div>
              )}
            </section>
          )}

          {/* 6. Share Project */}
          <div className="mt-6 flex flex-col gap-3 border-t border-[#C9A85B]/15 pt-5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border border-[#C9A85B]/35 px-4 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#C9A85B]" aria-hidden="true" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share Project
                </>
              )}
            </button>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-[#C9A85B]/20 px-4 font-[family-name:var(--font-body)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#A5A5AD] transition-colors hover:border-[#C9A85B]/50 hover:text-[#F4F0E8]"
              >
                Enquire About a Similar Event
              </button>
            )}
          </div>

          {/* 7. Related Projects (single-column vertical stack) */}
          {relatedPosts.length > 0 && (
            <section
              aria-label="Related projects"
              className="mt-10 border-t border-[#C9A85B]/20 pt-7"
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                    Continue Exploring
                  </p>
                  <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F4F0E8]">
                    Related Projects
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="font-[family-name:var(--font-body)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#A5A5AD] hover:text-[#C9A85B] whitespace-nowrap"
                >
                  All Works
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4">
                {relatedPosts.map((rel) => {
                  const thumb = getLeadThumbnail(rel);
                  return (
                    <a
                      key={rel.id}
                      href={`/blog/${encodeURIComponent(rel.slug)}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        onOpenProject(rel.slug, rel);
                      }}
                      className="group relative block aspect-[16/9] w-full overflow-hidden rounded-[4px] bg-[#080d19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
                    >
                      {thumb ? (
                        <ResilientImage
                          src={thumb.url}
                          alt={thumb.alt}
                          fallbackTitle={rel.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-end bg-gradient-to-br from-[#0e172a] to-[#060911]" />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/90 via-[#050810]/30 to-transparent"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
                        <h3 className="font-[family-name:var(--font-body)] text-[17px] font-medium uppercase leading-snug tracking-[0.03em] text-[#F4F0E8]">
                          {rel.title}
                        </h3>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );

  const desktopViewerNode = (
    <div
      ref={scrollerRef}
      role="dialog"
      aria-modal="true"
      aria-label={post ? `${post.title} project viewer` : 'Project viewer'}
      className="viewer-fade-enter fixed inset-0 z-[100] h-dvh w-full overflow-y-auto overflow-x-hidden overscroll-contain bg-[#050810]"
    >
      {/* Subtle blurred ambient backdrop derived from current active slide */}
      {activeSlide?.url && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <img
            src={activeSlide.url}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-[0.16] blur-[56px] transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050810]/72 via-[#050810]/82 to-[#050810]" />
        </div>
      )}

      {/* Sticky Minimal Top Bar — Close & Slideshow Controls always accessible while scrolling */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 bg-[#050810]/85 px-4 backdrop-blur-md sm:h-16 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {hasMultiple ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project image"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C9A85B]/30 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-xs tracking-widest text-[#A5A5AD] tabular-nums whitespace-nowrap">
                {formatCounter(safeIndex, total)}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next project image"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C9A85B]/30 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C9A85B] whitespace-nowrap">
              Project Archive
            </span>
          )}

          {isPreview && post && (
            <span className="hidden font-[family-name:var(--font-body)] text-[11px] uppercase tracking-[0.16em] text-[#C9A85B] sm:inline whitespace-nowrap">
              · Draft Preview ({post.status})
            </span>
          )}
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close project viewer"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A85B]/40 bg-[#060911]/80 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Loading State */}
      {loading && (
        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 py-10 sm:px-8 sm:py-14">
          <div className="aspect-[16/9] w-full animate-pulse rounded-[4px] bg-[#0b1120]/80" />
          <div className="mt-5 h-6 w-56 animate-pulse rounded bg-[#0b1120]/80" />
        </div>
      )}

      {/* Not Found State */}
      {!loading && (notFound || !post) && (
        <div className="flex min-h-[65dvh] flex-col items-center justify-center px-6 text-center">
          <p className="editorial-eyebrow">Works Archive</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-[#F4F0E8] sm:text-4xl">
            Project Not Found
          </h1>
          <p className="mt-3 max-w-md font-[family-name:var(--font-body)] text-sm text-[#A5A5AD]">
            This project may have been unpublished, archived, or its preview link may have expired.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-7 inline-flex min-h-[42px] items-center rounded-[4px] border border-[#C9A85B]/50 px-6 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:bg-[#C9A85B]/10 hover:text-[#C9A85B]"
          >
            Return to Works
          </button>
        </div>
      )}

      {/* Main Scrollable Project Content */}
      {!loading && post && (
        <article className="pb-16 sm:pb-24">
          {/* Slideshow Stage — sized strictly to photograph, zero cropping, zero overlap */}
          <section
            aria-label={`${post.title} image slideshow`}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-full pt-2 pb-4 sm:pt-4 sm:pb-5"
          >
            {activeSlide ? (
              <div className="mx-auto flex w-full max-w-[1680px] items-center justify-center gap-3 px-4 sm:gap-5 sm:px-6 lg:gap-6 lg:px-8">
                {/* Desktop Flanking Previous Preview (strictly non-overlapping, only for 3+ distinct slides) */}
                {prevSlide && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={`View previous image (${(prevIndex ?? 0) + 1} of ${total})`}
                    className="group hidden w-[14vw] max-w-[220px] shrink-0 overflow-hidden rounded-[4px] opacity-40 transition-opacity duration-300 hover:opacity-75 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#080d19]">
                      <ResilientImage
                        src={prevSlide.url}
                        alt={prevSlide.alt_text || `${post.title} previous photograph`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    </div>
                  </button>
                )}

                {/* Desktop Previous Arrow (in normal flex flow — never overlaps central image or preview) */}
                {hasMultiple && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous image"
                    className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F4F0E8]/20 bg-[#050810]/70 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:inline-flex"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}

                {/* Dominant Central Uncropped Photograph */}
                <div className="relative flex min-w-0 flex-1 items-center justify-center">
                  <div
                    key={`${activeSlide.mediaId}-${safeIndex}`}
                    className={`${slideAnimClass} flex w-full items-center justify-center`}
                  >
                    <ResilientImage
                      src={activeSlide.url}
                      alt={activeSlide.alt_text || post.title}
                      fallbackTitle={post.title}
                      loading="eager"
                      className="h-auto max-h-[48dvh] w-auto max-w-full rounded-[4px] object-contain shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] sm:max-h-[60dvh] lg:max-h-[66dvh]"
                    />
                  </div>

                  {/* Mobile & Tablet Prev/Next Arrows */}
                  {hasMultiple && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous image"
                        className="absolute top-1/2 left-1.5 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#F4F0E8]/25 bg-[#050810]/70 text-[#F4F0E8] backdrop-blur-sm transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:hidden"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next image"
                        className="absolute top-1/2 right-1.5 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#F4F0E8]/25 bg-[#050810]/70 text-[#F4F0E8] backdrop-blur-sm transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:hidden"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {/* Desktop Next Arrow (in normal flex flow — never overlaps central image or preview) */}
                {hasMultiple && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next image"
                    className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#F4F0E8]/20 bg-[#050810]/70 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:inline-flex"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}

                {/* Desktop Flanking Next Preview (strictly non-overlapping, only for 2+ distinct slides) */}
                {nextSlide && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={`View next image (${(nextIndex ?? 0) + 1} of ${total})`}
                    className="group hidden w-[14vw] max-w-[220px] shrink-0 overflow-hidden rounded-[4px] opacity-40 transition-opacity duration-300 hover:opacity-75 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-[#C9A85B] lg:block"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#080d19]">
                      <ResilientImage
                        src={nextSlide.url}
                        alt={nextSlide.alt_text || `${post.title} next photograph`}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div className="mx-auto max-w-2xl px-5 py-10 text-center">
                <p className="editorial-eyebrow">White Horse Productions</p>
              </div>
            )}

            {/* Project Title — rendered EXACTLY ONCE directly below the slideshow */}
            <div className="mx-auto mt-4 max-w-3xl px-5 text-center sm:mt-5">
              <h1 className="font-[family-name:var(--font-display)] text-[22px] font-medium leading-[1.22] tracking-[0.01em] text-[#F4F0E8] sm:text-[26px] [text-wrap:balance]">
                {post.title}
              </h1>
              {activeSlide?.caption && activeSlide.caption.trim() && (
                <p className="mt-1.5 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[#A5A5AD] sm:text-[13px]">
                  {activeSlide.caption.trim()}
                </p>
              )}
            </div>
          </section>

          {/* Project Information Below Title — tight spacing, zero blank sections */}
          <section
            aria-label="Project details"
            className="mx-auto mt-3 max-w-5xl px-5 sm:mt-5 sm:px-8"
          >
            <div className="border-t border-[#C9A85B]/20 pt-6 sm:pt-8">
              {hasDescription ? (
                <div
                  className={
                    hasMetadata
                      ? 'grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12'
                      : 'mx-auto max-w-3xl'
                  }
                >
                  {/* Description Column (only rendered when excerpt or rich-text content exists) */}
                  <div className={hasMetadata ? 'lg:col-span-8' : ''}>
                    {showExcerpt && (
                      <p className="font-[family-name:var(--font-body)] text-[15px] leading-[1.75] text-[#D5D2D0] sm:text-base">
                        {excerptText}
                      </p>
                    )}

                    {hasRichBody && (
                      <div
                        className={`${showExcerpt ? 'mt-6' : ''} font-[family-name:var(--font-body)]`}
                      >
                        <TipTapRenderer doc={post.content_json} />
                      </div>
                    )}

                    {!hasMetadata && (
                      <div className="mt-6 border-t border-[#C9A85B]/15 pt-5">
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="inline-flex items-center gap-2 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#A5A5AD] transition-colors hover:text-[#C9A85B]"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#C9A85B]" aria-hidden="true" />
                              Link Copied
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Share Project
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Metadata Column */}
                  {hasMetadata && (
                    <aside className="lg:col-span-4">
                      <dl className="divide-y divide-[#C9A85B]/15 border-y border-[#C9A85B]/15">
                        {eventDateLabel && (
                          <div className="py-3.5">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Event Date
                            </dt>
                            <dd className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8] tabular-nums">
                              <time dateTime={getEventDateTimeAttr(post.event_start_date)}>
                                {eventDateLabel}
                              </time>
                            </dd>
                          </div>
                        )}

                        {hasCategories && (
                          <div className="py-3.5">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Event Category
                            </dt>
                            <dd className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                              {post.categories.map((cat, idx) => (
                                <React.Fragment key={cat.id}>
                                  {idx > 0 && (
                                    <span aria-hidden="true" className="text-[#A5A5AD]">
                                      ·
                                    </span>
                                  )}
                                  {onSelectCategory ? (
                                    <button
                                      type="button"
                                      onClick={() => onSelectCategory(cat.slug)}
                                      className="text-[#F4F0E8] transition-colors hover:text-[#C9A85B]"
                                    >
                                      {cat.name}
                                    </button>
                                  ) : (
                                    <span>{cat.name}</span>
                                  )}
                                </React.Fragment>
                              ))}
                            </dd>
                          </div>
                        )}

                        {authorValue && (
                          <div className="py-3.5">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Production
                            </dt>
                            <dd className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                              {authorValue}
                            </dd>
                          </div>
                        )}

                        <div className="py-3.5">
                          <dt className="sr-only">Share project</dt>
                          <dd>
                            <button
                              type="button"
                              onClick={handleCopyLink}
                              className="inline-flex items-center gap-2 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#A5A5AD] transition-colors hover:text-[#C9A85B]"
                            >
                              {copied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#C9A85B]" aria-hidden="true" />
                                  Link Copied
                                </>
                              ) : (
                                <>
                                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Share Project
                                </>
                              )}
                            </button>
                          </dd>
                        </div>
                      </dl>

                      {onNavigate && (
                        <div className="mt-6">
                          <button
                            type="button"
                            onClick={() => onNavigate('contact')}
                            className="inline-flex min-h-[42px] w-full items-center justify-center rounded-[4px] border border-[#C9A85B]/45 px-5 font-[family-name:var(--font-body)] text-[11px] font-medium uppercase tracking-[0.18em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:bg-[#C9A85B]/10 hover:text-[#C9A85B]"
                          >
                            Enquire About a Similar Event
                          </button>
                        </div>
                      )}
                    </aside>
                  )}
                </div>
              ) : (
                /* No description present — compact metadata strip with zero wasted space */
                <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-start sm:justify-center sm:gap-x-10 sm:gap-y-5">
                  {eventDateLabel && (
                    <div className="sm:text-center">
                      <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Event Date
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8] tabular-nums">
                        <time dateTime={getEventDateTimeAttr(post.event_start_date)}>
                          {eventDateLabel}
                        </time>
                      </p>
                    </div>
                  )}

                  {hasCategories && (
                    <div className="sm:text-center">
                      <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Event Category
                      </p>
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8] sm:justify-center">
                        {post.categories.map((cat, idx) => (
                          <React.Fragment key={cat.id}>
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-[#A5A5AD]">
                                ·
                              </span>
                            )}
                            {onSelectCategory ? (
                              <button
                                type="button"
                                onClick={() => onSelectCategory(cat.slug)}
                                className="text-[#F4F0E8] transition-colors hover:text-[#C9A85B]"
                              >
                                {cat.name}
                              </button>
                            ) : (
                              <span>{cat.name}</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {authorValue && (
                    <div className="sm:text-center">
                      <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                        Production
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                        {authorValue}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center sm:pt-3.5">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center gap-2 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#A5A5AD] transition-colors hover:text-[#C9A85B]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#C9A85B]" aria-hidden="true" />
                          Link Copied
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Share Project
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Embedded Media (only when configured in CMS) */}
              {hasEmbedded && (
                <div className="mt-10 space-y-8">
                  <EmbeddedMediaSection items={post.embedded_media} placement="top" />
                  <EmbeddedMediaSection
                    items={post.embedded_media}
                    placement="inline"
                    heading="Event Highlights"
                  />
                  <EmbeddedMediaSection
                    items={post.embedded_media}
                    placement="bottom"
                    heading="More Event Media"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Related Projects (opens inside the same viewer) */}
          {relatedPosts.length > 0 && (
            <section
              aria-label="Related projects"
              className="mx-auto mt-10 max-w-5xl px-5 sm:mt-14 sm:px-8"
            >
              <div className="border-t border-[#C9A85B]/20 pt-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                      Continue Exploring
                    </p>
                    <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F4F0E8] sm:text-3xl">
                      Related Projects
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#A5A5AD] transition-colors hover:text-[#C9A85B] whitespace-nowrap"
                  >
                    All Works
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedPosts.map((rel) => {
                    const thumb = getLeadThumbnail(rel);
                    return (
                      <a
                        key={rel.id}
                        href={`/blog/${encodeURIComponent(rel.slug)}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                          e.preventDefault();
                          onOpenProject(rel.slug, rel);
                        }}
                        className="group relative block aspect-[16/9] overflow-hidden rounded-[4px] bg-[#080d19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
                      >
                        {thumb ? (
                          <ResilientImage
                            src={thumb.url}
                            alt={thumb.alt}
                            fallbackTitle={rel.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] group-hover:brightness-[1.06]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-end bg-gradient-to-br from-[#0e172a] to-[#060911] p-5" />
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/90 via-[#050810]/30 to-transparent" />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
                          <h3 className="font-[family-name:var(--font-body)] text-base font-medium uppercase leading-snug tracking-[0.04em] text-[#F4F0E8] transition-colors group-hover:text-[#C9A85B]">
                            {rel.title}
                          </h3>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );

  const activeViewerNode = isMobile ? mobileViewerNode : desktopViewerNode;

  if (typeof document === 'undefined') {
    return activeViewerNode;
  }

  return createPortal(activeViewerNode, document.body);
};
