import React, {useCallback, useEffect, useState} from 'react';
import {Search, X} from 'lucide-react';
import type {BlogSettings, CategoryRecord, PostRecord} from '../../worker/types.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {WorksCursor} from './WorksCursor.tsx';

interface BlogListViewProps {
  initialCategorySlug?: string | null;
  /** When true, hides the floating hover cursor because the project viewer overlay is open. */
  viewerOpen?: boolean;
  onOpenArticle: (slug: string, cachedPost?: PostRecord | null) => void;
  onSelectCategory: (slug: string | null) => void;
}

const WORKS_PAGE_LIMIT = 24;

function resolveWorksTitle(rawTitle?: string | null): string {
  const cleaned = (rawTitle || '').trim();
  if (!cleaned || /^white horse productions blog$/i.test(cleaned)) {
    return 'Works';
  }
  return cleaned.replace(/\bBlog\b/g, 'Works');
}

/**
 * Thumbnail resolution per portfolio specification:
 * 1. Featured image first.
 * 2. First available gallery image when no featured image exists.
 */
function getPortfolioThumbnail(post: PostRecord): {url: string; alt_text: string} | null {
  if (post.featured_image?.url) {
    return {
      url: post.featured_image.url,
      alt_text: post.featured_image.alt_text || post.title,
    };
  }
  const firstGallery = post.gallery?.find((item) => Boolean(item?.url));
  if (firstGallery?.url) {
    return {
      url: firstGallery.url,
      alt_text: firstGallery.alt_text || post.title,
    };
  }
  return null;
}

export const BlogListView: React.FC<BlogListViewProps> = ({
  initialCategorySlug = null,
  viewerOpen = false,
  onOpenArticle,
  onSelectCategory,
}) => {
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [settings, setSettings] = useState<BlogSettings | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategorySlug);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'event_desc' | 'event_asc'>('event_desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHoveringCard, setIsHoveringCard] = useState(false);

  useEffect(() => {
    setActiveCategory(initialCategorySlug);
    setPage(1);
  }, [initialCategorySlug]);

  useEffect(() => {
    if (viewerOpen) {
      setIsHoveringCard(false);
    }
  }, [viewerOpen]);

  useEffect(() => {
    let active = true;
    fetch('/api/public/categories', {cache: 'no-store'})
      .then((r) => r.json())
      .then((data: {categories?: CategoryRecord[]}) => {
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const syncWorksMeta = useCallback(
    (s: BlogSettings | null, catSlug: string | null) => {
      if (viewerOpen) return;
      const worksTitle = resolveWorksTitle(s?.blog_title);
      const worksDescription =
        s?.blog_description ||
        'Selected event productions, stage showcases, and visual archives from White Horse Productions.';
      applyClientMeta({
        title: catSlug
          ? `${catSlug.replace(/-/g, ' ')} — ${worksTitle} | White Horse Productions`
          : `${worksTitle} — White Horse Productions`,
        description: worksDescription,
        canonicalPath: catSlug ? `/works/category/${encodeURIComponent(catSlug)}` : '/works',
      });
    },
    [viewerOpen],
  );

  // Restore Works page meta cleanly when returning from the project viewer overlay
  useEffect(() => {
    if (!viewerOpen && settings) {
      syncWorksMeta(settings, activeCategory);
    }
  }, [viewerOpen, settings, activeCategory, syncWorksMeta]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(WORKS_PAGE_LIMIT));
    params.set('sort', sortOrder);
    if (activeCategory) params.set('category', activeCategory);
    if (searchQuery) params.set('search', searchQuery);

    fetch(`/api/public/posts?${params.toString()}`, {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load projects.');
        return res.json();
      })
      .then(
        (data: {
          posts: PostRecord[];
          total: number;
          totalPages: number;
          settings?: BlogSettings;
        }) => {
          if (!active) return;
          setPosts(data.posts || []);
          setTotal(data.total ?? 0);
          setTotalPages(data.totalPages ?? 1);
          if (data.settings) {
            setSettings(data.settings);
            syncWorksMeta(data.settings, activeCategory);
          }
        },
      )
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load works.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, activeCategory, searchQuery, sortOrder, syncWorksMeta]);

  const handleCategoryClick = (slug: string | null) => {
    setActiveCategory(slug);
    setPage(1);
    onSelectCategory(slug);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>, post: PostRecord) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    setIsHoveringCard(false);
    onOpenArticle(post.slug, post);
  };

  const activeCategoryObj = categories.find((c) => c.slug === activeCategory);
  const visibleCategories = categories.filter(
    (c) => (c.post_count ?? 0) > 0 || c.slug === activeCategory,
  );

  return (
    <section className="page-transition-enter overflow-x-clip bg-[#060911] pt-10 pb-20 sm:pt-14 sm:pb-24">
      <WorksCursor active={isHoveringCard && !viewerOpen} />

      <div className="mx-auto max-w-[1720px] px-5 sm:px-6 lg:px-10">
        {/* Minimal Editorial Header */}
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="editorial-eyebrow">Selected Works</p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold leading-[1.1] tracking-[-0.01em] text-[#F4F0E8] sm:text-4xl lg:text-[44px] [text-wrap:balance]">
              {activeCategoryObj ? activeCategoryObj.name : resolveWorksTitle(settings?.blog_title)}
            </h1>
            <p className="mt-2.5 max-w-xl font-[family-name:var(--font-body)] text-[14px] leading-[1.6] text-[#A5A5AD]">
              {activeCategoryObj?.description ||
                settings?.blog_description ||
                'Live event productions, concerts, summits, and curated visual archives.'}
            </p>
          </div>

          {/* Discreet Search & Sort */}
          <div className="flex flex-wrap items-center gap-3 md:justify-end">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A5A5AD]/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value.trim() && searchQuery) {
                    setSearchQuery('');
                    setPage(1);
                  }
                }}
                placeholder="Search archive..."
                aria-label="Search works archive"
                className="h-9 w-full border-b border-[#C9A85B]/25 bg-transparent pr-8 pl-8 font-[family-name:var(--font-body)] text-xs text-[#F4F0E8] placeholder-[#A5A5AD]/65 transition-colors focus:border-[#C9A85B] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput('');
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-[#A5A5AD] transition-colors hover:text-[#F4F0E8]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </form>

            <select
              id="works-sort-select"
              aria-label="Sort projects"
              value={sortOrder}
              onChange={(e) => {
                const next = e.target.value === 'event_asc' ? 'event_asc' : 'event_desc';
                setSortOrder(next);
                setPage(1);
              }}
              className="h-9 shrink-0 border-b border-[#C9A85B]/25 bg-[#060911] pr-2 font-[family-name:var(--font-body)] text-xs text-[#D5D2D0] transition-colors focus:border-[#C9A85B] focus:outline-none"
            >
              <option value="event_desc">Latest first</option>
              <option value="event_asc">Oldest first</option>
            </select>
          </div>
        </header>

        {/* Quiet Hairline Category Filter Navigation */}
        {visibleCategories.length > 0 && (
          <nav
            aria-label="Filter projects by category"
            className="no-scrollbar mt-7 flex min-w-0 items-center gap-5 overflow-x-auto border-b border-[#C9A85B]/15 pb-px sm:mt-8 sm:gap-7"
          >
            <a
              href="/works"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                handleCategoryClick(null);
              }}
              className={`relative shrink-0 pb-3 font-[family-name:var(--font-body)] text-[11px] font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B] ${
                activeCategory === null
                  ? 'text-[#C9A85B] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[#C9A85B]'
                  : 'text-[#A5A5AD] hover:text-[#F4F0E8]'
              }`}
            >
              All Works
            </a>
            {visibleCategories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <a
                  key={cat.id}
                  href={`/works/category/${encodeURIComponent(cat.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    handleCategoryClick(cat.slug);
                  }}
                  className={`relative shrink-0 pb-3 font-[family-name:var(--font-body)] text-[11px] font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B] ${
                    isSelected
                      ? 'text-[#C9A85B] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[#C9A85B]'
                      : 'text-[#A5A5AD] hover:text-[#F4F0E8]'
                  }`}
                >
                  {cat.name}
                </a>
              );
            })}
          </nav>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="mt-8 sm:mt-10">
            {/* Mobile skeleton */}
            <div className="no-scrollbar -mx-5 flex gap-3.5 overflow-x-hidden px-5 md:hidden">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="aspect-[16/9] w-[78vw] max-w-[360px] shrink-0 animate-pulse rounded-[4px] bg-[#0b1120]"
                />
              ))}
            </div>
            {/* Desktop skeleton */}
            <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div
                  key={n}
                  className="aspect-[16/9] w-full animate-pulse rounded-[4px] bg-[#0b1120]"
                />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="mt-12 border-y border-rose-500/25 py-10 text-center">
            <p className="font-[family-name:var(--font-body)] text-sm text-rose-300">{error}</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-14 border-y border-[#C9A85B]/15 py-16 text-center">
            <div className="mb-4 flex justify-center opacity-80">
              <BrandLogo variant="emblem" size="empty" decorative />
            </div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#F4F0E8]">
              {searchQuery || activeCategory
                ? 'No matching projects found'
                : 'No projects published yet'}
            </h2>
            <p className="mt-2 font-[family-name:var(--font-body)] text-sm text-[#A5A5AD]">
              {searchQuery || activeCategory
                ? 'Clear your search or category filter to view the complete portfolio.'
                : 'Published event productions and visual archives will appear here.'}
            </p>
            {(searchQuery || activeCategory) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  handleCategoryClick(null);
                }}
                className="mt-6 inline-flex min-h-[40px] items-center rounded-[4px] border border-[#C9A85B]/50 px-5 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.16em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* PART 2 — Mobile Horizontal Swipeable Portfolio Gallery (~1.25 cards in viewport) */}
            <div className="mt-8 md:hidden">
              <div
                role="region"
                aria-label="Swipeable portfolio projects"
                className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto overflow-y-hidden px-5 pb-2"
              >
                {posts.map((post, idx) => {
                  const thumb = getPortfolioThumbnail(post);
                  return (
                    <a
                      key={post.id}
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      onClick={(e) => handleCardClick(e, post)}
                      className="group relative block aspect-[16/9] w-[78vw] max-w-[380px] shrink-0 snap-start overflow-hidden rounded-[4px] bg-[#080d19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
                    >
                      {thumb ? (
                        <ResilientImage
                          src={thumb.url}
                          alt={thumb.alt_text}
                          fallbackTitle={post.title}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0e172a] via-[#090e1c] to-[#060911]" />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/90 via-[#050810]/32 to-transparent"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
                        <h2 className="font-[family-name:var(--font-body)] text-[18px] font-medium uppercase leading-[1.18] tracking-[0.025em] text-[#F4F0E8] [text-wrap:balance]">
                          {post.title}
                        </h2>
                      </div>
                    </a>
                  );
                })}
              </div>
              {posts.length > 1 && (
                <p className="mt-3 font-[family-name:var(--font-body)] text-[10px] font-medium uppercase tracking-[0.18em] text-[#A5A5AD]/75">
                  Swipe to explore · {posts.length} {posts.length === 1 ? 'project' : 'projects'}
                </p>
              )}
            </div>

            {/* PART 1 — Desktop & Tablet Responsive 16:9 Portfolio Grid */}
            <div className="mt-9 hidden gap-4 md:grid md:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-5 min-[1440px]:grid-cols-4">
              {posts.map((post, idx) => {
                const thumb = getPortfolioThumbnail(post);
                return (
                  <a
                    key={post.id}
                    href={`/blog/${encodeURIComponent(post.slug)}`}
                    onClick={(e) => handleCardClick(e, post)}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
                        setIsHoveringCard(true);
                      }
                    }}
                    onPointerLeave={() => setIsHoveringCard(false)}
                    className="works-card-interactive group relative block aspect-[16/9] w-full overflow-hidden rounded-[4px] bg-[#080d19] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
                  >
                    {thumb ? (
                      <ResilientImage
                        src={thumb.url}
                        alt={thumb.alt_text}
                        fallbackTitle={post.title}
                        loading={idx < 8 ? 'eager' : 'lazy'}
                        className="h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.035] group-hover:brightness-[1.06]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0e172a] via-[#090e1c] to-[#060911]" />
                    )}

                    {/* Lower dark scrim for crisp ivory title legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/88 via-[#050810]/34 to-transparent transition-opacity duration-300 group-hover:from-[#050810]/92"
                    />

                    {/* Subtle gold bottom hairline accent on hover */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px] origin-left scale-x-0 bg-[#C9A85B]/75 transition-transform duration-300 ease-out group-hover:scale-x-100"
                    />

                    {/* Bottom-Left Uppercase DM Sans Project Title */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 xl:p-6">
                      <h2 className="font-[family-name:var(--font-body)] text-[20px] font-medium uppercase leading-[1.15] tracking-[0.025em] text-[#F4F0E8] [text-wrap:balance] xl:text-[22px] min-[1680px]:text-[25px]">
                        {post.title}
                      </h2>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Quiet Pagination (only visible when published works exceed WORKS_PAGE_LIMIT) */}
            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-between border-t border-[#C9A85B]/15 pt-6">
                <p className="font-mono text-xs text-[#A5A5AD] tabular-nums">
                  Page {page} of {totalPages} · {total} {total === 1 ? 'project' : 'projects'}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[38px] rounded-[4px] border border-[#C9A85B]/30 px-4 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.14em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] disabled:opacity-35"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="min-h-[38px] rounded-[4px] border border-[#C9A85B]/30 px-4 font-[family-name:var(--font-body)] text-xs font-medium uppercase tracking-[0.14em] text-[#F4F0E8] transition-colors hover:border-[#C9A85B] hover:text-[#C9A85B] disabled:opacity-35"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
