import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Expand, X} from 'lucide-react';
import type {FeaturedWorksSlideItem} from '../../worker/types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface FeaturedWorksSlideshowProps {
  /** When provided (e.g. CMS preview), skips fetching from the public API. */
  slides?: FeaturedWorksSlideItem[];
  className?: string;
}

const SWIPE_THRESHOLD_PX = 40;

function formatCounter(index: number, total: number): string {
  const pad = total >= 10 ? 2 : 1;
  return `${String(index + 1).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
}

export const FeaturedWorksSlideshow: React.FC<FeaturedWorksSlideshowProps> = ({
  slides: propSlides,
  className = '',
}) => {
  const [fetchedSlides, setFetchedSlides] = useState<FeaturedWorksSlideItem[]>([]);
  const [loaded, setLoaded] = useState(Boolean(propSlides));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const slideTouchRef = useRef<{startX: number; startY: number; endX: number; endY: number} | null>(
    null,
  );
  const lightboxTouchRef = useRef<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const didSwipeRef = useRef(false);

  useEffect(() => {
    if (propSlides !== undefined) {
      setLoaded(true);
      return;
    }

    let active = true;
    fetch('/api/public/featured-works', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {slides?: FeaturedWorksSlideItem[]} | null) => {
        if (!active) return;
        const rows = Array.isArray(data?.slides)
          ? data.slides.filter((s) => Boolean(s?.url) && s.enabled !== false)
          : [];
        setFetchedSlides(rows);
      })
      .catch(() => {
        if (active) setFetchedSlides([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [propSlides]);

  const slides =
    propSlides !== undefined
      ? propSlides.filter((s) => Boolean(s?.url) && s.enabled !== false)
      : fetchedSlides;

  const total = slides.length;
  const hasMultiple = total > 1;
  const firstKey = slides[0]?.mediaId || slides[0]?.url || '';

  useEffect(() => {
    setCurrentIndex(0);
    setLightboxOpen(false);
  }, [firstKey, total]);

  const safeIndex = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const activeSlide = slides[safeIndex];

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (hasMultiple && e.key === 'ArrowRight') {
        goNext();
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        goPrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, hasMultiple, goNext, goPrev]);

  const handleTouchStart = (
    ref: React.MutableRefObject<{
      startX: number;
      startY: number;
      endX: number;
      endY: number;
    } | null>,
    e: React.TouchEvent,
  ) => {
    const touch = e.touches[0];
    if (!touch) return;
    didSwipeRef.current = false;
    ref.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      endX: touch.clientX,
      endY: touch.clientY,
    };
  };

  const handleTouchMove = (
    ref: React.MutableRefObject<{
      startX: number;
      startY: number;
      endX: number;
      endY: number;
    } | null>,
    e: React.TouchEvent,
  ) => {
    const touch = e.touches[0];
    if (!touch || !ref.current) return;
    ref.current.endX = touch.clientX;
    ref.current.endY = touch.clientY;
  };

  const handleTouchEnd = (
    ref: React.MutableRefObject<{
      startX: number;
      startY: number;
      endX: number;
      endY: number;
    } | null>,
  ) => {
    const gesture = ref.current;
    ref.current = null;
    if (!gesture || !hasMultiple) return;

    const deltaX = gesture.endX - gesture.startX;
    const deltaY = gesture.endY - gesture.startY;
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      didSwipeRef.current = true;
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  const handleRegionKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple || lightboxOpen) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  if (!loaded || total === 0 || !activeSlide) {
    return null;
  }

  return (
    <>
      <section
        aria-roledescription="carousel"
        aria-label="Featured Works photographs"
        className={`w-full ${className}`}
      >
        <div
          tabIndex={hasMultiple ? 0 : -1}
          onKeyDown={handleRegionKeyDown}
          onTouchStart={(e) => handleTouchStart(slideTouchRef, e)}
          onTouchMove={(e) => handleTouchMove(slideTouchRef, e)}
          onTouchEnd={() => handleTouchEnd(slideTouchRef)}
          className="group relative w-full overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#050810] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)] ring-1 ring-[#1b2844] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] sm:rounded-2xl"
        >
          {/* Editorial Slide Track */}
          <div className="aspect-[4/3] max-h-[68vh] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[16/9]">
            <div
              className="flex h-full w-full transition-transform duration-500 ease-out"
              style={{transform: `translate3d(-${safeIndex * 100}%, 0, 0)`}}
            >
              {slides.map((slide, idx) => {
                const isPortrait = Boolean(
                  slide.width && slide.height && slide.height > slide.width,
                );
                const hasOverlayText = Boolean(slide.title.trim() || slide.caption.trim());

                return (
                  <div
                    key={`${slide.mediaId}-${idx}`}
                    className="relative h-full w-full shrink-0 bg-[#050810]"
                    aria-hidden={idx !== safeIndex}
                  >
                    <button
                      type="button"
                      tabIndex={idx === safeIndex ? 0 : -1}
                      aria-label={`Open featured photograph ${idx + 1} of ${total} fullscreen`}
                      onClick={() => {
                        if (didSwipeRef.current) {
                          didSwipeRef.current = false;
                          return;
                        }
                        setLightboxOpen(true);
                      }}
                      className="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#D4AF37]"
                    >
                      <ResilientImage
                        src={slide.url}
                        alt={slide.alt_text || slide.title || 'White Horse Productions event'}
                        className={`h-full w-full ${
                          isPortrait ? 'object-contain' : 'object-cover object-center'
                        }`}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                      />
                    </button>

                    {/* Optional compact title/caption overlay at bottom edge */}
                    {hasOverlayText && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050810]/90 via-[#050810]/55 to-transparent px-4 pt-12 pb-3.5 text-left sm:px-7 sm:pt-16 sm:pb-6">
                        <div className="max-w-2xl">
                          {slide.title.trim() && (
                            <p className="font-display text-lg font-semibold leading-snug text-[#F4F6FA] drop-shadow-sm sm:text-2xl">
                              {slide.title.trim()}
                            </p>
                          )}
                          {slide.caption.trim() && (
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#CBD5E1] sm:mt-1 sm:text-sm">
                              {slide.caption.trim()}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Discreet fullscreen affordance */}
          <button
            type="button"
            aria-label="Expand photograph fullscreen"
            onClick={() => setLightboxOpen(true)}
            className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37]/75 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:top-4 sm:right-4 sm:h-10 sm:w-10"
          >
            <Expand className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Navigation Arrows — hidden when there is only 1 photograph */}
          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous featured photograph"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="absolute top-1/2 left-3 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:left-4 sm:h-12 sm:w-12"
              >
                <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next featured photograph"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="absolute top-1/2 right-3 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:right-4 sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Subtle Pagination Indicators — hidden for single-image slideshows */}
        {hasMultiple && (
          <div className="mt-3.5 flex items-center justify-between gap-4 px-1">
            <div
              role="tablist"
              aria-label="Select featured photograph"
              className="flex flex-wrap items-center gap-1.5"
            >
              {slides.map((slide, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={`fw-dot-${slide.mediaId}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to photograph ${idx + 1} of ${total}`}
                    onClick={() => setCurrentIndex(idx)}
                    className="flex h-7 items-center justify-center px-0.5 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-7 bg-[#D4AF37]'
                          : 'w-1.5 bg-[#2d3f63] hover:bg-[#6C7C96]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="shrink-0 font-mono text-xs tracking-wider text-[#6C7C96] tabular-nums">
              {formatCounter(safeIndex, total)}
            </span>
          </div>
        )}
      </section>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Featured Works photograph lightbox"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04070e]/95 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={(e) => handleTouchStart(lightboxTouchRef, e)}
          onTouchMove={(e) => handleTouchMove(lightboxTouchRef, e)}
          onTouchEnd={() => handleTouchEnd(lightboxTouchRef)}
        >
          <div className="pointer-events-none fixed inset-x-0 top-0 flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
            {hasMultiple ? (
              <span className="pointer-events-auto rounded-full border border-white/10 bg-[#060911]/75 px-3.5 py-1.5 font-mono text-xs text-[#CBD5E1] tabular-nums">
                {formatCounter(safeIndex, total)}
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              aria-label="Close fullscreen view"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(false);
              }}
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#060911]/75 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous photograph"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="fixed top-1/2 left-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#060911]/75 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:left-6 sm:h-12 sm:w-12"
              >
                <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next photograph"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                className="fixed top-1/2 right-3 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#060911]/75 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:right-6 sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </button>
            </>
          )}

          <div
            className="flex max-h-[86vh] max-w-6xl flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeSlide.url}
              alt={activeSlide.alt_text || activeSlide.title || 'Featured work photograph'}
              className="max-h-[76vh] w-auto max-w-full rounded-lg object-contain select-none"
            />
            {(activeSlide.title.trim() || activeSlide.caption.trim()) && (
              <div className="mt-4 max-w-3xl px-2 text-center">
                {activeSlide.title.trim() && (
                  <p className="font-display text-lg font-semibold text-[#F4F6FA] sm:text-xl">
                    {activeSlide.title.trim()}
                  </p>
                )}
                {activeSlide.caption.trim() && (
                  <p className="mt-1 text-sm leading-relaxed text-[#CBD5E1]">
                    {activeSlide.caption.trim()}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
