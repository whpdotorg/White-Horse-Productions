import React from 'react';
import {ArrowRight} from 'lucide-react';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {HeroMediaCarousel} from './HeroMediaCarousel.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

const WHY_US_STRENGTHS = [
  {
    number: '01',
    title: 'Proven Expertise',
    description: 'Years of experience in delivering premium, high-impact events.',
  },
  {
    number: '02',
    title: 'Creative Excellence',
    description: 'Innovative concepts crafted to inspire and engage.',
  },
  {
    number: '03',
    title: 'Luxury & Precision',
    description: 'Impeccable attention to detail for a seamless, world-class experience.',
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onEnquire,
}) => {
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
              <span className="block whitespace-nowrap text-[#F4F6FA]">Your Vision.</span>
              <span className="block whitespace-nowrap text-[#D4AF37]">Our Execution.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A3B1C6] sm:mt-5 sm:text-base">
              End-to-end event management and stage production for government, corporate and
              institutional clients.
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onEnquire({inquiryType: 'Corporate Events & Conferences'});
                }}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Discuss Your Event
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('services');
                }}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#243456] bg-[#0b1120] px-7 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Explore Our Services
              </a>
            </div>
          </div>

          {/* Layered Featured Event Media Carousel (CMS-managed with approved fallback) */}
          <HeroMediaCarousel />
        </div>
      </section>

      {/* 2. Section A: About Us */}
      <section
        id="about-us"
        aria-labelledby="about-us-heading"
        className="relative overflow-hidden border-b border-[#1b2844]/90 bg-[#060911]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#D4AF37]/[0.05] blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Editorial Copy */}
            <div className="min-w-0 lg:col-span-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#D4AF37] sm:text-xs">
                CONNECT. ENGAGE. EVOLVE.
              </p>

              <h2
                id="about-us-heading"
                className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                About Us
              </h2>

              <div className="mt-4 h-[1px] w-14 bg-[#D4AF37]/75" aria-hidden="true" />

              <div className="mt-6 space-y-4 text-[15px] leading-[1.75] text-[#CBD5E1] sm:text-base">
                <p>
                  White Horse Productions is a premier event management company based in
                  Bengaluru, renowned for &ldquo;Crafting Beyond Imagination. Perfecting Every
                  Detail.&rdquo; With years of expertise and a flair for creativity, we curate
                  timeless experiences that blend luxury, elegance and impeccable execution.
                </p>
                <p className="text-[#A3B1C6]">
                  From high-profile celebrations to exclusive corporate events, our seasoned team
                  ensures every detail is thoughtfully crafted, delivering events that exceed
                  expectations, leave lasting impressions and set new benchmarks in experiential
                  excellence.
                </p>
              </div>
            </div>

            {/* Circular Featured Photo + Supporting Background Frame */}
            <div className="relative mx-auto w-full max-w-[460px] lg:col-span-6 lg:max-w-none">
              <div className="relative pb-6 pl-4 pr-2 pt-2 sm:pb-10 sm:pl-10 sm:pr-4 sm:pt-4">
                {/* Supporting background photo */}
                <div className="ml-auto aspect-[4/3] w-[82%] overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
                  <ResilientImage
                    src="/assets/services/video-production-and-content-creation.jpg"
                    alt="White Horse Productions live stage lighting and broadcast production setup"
                    fallbackTitle="Live Stage Production"
                    className="h-full w-full object-cover opacity-55"
                    loading="lazy"
                  />
                </div>

                {/* Decorative gold arc ring behind circle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 left-1 aspect-square w-[64%] rounded-full border border-[#D4AF37]/35 sm:bottom-3 sm:left-3 sm:w-[62%]"
                />

                {/* Prominent circular featured event photo */}
                <div className="relative z-10 -mt-[46%] aspect-square w-[64%] overflow-hidden rounded-full border-2 border-[#D4AF37]/65 bg-[#0b1120] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] sm:-mt-[44%] sm:w-[62%] sm:p-2">
                  <div className="h-full w-full overflow-hidden rounded-full">
                    <ResilientImage
                      src="/assets/miheeka/miheeka-stage.jpg"
                      alt="Architectural gold-draped luxury event pavilion at twilight"
                      fallbackTitle="Luxury Event Production"
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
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
            {/* Editorial Visual (Left on desktop, stacked below heading on mobile via order) */}
            <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-2.5 -top-2.5 h-16 w-16 border-l border-t border-[#D4AF37]/50 sm:-left-3 sm:-top-3 sm:h-20 sm:w-20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-2.5 -right-2.5 h-16 w-16 border-b border-r border-[#D4AF37]/35 sm:-bottom-3 sm:-right-3 sm:h-20 sm:w-20"
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#1b2844] bg-[#060911]">
                  <ResilientImage
                    src="/assets/services/artist-management.jpg"
                    alt="Live cultural stage performance curated by White Horse Productions"
                    fallbackTitle="Cultural & Live Performances"
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/50 via-transparent to-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Editorial Text (Right on desktop) */}
            <div className="order-1 min-w-0 lg:order-2 lg:col-span-6">
              <div className="h-[1px] w-14 bg-[#D4AF37]/75" aria-hidden="true" />

              <h2
                id="our-vision-heading"
                className="mt-4 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                Our Vision
              </h2>

              <p className="mt-6 max-w-xl font-display text-xl leading-[1.55] text-[#F4F6FA]/92 sm:text-2xl sm:leading-[1.5]">
                To create experiences that connect, engage, and evolve. We blend innovation with
                flawless execution to turn ideas into impact. Our vision is to make every event a
                story that inspires and endures.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Section C: Why Us? */}
      <section
        id="why-us"
        aria-labelledby="why-us-heading"
        className="relative overflow-hidden bg-[#060911]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/4 h-72 w-96 rounded-full bg-[#1e3a8a]/12 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Editorial Copy + 3 Key Strengths */}
            <div className="min-w-0 lg:col-span-6">
              <h2
                id="why-us-heading"
                className="font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                Why Us?
              </h2>

              <div className="mt-4 h-[1px] w-14 bg-[#D4AF37]/75" aria-hidden="true" />

              <p className="mt-6 text-[15px] leading-[1.75] text-[#A3B1C6] sm:text-base">
                At White Horse Productions, we blend creativity, experience, and elegance to craft
                unforgettable experiences. Our team brings a refined sense of luxury, precision in
                execution, and a passion for perfection to every event. We don&rsquo;t just manage
                events. We curate moments that leave a lasting impression.
              </p>

              <ul className="mt-8 divide-y divide-[#1b2844]/85 border-t border-b border-[#1b2844]/85">
                {WHY_US_STRENGTHS.map((item) => (
                  <li key={item.number} className="flex items-start gap-4 py-5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 font-mono text-xs font-medium tracking-[0.16em] text-[#D4AF37] tabular-nums"
                    >
                      {item.number}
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
            </div>

            {/* 3-Photo Composition (1 larger + 2 smaller) */}
            <div className="min-w-0 lg:col-span-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="col-span-2 aspect-[16/9] overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120]">
                  <ResilientImage
                    src="/assets/brochure/concert_light_array.jpg"
                    alt="Large-scale concert stage production with golden architectural lighting"
                    fallbackTitle="Stage Production"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120]">
                  <ResilientImage
                    src="/assets/brochure/credai_conclave.jpg"
                    alt="Corporate conference stage and executive panel seating"
                    fallbackTitle="Corporate Conferences"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120]">
                  <ResilientImage
                    src="/assets/services/pyrotechnics-and-special-effects.jpg"
                    alt="Live concert pyrotechnics and celebratory stage execution"
                    fallbackTitle="Live Event Execution"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
