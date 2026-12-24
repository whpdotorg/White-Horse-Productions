import React, {useCallback, useEffect, useState} from 'react';
import {AlertTriangle, RefreshCw} from 'lucide-react';
import type {AboutContent, TipTapDoc, TipTapNode} from '../../worker/types.ts';
import type {PageRoute} from '../types.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {TipTapRenderer} from './TipTapRenderer.tsx';

interface AboutViewProps {
  onNavigate?: (page: PageRoute) => void;
}

function hasTipTapText(nodes: TipTapNode[] | undefined): boolean {
  if (!Array.isArray(nodes) || nodes.length === 0) return false;
  for (const node of nodes) {
    if (typeof node.text === 'string' && node.text.trim().length > 0) return true;
    if (node.type === 'image') return true;
    if (Array.isArray(node.content) && hasTipTapText(node.content)) return true;
  }
  return false;
}

function isBiographyPopulated(doc: TipTapDoc | undefined | null): boolean {
  if (!doc || doc.type !== 'doc') return false;
  return hasTipTapText(doc.content);
}

function getCanonicalPath(rawCanonical: string): string {
  const trimmed = rawCanonical.trim();
  if (!trimmed) return '/about';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.pathname || '/about';
  } catch {
    return '/about';
  }
}

export const AboutView: React.FC<AboutViewProps> = () => {
  const [about, setAbout] = useState<AboutContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAbout = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/public/about', {cache: 'no-store'});
      if (!res.ok) {
        throw new Error(`Unable to load company profile (HTTP ${res.status}).`);
      }
      const data = (await res.json()) as {about?: AboutContent};
      if (!data.about) {
        throw new Error('Company profile payload is empty.');
      }
      setAbout(data.about);
      const seo = data.about.seo;
      applyClientMeta({
        title: seo.seo_title || 'About Us | White Horse Productions',
        description:
          seo.seo_description ||
          'White Horse Productions is a Bengaluru-based event management and production company delivering corporate, government and large-scale experiences with creativity and precision.',
        canonicalPath: getCanonicalPath(seo.canonical_url),
        ogImage: seo.og_image?.url,
        ogImageAlt: seo.og_image?.alt_text || undefined,
        ogImageType: seo.og_image?.mime_type || undefined,
        ogImageWidth: seo.og_image?.width || undefined,
        ogImageHeight: seo.og_image?.height || undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load the About Us page right now.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAbout();
  }, [loadAbout]);

  if (loading) {
    return (
      <div className="bg-[#060911] text-[#F4F0E8]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <div className="h-16 w-28 animate-pulse rounded-lg bg-[#0d1424]" />
            <div className="h-12 w-56 animate-pulse rounded-lg bg-[#0d1424]" />
          </div>
          <div className="mt-8 h-px w-20 bg-[#C9A85B]/40" />
          <div className="mt-8 max-w-3xl space-y-4">
            <div className="h-5 w-full animate-pulse rounded bg-[#0d1424]" />
            <div className="h-5 w-11/12 animate-pulse rounded bg-[#0d1424]" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-[#0d1424]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !about) {
    return (
      <div className="bg-[#060911] text-[#F4F0E8]">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-5 py-24 text-center sm:px-8 lg:py-32">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A85B]/35 bg-[#0b1120] text-[#C9A85B]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-medium text-[#F4F0E8] sm:text-4xl">
            About Us
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#9DA9BC]">
            {error || 'We could not load the company profile right now.'}
          </p>
          <button
            type="button"
            onClick={loadAbout}
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-lg border border-[#C9A85B]/50 bg-[#C9A85B]/10 px-5 text-sm font-medium text-[#C9A85B] transition-colors hover:bg-[#C9A85B]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A85B]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const {intro, team, founder} = about;
  const teamParagraphs = team.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const introParagraphs = intro.company_intro
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const visionParagraphs = intro.vision_description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const hasTeamPhoto = Boolean(team.photo.url && !team.photo.missing_media);
  const hasFounderPhoto = Boolean(founder.photo.url && !founder.photo.missing_media);
  const hasFounderBio = isBiographyPopulated(founder.biography_json);
  const showTeamTextOnly = !hasTeamPhoto && (Boolean(team.heading.trim()) || teamParagraphs.length > 0);

  return (
    <div className="bg-[#060911] text-[#F4F0E8]">
      {/* SECTION 1: ABOUT US (Typography-driven corporate profile) */}
      <section
        aria-labelledby="about-page-heading"
        className="relative border-b border-[#1b2844]/70 bg-gradient-to-b from-[#070b15] via-[#060911] to-[#060911]"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-22 lg:px-10 lg:py-28">
          {/* Official Brand Logo beside About Us Headline */}
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-7">
            <BrandLogo
              variant="full"
              size="empty"
              priority
              alt="White Horse Productions"
              className="h-14 w-auto sm:h-16 md:h-[72px]"
            />
            <span
              aria-hidden="true"
              className="hidden h-12 w-px bg-[#C9A85B]/35 sm:block"
            />
            <h1
              id="about-page-heading"
              className="font-display font-medium leading-[1.08] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2.25rem,4vw,3.5rem)]"
            >
              {intro.heading || 'About Us'}
            </h1>
          </div>

          <div aria-hidden="true" className="mt-7 h-px w-20 bg-[#C9A85B]/75" />

          {/* Company Introduction */}
          <div className="mt-9 max-w-3xl space-y-5">
            {introParagraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className="leading-[1.82] text-[#9DA9BC] text-[clamp(0.9375rem,1.15vw,1.125rem)]"
              >
                {paragraph}
              </p>
            ))}

            {intro.highlighted_statement.trim() && (
              <p className="pt-2 font-display italic font-medium leading-[1.45] tracking-[0.01em] text-[#C9A85B] text-[clamp(1.0625rem,1.5vw,1.4375rem)]">
                {intro.highlighted_statement}
              </p>
            )}
          </div>

          {/* Our Vision */}
          {(intro.vision_heading.trim() || visionParagraphs.length > 0) && (
            <div className="mt-14 border-t border-[#1b2844]/70 pt-12 sm:mt-16 sm:pt-14">
              <div className="grid gap-6 md:grid-cols-[minmax(200px,0.34fr)_minmax(0,0.66fr)] md:gap-12">
                <div>
                  <h2 className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]">
                    {intro.vision_heading || 'Our Vision'}
                  </h2>
                  <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
                </div>
                <div className="space-y-4">
                  {visionParagraphs.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="leading-[1.82] text-[#9DA9BC] text-[clamp(0.9375rem,1.15vw,1.125rem)]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Why Us */}
          {(intro.why_us_heading.trim() || intro.why_us_items.length > 0) && (
            <div className="mt-14 border-t border-[#1b2844]/70 pt-12 sm:mt-16 sm:pt-14">
              <h2 className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]">
                {intro.why_us_heading || 'Why Us?'}
              </h2>
              <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />

              <div className="mt-10 grid gap-9 md:grid-cols-3 md:gap-10">
                {intro.why_us_items.map((item, idx) => (
                  <article
                    key={item.id || idx}
                    className="border-t border-[#C9A85B]/25 pt-5"
                  >
                    <h3 className="font-display font-medium leading-[1.2] text-[#C9A85B] text-[clamp(1.5rem,2.2vw,2rem)]">
                      {item.title}
                    </h3>
                    {item.description.trim() && (
                      <p className="mt-3 leading-[1.75] text-[#9DA9BC] text-[clamp(0.9375rem,1.15vw,1.0625rem)]">
                        {item.description}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: OUR TEAM */}
      {team.enabled && (team.heading.trim() || teamParagraphs.length > 0 || hasTeamPhoto) && (
        <section
          aria-labelledby="about-team-heading"
          className="border-b border-[#1b2844]/70 bg-[#070b15]"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-22 lg:px-10 lg:py-26">
            {hasTeamPhoto ? (
              <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
                {/* Mobile: text first; Desktop: text right column */}
                <div className="order-1 lg:order-2">
                  <h2
                    id="about-team-heading"
                    className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                  >
                    {team.heading || 'Our Team'}
                  </h2>
                  <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
                  {teamParagraphs.length > 0 && (
                    <div className="mt-6 space-y-4">
                      {teamParagraphs.map((paragraph, idx) => (
                        <p
                          key={idx}
                          className="leading-[1.82] text-[#9DA9BC] text-[clamp(0.9375rem,1.15vw,1.125rem)]"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mobile: full-width photo below text; Desktop: large ~58% left column */}
                <div className="order-2 lg:order-1">
                  <div className="overflow-hidden rounded-xl border border-[#1b2844]/80 bg-[#050810]">
                    <img
                      src={team.photo.url || ''}
                      alt={team.photo.alt_text || `${team.heading || 'Our Team'} — White Horse Productions`}
                      width={team.photo.media?.width ?? undefined}
                      height={team.photo.media?.height ?? undefined}
                      loading="lazy"
                      decoding="async"
                      className="block h-auto w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            ) : showTeamTextOnly ? (
              <div className="max-w-3xl">
                <h2
                  id="about-team-heading"
                  className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                >
                  {team.heading || 'Our Team'}
                </h2>
                <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
                {teamParagraphs.length > 0 && (
                  <div className="mt-6 space-y-4">
                    {teamParagraphs.map((paragraph, idx) => (
                      <p
                        key={idx}
                        className="leading-[1.82] text-[#9DA9BC] text-[clamp(0.9375rem,1.15vw,1.125rem)]"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </section>
      )}

      {/* SECTION 3: OUR FOUNDER */}
      {founder.enabled && (founder.heading.trim() || founder.name.trim() || hasFounderPhoto) && (
        <section
          aria-label={founder.heading || 'Our Founder'}
          className="bg-[#060911]"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-22 lg:px-10 lg:py-28">
            <div className="mb-8 lg:hidden">
              <h2 className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]">
                {founder.heading || 'Our Founder'}
              </h2>
              <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
            </div>

            {hasFounderPhoto ? (
              <div className="grid gap-9 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] lg:items-center lg:gap-16">
                <div className="mx-auto w-full max-w-sm lg:mx-0 lg:max-w-none">
                  <div className="overflow-hidden rounded-xl border border-[#C9A85B]/25 bg-[#050810] p-1.5">
                    <div className="overflow-hidden rounded-lg">
                      <img
                        src={founder.photo.url || ''}
                        alt={
                          founder.photo.alt_text ||
                          `${founder.name || 'Founder'}, White Horse Productions`
                        }
                        width={founder.photo.media?.width ?? undefined}
                        height={founder.photo.media?.height ?? undefined}
                        loading="lazy"
                        decoding="async"
                        className="block h-auto w-full object-contain"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:border-l lg:border-[#C9A85B]/25 lg:pl-12">
                  <div className="hidden lg:block">
                    <h2
                      id="about-founder-heading"
                      className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                    >
                      {founder.heading || 'Our Founder'}
                    </h2>
                    <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
                  </div>

                  {founder.name.trim() && (
                    <h3 className="font-display font-medium leading-[1.15] text-[#F4F0E8] text-[clamp(1.75rem,2.6vw,2.375rem)] lg:mt-8">
                      {founder.name}
                    </h3>
                  )}

                  {founder.designation.trim() && (
                    <p className="mt-2 font-display italic tracking-[0.02em] text-[#C9A85B] text-[clamp(1.0625rem,1.4vw,1.3125rem)]">
                      {founder.designation}
                    </p>
                  )}

                  {hasFounderBio && (
                    <div className="mt-6 space-y-4 text-[#9DA9BC] [&_p]:leading-[1.82] [&_p]:text-[#9DA9BC]">
                      <TipTapRenderer doc={founder.biography_json} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="max-w-2xl border-l border-[#C9A85B]/35 pl-6 sm:pl-9">
                <div className="hidden lg:block">
                  <h2
                    id="about-founder-heading"
                    className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                  >
                    {founder.heading || 'Our Founder'}
                  </h2>
                  <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#C9A85B]/65" />
                </div>

                {founder.name.trim() && (
                  <h3 className="font-display font-medium leading-[1.15] text-[#F4F0E8] text-[clamp(1.75rem,2.6vw,2.375rem)] lg:mt-8">
                    {founder.name}
                  </h3>
                )}

                {founder.designation.trim() && (
                  <p className="mt-2 font-display italic tracking-[0.02em] text-[#C9A85B] text-[clamp(1.0625rem,1.4vw,1.3125rem)]">
                    {founder.designation}
                  </p>
                )}

                {hasFounderBio && (
                  <div className="mt-6 space-y-4 text-[#9DA9BC] [&_p]:leading-[1.82] [&_p]:text-[#9DA9BC]">
                    <TipTapRenderer doc={founder.biography_json} />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
