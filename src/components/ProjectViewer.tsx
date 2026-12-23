import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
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

  // Sync cached post immediately when slug changes, then always fetch full fresh record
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

  // Lock background page scroll while viewer is open and move focus to close control
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({preventScroll: true});
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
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

  // Preload adjacent slides only (avoids downloading large galleries all at once)
  useEffect(() => {
    if (total <= 1) return;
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
  }, [safeIndex, total, slides]);

  // Keyboard navigation: Left, Right, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (hasMultiple && e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, hasMultiple, goNext, goPrev]);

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
  const hasDetailsColumn = Boolean(eventDateLabel || hasCategories || authorValue);
  const hasOverview = Boolean(post?.excerpt && post.excerpt.trim());
  const hasBody = Boolean(post && hasRichTextContent(post.content_json));
  const hasEmbedded = Boolean(post?.embedded_media && post.embedded_media.length > 0);
  const hasInfoSection = hasOverview || hasBody || hasDetailsColumn || hasEmbedded;

  const slideAnimClass =
    slideDirection === 'next'
      ? 'viewer-slide-next'
      : slideDirection === 'prev'
        ? 'viewer-slide-prev'
        : 'viewer-stage-enter';

  return (
    <div
      ref={scrollerRef}
      role="dialog"
      aria-modal="true"
      aria-label={post ? `${post.title} project viewer` : 'Project viewer'}
      className="viewer-fade-enter fixed inset-0 z-50 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#050810]/95 backdrop-blur-md"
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
            className="h-full w-full scale-110 object-cover opacity-[0.18] blur-[58px] transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050810]/70 via-[#050810]/78 to-[#060911]" />
        </div>
      )}

      {/* Fixed Minimal Top Bar — keeps Close and Slideshow Controls accessible while scrolling */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-transparent bg-[#050810]/75 px-4 py-3.5 backdrop-blur-md sm:px-8 sm:py-4">
        <div className="flex min-w-0 items-center gap-4">
          {hasMultiple ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project image"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C9A85B]/25 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B]"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C9A85B]/25 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B]"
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
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A85B]/35 bg-[#060911]/70 text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex min-h-[75vh] flex-col items-center justify-center px-6">
          <div className="aspect-[16/9] w-full max-w-4xl animate-pulse rounded-[4px] bg-[#0b1120]/80" />
          <div className="mt-8 h-6 w-64 animate-pulse rounded bg-[#0b1120]/80" />
        </div>
      )}

      {/* Not Found State */}
      {!loading && (notFound || !post) && (
        <div className="flex min-h-[75vh] flex-col items-center justify-center px-6 text-center">
          <p className="editorial-eyebrow">Works Archive</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold text-[#F4F0E8]">
            Project Not Found
          </h1>
          <p className="mt-3 max-w-md font-[family-name:var(--font-body)] text-sm text-[#A5A5AD]">
            This project may have been unpublished, archived, or its preview link may have expired.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-8 inline-flex min-h-[44px] items-center rounded-[4px] border border-[#C9A85B]/50 px-6 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:bg-[#C9A85B]/10 hover:text-[#C9A85B]"
          >
            Return to Works
          </button>
        </div>
      )}

      {/* Main Immersive Content */}
      {!loading && post && (
        <article className="pb-24">
          {/* PART 3.2 — Cinematic Centered Slideshow Stage */}
          <section
            aria-label={`${post.title} image slideshow`}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative flex flex-col items-center justify-center pt-4 pb-8 sm:pt-6 sm:pb-10 lg:min-h-[calc(100vh-112px)] lg:justify-center lg:pt-2 lg:pb-12"
          >
            {activeSlide ? (
              <div className="relative flex w-full items-center justify-center overflow-hidden px-4 md:px-0">
                {/* Flanking Previous Preview (desktop / wide tablet, only when 3+ distinct images) */}
                {prevSlide && (
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={`View previous image (${(prevIndex ?? 0) + 1} of ${total})`}
                    className="group relative hidden shrink-0 overflow-hidden rounded-[4px] opacity-40 transition-all duration-300 hover:opacity-70 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-[#C9A85B] md:block md:w-[19vw] lg:w-[22vw] -translate-x-5 lg:-translate-x-7"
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

                {/* Dominant Central Image (55%–65% desktop viewport width) */}
                <div
                  className={`relative z-10 flex shrink-0 flex-col items-center justify-center ${
                    total === 1
                      ? 'w-full max-w-[92vw] md:w-[76vw] lg:w-[64vw] lg:max-w-[1040px]'
                      : total === 2
                        ? 'w-full max-w-[92vw] md:w-[68vw] lg:w-[60vw] lg:max-w-[960px]'
                        : 'w-full max-w-[92vw] md:w-[62vw] lg:w-[58vw] lg:max-w-[940px]'
                  }`}
                >
                  <div
                    key={`${activeSlide.mediaId}-${safeIndex}`}
                    className={`${slideAnimClass} relative flex w-full items-center justify-center`}
                  >
                    <div className="relative flex max-h-[60vh] w-full items-center justify-center overflow-hidden rounded-[4px] bg-[#060911]/60 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] sm:max-h-[65vh]">
                      <ResilientImage
                        src={activeSlide.url}
                        alt={activeSlide.alt_text || post.title}
                        fallbackTitle={post.title}
                        className="max-h-[60vh] w-auto max-w-full rounded-[4px] object-contain sm:max-h-[65vh]"
                        loading="eager"
                      />
                    </div>
                  </div>

                  {/* Mobile / Stage Prev & Next Arrows */}
                  {hasMultiple && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous image"
                        className="absolute top-1/2 left-2.5 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#F4F0E8]/20 bg-[#050810]/65 text-[#F4F0E8] backdrop-blur-sm transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] md:-left-14 md:h-11 md:w-11"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next image"
                        className="absolute top-1/2 right-2.5 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#F4F0E8]/20 bg-[#050810]/65 text-[#F4F0E8] backdrop-blur-sm transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] focus-visible:outline-2 focus-visible:outline-[#C9A85B] md:-right-14 md:h-11 md:w-11"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {/* Flanking Next Preview (desktop / wide tablet, only when 2+ distinct images) */}
                {nextSlide && (
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={`View next image (${(nextIndex ?? 0) + 1} of ${total})`}
                    className={`group relative hidden shrink-0 overflow-hidden rounded-[4px] opacity-40 transition-all duration-300 hover:opacity-70 focus-visible:opacity-90 focus-visible:outline-2 focus-visible:outline-[#C9A85B] md:block ${
                      total === 2
                        ? 'md:w-[22vw] lg:w-[24vw] translate-x-5 lg:translate-x-7'
                        : 'md:w-[19vw] lg:w-[22vw] translate-x-5 lg:translate-x-7'
                    }`}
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
              <div className="mx-auto flex aspect-[16/9] w-full max-w-3xl flex-col items-center justify-center rounded-[4px] border border-[#C9A85B]/20 bg-[#080d19] px-8 text-center">
                <p className="editorial-eyebrow">White Horse Productions</p>
                <p className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-[#F4F0E8]">
                  {post.title}
                </p>
              </div>
            )}

            {/* Centered Project Title & Optional Slide Caption Below Stage */}
            <div className="mt-7 max-w-3xl px-6 text-center sm:mt-8">
              <h1 className="font-[family-name:var(--font-display)] text-[22px] font-medium leading-[1.2] tracking-[0.01em] text-[#F4F0E8] sm:text-[26px] [text-wrap:balance]">
                {post.title}
              </h1>
              {activeSlide?.caption && activeSlide.caption.trim() && (
                <p className="mt-2 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[#A5A5AD] sm:text-[13px]">
                  {activeSlide.caption.trim()}
                </p>
              )}
            </div>
          </section>

          {/* PART 3.5 — Dedicated Editorial Project Information Section Below Slideshow */}
          {hasInfoSection && (
            <section
              aria-label="Project details"
              className="mx-auto max-w-5xl px-6 pt-6 sm:px-10 sm:pt-10"
            >
              <div className="border-t border-[#C9A85B]/20 pt-10 sm:pt-14">
                <div
                  className={
                    hasDetailsColumn
                      ? 'grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14'
                      : 'mx-auto max-w-3xl'
                  }
                >
                  {/* Primary Editorial Column: Overview & Full Description */}
                  <div className={hasDetailsColumn ? 'lg:col-span-8' : ''}>
                    <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight text-[#F4F0E8] sm:text-[34px]">
                      {post.title}
                    </h2>

                    {hasOverview && (
                      <div className="mt-6">
                        <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                          Project Overview
                        </p>
                        <p className="mt-2.5 font-[family-name:var(--font-body)] text-[15px] leading-[1.75] text-[#D5D2D0] sm:text-base">
                          {post.excerpt.trim()}
                        </p>
                      </div>
                    )}

                    {hasBody && (
                      <div className="mt-9 border-t border-[#C9A85B]/15 pt-8 font-[family-name:var(--font-body)]">
                        <TipTapRenderer doc={post.content_json} />
                      </div>
                    )}
                  </div>

                  {/* Secondary Details Column (renders only non-empty CMS fields) */}
                  {hasDetailsColumn && (
                    <aside className="lg:col-span-4">
                      <dl className="divide-y divide-[#C9A85B]/15 border-y border-[#C9A85B]/15">
                        {eventDateLabel && (
                          <div className="py-4">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Event Date
                            </dt>
                            <dd className="mt-1.5 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8] tabular-nums">
                              <time dateTime={getEventDateTimeAttr(post.event_start_date)}>
                                {eventDateLabel}
                              </time>
                            </dd>
                          </div>
                        )}

                        {hasCategories && (
                          <div className="py-4">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Event Category
                            </dt>
                            <dd className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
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
                          <div className="py-4">
                            <dt className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                              Production
                            </dt>
                            <dd className="mt-1.5 font-[family-name:var(--font-body)] text-sm text-[#F4F0E8]">
                              {authorValue}
                            </dd>
                          </div>
                        )}

                        <div className="py-4">
                          <dt className="sr-only">Share project</dt>
                          <dd className="flex items-center gap-4">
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
                        <div className="mt-7">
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
              </div>

              {/* Embedded Video / Social Media if configured in CMS */}
              {hasEmbedded && (
                <div className="mt-12 space-y-10">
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

          {/* Related Projects (opens seamlessly inside the same viewer) */}
          {relatedPosts.length > 0 && (
            <section
              aria-label="Related projects"
              className="mx-auto mt-16 max-w-6xl px-6 sm:px-10"
            >
              <div className="border-t border-[#C9A85B]/20 pt-10">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="font-[family-name:var(--font-body)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A85B]">
                      Continue Exploring
                    </p>
                    <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F4F0E8] sm:text-3xl">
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

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5">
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
};
