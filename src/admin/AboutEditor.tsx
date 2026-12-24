import React, {useCallback, useEffect, useState} from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {AboutContent, AboutContentInput, MediaRecord} from '../../worker/types.ts';
import {adminApi, AdminApiError} from './adminApi.ts';
import {MediaLibraryView} from './MediaLibraryView.tsx';
import {TipTapEditor} from './TipTapEditor.tsx';

interface AboutEditorProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type PickerTarget = 'team-photo' | 'founder-photo' | 'seo-og-image';

function toSavePayload(content: AboutContent): AboutContentInput {
  return {
    intro: {
      heading: content.intro.heading,
      company_intro: content.intro.company_intro,
      highlighted_statement: content.intro.highlighted_statement,
      vision_heading: content.intro.vision_heading,
      vision_description: content.intro.vision_description,
      why_us_heading: content.intro.why_us_heading,
      why_us_items: content.intro.why_us_items.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
      })),
    },
    team: {
      enabled: content.team.enabled,
      heading: content.team.heading,
      description: content.team.description,
      photo: {
        media_id: content.team.photo.media?.id ?? content.team.photo.media_id ?? null,
        alt_text: content.team.photo.alt_text,
      },
    },
    founder: {
      enabled: content.founder.enabled,
      heading: content.founder.heading,
      name: content.founder.name,
      designation: content.founder.designation,
      biography_json: content.founder.biography_json,
      photo: {
        media_id: content.founder.photo.media?.id ?? content.founder.photo.media_id ?? null,
        alt_text: content.founder.photo.alt_text,
      },
    },
    seo: {
      seo_title: content.seo.seo_title,
      seo_description: content.seo.seo_description,
      canonical_url: content.seo.canonical_url,
      og_image_id: content.seo.og_image?.id ?? content.seo.og_image_id ?? null,
    },
  };
}

const inputClass =
  'w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 py-2.5 text-sm text-[#F4F6FA] placeholder-[#6C7C96] focus:border-[#D4AF37]/70 focus:outline-none';
const labelClass = 'mb-1.5 block text-xs font-medium text-[#CBD5E1]';
const hintClass = 'mt-1 text-[11px] leading-relaxed text-[#6C7C96]';

export const AboutEditor: React.FC<AboutEditorProps> = ({onNotify, onDirtyChange}) => {
  const [content, setContent] = useState<AboutContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);

  const setDirtyState = useCallback(
    (next: boolean) => {
      setDirty(next);
      onDirtyChange?.(next);
    },
    [onDirtyChange],
  );

  const loadAbout = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setConflictMessage(null);
    try {
      const res = await adminApi.getAbout();
      setContent(res.about);
      setDirtyState(false);
    } catch (err) {
      // Never substitute default content when the API fails
      setContent(null);
      setLoadError(err instanceof Error ? err.message : 'Unable to load About Us content.');
    } finally {
      setLoading(false);
    }
  }, [setDirtyState]);

  useEffect(() => {
    loadAbout();
  }, [loadAbout]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  const updateContent = (updater: (prev: AboutContent) => AboutContent) => {
    setContent((prev) => (prev ? updater(prev) : prev));
    setDirtyState(true);
  };

  const handleSave = async () => {
    if (!content) return;
    setSaving(true);
    setConflictMessage(null);
    try {
      const res = await adminApi.updateAbout({
        ...toSavePayload(content),
        expected_updated_at: content.updated_at ?? null,
      });
      setContent(res.about);
      setDirtyState(false);
      onNotify('About Us page saved.', 'success');
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 409) {
        setConflictMessage(err.message);
        onNotify('Conflict detected — reload the latest version before saving.', 'error');
      } else {
        onNotify(err instanceof Error ? err.message : 'Unable to save About Us page.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSelectMedia = (media: MediaRecord) => {
    if (!pickerTarget) return;
    if (pickerTarget === 'team-photo') {
      updateContent((prev) => ({
        ...prev,
        team: {
          ...prev.team,
          photo: {
            media_id: media.id,
            alt_text: prev.team.photo.alt_text || media.alt_text || '',
            media,
            url: media.url,
            missing_media: false,
          },
        },
      }));
    } else if (pickerTarget === 'founder-photo') {
      updateContent((prev) => ({
        ...prev,
        founder: {
          ...prev.founder,
          photo: {
            media_id: media.id,
            alt_text: prev.founder.photo.alt_text || media.alt_text || '',
            media,
            url: media.url,
            missing_media: false,
          },
        },
      }));
    } else if (pickerTarget === 'seo-og-image') {
      updateContent((prev) => ({
        ...prev,
        seo: {
          ...prev.seo,
          og_image_id: media.id,
          og_image: media,
          missing_og_image: false,
        },
      }));
    }
    setPickerTarget(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-10 text-sm text-[#A3B1C6]">
        <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
        <span>Loading About Us editor...</span>
      </div>
    );
  }

  if (loadError || !content) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-rose-500/35 bg-rose-950/20 p-10 text-center">
        <AlertTriangle className="h-6 w-6 text-rose-400" />
        <h2 className="text-base font-semibold text-[#F4F6FA]">Unable to load About Us content</h2>
        <p className="max-w-md text-xs leading-relaxed text-[#A3B1C6]">
          {loadError || 'The About Us endpoint returned an empty response.'}
        </p>
        <p className="text-[11px] text-[#6C7C96]">
          Default placeholders are not substituted to prevent accidental overwrites.
        </p>
        <button
          type="button"
          onClick={loadAbout}
          className="mt-2 inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const teamPhotoUrl = content.team.photo.url && !content.team.photo.missing_media ? content.team.photo.url : null;
  const founderPhotoUrl =
    content.founder.photo.url && !content.founder.photo.missing_media ? content.founder.photo.url : null;
  const ogImageUrl = content.seo.og_image?.url && !content.seo.missing_og_image ? content.seo.og_image.url : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1b2844] pb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Dedicated Page
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#F4F6FA]">About Us</h1>
          <p className="mt-1.5 text-xs text-[#A3B1C6]">
            Manage the standalone <span className="font-mono text-[#E7C65A]">/about</span> page.
            Changes here do not affect the homepage About Us, Our Vision, or Why Us sections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="https://whitehorseproductions.org/about"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View /about
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Saved'}
          </button>
        </div>
      </div>

      {conflictMessage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{conflictMessage}</span>
          </div>
          <button
            type="button"
            onClick={loadAbout}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-400/50 px-3 text-[11px] font-medium text-amber-100 hover:bg-amber-900/40"
          >
            <RefreshCw className="h-3 w-3" /> Reload Latest
          </button>
        </div>
      )}

      {/* A. COMPANY INTRODUCTION (Typography-only — no image upload) */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
        <div className="border-b border-[#1b2844] pb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
            Section A
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA]">
            Company Introduction
          </h2>
          <p className="mt-1 text-xs text-[#6C7C96]">
            Typography-driven profile section. Uses the official global White Horse Productions logo
            automatically alongside the headline.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="about-main-heading" className={labelClass}>
              Main Headline
            </label>
            <input
              id="about-main-heading"
              type="text"
              value={content.intro.heading}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  intro: {...prev.intro, heading: e.target.value},
                }))
              }
              className={inputClass}
              placeholder="About Us"
            />
          </div>

          <div>
            <label htmlFor="about-company-intro" className={labelClass}>
              Company Introduction Text
            </label>
            <textarea
              id="about-company-intro"
              rows={5}
              value={content.intro.company_intro}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  intro: {...prev.intro, company_intro: e.target.value},
                }))
              }
              className={inputClass}
            />
            <p className={hintClass}>Separate paragraphs with a blank line.</p>
          </div>

          <div>
            <label htmlFor="about-motto" className={labelClass}>
              Highlighted Statement (Gold Italic Serif)
            </label>
            <input
              id="about-motto"
              type="text"
              value={content.intro.highlighted_statement}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  intro: {...prev.intro, highlighted_statement: e.target.value},
                }))
              }
              className={inputClass}
            />
          </div>

          <div className="grid gap-5 border-t border-[#1b2844]/80 pt-5 md:grid-cols-2">
            <div>
              <label htmlFor="about-vision-heading" className={labelClass}>
                Vision Headline
              </label>
              <input
                id="about-vision-heading"
                type="text"
                value={content.intro.vision_heading}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    intro: {...prev.intro, vision_heading: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="about-why-us-heading" className={labelClass}>
                Why Us Headline
              </label>
              <input
                id="about-why-us-heading"
                type="text"
                value={content.intro.why_us_heading}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    intro: {...prev.intro, why_us_heading: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="about-vision-desc" className={labelClass}>
              Vision Description
            </label>
            <textarea
              id="about-vision-desc"
              rows={3}
              value={content.intro.vision_description}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  intro: {...prev.intro, vision_description: e.target.value},
                }))
              }
              className={inputClass}
            />
          </div>

          <div className="border-t border-[#1b2844]/80 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CBD5E1]">
              Why Us Items (3 Pillars)
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {content.intro.why_us_items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="space-y-3 rounded-xl border border-[#1d2b48] bg-[#070b15] p-4"
                >
                  <div>
                    <label htmlFor={`why-title-${idx}`} className={labelClass}>
                      Item {idx + 1} Headline
                    </label>
                    <input
                      id={`why-title-${idx}`}
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        updateContent((prev) => {
                          const nextItems = prev.intro.why_us_items.map((entry, i) =>
                            i === idx ? {...entry, title: e.target.value} : entry,
                          );
                          return {...prev, intro: {...prev.intro, why_us_items: nextItems}};
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`why-desc-${idx}`} className={labelClass}>
                      Item {idx + 1} Description
                    </label>
                    <textarea
                      id={`why-desc-${idx}`}
                      rows={3}
                      value={item.description}
                      onChange={(e) =>
                        updateContent((prev) => {
                          const nextItems = prev.intro.why_us_items.map((entry, i) =>
                            i === idx ? {...entry, description: e.target.value} : entry,
                          );
                          return {...prev, intro: {...prev.intro, why_us_items: nextItems}};
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* B. TEAM SECTION */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1b2844] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
              Section B
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA]">
              Team Section
            </h2>
            <p className="mt-1 text-xs text-[#6C7C96]">
              One wide landscape team photograph (16:9 or 3:2 recommended). Displayed with natural
              aspect ratio and no cropping.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#1d2b48] bg-[#070b15] px-3.5 py-2 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={content.team.enabled}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  team: {...prev.team, enabled: e.target.checked},
                }))
              }
              className="h-4 w-4 rounded accent-[#D4AF37]"
            />
            <span>{content.team.enabled ? 'Visible on /about' : 'Hidden'}</span>
          </label>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-5">
            <div>
              <label htmlFor="about-team-heading" className={labelClass}>
                Section Headline
              </label>
              <input
                id="about-team-heading"
                type="text"
                value={content.team.heading}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    team: {...prev.team, heading: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="about-team-desc" className={labelClass}>
                Optional Description
              </label>
              <textarea
                id="about-team-desc"
                rows={4}
                value={content.team.description}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    team: {...prev.team, description: e.target.value},
                  }))
                }
                className={inputClass}
                placeholder="Optional introduction to the White Horse Productions team..."
              />
            </div>

            <div>
              <label htmlFor="about-team-alt" className={labelClass}>
                Team Photo Alt Text
              </label>
              <input
                id="about-team-alt"
                type="text"
                value={content.team.photo.alt_text}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    team: {
                      ...prev.team,
                      photo: {...prev.team.photo, alt_text: e.target.value},
                    },
                  }))
                }
                className={inputClass}
                placeholder="e.g. White Horse Productions event production team"
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className={labelClass}>Team Photograph</p>
            {content.team.photo.missing_media && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  The previously selected image record is missing from the Media Library. Choose a
                  replacement or clear it before saving.
                </span>
              </div>
            )}
            <div className="overflow-hidden rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] p-4">
              {teamPhotoUrl ? (
                <img
                  src={teamPhotoUrl}
                  alt={content.team.photo.alt_text || 'Team photo preview'}
                  className="mx-auto max-h-64 w-full rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-44 flex-col items-center justify-center gap-2 text-center text-xs text-[#6C7C96]">
                  <ImageIcon className="h-7 w-7 text-[#3a4b6d]" />
                  <span>No team photograph selected yet.</span>
                  <span className="text-[11px]">Prefer a wide landscape image (16:9 or 3:2).</span>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget('team-photo')}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  {teamPhotoUrl ? 'Replace Team Photo' : 'Select Team Photo'}
                </button>
                {(teamPhotoUrl || content.team.photo.media_id) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent((prev) => ({
                        ...prev,
                        team: {
                          ...prev.team,
                          photo: {media_id: null, alt_text: prev.team.photo.alt_text, media: null, url: null, missing_media: false},
                        },
                      }))
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300 hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. FOUNDER SECTION */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1b2844] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
              Section C
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA]">
              Founder Section
            </h2>
            <p className="mt-1 text-xs text-[#6C7C96]">
              One portrait photograph (3:4 recommended). Designation and biography remain hidden on
              the public page until entered here.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#1d2b48] bg-[#070b15] px-3.5 py-2 text-xs text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={content.founder.enabled}
              onChange={(e) =>
                updateContent((prev) => ({
                  ...prev,
                  founder: {...prev.founder, enabled: e.target.checked},
                }))
              }
              className="h-4 w-4 rounded accent-[#D4AF37]"
            />
            <span>{content.founder.enabled ? 'Visible on /about' : 'Hidden'}</span>
          </label>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
          <div className="space-y-4">
            <p className={labelClass}>Founder Photograph</p>
            {content.founder.photo.missing_media && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  The previously selected founder image record is missing. Choose a replacement or
                  clear it before saving.
                </span>
              </div>
            )}
            <div className="overflow-hidden rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] p-4">
              {founderPhotoUrl ? (
                <img
                  src={founderPhotoUrl}
                  alt={content.founder.photo.alt_text || 'Founder portrait preview'}
                  className="mx-auto max-h-72 w-full rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-52 flex-col items-center justify-center gap-2 text-center text-xs text-[#6C7C96]">
                  <ImageIcon className="h-7 w-7 text-[#3a4b6d]" />
                  <span>No founder photograph selected yet.</span>
                  <span className="text-[11px]">Prefer a vertical portrait image (3:4).</span>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget('founder-photo')}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3.5 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  {founderPhotoUrl ? 'Replace Founder Photo' : 'Select Founder Photo'}
                </button>
                {(founderPhotoUrl || content.founder.photo.media_id) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent((prev) => ({
                        ...prev,
                        founder: {
                          ...prev.founder,
                          photo: {media_id: null, alt_text: prev.founder.photo.alt_text, media: null, url: null, missing_media: false},
                        },
                      }))
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300 hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="about-founder-alt" className={labelClass}>
                Founder Photo Alt Text
              </label>
              <input
                id="about-founder-alt"
                type="text"
                value={content.founder.photo.alt_text}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    founder: {
                      ...prev.founder,
                      photo: {...prev.founder.photo, alt_text: e.target.value},
                    },
                  }))
                }
                className={inputClass}
                placeholder="e.g. Akshay, White Horse Productions"
              />
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label htmlFor="about-founder-heading" className={labelClass}>
                Section Headline
              </label>
              <input
                id="about-founder-heading"
                type="text"
                value={content.founder.heading}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    founder: {...prev.founder, heading: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="about-founder-name" className={labelClass}>
                  Founder Name
                </label>
                <input
                  id="about-founder-name"
                  type="text"
                  value={content.founder.name}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      founder: {...prev.founder, name: e.target.value},
                    }))
                  }
                  className={inputClass}
                  placeholder="Akshay"
                />
              </div>

              <div>
                <label htmlFor="about-founder-designation" className={labelClass}>
                  Designation (Optional)
                </label>
                <input
                  id="about-founder-designation"
                  type="text"
                  value={content.founder.designation}
                  onChange={(e) =>
                    updateContent((prev) => ({
                      ...prev,
                      founder: {...prev.founder, designation: e.target.value},
                    }))
                  }
                  className={inputClass}
                  placeholder="Leave blank until ready"
                />
              </div>
            </div>

            <div>
              <p className={labelClass}>Biography (Rich Text, Optional)</p>
              <TipTapEditor
                value={content.founder.biography_json}
                onChange={(doc) =>
                  updateContent((prev) => ({
                    ...prev,
                    founder: {...prev.founder, biography_json: doc},
                  }))
                }
                onNotify={onNotify}
              />
            </div>
          </div>
        </div>
      </section>

      {/* D. SEO SETTINGS */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-7">
        <div className="border-b border-[#1b2844] pb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
            Section D
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA]">SEO Settings</h2>
          <p className="mt-1 text-xs text-[#6C7C96]">
            Controls title tag, search description, canonical URL, and social sharing preview image
            for <span className="font-mono text-[#CBD5E1]">/about</span>.
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div className="space-y-4">
            <div>
              <label htmlFor="about-seo-title" className={labelClass}>
                SEO Title
              </label>
              <input
                id="about-seo-title"
                type="text"
                value={content.seo.seo_title}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    seo: {...prev.seo, seo_title: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="about-seo-desc" className={labelClass}>
                Meta Description
              </label>
              <textarea
                id="about-seo-desc"
                rows={3}
                value={content.seo.seo_description}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    seo: {...prev.seo, seo_description: e.target.value},
                  }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="about-seo-canonical" className={labelClass}>
                Canonical URL
              </label>
              <input
                id="about-seo-canonical"
                type="url"
                value={content.seo.canonical_url}
                onChange={(e) =>
                  updateContent((prev) => ({
                    ...prev,
                    seo: {...prev.seo, canonical_url: e.target.value},
                  }))
                }
                className={inputClass}
                placeholder="https://whitehorseproductions.org/about"
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className={labelClass}>Open Graph Image (Optional)</p>
            <div className="overflow-hidden rounded-xl border border-dashed border-[#1d2b48] bg-[#060911] p-4">
              {ogImageUrl ? (
                <img
                  src={ogImageUrl}
                  alt="About Us Open Graph preview"
                  className="mx-auto max-h-40 w-full rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-32 flex-col items-center justify-center gap-1.5 text-center text-xs text-[#6C7C96]">
                  <ImageIcon className="h-6 w-6 text-[#3a4b6d]" />
                  <span>Defaults to the official brand OG image.</span>
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget('seo-og-image')}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/20"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  {ogImageUrl ? 'Replace OG Image' : 'Select OG Image'}
                </button>
                {(ogImageUrl || content.seo.og_image_id) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateContent((prev) => ({
                        ...prev,
                        seo: {...prev.seo, og_image_id: null, og_image: null, missing_og_image: false},
                      }))
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-500/35 px-3 text-xs text-rose-300 hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Use Default
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Save Bar */}
      <div className="flex items-center justify-end gap-3 border-t border-[#1b2844] pt-6">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !dirty}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {saving ? 'Saving...' : dirty ? 'Save About Us Page' : 'All Changes Saved'}
        </button>
      </div>

      {/* Shared Media Library Picker Modal (pagination, Load More, search, upload, retry) */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Select image from Media Library"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#070b15]">
            <div className="flex items-center justify-between border-b border-[#1b2844] px-5 py-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  {pickerTarget === 'team-photo'
                    ? 'Select Team Photograph'
                    : pickerTarget === 'founder-photo'
                      ? 'Select Founder Photograph'
                      : 'Select Open Graph Image'}
                </h3>
                <p className="text-[11px] text-[#6C7C96]">
                  {pickerTarget === 'team-photo'
                    ? 'Landscape aspect ratio (16:9 or 3:2) recommended.'
                    : pickerTarget === 'founder-photo'
                      ? 'Portrait aspect ratio (3:4) recommended.'
                      : 'Landscape social preview image (1200×630) recommended.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2b48] text-[#A3B1C6] hover:text-[#F4F6FA]"
                aria-label="Close Media Library picker"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <MediaLibraryView
                pickerMode
                alreadySelectedIds={
                  pickerTarget === 'team-photo' && content.team.photo.media_id
                    ? [content.team.photo.media_id]
                    : pickerTarget === 'founder-photo' && content.founder.photo.media_id
                      ? [content.founder.photo.media_id]
                      : pickerTarget === 'seo-og-image' && content.seo.og_image_id
                        ? [content.seo.og_image_id]
                        : []
                }
                onSelectMedia={handleSelectMedia}
                onClosePicker={() => setPickerTarget(null)}
                onNotify={onNotify}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
