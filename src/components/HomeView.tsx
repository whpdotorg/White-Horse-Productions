import React, {useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import type {PostRecord} from '../../worker/types.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {HeroMediaCarousel} from './HeroMediaCarousel.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onOpenArticle: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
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

    fetch('/api/public/posts?limit=3&sort=recent', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {posts?: PostRecord[]} | null) => {
        if (!active) return;
        const rows = Array.isArray(data?.posts) ? data.posts : [];
        setPosts(rows.filter((post) => post.status === 'published').slice(0, 3));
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

  const gridClass =
    posts.length === 1
      ? 'mt-10 grid max-w-xl grid-cols-1 gap-6'
      : posts.length === 2
        ? 'mt-10 grid grid-cols-1 gap-6 md:grid-cols-2'
        : 'mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3';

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

            <h1 className="mt-4 font-display text-[clamp(2.6rem,7vw,5.25rem)] font-semibold leading-[1.03] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance] sm:mt-5">
              We make big events happen.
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

      {/* 2. Latest Insights & Updates (hidden when no published blog posts exist) */}
      {!postsLoading && posts.length > 0 && (
        <section
          aria-labelledby="latest-insights-heading"
          className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
                Blog &amp; Updates
              </p>
              <h2
                id="latest-insights-heading"
                className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]"
              >
                Latest Insights &amp; Updates
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
                News, event highlights and perspectives from White Horse Productions.
              </p>
            </div>

            <a
              href="/blog"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onNavigate('blog');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
            >
              View All Blog Posts
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className={gridClass}>
            {posts.map((post) => {
              const articleHref = `/blog/${encodeURIComponent(post.slug)}`;
              const categoryLabel = post.categories?.[0]?.name || 'Blog';
              const dateIso = post.published_at || post.created_at;

              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/45"
                >
                  <a
                    href={articleHref}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      onOpenArticle(post.slug);
                    }}
                    className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060911]">
                      {post.featured_image?.url ? (
                        <ResilientImage
                          src={post.featured_image.url}
                          alt={post.featured_image.alt_text || post.title}
                          fallbackTitle={post.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-6">
                          <BrandLogo variant="emblem" size="empty" decorative />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-medium uppercase tracking-[0.14em] text-[#D4AF37]">
                            {categoryLabel}
                          </span>
                          {dateIso && (
                            <>
                              <span aria-hidden="true" className="text-[#6C7C96]">
                                ·
                              </span>
                              <time
                                dateTime={dateIso}
                                className="font-mono text-[#A3B1C6] tabular-nums"
                              >
                                {formatDate(dateIso)}
                              </time>
                            </>
                          )}
                        </div>

                        <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                          {post.title}
                        </h3>

                        {post.excerpt && (
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="mt-6 flex items-center border-t border-[#1b2844]/80 pt-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E7C65A] transition-transform group-hover:translate-x-1">
                          Read Article
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
