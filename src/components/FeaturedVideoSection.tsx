import React, {useEffect, useState} from 'react';
import {ExternalLink, Film, Play} from 'lucide-react';
import type {HomepageFeaturedVideoSettings} from '../../worker/types.ts';
import {getYouTubeThumbnailUrl} from '../utils/embeddedMedia.ts';

function isAllowedYouTubeEmbed(url: string | null | undefined): url is string {
  return Boolean(url && url.startsWith('https://www.youtube-nocookie.com/embed/'));
}

export const FeaturedVideoSection: React.FC = () => {
  const [video, setVideo] = useState<HomepageFeaturedVideoSettings | null>(null);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [thumbStage, setThumbStage] = useState<'maxres' | 'hq' | 'none'>('maxres');
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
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
  }, []);

  if (!video || !video.enabled || !video.youtube_id || !isAllowedYouTubeEmbed(video.embed_url)) {
    return null;
  }

  const youtubeId = video.youtube_id;
  const watchUrl =
    video.video_url || `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
  const activeEmbedSrc = `${video.embed_url}${video.embed_url.includes('?') ? '&' : '?'}autoplay=1&playsinline=1`;
  const thumbSrc =
    thumbStage === 'maxres'
      ? `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/maxresdefault.jpg`
      : getYouTubeThumbnailUrl(youtubeId);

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
                  {thumbStage !== 'none' ? (
                    <img
                      src={thumbSrc}
                      alt={video.heading.trim() || 'White Horse Productions Featured Video'}
                      loading="lazy"
                      decoding="async"
                      onLoad={(e) => {
                        if (
                          thumbStage === 'maxres' &&
                          e.currentTarget.naturalWidth > 0 &&
                          e.currentTarget.naturalWidth <= 120
                        ) {
                          setThumbStage('hq');
                        }
                      }}
                      onError={() => {
                        setThumbStage((prev) => (prev === 'maxres' ? 'hq' : 'none'));
                      }}
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f182e] via-[#091020] to-[#060911]">
                      <Film className="h-12 w-12 text-[#D4AF37]/45" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/55 via-[#060911]/15 to-[#060911]/25 transition-opacity duration-300 group-hover:opacity-80"
                  />

                  <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border border-[#E7C65A]/85 bg-[#060911]/75 text-[#E7C65A] shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:border-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-[#060911] sm:h-20 sm:w-20">
                    <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
