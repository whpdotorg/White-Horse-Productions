import React, {useState} from 'react';
import {ExternalLink, Film, Instagram, Layers, Play, Youtube} from 'lucide-react';
import type {EmbeddedMediaItem, EmbeddedMediaPlacement} from '../../worker/types.ts';
import {
  getEmbedTypeLabel,
  getYouTubeThumbnailUrl,
  isVerticalEmbed,
} from '../utils/embeddedMedia.ts';

function isAllowedEmbedUrl(url: string): boolean {
  return (
    url.startsWith('https://www.youtube-nocookie.com/embed/') ||
    url.startsWith('https://www.instagram.com/')
  );
}

interface EmbeddedMediaCardProps {
  item: EmbeddedMediaItem;
  eagerLoad?: boolean;
  className?: string;
}

export const EmbeddedMediaCard: React.FC<EmbeddedMediaCardProps> = ({
  item,
  eagerLoad = false,
  className = '',
}) => {
  const [loaded, setLoaded] = useState(eagerLoad);
  const [thumbError, setThumbError] = useState(false);

  const isVertical = isVerticalEmbed(item);
  const isInstagram = item.provider === 'instagram';
  const isCarousel = item.media_type === 'carousel';
  const typeLabel = getEmbedTypeLabel(item.provider, item.media_type);

  const safeEmbedUrl = isAllowedEmbedUrl(item.embed_url) ? item.embed_url : null;
  const activeIframeSrc =
    safeEmbedUrl && item.provider === 'youtube' && !eagerLoad
      ? `${safeEmbedUrl}${safeEmbedUrl.includes('?') ? '&' : '?'}autoplay=1`
      : safeEmbedUrl;

  const aspectClass = isVertical
    ? 'aspect-[9/16]'
    : isInstagram
      ? 'aspect-[4/5]'
      : 'aspect-[16/9]';

  const maxWidthClass = isVertical
    ? 'w-full max-w-[360px] mx-auto'
    : isInstagram
      ? 'w-full max-w-[440px] mx-auto'
      : 'w-full max-w-4xl mx-auto';

  const loadButtonLabel =
    item.media_type === 'reel'
      ? 'Load Reel'
      : item.media_type === 'carousel'
        ? 'Load Carousel'
        : item.media_type === 'short'
          ? 'Play Short'
          : isInstagram
            ? 'Load Post'
            : 'Play Video';

  const ProviderIcon = isInstagram ? Instagram : Youtube;

  if (!safeEmbedUrl) return null;

  return (
    <figure
      className={`overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] shadow-[0_14px_40px_rgba(3,6,14,0.45)] ${maxWidthClass} ${className}`}
    >
      <div className={`relative w-full overflow-hidden bg-[#060911] ${aspectClass}`}>
        {loaded && activeIframeSrc ? (
          <iframe
            src={activeIframeSrc}
            title={item.caption || `${typeLabel} — White Horse Productions`}
            className={`absolute inset-0 h-full w-full border-0 ${isInstagram ? 'bg-white' : 'bg-[#060911]'}`}
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : item.provider === 'youtube' ? (
          <button
            type="button"
            onClick={() => setLoaded(true)}
            aria-label={`${loadButtonLabel}${item.caption ? `: ${item.caption}` : ''}`}
            className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-[#060911] text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D4AF37]"
          >
            {!thumbError ? (
              <img
                src={getYouTubeThumbnailUrl(item.external_id)}
                alt={item.caption || `${typeLabel} thumbnail`}
                onError={() => setThumbError(true)}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f182e] to-[#060911]">
                <Film className="h-10 w-10 text-[#D4AF37]/50" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#060911]/85 via-[#060911]/25 to-[#060911]/35 transition-opacity duration-300 group-hover:via-[#060911]/15" />

            <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-[#E7C65A]/80 bg-[#060911]/75 text-[#E7C65A] shadow-lg backdrop-blur-sm transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#D4AF37] group-hover:text-[#060911] sm:h-16 sm:w-16">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </span>

            <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-md border border-[#1b2844] bg-[#060911]/85 px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] backdrop-blur-sm">
              <Youtube className="h-3.5 w-3.5 text-[#D4AF37]" />
              {item.media_type === 'short' ? 'Short' : 'Video'}
            </span>
          </button>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#0e1628] via-[#09101f] to-[#060911] px-6 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E7C65A]">
              {isCarousel ? (
                <Layers className="h-6 w-6" />
              ) : (
                <Instagram className="h-6 w-6" />
              )}
            </div>

            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              {typeLabel}
            </p>

            <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-[#CBD5E1]">
              {item.caption || 'Tap to view this event highlight directly within the page.'}
            </p>

            <button
              type="button"
              onClick={() => setLoaded(true)}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
            >
              <Play className="h-4 w-4 fill-current" />
              {loadButtonLabel}
            </button>

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 text-xs text-[#A3B1C6] transition-colors hover:text-[#E7C65A]"
            >
              Open on Instagram
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Editorial Metadata / Caption Footer */}
      <figcaption className="flex items-start justify-between gap-3 border-t border-[#1b2844]/90 bg-[#070b15] px-4 py-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#A3B1C6]">
            <ProviderIcon className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
            <span className="truncate">{typeLabel}</span>
          </div>
          {item.caption && (
            <p className="mt-1 break-words text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
              {item.caption}
            </p>
          )}
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${typeLabel} in new tab`}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1b2844] bg-[#0b1120] text-[#A3B1C6] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </figcaption>
    </figure>
  );
};

interface EmbeddedMediaSectionProps {
  items: EmbeddedMediaItem[] | undefined | null;
  placement: EmbeddedMediaPlacement;
  heading?: string;
  className?: string;
}

export const EmbeddedMediaSection: React.FC<EmbeddedMediaSectionProps> = ({
  items,
  placement,
  heading,
  className = '',
}) => {
  const filtered = (items || [])
    .filter((item) => item.placement === placement)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (filtered.length === 0) return null;

  const landscapeVideos = filtered.filter(
    (item) => item.provider === 'youtube' && item.media_type === 'video',
  );
  const instagramPosts = filtered.filter(
    (item) => item.provider === 'instagram' && (item.media_type === 'post' || item.media_type === 'carousel'),
  );
  const verticalClips = filtered.filter((item) => isVerticalEmbed(item));

  return (
    <section
      className={`mx-auto w-full max-w-5xl overflow-hidden px-4 sm:px-6 ${className}`}
      aria-label={heading || 'Featured Event Media'}
    >
      {heading && (
        <div className="mb-5 border-t border-[#1b2844] pt-8 sm:mb-6 sm:pt-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            Featured Moments
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
            {heading}
          </h2>
        </div>
      )}

      <div className="space-y-6 sm:space-y-8">
        {landscapeVideos.length > 0 && (
          <div className="space-y-6">
            {landscapeVideos.map((item) => (
              <EmbeddedMediaCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {verticalClips.length > 0 && (
          <div
            className={
              verticalClips.length === 1
                ? 'flex justify-center'
                : verticalClips.length === 2
                  ? 'mx-auto grid max-w-3xl grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-6'
                  : 'grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3'
            }
          >
            {verticalClips.map((item) => (
              <EmbeddedMediaCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {instagramPosts.length > 0 && (
          <div
            className={
              instagramPosts.length === 1
                ? 'flex justify-center'
                : 'mx-auto grid max-w-4xl grid-cols-1 items-start gap-5 md:grid-cols-2 md:gap-6'
            }
          >
            {instagramPosts.map((item) => (
              <EmbeddedMediaCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
