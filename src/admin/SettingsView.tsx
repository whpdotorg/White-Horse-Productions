import React, {useEffect, useState} from 'react';
import {ExternalLink, Film, Play, Save, Trash2, Video} from 'lucide-react';
import type {
  AuditLogRecord,
  BlogSettings,
  HomepageFeaturedVideoSettings,
} from '../../worker/types.ts';
import {getYouTubeThumbnailUrl, parseEmbeddedMediaUrl} from '../utils/embeddedMedia.ts';
import {adminApi} from './adminApi.ts';

interface SettingsViewProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({onNotify}) => {
  const [settings, setSettings] = useState<BlogSettings>({
    blog_title: 'White Horse Productions Blog',
    blog_description: '',
    posts_per_page: 9,
    default_author: 'White Horse Productions',
  });
  const [featuredVideo, setFeaturedVideo] = useState<HomepageFeaturedVideoSettings>({
    enabled: false,
    video_url: '',
    youtube_id: null,
    embed_url: null,
    media_type: 'video',
    heading: 'Our Work in Motion',
    description: '',
  });
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewThumbStage, setPreviewThumbStage] = useState<'maxres' | 'hq' | 'none'>('maxres');
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.getSettings(),
      adminApi.getFeaturedVideo(),
      adminApi.listAuditLogs(40),
    ])
      .then(([sRes, vRes, lRes]) => {
        if (!active) return;
        setSettings(sRes.settings);
        setFeaturedVideo(vRes.video);
        setVideoUrlInput(vRes.video.video_url || '');
        setLogs(lRes.logs);
      })
      .catch((err) => {
        if (active) {
          onNotify(err instanceof Error ? err.message : 'Unable to load settings.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onNotify]);

  const trimmedInput = videoUrlInput.trim();
  const parsedInput = trimmedInput ? parseEmbeddedMediaUrl(trimmedInput) : null;
  const validYouTubePreview =
    parsedInput && parsedInput.provider === 'youtube' ? parsedInput : null;
  const urlValidationMessage =
    trimmedInput && !validYouTubePreview
      ? 'Unsupported URL. Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).'
      : null;

  useEffect(() => {
    setPreviewPlaying(false);
    setPreviewThumbStage('maxres');
  }, [validYouTubePreview?.external_id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateSettings(settings);
      setSettings(res.settings);
      const refreshedLogs = await adminApi.listAuditLogs(40);
      setLogs(refreshedLogs.logs);
      onNotify('Blog settings updated successfully.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setVideoError(null);

    if (trimmedInput && !validYouTubePreview) {
      const msg =
        'Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).';
      setVideoError(msg);
      onNotify(msg, 'error');
      return;
    }

    if (featuredVideo.enabled && !trimmedInput) {
      const msg = 'Add a valid YouTube video URL before enabling the featured video section.';
      setVideoError(msg);
      onNotify(msg, 'error');
      return;
    }

    setSavingVideo(true);
    try {
      const res = await adminApi.updateFeaturedVideo({
        enabled: featuredVideo.enabled,
        video_url: trimmedInput,
        heading: featuredVideo.heading,
        description: featuredVideo.description,
      });
      setFeaturedVideo(res.video);
      setVideoUrlInput(res.video.video_url || '');
      const refreshedLogs = await adminApi.listAuditLogs(40);
      setLogs(refreshedLogs.logs);
      onNotify('Homepage featured video settings saved.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save featured video settings.';
      setVideoError(msg);
      onNotify(msg, 'error');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleClearVideo = () => {
    setVideoUrlInput('');
    setVideoError(null);
    setPreviewPlaying(false);
    setFeaturedVideo((prev) => ({
      ...prev,
      enabled: false,
      video_url: '',
      youtube_id: null,
      embed_url: null,
    }));
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />;
  }

  const previewThumbSrc = validYouTubePreview
    ? previewThumbStage === 'maxres'
      ? `https://i.ytimg.com/vi/${encodeURIComponent(validYouTubePreview.external_id)}/maxresdefault.jpg`
      : getYouTubeThumbnailUrl(validYouTubePreview.external_id)
    : null;

  return (
    <div className="space-y-8">
      {/* Homepage Featured Video Settings */}
      <form
        onSubmit={handleSaveVideo}
        className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6"
      >
        <div className="flex flex-col gap-4 border-b border-[#1b2844]/80 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Homepage Featured Video
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#A3B1C6]">
              Manage the YouTube video displayed immediately below the homepage hero section. Uses
              privacy-enhanced embedding and lazy click-to-play loading.
            </p>
          </div>

          {/* Enable / Disable Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-[#CBD5E1]">
              {featuredVideo.enabled ? 'Visible on homepage' : 'Hidden'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={featuredVideo.enabled}
              aria-label="Enable homepage featured video section"
              onClick={() => {
                setVideoError(null);
                setFeaturedVideo((prev) => ({...prev, enabled: !prev.enabled}));
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                featuredVideo.enabled
                  ? 'border-[#D4AF37] bg-[#D4AF37]'
                  : 'border-[#2d3f63] bg-[#060911]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  featuredVideo.enabled
                    ? 'translate-x-6 bg-[#060911]'
                    : 'translate-x-1 bg-[#6C7C96]'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label
                htmlFor="featured-video-url"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                YouTube Video URL
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="featured-video-url"
                  type="text"
                  inputMode="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={videoUrlInput}
                  onChange={(e) => {
                    setVideoUrlInput(e.target.value);
                    if (videoError) setVideoError(null);
                  }}
                  className={`h-10 min-w-0 flex-1 rounded-lg border bg-[#060911] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:outline-none ${
                    urlValidationMessage || videoError
                      ? 'border-rose-500/70 focus:border-rose-400'
                      : 'border-[#1d2b48] focus:border-[#D4AF37]'
                  }`}
                />
                {videoUrlInput && (
                  <button
                    type="button"
                    onClick={handleClearVideo}
                    aria-label="Clear YouTube video URL"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#060911] text-[#A3B1C6] transition-colors hover:border-rose-500/50 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              {urlValidationMessage ? (
                <p className="mt-1.5 text-[11px] text-rose-300">{urlValidationMessage}</p>
              ) : videoError ? (
                <p className="mt-1.5 text-[11px] text-rose-300">{videoError}</p>
              ) : (
                <p className="mt-1.5 text-[11px] text-[#6C7C96]">
                  Supports standard YouTube watch URLs, youtu.be links, and YouTube Shorts URLs
                  where embedding is enabled.
                </p>
              )}
              {validYouTubePreview?.media_type === 'short' && (
                <p className="mt-1.5 text-[11px] text-[#E7C65A]">
                  Detected a YouTube Short. Preview playback below to verify embedding is allowed
                  for this video.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="featured-video-heading"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Section Heading <span className="font-normal text-[#6C7C96]">(optional)</span>
              </label>
              <input
                id="featured-video-heading"
                type="text"
                maxLength={120}
                placeholder="Our Work in Motion"
                value={featuredVideo.heading}
                onChange={(e) =>
                  setFeaturedVideo((prev) => ({...prev, heading: e.target.value}))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="featured-video-description"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Short Description <span className="font-normal text-[#6C7C96]">(optional)</span>
              </label>
              <textarea
                id="featured-video-description"
                rows={3}
                maxLength={320}
                placeholder="Optional one-line introduction displayed beneath the heading."
                value={featuredVideo.description}
                onChange={(e) =>
                  setFeaturedVideo((prev) => ({...prev, description: e.target.value}))
                }
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={savingVideo}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {savingVideo ? 'Saving Video...' : 'Save Featured Video'}
              </button>

              {validYouTubePreview && (
                <a
                  href={validYouTubePreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                >
                  Open on YouTube
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Live CMS 16:9 Preview */}
          <div className="lg:col-span-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#CBD5E1]">Preview</span>
              {validYouTubePreview && (
                <span className="font-mono text-[11px] text-[#6C7C96]">
                  ID: {validYouTubePreview.external_id}
                </span>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#060911] p-1 ring-1 ring-[#1b2844]">
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#060911]">
                {validYouTubePreview ? (
                  previewPlaying ? (
                    <iframe
                      src={`${validYouTubePreview.embed_url}&autoplay=1&playsinline=1`}
                      title="Homepage Featured Video Preview"
                      className="absolute inset-0 h-full w-full border-0"
                      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewPlaying(true)}
                      aria-label="Play video preview"
                      className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-[#060911]"
                    >
                      {previewThumbStage !== 'none' && previewThumbSrc ? (
                        <img
                          src={previewThumbSrc}
                          alt="YouTube video preview thumbnail"
                          onLoad={(e) => {
                            if (
                              previewThumbStage === 'maxres' &&
                              e.currentTarget.naturalWidth > 0 &&
                              e.currentTarget.naturalWidth <= 120
                            ) {
                              setPreviewThumbStage('hq');
                            }
                          }}
                          onError={() => {
                            setPreviewThumbStage((prev) =>
                              prev === 'maxres' ? 'hq' : 'none',
                            );
                          }}
                          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <Film className="h-10 w-10 text-[#D4AF37]/45" aria-hidden="true" />
                      )}
                      <div className="absolute inset-0 bg-[#060911]/30 transition-opacity group-hover:bg-[#060911]/15" />
                      <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-[#E7C65A]/80 bg-[#060911]/75 text-[#E7C65A] backdrop-blur-sm transition-all group-hover:scale-105 group-hover:bg-[#D4AF37] group-hover:text-[#060911]">
                        <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                      </span>
                    </button>
                  )
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                    <Film className="h-8 w-8 text-[#D4AF37]/40" aria-hidden="true" />
                    <p className="mt-2.5 text-xs text-[#6C7C96]">
                      Paste a valid YouTube URL to preview the video here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="h-fit space-y-5 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-5"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">Blog Settings</h2>
            <p className="mt-1 text-xs text-[#A3B1C6]">
              Global editorial defaults reflected across public /blog pages and RSS/SEO tags.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Blog Title</label>
            <input
              type="text"
              required
              value={settings.blog_title}
              onChange={(e) => setSettings({...settings, blog_title: e.target.value})}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Default Blog Description
            </label>
            <textarea
              rows={3}
              value={settings.blog_description}
              onChange={(e) => setSettings({...settings, blog_description: e.target.value})}
              className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Default Author</label>
              <input
                type="text"
                required
                value={settings.default_author}
                onChange={(e) => setSettings({...settings, default_author: e.target.value})}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Posts Per Page</label>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.posts_per_page}
                onChange={(e) =>
                  setSettings({...settings, posts_per_page: Number(e.target.value) || 9})
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] hover:bg-[#E7C65A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving Settings...' : 'Save Blog Settings'}
          </button>
        </form>

        {/* Editorial Activity / Audit Log */}
        <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 lg:col-span-7">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            Editorial Activity Log
          </h2>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Recorded publishing actions, category updates, and media changes.
          </p>

          <div className="mt-5 max-h-[440px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-xs text-[#6C7C96]">No recorded activity yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1b2844] text-[#6C7C96]">
                    <th className="pb-2.5 font-medium">Action</th>
                    <th className="pb-2.5 font-medium">Target</th>
                    <th className="pb-2.5 font-medium">Administrator</th>
                    <th className="pb-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1b2844]/60">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#10192e]/30">
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-[#E7C65A]">
                        {log.action}
                      </td>
                      <td className="py-2.5 pr-3 text-[#F4F6FA]">
                        {log.details || log.entity_id}
                      </td>
                      <td className="py-2.5 pr-3 text-[#A3B1C6]">{log.administrator}</td>
                      <td className="py-2.5 text-right font-mono text-[11px] text-[#6C7C96] tabular-nums whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
