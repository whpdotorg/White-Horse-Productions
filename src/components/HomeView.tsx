import React from 'react';
import {ArrowRight} from 'lucide-react';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {FeaturedVideoSection} from './FeaturedVideoSection.tsx';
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

      {/* 1b. CMS-Managed Homepage Featured Video */}
      <FeaturedVideoSection />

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

        <div className="mx-auto max-w-7xl px-6 py-12 md:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-9 md:gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Editorial Copy */}
            <div className="min-w-0 text-center md:text-left lg:col-span-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs">
                CONNECT. ENGAGE. EVOLVE.
              </p>

              <h2
                id="about-us-heading"
                className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#F4F6FA] md:mt-3 md:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"
              >
                About Us
              </h2>

              <div
                className="mx-auto mt-3.5 h-[1px] w-14 bg-[#D4AF37]/75 md:mx-0 md:mt-4"
                aria-hidden="true"
              />

              <div className="mx-auto mt-5 max-w-[38ch] space-y-5 text-[17px] leading-[1.65] text-[#CBD5E1] md:mx-0 md:mt-6 md:max-w-none md:space-y-4 md:text-base md:leading-[1.75]">
                <p>
                  White Horse Productions is a Bengaluru-based event management company creating
                  exceptional experiences through creativity, precision and thoughtful execution.
                </p>
                <p className="text-[#A3B1C6]">
                  From corporate gatherings and grand celebrations to large-scale productions, we
                  bring ideas to life with attention to every detail.
                </p>
                <p>
                  <strong className="font-semibold text-[#E7C65A]">
                    Crafting Beyond Imagination. Perfecting Every Detail.
                  </strong>
                </p>
              </div>
            </div>

            {/* Circular Featured Photo + Supporting Background Frame */}
            <div className="relative mx-auto w-full max-w-[360px] sm:max-w-[420px] md:max-w-[460px] lg:col-span-6 lg:max-w-none">
              <div className="relative px-3 pb-5 pt-2 md:pb-10 md:pl-10 md:pr-4 md:pt-4">
                {/* Supporting background photo */}
                <div className="ml-auto aspect-[4/3] w-[80%] overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] md:w-[82%]">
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
                  className="pointer-events-none absolute bottom-1.5 left-1 aspect-square w-[60%] rounded-full border border-[#D4AF37]/35 md:bottom-3 md:left-3 md:w-[62%]"
                />

                {/* Prominent circular featured event photo */}
                <div className="relative z-10 -mt-[45%] ml-1.5 aspect-square w-[60%] overflow-hidden rounded-full border-2 border-[#D4AF37]/65 bg-[#0b1120] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] md:-mt-[44%] md:ml-0 md:w-[62%] md:p-2">
                  <div className="h-full w-full overflow-hidden rounded-full">
                    <ResilientImage
                      src="/assets/aistudio/Vibrant_Traditional_Indian_Dance_Ensemble_9b2f4a3e.png"
                      alt="Traditional Indian dance ensemble performing in vibrant ceremonial attire"
                      fallbackTitle="Cultural Event Production"
                      className="h-full w-full object-cover object-[center_28%]"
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
              <div className="relative mx-auto w-full max-w-[460px] py-2 lg:mx-0 lg:max-w-none lg:py-4">
                {/* 1. Outer thin gold orbital outline (playful depth extending behind composition) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 left-[14%] aspect-square w-[68%] rounded-full border border-[#D4AF37]/20 sm:w-[66%] lg:-top-3 lg:left-[8%] lg:w-[66%]"
                />

                {/* 2. Wide rectangular background image, partially concealed behind the circle */}
                <div className="relative ml-auto w-[92%] lg:-mr-2 lg:w-[90%]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-2 h-full w-full rounded-2xl border border-[#D4AF37]/25 sm:-right-2.5 sm:-top-2.5"
                  />
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#1b2844] bg-[#060911]">
                    <ResilientImage
                      src="/assets/brochure/akamai_summit.jpg"
                      alt="Panoramic blue and gold architectural summit stage produced by White Horse Productions"
                      fallbackTitle="Architectural Stage Production"
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#080d19]/55 via-transparent to-[#080d19]/15"
                    />
                  </div>
                </div>

                {/* 3. Large circular foreground image overlapping bottom-left of wide rectangle */}
                <div className="relative z-20 -mt-[26%] ml-0 w-[64%] sm:-mt-[24%] sm:w-[62%] lg:-ml-3 lg:-mt-[25%] lg:w-[62%]">
                  {/* Offset thin gold circular accent ring */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2.5 -left-2.5 h-full w-full rounded-full border border-[#D4AF37]/45 sm:-bottom-3 sm:-left-3"
                  />
                  <div className="relative aspect-square w-full overflow-hidden rounded-full border-[5px] border-[#080d19] bg-[#060911] ring-1 ring-[#D4AF37]/75 sm:border-[6px]">
                    <ResilientImage
                      src="/assets/services/artist-management.jpg"
                      alt="Live cultural fusion performance curated by White Horse Productions"
                      fallbackTitle="Cultural & Live Performances"
                      className="h-full w-full object-cover object-[center_20%]"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* 4. Smaller asymmetric supporting image overlapping the right edge */}
                <div className="relative z-30 -mt-[41%] ml-auto mr-0 w-[47%] sm:-mt-[42%] sm:w-[46%] lg:-mt-[44%] lg:mr-0 lg:w-[47%]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -right-2 h-full w-full rounded-2xl border border-[#D4AF37]/30"
                  />
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-[4px] border-[#080d19] bg-[#060911] ring-1 ring-[#D4AF37]/50 sm:border-[5px]">
                    <ResilientImage
                      src="/assets/miheeka/miheeka-stage.jpg"
                      alt="Twilight luxury architectural pavilion with warm floral and gold draping"
                      fallbackTitle="Experiential Event Design"
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  </div>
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

            {/* THE EVENT ORBIT: Asymmetric 3-Photo Editorial Collage */}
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
                  {/* Minimal gold accent points along the orbit */}
                  <circle cx="96" cy="108" r="3.5" fill="#D4AF37" fillOpacity="0.9" />
                  <circle cx="96" cy="108" r="7.5" stroke="#D4AF37" strokeOpacity="0.35" strokeWidth="1" />
                  <circle cx="436" cy="274" r="3" fill="#D4AF37" fillOpacity="0.85" />
                  <circle cx="294" cy="60" r="2.5" fill="#E7C65A" fillOpacity="0.8" />
                  <circle cx="218" cy="348" r="2.5" fill="#D4AF37" fillOpacity="0.7" />
                </svg>

                {/* 1. Dominant Centre Landscape Photograph */}
                <div className="relative z-10 mx-auto w-[86%] sm:w-[84%] lg:w-[86%]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -bottom-2 h-full w-full rounded-2xl border border-[#D4AF37]/20"
                  />
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
                    <ResilientImage
                      src="/assets/brochure/concert_light_array.jpg"
                      alt="Large-scale concert stage production with golden architectural lighting"
                      fallbackTitle="Stage Production"
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#060911]/35 via-transparent to-[#060911]/10"
                    />
                  </div>
                </div>

                {/* 2. Circular Photograph Overlapping Upper-Right Corner */}
                <div className="absolute right-[1%] top-[1%] z-20 w-[34%] sm:right-0 sm:top-[2%] sm:w-[32%] lg:right-0 lg:top-[1%] lg:w-[33%]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-1.5 -top-1.5 h-full w-full rounded-full border border-[#D4AF37]/38"
                  />
                  <div className="relative aspect-square w-full overflow-hidden rounded-full border-[5px] border-[#060911] bg-[#0b1120] ring-1 ring-[#D4AF37]/70 sm:border-[6px]">
                    <ResilientImage
                      src="/assets/services/pyrotechnics-and-special-effects.jpg"
                      alt="Live concert pyrotechnics and celebratory stage execution"
                      fallbackTitle="Live Event Execution"
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* 3. Smaller Rounded-Square Photograph Overlapping Lower-Left Corner */}
                <div className="absolute bottom-[1%] left-[1%] z-20 w-[39%] sm:bottom-[1%] sm:left-0 sm:w-[37%] lg:bottom-[1%] lg:left-0 lg:w-[39%]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-full w-full rounded-2xl border border-[#D4AF37]/30"
                  />
                  <div className="relative aspect-[5/4] w-full overflow-hidden rounded-2xl border-[5px] border-[#060911] bg-[#0b1120] ring-1 ring-[#D4AF37]/50 sm:border-[6px]">
                    <ResilientImage
                      src="/assets/aistudio/Victory_Fiesta_Stage_Celebration_8176b0ba.png"
                      alt="Victory Fiesta corporate celebration stage with LED backdrop and lighting"
                      fallbackTitle="Corporate Celebrations"
                      className="h-full w-full object-cover object-center"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
