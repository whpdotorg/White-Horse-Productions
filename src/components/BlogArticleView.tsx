import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Share2,
} from 'lucide-react';
import type {PostGalleryItem, PostRecord} from '../../worker/types.ts';
import type {PageRoute} from '../types.ts';
import {formatEventDateRange, getEventDateTimeAttr} from '../utils/eventDate.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {ArticlePhotoSlideshow} from './ArticlePhotoSlideshow.tsx';
import {BrandLogo} from './BrandLogo.tsx';
import {EmbeddedMediaSection} from './EmbeddedMediaSection.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {TipTapRenderer} from './TipTapRenderer.tsx';

interface BlogArticleViewProps {
  slug: string;
  previewToken?: string | null;
  onBackToBlog: (categorySlug?: string | null) => void;
  onOpenArticle: (slug: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export const BlogArticleView: React.FC<BlogArticleViewProps> = ({
  slug,
  previewToken,
  onBackToBlog,
  onOpenArticle,
  onNavigate,
}) => {
  const [post, setPost] = useState<PostRecord | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<PostRecord[]>([]);
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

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
        setRelatedPosts(data.relatedPosts || []);
        const mediaObj = data.post.og_image?.url
          ? data.post.og_image
          : data.post.featured_image?.url
            ? data.post.featured_image
            : null;
        applyClientMeta({
          title: data.post.seo_title || `${data.post.title} — White Horse Productions`,
          description: data.post.seo_description || data.post.excerpt || data.post.title,
          canonicalPath: `/blog/${data.post.slug}`,
          ogImage: mediaObj?.url || undefined,
          ogImageAlt: mediaObj ? mediaObj.alt_text || data.post.title : undefined,
          ogImageType: mediaObj?.mime_type || undefined,
          ogImageWidth: mediaObj?.width && mediaObj.width > 0 ? mediaObj.width : undefined,
          ogImageHeight: mediaObj?.height && mediaObj.height > 0 ? mediaObj.height : undefined,
        });
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, previewToken]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('?')[0]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-4xl px-6 py-20">
        <div className="h-8 w-40 animate-pulse rounded bg-[#0b1120]" />
        <div className="mt-6 h-14 w-3/4 animate-pulse rounded bg-[#0b1120]" />
        <div className="mt-8 aspect-[16/9] w-full animate-pulse rounded-2xl bg-[#0b1120]" />
      </section>
    );
  }

  if (notFound || !post) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          WORKS &amp; UPDATES
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA]">
          Article Not Found
        </h1>
        <p className="mt-4 text-sm text-[#A3B1C6]">
          This entry may have been unpublished, archived, or its preview link may have expired.
        </p>
        <a
          href="/works"
          onClick={(e) => {
            e.preventDefault();
            onBackToBlog(null);
          }}
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Works
        </a>
      </section>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? window.location.href.split('?')[0] : '';
  const eventDateLabel = formatEventDateRange(post.event_start_date, post.event_end_date);
  const slideshowImages: PostGalleryItem[] =
    post.gallery && post.gallery.length > 0
      ? post.gallery.filter((item) => Boolean(item?.url))
      : post.featured_image?.url
        ? [
            {
              mediaId: post.featured_image.id,
              url: post.featured_image.url,
              alt_text: post.featured_image.alt_text || '',
              caption: post.featured_image.caption || '',
              width: post.featured_image.width,
              height: post.featured_image.height,
            },
          ]
        : [];

  return (
    <article className="page-transition-enter pb-20">
      {isPreview && (
        <div className="border-b border-[#D4AF37]/40 bg-[#141c33] px-6 py-3 text-center text-xs text-[#F8E7A6]">
          Draft Preview Mode &nbsp;·&nbsp; Status:{' '}
          <strong className="uppercase">{post.status}</strong> &nbsp;·&nbsp; Not indexed by search
          engines
        </div>
      )}

      {/* 1. Breadcrumbs & Article Headline */}
      <header className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12 lg:pt-14">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#6C7C96]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="transition-colors hover:text-[#E7C65A]"
          >
            Home
          </a>
          <span>/</span>
          <a
            href="/works"
            onClick={(e) => {
              e.preventDefault();
              onBackToBlog(null);
            }}
            className="transition-colors hover:text-[#E7C65A]"
          >
            Works
          </a>
          {post.categories[0] && (
            <>
              <span>/</span>
              <a
                href={`/works/category/${encodeURIComponent(post.categories[0].slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onBackToBlog(post.categories[0].slug);
                }}
                className="text-[#D4AF37] transition-colors hover:text-[#E7C65A]"
              >
                {post.categories[0].name}
              </a>
            </>
          )}
        </nav>

        <h1 className="mt-4 max-w-4xl font-display text-3xl font-semibold leading-[1.12] tracking-tight text-[#F4F6FA] sm:mt-5 sm:text-5xl lg:text-6xl">
          {post.title}
        </h1>
      </header>

      {/* 2. Featured Photo Slideshow */}
      {slideshowImages.length > 0 && (
        <div className="mx-auto mt-6 max-w-6xl sm:mt-8 sm:px-6">
          <ArticlePhotoSlideshow images={slideshowImages} articleTitle={post.title} />
        </div>
      )}

      {/* 3. Event Date, Metadata & Lead Excerpt */}
      <div className="mx-auto mt-6 max-w-3xl px-4 sm:mt-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[#1b2844] py-4 text-xs text-[#A3B1C6]">
          <div className="flex flex-wrap items-center gap-3">
            {eventDateLabel && (
              <>
                <time
                  dateTime={getEventDateTimeAttr(post.event_start_date)}
                  className="inline-flex items-center gap-1.5 font-mono text-[#E7C65A] tabular-nums"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  {eventDateLabel}
                </time>
                <span className="text-[#6C7C96]">·</span>
              </>
            )}
            <span className="font-medium text-[#F4F6FA]">{post.author}</span>
            {post.categories.length > 0 && (
              <>
                <span className="text-[#6C7C96]">·</span>
                <span className="text-[#D4AF37]">
                  {post.categories.map((c) => c.name).join(', ')}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#E7C65A]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" /> Share Link
                </>
              )}
            </button>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#6C7C96] transition-colors hover:text-[#E7C65A]"
            >
              LinkedIn
            </a>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(post.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#6C7C96] transition-colors hover:text-[#E7C65A]"
            >
              X
            </a>
          </div>
        </div>

        {post.excerpt && (
          <p className="mt-7 text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
            {post.excerpt}
          </p>
        )}
      </div>

      {/* Top Embedded Media */}
      <EmbeddedMediaSection
        items={post.embedded_media}
        placement="top"
        className="mt-10"
      />

      {/* 4. Rich Text Body */}
      <div className="mx-auto mt-10 max-w-3xl px-4 sm:px-6">
        <TipTapRenderer doc={post.content_json} />
      </div>

      {/* Inline Embedded Media */}
      <EmbeddedMediaSection
        items={post.embedded_media}
        placement="inline"
        heading="Event Highlights"
        className="mt-12"
      />

      {/* Bottom Embedded Media */}
      <EmbeddedMediaSection
        items={post.embedded_media}
        placement="bottom"
        heading="More Event Media"
        className="mt-14"
      />

      {/* Studio Enquiry CTA */}
      <section className="mx-auto mt-14 max-w-4xl px-6">
        <div className="testimonial-glow flex flex-col items-start justify-between gap-6 rounded-2xl p-8 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Crafting Beyond Imagination
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-[#F4F6FA]">
              Planning an upcoming summit, institutional program, or launch?
            </h3>
            <p className="mt-1.5 text-sm text-[#A3B1C6]">
              Connect with our Bengaluru production desk to discuss venue logistics, staging, and
              schedules.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('contact');
              }}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap"
            >
              Send an Enquiry
            </a>
            <a
              href="/booking"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('booking');
              }}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] whitespace-nowrap"
            >
              Reserve Date
            </a>
          </div>
        </div>
      </section>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-6">
          <div className="flex items-center justify-between border-t border-[#1b2844] pt-10">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
              Related Articles
            </h2>
            <a
              href="/works"
              onClick={(e) => {
                e.preventDefault();
                onBackToBlog(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {relatedPosts.map((rel) => (
              <article
                key={rel.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] transition-colors hover:border-[#D4AF37]/45"
              >
                <a
                  href={`/blog/${encodeURIComponent(rel.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onOpenArticle(rel.slug);
                  }}
                  className="flex h-full flex-col"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#060911]">
                    {(() => {
                      const thumb = rel.gallery?.[0]?.url
                        ? rel.gallery[0]
                        : rel.featured_image?.url
                          ? rel.featured_image
                          : null;
                      return thumb ? (
                        <ResilientImage
                          src={thumb.url}
                          alt={thumb.alt_text || rel.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-6">
                          <BrandLogo variant="emblem" size="empty" decorative />
                        </div>
                      );
                    })()}
                  </div>
                  <div className="p-5">
                    {formatEventDateRange(rel.event_start_date, rel.event_end_date) && (
                      <time
                        dateTime={getEventDateTimeAttr(rel.event_start_date)}
                        className="mb-2 inline-flex items-center gap-1.5 font-mono text-xs text-[#A3B1C6] tabular-nums"
                      >
                        <Calendar className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
                        {formatEventDateRange(rel.event_start_date, rel.event_end_date)}
                      </time>
                    )}
                    <h3 className="font-display text-xl font-semibold text-[#F4F6FA] group-hover:text-[#E7C65A]">
                      {rel.title}
                    </h3>
                  </div>
                </a>
              </article>
            ))}
          </div>
        </section>
      )}

    </article>
  );
};
