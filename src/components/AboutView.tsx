import React, {useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import type {AboutPageContent} from '../../worker/types.ts';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_ABOUT_FOUNDER_IMAGE_URL,
} from '../data/aboutDefaults.ts';
import type {PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';

interface AboutViewProps {
  onNavigate: (page: PageRoute) => void;
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

const ROUTE_BY_PATH: Record<string, PageRoute> = {
  '/': 'home',
  '/services': 'services',
  '/works': 'works',
  '/blog': 'works',
  '/about': 'about',
  '/contact': 'contact',
  '/gifting': 'gifting',
  '/booking': 'booking',
};

export const AboutView: React.FC<AboutViewProps> = ({onNavigate}) => {
  const [content, setContent] = useState<AboutPageContent>(DEFAULT_ABOUT_CONTENT);

  useEffect(() => {
    let active = true;
    fetch('/api/public/about', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {about?: AboutPageContent} | null) => {
        if (!active || !data?.about) return;
        setContent(data.about);
      })
      .catch(() => {
        // Keep approved defaults if network fails
      });

    return () => {
      active = false;
    };
  }, []);

  const introParagraphs = splitParagraphs(content.intro_description);
  const mottoParagraphs = splitParagraphs(content.motto_description);
  const founderParagraphs = splitParagraphs(content.founder_bio);
  const teamParagraphs = splitParagraphs(content.team_description);

  const hasIntroImage = Boolean(content.intro_image?.url);
  const introImageUrl = content.intro_image?.url || '';
  const introImageAlt =
    content.intro_image?.alt_text ||
    'White Horse Productions event stage and live production execution in Bengaluru';

  const founderImageUrl = content.founder_image?.url || DEFAULT_ABOUT_FOUNDER_IMAGE_URL;
  const founderImageAlt =
    content.founder_image?.alt_text || `${content.founder_name}, ${content.founder_role}`;

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const targetRoute = ROUTE_BY_PATH[content.closing_cta_href];
    if (targetRoute) {
      e.preventDefault();
      onNavigate(targetRoute);
    }
  };

  return (
    <div className="page-transition-enter overflow-x-clip">
      {/* 1. About Introduction — Open Editorial Split */}
      <section className="relative border-b border-[#1b2844]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-1/4 h-72 w-[32rem] rounded-full bg-[#1e3a8a]/15 blur-3xl sm:h-96 sm:w-[44rem]"
        />

        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-24">
          {hasIntroImage ? (
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                  <BrandLogo variant="emblem" size="eyebrow" decorative />
                  <span>{content.intro_eyebrow}</span>
                </p>

                <h1 className="mt-4 font-display text-[clamp(2.3rem,5.8vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
                  {content.intro_heading}
                </h1>

                <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#A3B1C6] sm:mt-6 sm:text-base sm:leading-[1.75]">
                  {introParagraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <figure className="overflow-hidden rounded-xl border border-[#1d2b48] bg-[#0b1120] sm:rounded-2xl">
                  <div className="aspect-[4/3] w-full overflow-hidden lg:aspect-[5/4]">
                    <img
                      src={introImageUrl}
                      alt={introImageAlt}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                </figure>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 flex justify-center sm:mb-8">
                <BrandLogo variant="full" size="hero" priority />
              </div>

              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                {content.intro_eyebrow}
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.3rem,5.8vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
                {content.intro_heading}
              </h1>

              <div className="mx-auto mt-5 max-w-2xl space-y-4 text-sm leading-relaxed text-[#A3B1C6] sm:mt-6 sm:text-base sm:leading-[1.75]">
                {introParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Company Motto — Editorial Typographic Centerpiece */}
      <section className="relative bg-[#070b14]">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center sm:px-6 sm:py-24 lg:px-10 lg:py-32">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#D4AF37] sm:text-xs">
            {content.motto_eyebrow}
          </p>

          <div aria-hidden="true" className="mx-auto mt-5 h-px w-14 bg-[#D4AF37]/60" />

          <h2 className="mt-7 font-display text-[clamp(2.1rem,5.4vw,4.25rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance] sm:mt-8">
            {content.motto_heading}
          </h2>

          <div className="mx-auto mt-6 max-w-2xl space-y-4 text-sm leading-relaxed text-[#A3B1C6] sm:mt-8 sm:text-base sm:leading-[1.8]">
            {mottoParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="gold-hairline mx-auto max-w-6xl opacity-30" />
      </section>

      {/* 3. Founder Section — Portrait & Narrative */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* Heading on mobile appears first */}
          <div className="lg:hidden">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              {content.founder_eyebrow}
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.95rem,5vw,3.1rem)] font-semibold leading-[1.1] text-[#F4F6FA] [text-wrap:balance]">
              {content.founder_heading}
            </h2>
          </div>

          {/* Portrait Column */}
          <div className="lg:col-span-5">
            <figure className="overflow-hidden rounded-xl border border-[#1d2b48] bg-[#0b1120] sm:rounded-2xl">
              <div className="aspect-[4/5] w-full overflow-hidden">
                <img
                  src={founderImageUrl}
                  alt={founderImageAlt}
                  width={1026}
                  height={1078}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <figcaption className="border-t border-[#1b2844] bg-[#080d18] px-5 py-4">
                <p className="font-display text-xl font-semibold text-[#F4F6FA]">
                  {content.founder_name}
                </p>
                <p className="mt-0.5 text-xs tracking-wide text-[#D4AF37]">
                  {content.founder_role}
                </p>
              </figcaption>
            </figure>
          </div>

          {/* Story Column */}
          <div className="lg:col-span-7 lg:pt-2">
            <div className="hidden lg:block">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
                {content.founder_eyebrow}
              </p>
              <h2 className="mt-3 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-semibold leading-[1.08] text-[#F4F6FA] [text-wrap:balance]">
                {content.founder_heading}
              </h2>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#A3B1C6] sm:text-base sm:leading-[1.8] lg:mt-8">
              {founderParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-6xl opacity-30" />

      {/* 4. Team Section — One Strong Photograph, Open Narrative */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
            {content.team_eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.8vw,3.4rem)] font-semibold leading-[1.08] text-[#F4F6FA] [text-wrap:balance]">
            {content.team_heading}
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#A3B1C6] sm:text-base sm:leading-[1.78]">
            {teamParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>

        <figure className="mt-10 overflow-hidden rounded-xl border border-[#1d2b48] bg-[#0b1120] sm:mt-12 sm:rounded-2xl">
          <div className="aspect-[16/10] w-full overflow-hidden sm:aspect-[16/9]">
            {content.team_image ? (
              <img
                src={content.team_image.url}
                alt={content.team_image.alt_text || 'The White Horse Productions team'}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#080d1a] px-6 text-center">
                <BrandLogo variant="emblem" size="empty" decorative />
                <div aria-hidden="true" className="my-4 h-px w-10 bg-[#D4AF37]/40" />
                <p className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-2xl">
                  White Horse Productions Team
                </p>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#6C7C96]">
                  Actual team photograph unpublished — select from the CMS Media Library to display
                  it here.
                </p>
              </div>
            )}
          </div>
        </figure>
      </section>

      {/* 5. Closing Section */}
      <section className="border-t border-[#1b2844] bg-[#070b14]">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-6 sm:py-24 lg:px-10 lg:py-28">
          <h2 className="font-display text-[clamp(1.95rem,4.8vw,3.35rem)] font-semibold leading-[1.1] text-[#F4F6FA] [text-wrap:balance]">
            {content.closing_heading}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#A3B1C6] sm:text-base sm:leading-[1.75]">
            {content.closing_description}
          </p>
          <div className="mt-8 sm:mt-10">
            <a
              href={content.closing_cta_href}
              onClick={handleCtaClick}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
            >
              {content.closing_cta_label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
