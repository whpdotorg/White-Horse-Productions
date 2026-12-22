import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Expand, X} from 'lucide-react';
import type {PostGalleryItem} from '../../worker/types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface ArticlePhotoSlideshowProps {
  images: PostGalleryItem[];
  articleTitle: string;
}

const SWIPE_THRESHOLD_PX = 40;

function formatCounter(index: number, total: number): string {
  const pad = total >= 10 ? 2 : 1;
  return `${String(index + 1).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
}

export const ArticlePhotoSlideshow: React.FC<ArticlePhotoSlideshowProps> = ({
  images,
  articleTitle,
}) => {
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

  const total = images.length;
  const hasMultiple = total > 1;
  const firstKey = images[0]?.mediaId || images[0]?.url || '';

  useEffect(() => {
    setCurrentIndex(0);
    setLightboxOpen(false);
  }, [firstKey, total]);

  const safeIndex = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const activeImage = images[safeIndex];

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
      if (deltaX < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  if (total === 0 || !activeImage) {
    return null;
  }

  return (
    <>
      <figure
        aria-label={`${articleTitle} photo slideshow`}
        className="w-full"
      >
        {/* Main Editorial Slide Frame */}
        <div
          className="group relative w-full overflow-hidden border-y border-[#1b2844] bg-[#050810] sm:rounded-2xl sm:border"
          onTouchStart={(e) => handleTouchStart(slideTouchRef, e)}
          onTouchMove={(e) => handleTouchMove(slideTouchRef, e)}
          onTouchEnd={() => handleTouchEnd(slideTouchRef)}
        >
          <div className="aspect-[4/3] max-h-[72vh] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[16/9]">
            <div
              className="flex h-full w-full transition-transform duration-500 ease-out"
              style={{transform: `translate3d(-${safeIndex * 100}%, 0, 0)`}}
            >
              {images.map((item, idx) => {
                const isPortrait =
                  Boolean(item.width && item.height && item.height > item.width);
                return (
                  <div
                    key={`${item.mediaId}-${idx}`}
                    className="relative h-full w-full shrink-0 bg-[#050810]"
                    aria-hidden={idx !== safeIndex}
                  >
                    <button
                      type="button"
                      tabIndex={idx === safeIndex ? 0 : -1}
                      aria-label={`Open photo ${idx + 1} of ${total} in full view`}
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
                        src={item.url}
                        alt={item.alt_text || articleTitle}
                        className={`h-full w-full ${
                          isPortrait ? 'object-contain' : 'object-cover'
                        }`}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Discreet fullscreen affordance */}
          <button
            type="button"
            aria-label="Expand image fullscreen"
            onClick={() => setLightboxOpen(true)}
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37]/70 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:top-4 sm:right-4 sm:h-10 sm:w-10"
          >
            <Expand className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Navigation Arrows — hidden when there is only 1 photo */}
          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous photograph"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:left-4 sm:h-12 sm:w-12"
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
                className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#060911]/70 text-[#F4F6FA] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37] sm:right-4 sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Caption & Subtle Pagination Row */}
        {(activeImage.caption || hasMultiple) && (
          <div className="mt-3.5 flex flex-col gap-3 px-4 sm:flex-row sm:items-start sm:justify-between sm:px-1">
            <figcaption className="min-w-0 flex-1 text-xs leading-relaxed text-[#A3B1C6] sm:text-sm">
              {activeImage.caption}
            </figcaption>

            {hasMultiple && (
              <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                <div
                  role="tablist"
                  aria-label="Slideshow photographs"
                  className="flex items-center gap-1.5"
                >
                  {images.map((item, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={`dot-${item.mediaId}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Go to photograph ${idx + 1} of ${total}`}
                        onClick={() => setCurrentIndex(idx)}
                        className="flex h-6 items-center justify-center px-0.5 focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-all duration-300 ${
                            isActive
                              ? 'w-6 bg-[#D4AF37]'
                              : 'w-1.5 bg-[#2d3f63] hover:bg-[#6C7C96]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono text-xs tracking-wider text-[#6C7C96] tabular-nums">
                  {formatCounter(safeIndex, total)}
                </span>
              </div>
            )}
          </div>
        )}
      </figure>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${articleTitle} photograph lightbox`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04070e]/95 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={(e) => handleTouchStart(lightboxTouchRef, e)}
          onTouchMove={(e) => handleTouchMove(lightboxTouchRef, e)}
          onTouchEnd={() => handleTouchEnd(lightboxTouchRef)}
        >
          {/* Top Bar */}
          <div className="pointer-events-none fixed inset-x-0 top-0 flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
            {hasMultiple ? (
              <span className="pointer-events-auto rounded-full border border-white/10 bg-[#060911]/70 px-3.5 py-1.5 font-mono text-xs text-[#CBD5E1] tabular-nums">
                {formatCounter(safeIndex, total)}
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              aria-label="Close fullscreen gallery"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(false);
              }}
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#060911]/75 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Prev / Next Controls — hidden for single-image articles */}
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

          {/* Uncropped Photograph */}
          <div
            className="flex max-h-[86vh] max-w-6xl flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImage.url}
              alt={activeImage.alt_text || articleTitle}
              className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain select-none"
            />
            {activeImage.caption && (
              <p className="mt-4 max-w-3xl px-2 text-center text-sm leading-relaxed text-[#CBD5E1]">
                {activeImage.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
