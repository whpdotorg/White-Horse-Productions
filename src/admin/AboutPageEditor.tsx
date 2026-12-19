import React, {useCallback, useEffect, useState} from 'react';
import {ExternalLink, Image as ImageIcon, RotateCcw, Save, Trash2} from 'lucide-react';
import type {AboutPageContent, AboutPageInput, MediaRecord} from '../../worker/types.ts';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_ABOUT_FOUNDER_IMAGE_URL,
} from '../data/aboutDefaults.ts';
import {adminApi} from './adminApi.ts';
import {MediaLibraryView} from './MediaLibraryView.tsx';

interface AboutPageEditorProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onDirtyChange?: (dirty: boolean) => void;
}

type ImageSlotKey = 'intro_image' | 'founder_image' | 'team_image';

function toInputPayload(content: AboutPageContent): AboutPageInput {
  return {
    intro_eyebrow: content.intro_eyebrow,
    intro_heading: content.intro_heading,
    intro_description: content.intro_description,
    intro_image_id: content.intro_image?.id ?? content.intro_image_id ?? null,
    motto_eyebrow: content.motto_eyebrow,
    motto_heading: content.motto_heading,
    motto_description: content.motto_description,
    founder_eyebrow: content.founder_eyebrow,
    founder_heading: content.founder_heading,
    founder_name: content.founder_name,
    founder_role: content.founder_role,
    founder_bio: content.founder_bio,
    founder_image_id: content.founder_image?.id ?? content.founder_image_id ?? null,
    team_eyebrow: content.team_eyebrow,
    team_heading: content.team_heading,
    team_description: content.team_description,
    team_image_id: content.team_image?.id ?? content.team_image_id ?? null,
    closing_heading: content.closing_heading,
    closing_description: content.closing_description,
    closing_cta_label: content.closing_cta_label,
    closing_cta_href: content.closing_cta_href,
  };
}

export const AboutPageEditor: React.FC<AboutPageEditorProps> = ({onNotify, onDirtyChange}) => {
  const [content, setContent] = useState<AboutPageContent>(DEFAULT_ABOUT_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pickerSlot, setPickerSlot] = useState<ImageSlotKey | null>(null);

  const markDirty = useCallback(
    (next: boolean) => {
      setDirty(next);
      onDirtyChange?.(next);
    },
    [onDirtyChange],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi
      .getAboutPage()
      .then((res) => {
        if (!active) return;
        setContent(res.about);
        markDirty(false);
      })
      .catch((err) => {
        if (active) {
          onNotify(err instanceof Error ? err.message : 'Unable to load About page content.', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      onDirtyChange?.(false);
    };
  }, [markDirty, onDirtyChange, onNotify]);

  const updateField = <K extends keyof AboutPageContent>(key: K, value: AboutPageContent[K]) => {
    setContent((prev) => ({...prev, [key]: value}));
    markDirty(true);
  };

  const handleSelectMedia = (media: MediaRecord) => {
    if (!pickerSlot) return;
    if (pickerSlot === 'intro_image') {
      setContent((prev) => ({...prev, intro_image: media, intro_image_id: media.id}));
    } else if (pickerSlot === 'founder_image') {
      setContent((prev) => ({...prev, founder_image: media, founder_image_id: media.id}));
    } else if (pickerSlot === 'team_image') {
      setContent((prev) => ({...prev, team_image: media, team_image_id: media.id}));
    }
    setPickerSlot(null);
    markDirty(true);
  };

  const handleClearImage = (slot: ImageSlotKey) => {
    if (slot === 'intro_image') {
      setContent((prev) => ({...prev, intro_image: null, intro_image_id: null}));
    } else if (slot === 'founder_image') {
      setContent((prev) => ({...prev, founder_image: null, founder_image_id: null}));
    } else if (slot === 'team_image') {
      setContent((prev) => ({...prev, team_image: null, team_image_id: null}));
    }
    markDirty(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateAboutPage(toInputPayload(content));
      setContent(res.about);
      markDirty(false);
      onNotify('About page saved and published.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save About page content.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setContent({
      ...DEFAULT_ABOUT_CONTENT,
      intro_image: content.intro_image,
      intro_image_id: content.intro_image_id,
      founder_image: content.founder_image,
      founder_image_id: content.founder_image_id,
      team_image: content.team_image,
      team_image_id: content.team_image_id,
    });
    markDirty(true);
    onNotify('Restored default About copy. Click Save Changes to publish.', 'success');
  };

  const renderImageSlot = (
    slot: ImageSlotKey,
    label: string,
    hint: string,
    media: MediaRecord | null,
    aspectClass: string,
    fallbackPreviewUrl?: string,
    fallbackLabel = 'Default brochure photograph',
  ) => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#CBD5E1]">{label}</p>
          <p className="text-[11px] text-[#6C7C96]">{hint}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPickerSlot(slot)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#10192e] px-3 text-xs font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/15"
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {media ? 'Replace Image' : 'Select Image'}
          </button>
          {media && (
            <button
              type="button"
              onClick={() => handleClearImage(slot)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-500/35 px-2.5 text-xs text-rose-300 transition-colors hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div
        className={`overflow-hidden rounded-xl border border-[#1d2b48] bg-[#060911] ${aspectClass}`}
      >
        {media ? (
          <img
            src={media.url}
            alt={media.alt_text || media.filename}
            className="h-full w-full object-cover object-top"
          />
        ) : fallbackPreviewUrl ? (
          <div className="relative h-full w-full">
            <img
              src={fallbackPreviewUrl}
              alt={fallbackLabel}
              className="h-full w-full object-cover object-top"
            />
            <span className="absolute right-2 bottom-2 rounded bg-[#060911]/90 px-2 py-0.5 text-[10px] text-[#CBD5E1]">
              {fallbackLabel}
            </span>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-[#6C7C96]">
            <ImageIcon className="h-5 w-5 text-[#3b4f78]" aria-hidden="true" />
            <span>No image selected yet. Choose one from the Media Library.</span>
          </div>
        )}
      </div>
      {media && (
        <p className="truncate font-mono text-[10px] text-[#6C7C96]">
          Selected: {media.filename}
          {media.alt_text ? ` · ${media.alt_text}` : ''}
        </p>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 animate-pulse rounded-lg bg-[#0b1120]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Sticky Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1b2844] pb-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Public Page Editor
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            About Page
          </h1>
          <p className="mt-1 text-xs text-[#A3B1C6]">
            Manage the story, motto, founder profile, team photograph, and closing CTA shown at{' '}
            <span className="font-mono text-[#E7C65A]">/about</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/about"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3.5 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
          >
            Preview /about <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-3.5 text-xs font-medium text-[#A3B1C6] hover:text-[#F4F6FA]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Copy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#D4AF37] px-5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : dirty ? 'Save Changes' : 'Saved'}
          </button>
        </div>
      </div>

      {/* 1. About Introduction */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">1. Introduction</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
              <input
                type="text"
                value={content.intro_eyebrow}
                onChange={(e) => updateField('intro_eyebrow', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Main Heading (H1)
              </label>
              <input
                type="text"
                required
                value={content.intro_heading}
                onChange={(e) => updateField('intro_heading', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Description (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={5}
                value={content.intro_description}
                onChange={(e) => updateField('intro_description', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
          <div className="lg:col-span-5">
            {renderImageSlot(
              'intro_image',
              'Introduction Photograph',
              'Optional. Leave empty for a clean text-only introduction, or choose an image from the Media Library.',
              content.intro_image,
              'aspect-[4/3]',
            )}
          </div>
        </div>
      </section>

      {/* 2. Company Motto */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">2. Company Motto</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
            <input
              type="text"
              value={content.motto_eyebrow}
              onChange={(e) => updateField('motto_eyebrow', e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">Main Statement</label>
            <input
              type="text"
              required
              value={content.motto_heading}
              onChange={(e) => updateField('motto_heading', e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-xs font-medium text-[#CBD5E1]">
            Supporting Text (separate paragraphs with a blank line)
          </label>
          <textarea
            rows={4}
            value={content.motto_description}
            onChange={(e) => updateField('motto_description', e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </section>

      {/* 3. Founder Section */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">3. Founder Profile</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            {renderImageSlot(
              'founder_image',
              'Founder Portrait',
              'Uses the uploaded portrait of Akshay by default. Replace or select another portrait from the Media Library.',
              content.founder_image,
              'aspect-[4/5]',
              DEFAULT_ABOUT_FOUNDER_IMAGE_URL,
              'Default founder portrait',
            )}
          </div>
          <div className="space-y-4 lg:col-span-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
                <input
                  type="text"
                  value={content.founder_eyebrow}
                  onChange={(e) => updateField('founder_eyebrow', e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Section Heading</label>
                <input
                  type="text"
                  value={content.founder_heading}
                  onChange={(e) => updateField('founder_heading', e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Founder Name</label>
                <input
                  type="text"
                  value={content.founder_name}
                  onChange={(e) => updateField('founder_name', e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1]">Designation</label>
                <input
                  type="text"
                  value={content.founder_role}
                  onChange={(e) => updateField('founder_role', e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Biography (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={8}
                value={content.founder_bio}
                onChange={(e) => updateField('founder_bio', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Team Section */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">4. Team Section</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Eyebrow</label>
              <input
                type="text"
                value={content.team_eyebrow}
                onChange={(e) => updateField('team_eyebrow', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">Heading</label>
              <input
                type="text"
                value={content.team_heading}
                onChange={(e) => updateField('team_heading', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Description (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={5}
                value={content.team_description}
                onChange={(e) => updateField('team_description', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
          <div className="lg:col-span-6">
            {renderImageSlot(
              'team_image',
              'Team Photograph',
              'Select an actual White Horse Productions team photo from the Media Library.',
              content.team_image,
              'aspect-[16/9]',
            )}
          </div>
        </div>
      </section>

      {/* 5. Closing Section */}
      <section className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">5. Closing Section</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">Heading</label>
            <input
              type="text"
              value={content.closing_heading}
              onChange={(e) => updateField('closing_heading', e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#CBD5E1]">Supporting Text</label>
            <textarea
              rows={3}
              value={content.closing_description}
              onChange={(e) => updateField('closing_description', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#1d2b48] bg-[#060911] p-3 text-xs leading-relaxed text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">CTA Button Label</label>
            <input
              type="text"
              value={content.closing_cta_label}
              onChange={(e) => updateField('closing_cta_label', e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">CTA Link Path</label>
            <input
              type="text"
              value={content.closing_cta_href}
              onChange={(e) => updateField('closing_cta_href', e.target.value)}
              placeholder="/contact"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3 font-mono text-xs text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Media Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-8">
          <div className="mx-auto max-w-6xl rounded-2xl border border-[#1b2844] bg-[#060911] p-5 sm:p-6">
            <MediaLibraryView
              pickerMode
              onSelectMedia={handleSelectMedia}
              onClosePicker={() => setPickerSlot(null)}
              onNotify={onNotify}
            />
          </div>
        </div>
      )}
    </form>
  );
};
