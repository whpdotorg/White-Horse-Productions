import React, {useEffect, useState} from 'react';
import {ExternalLink, Film, Play} from 'lucide-react';
import type {HomepageFeaturedVideoSettings} from '../../worker/types.ts';
import {getYouTubeThumbnailUrl} from '../utils/embeddedMedia.ts';

interface FeaturedVideoSectionProps {
  initialVideo?: HomepageFeaturedVideoSettings | null;
}

function isAllowedYouTubeEmbed(url: string | null | undefined): url is string {
  return Boolean(url && url.startsWith('https://www.youtube-nocookie.com/embed/'));
}

export const FeaturedVideoSection: React.FC<FeaturedVideoSectionProps> = ({initialVideo}) => {
  const hasExternalProp = initialVideo !== undefined;
  const [video, setVideo] = useState<HomepageFeaturedVideoSettings | null>(initialVideo ?? null);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [thumbStage, setThumbStage] = useState<'maxres' | 'hq' | 'none'>('maxres');
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
    if (hasExternalProp) {
      setVideo(initialVideo ?? null);
      setPlayerLoaded(false);
      setThumbStage('maxres');
      setIframeFailed(false);
      return;
    }

    let active = true;
    fetch('/api/public/featured-video', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {video?: HomepageFeaturedVideoSettings} | null) => {
        if (!active || !data?.video) return;
        setVideo(data.video);
        setPlayerLoaded(false);
        setThumbStage('maxres');
        setIframeFailed(false);
      })
      .catch(() => {
        if (active) setVideo(null);
      });

    return () => {
      active = false;
    };
  }, [hasExternalProp, initialVideo]);

  if (!video || !video.enabled || !video.youtube_id || !isAllowedYouTubeEmbed(video.embed_url)) {
    return null;
  }

  const youtubeId = video.youtube_id;
  const watchUrl =
    video.video_url || `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
  const activeEmbedSrc = `${video.embed_url}${video.embed_url.includes('?') ? '&' : '?'}autoplay=1&playsinline=1`;
  const hasCustomThumb = Boolean(video.thumbnail_url);
  const thumbSrc = hasCustomThumb
    ? video.thumbnail_url!
    : thumbStage === 'maxres'
      ? `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/maxresdefault.jpg`
      : getYouTubeThumbnailUrl(youtubeId);
  const showPlayButton = video.show_play_button !== false;

  const hasHeader = Boolean(video.heading.trim() || video.description.trim());

  return (
    <section
      id="featured-video"
      aria-label={video.heading.trim() || 'Featured Video'}
      className="relative overflow-hidden border-b border-[#1b2844]/90 bg-[#080d19]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-56 w-[32rem] -translate-x-1/2 rounded-full bg-[#D4AF37]/[0.05] blur-3xl md:h-72 md:w-[44rem]"
      />

      <div className="mx-auto max-w-6xl px-5 py-9 sm:px-6 md:py-14 lg:px-10 lg:py-16">
        {hasHeader && (
          <div className="mb-5 text-center md:mb-8">
            {video.heading.trim() && (
              <>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F4F6FA] sm:text-3xl md:text-4xl">
                  {video.heading.trim()}
                </h2>
                <div
                  className="mx-auto mt-2.5 h-[1px] w-12 bg-[#D4AF37]/75 md:mt-3 md:w-14"
                  aria-hidden="true"
                />
              </>
            )}
            {video.description.trim() && (
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#A3B1C6] md:mt-3.5 md:text-[15px]">
                {video.description.trim()}
              </p>
            )}
          </div>
        )}

        <div className="mx-auto w-full max-w-5xl">
          <div className="overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#0b1120] p-1 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] ring-1 ring-[#1b2844] sm:rounded-2xl sm:p-1.5">
            <div className="relative aspect-video w-full overflow-hidden rounded-[9px] bg-[#060911] sm:rounded-xl">
              {playerLoaded && !iframeFailed ? (
                <iframe
                  src={activeEmbedSrc}
                  title={video.heading.trim() || 'White Horse Productions Featured Video'}
                  className="absolute inset-0 h-full w-full border-0 bg-[#060911]"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  onError={() => setIframeFailed(true)}
                />
              ) : iframeFailed ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0e1628] to-[#060911] px-6 text-center">
                  <Film className="h-9 w-9 text-[#D4AF37]/65" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-[#F4F6FA]">
                    This video is currently unavailable for playback here.
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#A3B1C6]">
                    The video may be private, removed, or have embedding disabled by the owner.
                  </p>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#0b1120] px-5 text-xs font-semibold text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/10"
                  >
                    Watch on YouTube
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPlayerLoaded(true)}
                  aria-label={`Play ${video.heading.trim() || 'featured video'}`}
                  className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-[#060911] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  {hasCustomThumb || thumbStage !== 'none' ? (
                    <img
                      src={thumbSrc}
                      alt={
                        video.thumbnail_alt ||
                        video.heading.trim() ||
                        'White Horse Productions Featured Video'
                      }
                      loading="lazy"
                      decoding="async"
                      onLoad={(e) => {
                        if (
                          !hasCustomThumb &&
                          thumbStage === 'maxres' &&
                          e.currentTarget.naturalWidth > 0 &&
                          e.currentTarget.naturalWidth <= 120
                        ) {
                          setThumbStage('hq');
                        }
                      }}
                      onError={() => {
                        if (!hasCustomThumb) {
                          setThumbStage((prev) => (prev === 'maxres' ? 'hq' : 'none'));
                        }
                      }}
                      className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f182e] via-[#091020] to-[#060911]">
                      <Film className="h-12 w-12 text-[#D4AF37]/45" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#060911]/30 transition-colors duration-300 group-hover:bg-[#060911]/20"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/65 via-[#060911]/10 to-[#060911]/35"
                  />

                  {showPlayButton && (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E7C65A]/90 bg-[#060911]/70 text-[#E7C65A] shadow-[0_12px_36px_rgba(0,0,0,0.75),0_0_24px_rgba(212,175,55,0.2)] backdrop-blur-md transition-all duration-300 ease-out group-hover:scale-110 group-hover:border-[#F5DC86] group-hover:bg-[#060911]/85 group-hover:text-[#F5DC86] group-hover:shadow-[0_16px_44px_rgba(0,0,0,0.8),0_0_40px_rgba(212,175,55,0.45)] sm:h-20 sm:w-20 md:h-24 md:w-24">
                        <Play
                          className="ml-1 h-7 w-7 fill-current sm:ml-1.5 sm:h-8 sm:w-8 md:h-10 md:w-10"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#F4F6FA] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-colors duration-300 group-hover:text-[#F5DC86] sm:text-xs">
                        Watch Video
                      </span>
                    </div>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
