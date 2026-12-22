import React, {useEffect, useState} from 'react';
import {ArrowRight, Calendar} from 'lucide-react';
import type {HomepageContent, PostRecord} from '../../worker/types.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {formatEventDateRange, getEventDateTimeAttr} from '../utils/eventDate.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {FeaturedVideoSection} from './FeaturedVideoSection.tsx';
import {HeroMediaCarousel} from './HeroMediaCarousel.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onEnquire: (prefill: ContactPrefill) => void;
  onOpenService?: (slug: string) => void;
  onOpenArticle?: (slug: string) => void;
}

function getPostLeadImage(post: PostRecord): {url: string; alt_text: string} | null {
  const firstGallery = post.gallery?.[0];
  if (firstGallery?.url) {
    return {
      url: firstGallery.url,
      alt_text: firstGallery.alt_text || post.title,
    };
  }
  if (post.featured_image?.url) {
    return {
      url: post.featured_image.url,
      alt_text: post.featured_image.alt_text || post.title,
    };
  }
  return null;
}

function isInternalPath(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onEnquire,
  onOpenService,
  onOpenArticle,
}) => {
  const [homepage, setHomepage] = useState<HomepageContent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    fetch('/api/public/homepage', {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Unable to load homepage content (${res.status}).`);
        }
        const data = (await res.json()) as {homepage?: HomepageContent};
        if (!data?.homepage) {
          throw new Error('Homepage content response was incomplete.');
        }
        return data.homepage;
      })
      .then((loaded) => {
        if (active) {
          setHomepage(loaded);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load latest homepage content.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (!isInternalPath(href)) return;
    e.preventDefault();
    if (href === '/contact') {
      onEnquire({inquiryType: 'Corporate Events & Conferences'});
      return;
    }
    if (href === '/services') {
      onNavigate('services');
      return;
    }
    if (href.startsWith('/services/') && onOpenService) {
      onOpenService(decodeURIComponent(href.slice('/services/'.length)));
      return;
    }
    if (href === '/works' || href === '/blog') {
      onNavigate('works');
      return;
    }
    if (href === '/gifting') {
      onNavigate('gifting');
      return;
    }
    if (href === '/booking') {
      onNavigate('booking');
      return;
    }
    if (href === '/') {
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    window.location.assign(href);
  };

  if (!homepage) {
    if (loadError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Temporarily Unavailable
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-[#F4F6FA]">
            Could not load latest homepage content
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
          >
            Try Again
          </button>
        </div>
      );
    }

    return (
      <div className="page-transition-enter">
        <section className="relative overflow-hidden border-b border-[#1b2844]">
          <div className="mx-auto max-w-6xl px-5 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-12 lg:px-10 lg:pt-16 lg:pb-14">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
              <div className="h-12 w-3/4 animate-pulse rounded-lg bg-[#0f172a] sm:h-16" />
              <div className="h-12 w-2/3 animate-pulse rounded-lg bg-[#0f172a] sm:h-16" />
              <div className="mt-2 h-4 w-5/6 max-w-md animate-pulse rounded bg-[#0f172a]" />
              <div className="mt-5 flex gap-3">
                <div className="h-11 w-36 animate-pulse rounded-lg bg-[#162038]" />
                <div className="h-11 w-36 animate-pulse rounded-lg bg-[#0f172a]" />
              </div>
            </div>
            <div className="mt-10 aspect-[16/9] w-full animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]" />
          </div>
        </section>
      </div>
    );
  }

  const {hero, hero_media, featured_video, intro, vision, why_us, services, featured_works} =
    homepage;

  const introBg = intro.background_image?.url ? intro.background_image : null;
  const introPrimary = intro.primary_image?.url ? intro.primary_image : null;
  const hasIntroVisuals = Boolean(introBg || introPrimary);

  const vision0 = vision.collage[0]?.url ? vision.collage[0] : null;
  const vision1 = vision.collage[1]?.url ? vision.collage[1] : null;
  const vision2 = vision.collage[2]?.url ? vision.collage[2] : null;
  const hasVisionVisuals = Boolean(vision0 || vision1 || vision2);

  const orbit0 = why_us.collage[0]?.url ? why_us.collage[0] : null;
  const orbit1 = why_us.collage[1]?.url ? why_us.collage[1] : null;
  const orbit2 = why_us.collage[2]?.url ? why_us.collage[2] : null;
  const hasOrbitVisuals = Boolean(orbit0 || orbit1 || orbit2);

  const activeServices = services.enabled
    ? services.items.filter((item) => item.enabled)
    : [];
  const activeFeaturedWorks = featured_works.enabled ? featured_works.posts : [];

  return (
    <div className="page-transition-enter">
      {/* 1. Minimal Typography-Led Hero */}
      <section className="relative overflow-hidden border-b border-[#1b2844]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-[#1e3a8a]/15 blur-3xl sm:h-96 sm:w-[48rem]"
        />

        <div className="mx-auto max-w-6xl px-5 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-12 lg:px-10 lg:pt-16 lg:pb-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-[clamp(2.15rem,7vw,5.25rem)] font-semibold leading-[1.06] tracking-[-0.02em]">
              <span className="block whitespace-nowrap text-[#F4F6FA]">
                {hero.headline_line_1}
              </span>
              <span className="block whitespace-nowrap text-[#D4AF37]">
                {hero.headline_line_2}
              </span>
            </h1>

            {hero.description && (
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A3B1C6] sm:mt-5 sm:text-base">
                {hero.description}
              </p>
            )}

            {(hero.primary_cta_label || hero.secondary_cta_label) && (
              <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
                {hero.primary_cta_label && hero.primary_cta_href && (
                  <a
                    href={hero.primary_cta_href}
                    onClick={(e) => handleCtaClick(e, hero.primary_cta_href)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    {hero.primary_cta_label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                {hero.secondary_cta_label && hero.secondary_cta_href && (
                  <a
                    href={hero.secondary_cta_href}
                    onClick={(e) => handleCtaClick(e, hero.secondary_cta_href)}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#243456] bg-[#0b1120] px-7 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                  >
                    {hero.secondary_cta_label}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Layered Featured Event Media Carousel (CMS-managed) */}
          <HeroMediaCarousel initialMedia={hero_media} />
        </div>
      </section>

      {/* 1b. CMS-Managed Homepage Featured Video */}
      <FeaturedVideoSection initialVideo={featured_video} />

      {/* 2. Section A: Introduction / Company Overview */}
      <section
        id="about-us"
        aria-labelledby="about-us-heading"
        className="relative overflow-hidden border-b border-[#1b2844]/90 bg-[#060911]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#D4AF37]/[0.05] blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-6 py-12 md:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-9 md:gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Editorial Copy */}
            <div
              className={`min-w-0 text-center ${
                hasIntroVisuals ? 'lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'
              }`}
            >
              {intro.eyebrow && (
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs">
                  {intro.eyebrow}
                </p>
              )}

              <h2
                id="about-us-heading"
                className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] md:mt-3 md:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                {intro.heading}
              </h2>

              <div
                className="mx-auto mt-3.5 h-[1px] w-14 bg-[#D4AF37]/75 md:mt-4"
                aria-hidden="true"
              />

              <div className="mx-auto mt-5 max-w-[38ch] space-y-5 text-[17px] leading-[1.65] text-[#CBD5E1] md:mt-6 md:max-w-none md:space-y-4 md:text-base md:leading-[1.75]">
                {intro.description && <p>{intro.description}</p>}
                {intro.supporting_text && <p className="text-[#A3B1C6]">{intro.supporting_text}</p>}
                {intro.motto && (
                  <p>
                    <strong className="font-semibold text-[#E7C65A]">{intro.motto}</strong>
                  </p>
                )}
              </div>

              {intro.cta_label && intro.cta_href && (
                <div className="mt-7">
                  <a
                    href={intro.cta_href}
                    onClick={(e) => handleCtaClick(e, intro.cta_href)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#0b1120] px-6 text-sm font-medium text-[#E7C65A] transition-colors hover:bg-[#D4AF37] hover:text-[#060911]"
                  >
                    {intro.cta_label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            {/* Circular Featured Photo + Supporting Background Frame */}
            {hasIntroVisuals && (
              <div className="relative mx-auto w-full max-w-[360px] sm:max-w-[420px] md:max-w-[460px] lg:col-span-6 lg:max-w-none">
                <div className="relative px-3 pb-5 pt-2 md:pb-10 md:pl-10 md:pr-4 md:pt-4">
                  {/* Supporting background photo */}
                  {introBg && (
                    <div className="ml-auto aspect-[4/3] w-[80%] overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] md:w-[82%]">
                      <ResilientImage
                        src={introBg.url!}
                        alt={introBg.alt_text}
                        fallbackTitle="Live Stage Production"
                        style={{objectPosition: introBg.position || 'center'}}
                        className="h-full w-full object-cover opacity-55"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {/* Decorative gold arc ring behind circle */}
                  {introPrimary && (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 left-1 aspect-square w-[60%] rounded-full border border-[#D4AF37]/35 md:bottom-3 md:left-3 md:w-[62%]"
                      />
                      <div
                        className={`relative z-10 aspect-square w-[60%] overflow-hidden rounded-full border-2 border-[#D4AF37]/65 bg-[#0b1120] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] md:ml-0 md:w-[62%] md:p-2 ${
                          introBg ? '-mt-[45%] ml-1.5 md:-mt-[44%]' : 'mx-auto'
                        }`}
                      >
                        <div className="h-full w-full overflow-hidden rounded-full">
                          <ResilientImage
                            src={introPrimary.url!}
                            alt={introPrimary.alt_text}
                            fallbackTitle="Cultural Event Production"
                            style={{objectPosition: introPrimary.position || 'center 28%'}}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Section B: Our Vision */}
      <section
        id="our-vision"
        aria-labelledby="our-vision-heading"
        className="relative overflow-hidden border-b border-[#1b2844]/90 bg-[#080d19]"
      >
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
            {/* Editorial Visual */}
            {hasVisionVisuals && (
              <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
                <div className="relative mx-auto w-full max-w-[460px] py-2 lg:mx-0 lg:max-w-none lg:py-4">
                  {/* Outer thin gold orbital outline */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 left-[14%] aspect-square w-[68%] rounded-full border border-[#D4AF37]/20 sm:w-[66%] lg:-top-3 lg:left-[8%] lg:w-[66%]"
                  />

                  {/* Wide rectangular background image */}
                  {vision0 && (
                    <div className="relative ml-auto w-[92%] lg:-mr-2 lg:w-[90%]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-2 -top-2 h-full w-full rounded-2xl border border-[#D4AF37]/25 sm:-right-2.5 sm:-top-2.5"
                      />
                      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#1b2844] bg-[#060911]">
                        <ResilientImage
                          src={vision0.url!}
                          alt={vision0.alt_text}
                          fallbackTitle="Architectural Stage Production"
                          style={{objectPosition: vision0.position || 'center'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#080d19]/55 via-transparent to-[#080d19]/15"
                        />
                      </div>
                    </div>
                  )}

                  {/* Large circular foreground image */}
                  {vision1 && (
                    <div
                      className={`relative z-20 w-[64%] sm:w-[62%] lg:w-[62%] ${
                        vision0 ? '-mt-[26%] ml-0 sm:-mt-[24%] lg:-ml-3 lg:-mt-[25%]' : 'mx-auto'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-2.5 -left-2.5 h-full w-full rounded-full border border-[#D4AF37]/45 sm:-bottom-3 sm:-left-3"
                      />
                      <div className="relative aspect-square w-full overflow-hidden rounded-full border-[5px] border-[#080d19] bg-[#060911] ring-1 ring-[#D4AF37]/75 sm:border-[6px]">
                        <ResilientImage
                          src={vision1.url!}
                          alt={vision1.alt_text}
                          fallbackTitle="Cultural & Live Performances"
                          style={{objectPosition: vision1.position || 'center 20%'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  )}

                  {/* Smaller asymmetric supporting image */}
                  {vision2 && (
                    <div
                      className={`relative z-30 w-[47%] sm:w-[46%] lg:w-[47%] ${
                        vision1
                          ? '-mt-[41%] ml-auto mr-0 sm:-mt-[42%] lg:-mt-[44%] lg:mr-0'
                          : 'mt-4 ml-auto'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-2 -right-2 h-full w-full rounded-2xl border border-[#D4AF37]/30"
                      />
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-[4px] border-[#080d19] bg-[#060911] ring-1 ring-[#D4AF37]/50 sm:border-[5px]">
                        <ResilientImage
                          src={vision2.url!}
                          alt={vision2.alt_text}
                          fallbackTitle="Experiential Event Design"
                          style={{objectPosition: vision2.position || 'center'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Editorial Text */}
            <div
              className={`order-1 min-w-0 text-center lg:text-left ${
                hasVisionVisuals ? 'lg:order-2 lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'
              }`}
            >
              <div className="mx-auto h-[1px] w-14 bg-[#D4AF37]/75 lg:mx-0" aria-hidden="true" />

              <h2
                id="our-vision-heading"
                className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                {vision.heading}
              </h2>

              {vision.description && (
                <p className="mx-auto mt-6 max-w-xl font-display text-xl leading-[1.55] text-[#F4F6FA]/92 sm:text-2xl sm:leading-[1.5] lg:mx-0">
                  {vision.description}
                </p>
              )}

              {vision.supporting_text && (
                <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#A3B1C6] sm:text-base lg:mx-0">
                  {vision.supporting_text}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Section C: Why Us? */}
      <section
        id="why-us"
        aria-labelledby="why-us-heading"
        className="relative overflow-hidden border-b border-[#1b2844]/90 bg-[#060911]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/4 h-72 w-96 rounded-full bg-[#1e3a8a]/12 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Editorial Copy + Key Strengths */}
            <div className={`min-w-0 ${hasOrbitVisuals ? 'lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'}`}>
              <h2
                id="why-us-heading"
                className="font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                {why_us.heading}
              </h2>

              <div className="mt-4 h-[1px] w-14 bg-[#D4AF37]/75" aria-hidden="true" />

              {why_us.description && (
                <p className="mt-6 text-[15px] leading-[1.75] text-[#A3B1C6] sm:text-base">
                  {why_us.description}
                </p>
              )}

              {why_us.strengths.length > 0 && (
                <ul className="mt-8 divide-y divide-[#1b2844]/85 border-t border-b border-[#1b2844]/85">
                  {why_us.strengths.map((item, idx) => (
                    <li key={item.id || idx} className="flex items-start gap-4 py-5">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 font-mono text-xs font-medium tracking-[0.16em] text-[#D4AF37] tabular-nums"
                      >
                        {item.number || String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-[1.35rem]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#A3B1C6] sm:text-[15px]">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* THE EVENT ORBIT: Asymmetric 3-Photo Editorial Collage */}
            {hasOrbitVisuals && (
              <div className="min-w-0 lg:col-span-6">
                <div className="relative mx-auto w-full max-w-[500px] pt-[15%] pb-[14%] lg:mx-0 lg:max-w-none lg:pt-[14%] lg:pb-[15%]">
                  {/* Thin Gold Orbital Lines connecting the three images */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 520 400"
                    fill="none"
                    className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
                  >
                    <ellipse
                      cx="260"
                      cy="202"
                      rx="238"
                      ry="142"
                      transform="rotate(-13 260 202)"
                      stroke="#D4AF37"
                      strokeOpacity="0.34"
                      strokeWidth="1"
                    />
                    <ellipse
                      cx="262"
                      cy="198"
                      rx="252"
                      ry="160"
                      transform="rotate(9 262 198)"
                      stroke="#D4AF37"
                      strokeOpacity="0.16"
                      strokeWidth="1"
                      strokeDasharray="3 6"
                    />
                    <circle cx="96" cy="108" r="3.5" fill="#D4AF37" fillOpacity="0.9" />
                    <circle cx="96" cy="108" r="7.5" stroke="#D4AF37" strokeOpacity="0.35" strokeWidth="1" />
                    <circle cx="436" cy="274" r="3" fill="#D4AF37" fillOpacity="0.85" />
                    <circle cx="294" cy="60" r="2.5" fill="#E7C65A" fillOpacity="0.8" />
                    <circle cx="218" cy="348" r="2.5" fill="#D4AF37" fillOpacity="0.7" />
                  </svg>

                  {/* 1. Dominant Centre Landscape Photograph */}
                  {orbit0 && (
                    <div className="relative z-10 mx-auto w-[86%] sm:w-[84%] lg:w-[86%]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-2 -bottom-2 h-full w-full rounded-2xl border border-[#D4AF37]/20"
                      />
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
                        <ResilientImage
                          src={orbit0.url!}
                          alt={orbit0.alt_text}
                          fallbackTitle="Stage Production"
                          style={{objectPosition: orbit0.position || 'center'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#060911]/35 via-transparent to-[#060911]/10"
                        />
                      </div>
                    </div>
                  )}

                  {/* 2. Circular Photograph Overlapping Upper-Right Corner */}
                  {orbit1 && (
                    <div className="absolute right-[1%] top-[1%] z-20 w-[34%] sm:right-0 sm:top-[2%] sm:w-[32%] lg:right-0 lg:top-[1%] lg:w-[33%]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-1.5 -top-1.5 h-full w-full rounded-full border border-[#D4AF37]/38"
                      />
                      <div className="relative aspect-square w-full overflow-hidden rounded-full border-[5px] border-[#060911] bg-[#0b1120] ring-1 ring-[#D4AF37]/70 sm:border-[6px]">
                        <ResilientImage
                          src={orbit1.url!}
                          alt={orbit1.alt_text}
                          fallbackTitle="Live Event Execution"
                          style={{objectPosition: orbit1.position || 'center'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  )}

                  {/* 3. Smaller Rounded-Square Photograph Overlapping Lower-Left Corner */}
                  {orbit2 && (
                    <div className="absolute bottom-[1%] left-[1%] z-20 w-[39%] sm:bottom-[1%] sm:left-0 sm:w-[37%] lg:bottom-[1%] lg:left-0 lg:w-[39%]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-full w-full rounded-2xl border border-[#D4AF37]/30"
                      />
                      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-2xl border-[5px] border-[#060911] bg-[#0b1120] ring-1 ring-[#D4AF37]/50 sm:border-[6px]">
                        <ResilientImage
                          src={orbit2.url!}
                          alt={orbit2.alt_text}
                          fallbackTitle="Corporate Celebrations"
                          style={{objectPosition: orbit2.position || 'center'}}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Optional CMS-Managed Services Overview */}
      {activeServices.length > 0 && (
        <section
          id="services-overview"
          aria-labelledby="services-overview-heading"
          className="border-b border-[#1b2844]/90 bg-[#080d19]"
        >
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                {services.eyebrow && (
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                    {services.eyebrow}
                  </p>
                )}
                <h2
                  id="services-overview-heading"
                  className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl"
                >
                  {services.heading}
                </h2>
                {services.description && (
                  <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
                    {services.description}
                  </p>
                )}
              </div>
              <a
                href="/services"
                onClick={(e) => handleCtaClick(e, '/services')}
                className="inline-flex w-fit items-center gap-2 text-xs font-semibold text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
              >
                View All Services <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {activeServices.map((item) => (
                <a
                  key={item.slug}
                  href={`/services/${encodeURIComponent(item.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    if (onOpenService) {
                      e.preventDefault();
                      onOpenService(item.slug);
                    }
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/45"
                >
                  {item.image.url && (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#060911]">
                      <ResilientImage
                        src={item.image.url}
                        alt={item.image.alt_text || item.title}
                        style={{objectPosition: item.image.position || 'center'}}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                        {item.resolved_description}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A]">
                      Explore Service
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Optional CMS-Managed Featured Works */}
      {activeFeaturedWorks.length > 0 && (
        <section
          id="featured-works"
          aria-labelledby="featured-works-heading"
          className="bg-[#060911]"
        >
          <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                {featured_works.eyebrow && (
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                    {featured_works.eyebrow}
                  </p>
                )}
                <h2
                  id="featured-works-heading"
                  className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl"
                >
                  {featured_works.heading}
                </h2>
                {featured_works.description && (
                  <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
                    {featured_works.description}
                  </p>
                )}
              </div>
              <a
                href="/works"
                onClick={(e) => handleCtaClick(e, '/works')}
                className="inline-flex w-fit items-center gap-2 text-xs font-semibold text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
              >
                {featured_works.view_all_label || 'Explore All Works'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activeFeaturedWorks.map((post) => {
                const lead = getPostLeadImage(post);
                const eventDate = formatEventDateRange(post.event_start_date, post.event_end_date);
                return (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4AF37]/45"
                  >
                    <a
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        if (onOpenArticle) {
                          e.preventDefault();
                          onOpenArticle(post.slug);
                        }
                      }}
                      className="flex h-full flex-col"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[#060911]">
                        {lead ? (
                          <ResilientImage
                            src={lead.url}
                            alt={lead.alt_text}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#070c18] p-6">
                            <BrandLogo variant="emblem" size="empty" decorative />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className="font-medium text-[#D4AF37]">
                              {post.categories[0]?.name || 'Works'}
                            </span>
                            {eventDate && (
                              <>
                                <span aria-hidden="true" className="text-[#6C7C96]">
                                  ·
                                </span>
                                <time
                                  dateTime={getEventDateTimeAttr(post.event_start_date)}
                                  className="inline-flex items-center gap-1 font-mono text-[#A3B1C6] tabular-nums"
                                >
                                  <Calendar className="h-3 w-3 text-[#D4AF37]" aria-hidden="true" />
                                  {eventDate}
                                </time>
                              </>
                            )}
                          </div>
                          <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                            {post.title}
                          </h3>
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                            {post.excerpt}
                          </p>
                        </div>
                        <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A]">
                          Read Article
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
