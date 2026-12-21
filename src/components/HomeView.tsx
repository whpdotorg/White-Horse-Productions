import React, {useEffect, useState} from 'react';
import {ArrowRight, Calendar} from 'lucide-react';
import type {PostRecord} from '../../worker/types.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {formatEventDateRange, getEventDateTimeAttr} from '../utils/eventDate.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {HeroMediaCarousel} from './HeroMediaCarousel.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onOpenArticle: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenArticle,
  onEnquire,
}) => {
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setPostsLoading(true);

    fetch('/api/public/posts?limit=10&sort=event_desc', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {posts?: PostRecord[]} | null) => {
        if (!active) return;
        const rows = Array.isArray(data?.posts) ? data.posts : [];
        setPosts(rows.filter((post) => post.status === 'published').slice(0, 10));
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setPostsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const desktopGridClass =
    posts.length === 1
      ? 'md:grid md:max-w-xl md:grid-cols-1 md:gap-6'
      : posts.length === 2
        ? 'md:grid md:grid-cols-2 md:gap-6'
        : 'md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-3';

  return (
    <div className="page-transition-enter">
      {/* 1. Minimal Typography-Led Hero */}
      <section className="relative overflow-hidden border-b border-[#1b2844]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-[#1e3a8a]/15 blur-3xl sm:h-96 sm:w-[48rem]"
        />

        <div className="mx-auto max-w-6xl px-5 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-12 lg:px-10 lg:pt-16 lg:pb-14">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
              <BrandLogo variant="emblem" size="eyebrow" decorative />
              <span>White Horse Productions &nbsp;·&nbsp; Bengaluru</span>
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.15rem,7vw,5.25rem)] font-semibold leading-[1.06] tracking-[-0.02em] sm:mt-5">
              <span className="block whitespace-nowrap text-[#F4F6FA]">Your Vision.</span>
              <span className="block whitespace-nowrap text-[#D4AF37]">Our Execution.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A3B1C6] sm:mt-5 sm:text-base">
              End-to-end event management and stage production for government, corporate and
              institutional clients.
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onEnquire({inquiryType: 'Corporate Events & Conferences'});
                }}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Discuss Your Event
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('services');
                }}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#243456] bg-[#0b1120] px-7 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Explore Our Services
              </a>
            </div>
          </div>

          {/* Layered Featured Event Media Carousel (CMS-managed with approved fallback) */}
          <HeroMediaCarousel />
        </div>
      </section>

      {/* 2. Latest Works (hidden when no published works exist) */}
      {!postsLoading && posts.length > 0 && (
        <section
          aria-labelledby="latest-insights-heading"
          className="mx-auto max-w-7xl px-5 py-10 sm:px-6 sm:py-12 lg:px-10 lg:py-16"
        >
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
              WORKS &amp; UPDATES
            </p>
            <h2
              id="latest-insights-heading"
              className="mt-1.5 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]"
            >
              Latest Works
            </h2>
          </div>

          <div
            className={`mt-5 divide-y divide-[#1b2844]/85 border-t border-b border-[#1b2844]/85 md:mt-8 md:divide-y-0 md:border-t-0 md:border-b-0 ${desktopGridClass}`}
          >
            {posts.map((post) => {
              const articleHref = `/blog/${encodeURIComponent(post.slug)}`;
              const categoryLabel = post.categories?.[0]?.name || 'Works';
              const eventDateLabel = formatEventDateRange(post.event_start_date, post.event_end_date);

              return (
                <article
                  key={post.id}
                  className="group md:flex md:flex-col md:overflow-hidden md:rounded-2xl md:border md:border-[#1b2844] md:bg-[#0b1120] md:transition-all md:duration-300 md:hover:-translate-y-0.5 md:hover:border-[#D4AF37]/45"
                >
                  <a
                    href={articleHref}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      onOpenArticle(post.slug);
                    }}
                    className="flex flex-row items-start gap-3.5 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] min-[390px]:gap-4 md:h-full md:flex-col md:items-stretch md:gap-0 md:py-0"
                  >
                    {/* Thumbnail: fixed 4:3 on mobile horizontal row, 16:10 on desktop editorial card */}
                    <div className="relative aspect-[4/3] w-[116px] shrink-0 overflow-hidden rounded-lg bg-[#060911] min-[390px]:w-[128px] md:aspect-[16/10] md:w-full md:rounded-none">
                      {post.featured_image?.url ? (
                        <ResilientImage
                          src={post.featured_image.url}
                          alt={post.featured_image.alt_text || post.title}
                          fallbackTitle={post.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-3 md:p-6">
                          <BrandLogo
                            variant="emblem"
                            size="empty"
                            decorative
                            className="!h-9 md:!h-14"
                          />
                        </div>
                      )}
                    </div>

                    {/* Text block */}
                    <div className="flex min-w-0 flex-1 flex-col justify-start md:justify-between md:p-6">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#D4AF37] sm:text-[11px]">
                          {categoryLabel}
                        </p>

                        <h3 className="mt-1 line-clamp-3 break-words font-display text-[19px] font-semibold leading-[1.2] text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A] sm:text-xl md:mt-2.5 md:text-2xl md:leading-snug">
                          {post.title}
                        </h3>

                        {eventDateLabel && (
                          <time
                            dateTime={getEventDateTimeAttr(post.event_start_date)}
                            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#A3B1C6] tabular-nums md:mt-3 md:text-xs"
                          >
                            <Calendar className="h-3 w-3 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                            <span className="truncate">{eventDateLabel}</span>
                          </time>
                        )}
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>

          <div className="mt-6 flex justify-start md:mt-9">
            <a
              href="/works"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onNavigate('works');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg text-sm font-semibold text-[#D4AF37] transition-colors hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <span>View All Works</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      )}
    </div>
  );
};
