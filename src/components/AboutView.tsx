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
  const hasTeamPhoto = Boolean(team.photo.url && !team.photo.missing_media);
  const hasFounderPhoto = Boolean(founder.photo.url && !founder.photo.missing_media);
  const hasFounderBio = isBiographyPopulated(founder.biography_json);
  const showTeamTextOnly = !hasTeamPhoto && (Boolean(team.heading.trim()) || teamParagraphs.length > 0);

  return (
    <div className="bg-[#060911] text-[#F4F0E8]">
      {/* SECTION 1: ABOUT US (Centred, single-column brand manifesto) */}
      <section
        aria-labelledby="about-page-heading"
        className="border-b border-[#1b2844]/70 bg-[#060911]"
      >
        <div className="mx-auto flex max-w-[1200px] flex-col items-center px-5 pt-12 pb-14 text-center sm:px-6 sm:pt-16 sm:pb-[72px] lg:pt-20 lg:pb-[88px]">
          {/* 1. Centred Brand Logo */}
          <BrandLogo
            variant="full"
            size="auth"
            priority
            alt="White Horse Productions"
            className="!h-auto !w-[130px] sm:!w-[160px]"
          />

          {/* 2. About Us Headline */}
          <h1
            id="about-page-heading"
            className="mt-6 text-center font-display text-[40px] font-medium leading-[1.08] tracking-[0.01em] text-[#F4F0E8] sm:mt-7 sm:text-[48px] lg:text-[56px]"
          >
            {intro.heading || 'About Us'}
          </h1>

          {/* 3. Decorative Gold Divider */}
          <div aria-hidden="true" className="mx-auto my-5 h-px w-[52px] bg-[#C9A85B] sm:my-6" />

          {/* 4. Centred Company Introduction */}
          {introParagraphs.length > 0 && (
            <div className="mx-auto max-w-[760px] space-y-4 text-center">
              {introParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="font-sans text-[15.5px] font-normal leading-[1.8] text-[#B5B1A9] sm:text-[17.5px]"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          {/* 5. Highlighted Gold Italic Statement */}
          {intro.highlighted_statement.trim() && (
            <p className="mx-auto mt-6 max-w-[760px] text-center font-display text-[20px] font-medium italic leading-[1.45] tracking-[0.01em] text-[#C9A85B] sm:mt-7 sm:text-[23px]">
              {intro.highlighted_statement}
            </p>
          )}
        </div>
      </section>

      {/* SECTION 2: OUR TEAM — Full-width uncropped photograph with caption below */}
      {team.enabled && (team.heading.trim() || teamParagraphs.length > 0 || hasTeamPhoto) && (
        <section
          aria-label={team.heading.trim() || 'Our Team'}
          className="border-b border-[#1b2844]/70 bg-[#070b15]"
        >
          <div className="mx-auto w-full max-w-[1424px] px-5 py-14 sm:px-8 sm:py-16 lg:px-16 lg:py-[88px] xl:px-[72px]">
            {hasTeamPhoto ? (
              <figure className="mx-auto m-0 w-full max-w-[1280px]">
                <img
                  src={team.photo.url || ''}
                  alt={team.photo.alt_text || team.heading.trim() || 'White Horse Productions team'}
                  width={team.photo.media?.width ?? undefined}
                  height={team.photo.media?.height ?? undefined}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full rounded-[10px] object-contain"
                />
                {(team.heading.trim() || teamParagraphs.length > 0) && (
                  <figcaption className="mt-4 text-center">
                    {team.heading.trim() && (
                      <p className="font-sans text-[13px] font-normal leading-relaxed tracking-[0.02em] text-[#B5B1A9] sm:text-[15px]">
                        {team.heading.trim()}
                      </p>
                    )}
                    {teamParagraphs.length > 0 && (
                      <div className="mx-auto mt-2.5 max-w-2xl space-y-2 text-center">
                        {teamParagraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="font-sans text-[12px] leading-[1.7] text-[#B5B1A9]/75 sm:text-[13.5px]"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    )}
                  </figcaption>
                )}
              </figure>
            ) : showTeamTextOnly ? (
              <div className="mx-auto max-w-2xl text-center">
                {team.heading.trim() && (
                  <p className="font-sans text-[13px] font-normal leading-relaxed tracking-[0.02em] text-[#B5B1A9] sm:text-[15px]">
                    {team.heading.trim()}
                  </p>
                )}
                {teamParagraphs.length > 0 && (
                  <div className="mx-auto mt-2.5 max-w-2xl space-y-2 text-center">
                    {teamParagraphs.map((paragraph, idx) => (
                      <p
                        key={idx}
                        className="font-sans text-[12px] leading-[1.7] text-[#B5B1A9]/75 sm:text-[13.5px]"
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

      {/* SECTION 3: OUR FOUNDER — Smaller circular portrait & editorial bio */}
      {founder.enabled && (founder.heading.trim() || founder.name.trim() || hasFounderPhoto) && (
        <section
          aria-label={founder.heading.trim() || 'Our Founder'}
          className="bg-[#060911]"
        >
          <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-[88px]">
            {/* Mobile headline above portrait */}
            <div className="mb-8 text-center lg:hidden">
              <h2 className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]">
                {founder.heading || 'Our Founder'}
              </h2>
              <div aria-hidden="true" className="mx-auto mt-4 h-px w-12 bg-[#A88B4A]/55" />
            </div>

            {hasFounderPhoto ? (
              <div className="flex flex-col items-center gap-8 lg:grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-center lg:gap-12">
                {/* Circular portrait — centered inside left column */}
                <div className="flex justify-center">
                  <div className="h-[220px] w-[220px] shrink-0 overflow-hidden rounded-full border border-[#A88B4A]/45 sm:h-[260px] sm:w-[260px] lg:h-[300px] lg:w-[300px]">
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
                      className="block aspect-square h-full w-full object-cover object-[center_40%]"
                    />
                  </div>
                </div>

                {/* Editorial column */}
                <div className="w-full lg:border-l lg:border-[#A88B4A]/20 lg:pl-12">
                  <div className="hidden lg:block">
                    <h2
                      id="about-founder-heading"
                      className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                    >
                      {founder.heading || 'Our Founder'}
                    </h2>
                    <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#A88B4A]/55" />
                  </div>

                  {founder.name.trim() && (
                    <h3 className="text-center font-display font-medium leading-[1.15] text-[#F4F0E8] text-[clamp(1.75rem,2.6vw,2.375rem)] lg:mt-7 lg:text-left">
                      {founder.name}
                    </h3>
                  )}

                  {founder.designation.trim() && (
                    <p className="mt-1.5 text-center font-display italic tracking-[0.02em] text-[#C9A85B] text-[clamp(1.0625rem,1.4vw,1.3125rem)] lg:text-left">
                      {founder.designation}
                    </p>
                  )}

                  {hasFounderBio && (
                    <div className="mt-5 space-y-4 text-left font-sans text-[#B5B1A9] [&_p]:font-sans [&_p]:leading-[1.82] [&_p]:text-[#B5B1A9]">
                      <TipTapRenderer doc={founder.biography_json} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl lg:mx-0 lg:border-l lg:border-[#A88B4A]/20 lg:pl-10">
                <div className="hidden lg:block">
                  <h2
                    id="about-founder-heading"
                    className="font-display font-medium leading-[1.12] tracking-[0.01em] text-[#F4F0E8] text-[clamp(2rem,3.2vw,3rem)]"
                  >
                    {founder.heading || 'Our Founder'}
                  </h2>
                  <div aria-hidden="true" className="mt-4 h-px w-12 bg-[#A88B4A]/55" />
                </div>

                {founder.name.trim() && (
                  <h3 className="text-center font-display font-medium leading-[1.15] text-[#F4F0E8] text-[clamp(1.75rem,2.6vw,2.375rem)] lg:mt-7 lg:text-left">
                    {founder.name}
                  </h3>
                )}

                {founder.designation.trim() && (
                  <p className="mt-1.5 text-center font-display italic tracking-[0.02em] text-[#C9A85B] text-[clamp(1.0625rem,1.4vw,1.3125rem)] lg:text-left">
                    {founder.designation}
                  </p>
                )}

                {hasFounderBio && (
                  <div className="mt-5 space-y-4 text-left font-sans text-[#B5B1A9] [&_p]:font-sans [&_p]:leading-[1.82] [&_p]:text-[#B5B1A9]">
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
