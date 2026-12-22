import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import type {MediaRecord} from '../../worker/types.ts';

interface HeroSlide {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

function getSignedOffset(index: number, activeIndex: number, length: number): number {
  let diff = (index - activeIndex) % length;
  if (diff > length / 2) diff -= length;
  if (diff < -length / 2) diff += length;
  return diff;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return reduced;
}

interface HeroMediaCarouselProps {
  initialMedia?: MediaRecord[];
}

export const HeroMediaCarousel: React.FC<HeroMediaCarouselProps> = ({initialMedia}) => {
  const hasExternalMedia = initialMedia !== undefined;
  const [slides, setSlides] = useState<HeroSlide[]>(() =>
    (initialMedia ?? [])
      .filter((item) => Boolean(item?.url))
      .map((item) => ({
        id: item.id,
        src: item.url,
        alt: item.alt_text || item.caption || item.filename || 'White Horse Productions event',
        width: item.width && item.width > 0 ? item.width : 1280,
        height: item.height && item.height > 0 ? item.height : 800,
      })),
  );
  const [loadedFromApi, setLoadedFromApi] = useState(hasExternalMedia);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const didSwipe = useRef(false);

  useEffect(() => {
    if (hasExternalMedia) {
      const rows = (initialMedia ?? []).filter((item) => Boolean(item?.url));
      setSlides(
        rows.map((item) => ({
          id: item.id,
          src: item.url,
          alt: item.alt_text || item.caption || item.filename || 'White Horse Productions event',
          width: item.width && item.width > 0 ? item.width : 1280,
          height: item.height && item.height > 0 ? item.height : 800,
        })),
      );
      setActiveIndex(0);
      setLoadedFromApi(true);
      return;
    }

    let active = true;
    fetch('/api/public/hero-media', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {media?: MediaRecord[]} | null) => {
        if (!active) return;
        const rows = Array.isArray(data?.media)
          ? data.media.filter((item) => Boolean(item?.url))
          : [];
        if (rows.length > 0) {
          setSlides(
            rows.map((item) => ({
              id: item.id,
              src: item.url,
              alt: item.alt_text || item.caption || item.filename || 'White Horse Productions event',
              width: item.width && item.width > 0 ? item.width : 1280,
              height: item.height && item.height > 0 ? item.height : 800,
            })),
          );
          setActiveIndex(0);
        } else {
          setSlides([]);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        if (active) {
          setSlides([]);
          setActiveIndex(0);
        }
      })
      .finally(() => {
        if (active) setLoadedFromApi(true);
      });

    return () => {
      active = false;
    };
  }, [hasExternalMedia, initialMedia]);

  // Preload only the first prominent slide image (when CMS featured media resolves)
  useEffect(() => {
    if (!loadedFromApi || slides.length === 0) return;
    const first = slides[0];
    if (!first) return;
    const existing = document.head.querySelector(`link[rel="preload"][href="${first.src}"]`);
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = first.src;
    document.head.appendChild(link);
    return () => {
      if (link.parentNode) link.parentNode.removeChild(link);
    };
  }, [loadedFromApi, slides]);

  // Pause autoplay when carousel leaves viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInView(entry.isIntersecting);
      },
      {threshold: 0.2},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Pause autoplay when browser tab is inactive
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const count = slides.length;
  const hasMultiple = count > 1;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((curr) => (curr + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((curr) => (curr - 1 + count) % count);
  }, [count]);

  const goTo = useCallback(
    (index: number) => {
      if (count <= 1) return;
      setActiveIndex(((index % count) + count) % count);
    },
    [count],
  );

  // Automatic advance every 4.5s
  useEffect(() => {
    if (!hasMultiple || reducedMotion || isHovered || isFocused || !isInView || !isTabVisible) {
      return;
    }
    const timer = window.setInterval(goNext, 4500);
    return () => window.clearInterval(timer);
  }, [hasMultiple, reducedMotion, isHovered, isFocused, isInView, isTabVisible, goNext]);

  // Touch / pointer swipe handlers (vertical-scroll safe)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    const t = e.touches[0];
    pointerStartX.current = t.clientX;
    pointerStartY.current = t.clientY;
    didSwipe.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || pointerStartX.current === null || pointerStartY.current === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - pointerStartX.current;
    const dy = t.clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;

    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      didSwipe.current = true;
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  // Render nothing when no featured hero media is selected in the CMS
  if (count === 0) {
    return null;
  }

  // Single CMS-selected featured image
  if (!hasMultiple) {
    const single = slides[0];
    return (
      <figure className="mt-8 overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] sm:mt-11 sm:rounded-2xl">
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10]">
          <img
            src={single.src}
            alt={single.alt}
            width={single.width}
            height={single.height}
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </figure>
    );
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured event photography gallery"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className="mt-8 w-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] sm:mt-11"
    >
      {/* Layered Three-Image Stage */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative mx-auto w-full touch-pan-y overflow-x-clip py-2 sm:py-3"
      >
        {/* Intrinsic height spacer driven by center slide aspect ratio (zero CLS) */}
        <div
          aria-hidden="true"
          className="mx-auto w-[80%] aspect-[16/10] sm:w-[70%] md:w-[64%] lg:w-[58%]"
        />

        {slides.map((slide, index) => {
          let offset = getSignedOffset(index, activeIndex, count);
          // For 2-image galleries, render active centered and the other peeking cleanly on right
          if (count === 2 && offset === -1) offset = 1;

          const isCenter = offset === 0;
          const isLeft = offset === -1;
          const isRight = offset === 1;
          const isAdjacent = isLeft || isRight;

          let positionClass =
            'z-10 opacity-0 scale-[0.72] pointer-events-none -translate-x-1/2 -translate-y-1/2';

          if (isCenter) {
            positionClass =
              'z-30 opacity-100 scale-100 -translate-x-1/2 -translate-y-1/2 border-white/15 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.9)]';
          } else if (isLeft) {
            positionClass =
              'z-20 cursor-pointer opacity-55 hover:opacity-80 scale-[0.82] sm:scale-[0.84] -translate-x-[108%] sm:-translate-x-[104%] md:-translate-x-[102%] lg:-translate-x-[100%] -translate-y-1/2 border-white/10 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.85)]';
          } else if (isRight) {
            positionClass =
              'z-20 cursor-pointer opacity-55 hover:opacity-80 scale-[0.82] sm:scale-[0.84] translate-x-[8%] sm:translate-x-[4%] md:translate-x-[2%] lg:translate-x-[0%] -translate-y-1/2 border-white/10 shadow-[0_14px_34px_-14px_rgba(0,0,0,0.85)]';
          }

          const transitionClass = reducedMotion
            ? ''
            : 'transition-[transform,opacity,border-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]';

          return (
            <button
              key={slide.id}
              type="button"
              tabIndex={isAdjacent ? 0 : -1}
              aria-hidden={!isCenter && !isAdjacent}
              aria-current={isCenter ? 'true' : undefined}
              aria-label={
                isCenter
                  ? `Featured image ${index + 1} of ${count}: ${slide.alt}`
                  : `Show featured image ${index + 1} of ${count}`
              }
              onClick={() => {
                if (didSwipe.current) {
                  didSwipe.current = false;
                  return;
                }
                if (isAdjacent) goTo(index);
              }}
              className={`absolute top-1/2 left-1/2 block aspect-[16/10] w-[80%] overflow-hidden rounded-lg border bg-[#0b1120] sm:w-[70%] sm:rounded-xl md:w-[64%] lg:w-[58%] lg:rounded-2xl ${positionClass} ${transitionClass}`}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                width={slide.width}
                height={slide.height}
                loading={isCenter || index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={index === 0 && isCenter ? 'high' : 'auto'}
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </button>
          );
        })}
      </div>

      {/* Controls & Pagination Indicators (outside photographs so images remain clean) */}
      <div className="mt-5 flex items-center justify-center gap-4 sm:mt-6 sm:gap-5">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous featured image"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#243456] bg-[#0b1120] text-[#CBD5E1] transition-colors duration-200 hover:border-[#D4AF37]/65 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Select featured image">
          {slides.map((slide, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to image ${index + 1} of ${count}`}
                onClick={() => goTo(index)}
                className="flex h-8 min-w-[20px] items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    active ? 'w-6 bg-[#D4AF37]' : 'w-1.5 bg-[#334155] hover:bg-[#64748B]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next featured image"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#243456] bg-[#0b1120] text-[#CBD5E1] transition-colors duration-200 hover:border-[#D4AF37]/65 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
