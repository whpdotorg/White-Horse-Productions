import React, {useEffect, useState} from 'react';
import {ArrowRight, Calendar, Search, X} from 'lucide-react';
import type {BlogSettings, CategoryRecord, PostRecord} from '../../worker/types.ts';
import {formatEventDateRange, getEventDateTimeAttr} from '../utils/eventDate.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {FeaturedWorksSlideshow} from './FeaturedWorksSlideshow.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface BlogListViewProps {
  initialCategorySlug?: string | null;
  onOpenArticle: (slug: string) => void;
  onSelectCategory: (slug: string | null) => void;
}

function extractTextWords(node: unknown): number {
  if (!node || typeof node !== 'object') return 0;
  const record = node as {text?: unknown; content?: unknown};
  let words = 0;
  if (typeof record.text === 'string') {
    const trimmed = record.text.trim();
    if (trimmed) {
      words += trimmed.split(/\s+/).length;
    }
  }
  if (Array.isArray(record.content)) {
    for (const child of record.content) {
      words += extractTextWords(child);
    }
  }
  return words;
}

function estimateReadTime(contentJson: unknown): string {
  if (!contentJson) return '3 min read';
  try {
    const parsed =
      typeof contentJson === 'string' ? JSON.parse(contentJson) : contentJson;
    const wordCount = extractTextWords(parsed);
    if (wordCount === 0) return '3 min read';
    const minutes = Math.max(1, Math.ceil(wordCount / 200));
    return `${minutes} min read`;
  } catch {
    return '3 min read';
  }
}

function resolveWorksTitle(rawTitle?: string | null): string {
  const cleaned = (rawTitle || '').trim();
  if (!cleaned || /^white horse productions blog$/i.test(cleaned)) {
    return 'Works';
  }
  return cleaned.replace(/\bBlog\b/g, 'Works');
}

function getLeadImage(post: PostRecord): {url: string; alt_text: string} | null {
  const firstGallery = post.gallery?.[0];
  if (firstGallery?.url) {
    return {
      url: firstGallery.url,
      alt_text: firstGallery.alt_text || post.title,
    };
  }
  if (post.featured_image?.url) {
    return {
      url: post.featured_image.url,
      alt_text: post.featured_image.alt_text || post.title,
    };
  }
  return null;
}

export const BlogListView: React.FC<BlogListViewProps> = ({
  initialCategorySlug = null,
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

  useEffect(() => {
    setActiveCategory(initialCategorySlug);
    setPage(1);
  }, [initialCategorySlug]);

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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('sort', sortOrder);
    if (activeCategory) params.set('category', activeCategory);
    if (searchQuery) params.set('search', searchQuery);

    fetch(`/api/public/posts?${params.toString()}`, {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load articles.');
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
            const worksTitle = resolveWorksTitle(data.settings.blog_title);
            const worksDescription =
              data.settings.blog_description ||
              'Selected event highlights, production stories, and updates from White Horse Productions.';
            applyClientMeta({
              title: activeCategory
                ? `${activeCategory.replace(/-/g, ' ')} — ${worksTitle} | White Horse Productions`
                : `${worksTitle} — White Horse Productions`,
              description: worksDescription,
              canonicalPath: activeCategory
                ? `/works/category/${encodeURIComponent(activeCategory)}`
                : '/works',
            });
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
  }, [page, activeCategory, searchQuery, sortOrder]);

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

  const showFeaturedBanner =
    sortOrder === 'event_desc' && page === 1 && !activeCategory && !searchQuery && posts.length > 0;
  const featuredPost = showFeaturedBanner ? posts[0] : null;
  const gridPosts = featuredPost ? posts.filter((p) => p.id !== featuredPost.id) : posts;
  const featuredEventDate = featuredPost
    ? formatEventDateRange(featuredPost.event_start_date, featuredPost.event_end_date)
    : '';
  const activeCategoryObj = categories.find((c) => c.slug === activeCategory);

  return (
    <section className="page-transition-enter py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            WORKS &amp; UPDATES
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
            {activeCategoryObj
              ? activeCategoryObj.name
              : resolveWorksTitle(settings?.blog_title)}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
            {activeCategoryObj?.description ||
              settings?.blog_description ||
              'Production stories, event highlights, and updates from our Bengaluru and international production teams.'}
          </p>
        </div>

        {/* Featured Works Slideshow */}
        <FeaturedWorksSlideshow className="mt-8 sm:mt-10" />

        {/* All Works Category Navigation */}
        <div className="mt-10 border-t border-[#1b2844] pt-6 sm:mt-12">
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-2">
            <a
              href="/works"
              onClick={(e) => {
                e.preventDefault();
                handleCategoryClick(null);
              }}
              className={`whitespace-nowrap shrink-0 border-b-2 px-3 py-2 text-xs font-medium tracking-wide transition-colors ${
                activeCategory === null
                  ? 'border-[#D4AF37] text-[#E7C65A]'
                  : 'border-transparent text-[#A3B1C6] hover:text-[#F4F6FA]'
              }`}
            >
              All Works
            </a>
            {categories
              .filter((c) => (c.post_count ?? 0) > 0 || c.slug === activeCategory)
              .map((cat) => {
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
                    className={`whitespace-nowrap shrink-0 border-b-2 px-3 py-2 text-xs font-medium tracking-wide transition-colors ${
                      isSelected
                        ? 'border-[#D4AF37] text-[#E7C65A]'
                        : 'border-transparent text-[#A3B1C6] hover:text-[#F4F6FA]'
                    }`}
                  >
                    {cat.name}
                    {typeof cat.post_count === 'number' && (
                      <span className="ml-1.5 font-mono text-[11px] text-[#6C7C96] tabular-nums">
                        ({cat.post_count})
                      </span>
                    )}
                  </a>
                );
              })}
          </div>

          {/* Search and Sorting Controls */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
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
                placeholder="Search works, highlights & updates..."
                aria-label="Search works"
                className="h-10 w-full rounded-lg border border-[#1d2b48] bg-[#0b1120] pr-10 pl-10 text-sm text-[#F4F6FA] placeholder-[#6C7C96] transition-colors focus:border-[#D4AF37] focus:outline-none"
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
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6C7C96] hover:text-[#F4F6FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>

            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              <label
                htmlFor="works-sort-select"
                className="text-xs text-[#6C7C96] whitespace-nowrap"
              >
                Sort by
              </label>
              <select
                id="works-sort-select"
                value={sortOrder}
                onChange={(e) => {
                  const next = e.target.value === 'event_asc' ? 'event_asc' : 'event_desc';
                  setSortOrder(next);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3 text-xs text-[#F4F6FA] transition-colors focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="event_desc">Latest event first</option>
                <option value="event_asc">Oldest event first</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-xl border border-[#1b2844] bg-[#0b1120]/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-12 rounded-xl border border-rose-500/30 bg-[#0b1120] p-8 text-center">
            <p className="text-sm text-rose-300">{error}</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-12 rounded-xl border border-[#1b2844] bg-[#0b1120] p-12 text-center">
            <div className="mb-4 flex justify-center">
              <BrandLogo variant="emblem" size="empty" decorative />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              {searchQuery || activeCategory
                ? 'No matching works found'
                : 'No works published yet'}
            </h2>
            <p className="mt-2 text-sm text-[#A3B1C6]">
              {searchQuery || activeCategory
                ? 'Try clearing your search or category filter to view all published works.'
                : 'Published event highlights, production stories, and updates will appear here shortly.'}
            </p>
            {(searchQuery || activeCategory) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  handleCategoryClick(null);
                }}
                className="mt-6 inline-flex min-h-[40px] items-center rounded-lg border border-[#D4AF37]/50 px-5 text-xs font-semibold text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/10"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Featured Lead Article */}
            {featuredPost && (
              <article className="group mt-10 overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-300 hover:border-[#D4AF37]/50">
                <a
                  href={`/blog/${encodeURIComponent(featuredPost.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onOpenArticle(featuredPost.slug);
                  }}
                  className="grid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] lg:grid-cols-12"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#060911] lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
                    {(() => {
                      const lead = getLeadImage(featuredPost);
                      return lead ? (
                        <ResilientImage
                          src={lead.url}
                          alt={lead.alt_text}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-8">
                          <BrandLogo variant="emblem" size="empty" decorative />
                        </div>
                      );
                    })()}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0b1120]/35" />
                  </div>
                  <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D4AF37]">
                        <span className="font-medium uppercase tracking-[0.16em]">
                          {featuredPost.categories[0]?.name || 'Featured Update'}
                        </span>
                        {featuredEventDate && (
                          <>
                            <span aria-hidden="true" className="text-[#6C7C96]">
                              ·
                            </span>
                            <time
                              dateTime={getEventDateTimeAttr(featuredPost.event_start_date)}
                              className="inline-flex items-center gap-1.5 font-mono text-[#A3B1C6] tabular-nums"
                            >
                              <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                              {featuredEventDate}
                            </time>
                          </>
                        )}
                        <span aria-hidden="true" className="text-[#6C7C96]">
                          ·
                        </span>
                        <span className="font-mono text-[#6C7C96] tabular-nums">
                          {estimateReadTime(featuredPost.content_json)}
                        </span>
                      </div>
                      <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A] sm:text-4xl">
                        {featuredPost.title}
                      </h2>
                      <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                        {featuredPost.excerpt}
                      </p>
                    </div>
                    <div className="mt-8 flex items-center justify-between border-t border-[#1b2844] pt-5">
                      <span className="text-xs text-[#6C7C96]">By {featuredPost.author}</span>
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C65A] transition-transform group-hover:translate-x-1">
                        Read Article <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </a>
              </article>
            )}

            {/* 3-Column Works Cards */}
            {gridPosts.length > 0 && (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {gridPosts.map((post) => (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/45"
                  >
                    <a
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        onOpenArticle(post.slug);
                      }}
                      className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#060911]">
                        {(() => {
                          const lead = getLeadImage(post);
                          return lead ? (
                            <ResilientImage
                              src={lead.url}
                              alt={lead.alt_text}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-6">
                              <BrandLogo variant="emblem" size="empty" decorative />
                            </div>
                          );
                        })()}
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className="font-medium text-[#D4AF37]">
                              {post.categories[0]?.name || 'Works'}
                            </span>
                            {formatEventDateRange(post.event_start_date, post.event_end_date) && (
                              <>
                                <span aria-hidden="true" className="text-[#6C7C96]">
                                  ·
                                </span>
                                <time
                                  dateTime={getEventDateTimeAttr(post.event_start_date)}
                                  className="inline-flex items-center gap-1 font-mono text-[#A3B1C6] tabular-nums"
                                >
                                  <Calendar className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
                                  {formatEventDateRange(post.event_start_date, post.event_end_date)}
                                </time>
                              </>
                            )}
                            <span aria-hidden="true" className="text-[#6C7C96]">
                              ·
                            </span>
                            <span className="font-mono text-[#6C7C96] tabular-nums">
                              {estimateReadTime(post.content_json)}
                            </span>
                          </div>
                          <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                            {post.title}
                          </h3>
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                            {post.excerpt}
                          </p>
                        </div>
                        <div className="mt-6 flex items-center justify-between border-t border-[#1b2844]/80 pt-4 text-xs">
                          <span className="text-[#6C7C96]">{post.author}</span>
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#E7C65A]">
                            Read Article{' '}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </a>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-between border-t border-[#1b2844] pt-6">
                <p className="font-mono text-xs text-[#6C7C96] tabular-nums">
                  Page {page} of {totalPages} &nbsp;·&nbsp; {total} published article
                  {total === 1 ? '' : 's'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[38px] rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="min-h-[38px] rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 disabled:opacity-40"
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
