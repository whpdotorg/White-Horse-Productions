import React, {useState} from 'react';
import {ArrowRight, ArrowUpRight, Calendar, FileText} from 'lucide-react';
import {
  COMPANY_INFO,
  MICE_DESTINATIONS,
  PORTFOLIO_PROJECTS,
  PROCESS_STEPS,
} from '../data/productions.ts';
import type {BookingPrefill, PageRoute, PortfolioProject} from '../types.ts';
import {PortfolioModal} from './PortfolioModal.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {TestimonialsSection} from './TestimonialsSection.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onBookSimilar: (prefill: BookingPrefill) => void;
}

const CAPABILITIES = [
  {
    number: '01.',
    title: 'Corporate Events, MICE & Stage Production',
    description:
      'Leadership summits, dealer meets, custom LED corner stages, exhibition stalls, registration desks, and global MICE itineraries from ideation to on-ground execution.',
    span: 'md:col-span-2',
  },
  {
    number: '02.',
    title: 'Venue Sourcing & Ground Transport',
    description:
      '5-star hotels, heritage resorts, luxury coaches, VIP airport transfers, chauffeur-driven fleets, and real-time route coordination.',
    span: 'md:col-span-1',
  },
  {
    number: '03.',
    title: 'Artist Management & Live Shows',
    description:
      'Celebrities, live bands, comedians, DJs, cultural ensembles, concert trussing, and synchronized CO2 and confetti SFX.',
    span: 'md:col-span-1',
  },
  {
    number: '04.',
    title: 'Logistics, Corporate Gifting & Interactive Activations',
    description:
      'End-to-end warehousing and scheduling paired with 360° photo booths, LED entrance arches, champagne walls, and bespoke corporate hampers.',
    span: 'md:col-span-2',
  },
];

const HERO_METRICS = [
  {value: 'Bengaluru', label: 'Headquarters · Cunningham Road'},
  {value: '8+ Regions', label: 'International MICE Expertise'},
  {value: '5 Stages', label: 'Discover to Execute & Elevate'},
  {value: 'End-to-End', label: 'Venues, Transport, Talent & Gifting'},
];

export const HomeView: React.FC<HomeViewProps> = ({onNavigate, onBookSimilar}) => {
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const featuredProjects = PORTFOLIO_PROJECTS.filter((p) => p.featured);

  return (
    <div className="page-transition-enter">
      {/* Hero Split Section */}
      <section className="relative overflow-hidden border-b border-[#1b2844]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#1e3a8a]/20 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-6 pt-12 pb-16 lg:px-10 lg:pt-16 lg:pb-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column: Typographic Hierarchy */}
            <div className="flex flex-col justify-between py-2 lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
                  Bengaluru, India &nbsp;·&nbsp; Connect · Engage · Evolve
                </p>
                <h1 className="mt-4 font-display text-[clamp(2.4rem,4.3vw,3.9rem)] font-semibold leading-[1.06] tracking-tight text-[#F4F6FA] [text-wrap:balance]">
                  {COMPANY_INFO.tagline}
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A3B1C6]">
                  White Horse Productions is a premier event management company from Bengaluru.
                  We blend innovation with flawless execution to curate corporate summits,
                  international MICE retreats, flagship brand launches, live concerts, and
                  luxury celebrations.
                </p>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('booking')}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-all duration-200 hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  <Calendar className="h-4 w-4" />
                  Book a Consultation
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#243456] bg-[#0b1120] px-6 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  Explore Portfolio
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('downloads')}
                  className="inline-flex min-h-[46px] items-center gap-2 px-3 py-3 text-xs font-medium text-[#A3B1C6] transition-colors hover:text-[#E7C65A] whitespace-nowrap shrink-0"
                >
                  <FileText className="h-4 w-4 text-[#D4AF37]" />
                  Report Books &amp; Brochure
                </button>
              </div>
            </div>

            {/* Right Column: Matching-Height Brochure Stage Frame */}
            <div className="relative overflow-hidden rounded-2xl border border-[#1d2b48] bg-[#0b1120] lg:col-span-6">
              <ResilientImage
                src="/assets/brochure/akamai_summit.jpg"
                alt="Akamai Digital India Leadership Summit stage engineered by White Horse Productions"
                fallbackTitle="Akamai Digital India Leadership Summit"
                className="aspect-[16/9] w-full object-cover lg:h-full"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/90 via-[#060911]/25 to-transparent" />
              <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#D4AF37]">
                    Stage Design to Actual Execution &nbsp;·&nbsp; Bengaluru
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-semibold text-[#F4F6FA]">
                    Akamai Digital India Leadership Summit
                  </p>
                </div>
                <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                  90° Wrap LED &nbsp;·&nbsp; 600+ Delegates
                </span>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column KPI Strip Below Hero Split */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[#1b2844] pt-8 lg:grid-cols-4">
            {HERO_METRICS.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#1b2844]/90 bg-[#0b1120]/80 px-5 py-4"
              >
                <p className="font-mono text-xl font-medium text-[#E7C65A] tabular-nums sm:text-2xl">
                  {item.value}
                </p>
                <p className="mt-1 text-xs text-[#A3B1C6]">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento ("We Do It All") */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
              We Do It All &nbsp;·&nbsp; From Ideation to Flawless Execution
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Comprehensive Event Solutions Under One Roof
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#A3B1C6]">
            Our vision is to make every event a story that inspires and endures—combining
            proven expertise, creative excellence, and seamless on-ground precision.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {CAPABILITIES.map((cap) => (
            <div
              key={cap.number}
              className={`rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7 transition-colors hover:border-[#2a3f6b] ${cap.span}`}
            >
              <span className="font-mono text-sm font-medium text-[#D4AF37] tabular-nums">
                {cap.number}
              </span>
              <h3 className="mt-3 font-display text-2xl font-semibold text-[#F4F6FA]">
                {cap.title}
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#A3B1C6]">
                {cap.description}
              </p>
              {cap.number === '04.' && (
                <button
                  type="button"
                  onClick={() => onNavigate('gifting')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
                >
                  Explore Corporate Gifting Page
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* Featured Portfolio Preview */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
              Event Portfolio
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Executed Stages, Brand Launches &amp; Live Productions
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('portfolio')}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA] whitespace-nowrap shrink-0"
          >
            View All 6 Brochure Case Studies
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featuredProjects.map((project) => (
            <article
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-200 hover:border-[#D4AF37]/45"
            >
              <button
                type="button"
                onClick={() => setSelectedProject(project)}
                className="flex h-full flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#060911]">
                  <ResilientImage
                    src={project.image}
                    alt={project.title}
                    fallbackTitle={project.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-xs text-[#D4AF37]">
                      {project.category} &nbsp;·&nbsp; {project.location}
                    </p>
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <h3 className="font-display text-2xl font-semibold text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                        {project.title}
                      </h3>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#6C7C96] group-hover:text-[#E7C65A]" />
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                      {project.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#1b2844]/80 pt-4 text-xs">
                    <span className="font-mono text-[#CBD5E1] tabular-nums">
                      {project.clientName}
                    </span>
                    <span className="font-medium text-[#E7C65A]">Open Dossier</span>
                  </div>
                </div>
              </button>
            </article>
          ))}
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* The Process & International MICE Destinations */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
              The Process
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              From Vision to Flawless Execution
            </h2>
            <div className="mt-8 space-y-4">
              {PROCESS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-4 rounded-xl border border-[#1b2844] bg-[#0b1120] p-5"
                >
                  <span className="font-mono text-sm font-medium text-[#D4AF37] tabular-nums">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#A3B1C6]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
              <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
                International MICE &amp; Destination Expertise
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
                Redefining Global Experiences
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                From exclusive incentive trips and leadership offsites to global conferences and
                exhibitions, we manage end-to-end travel, venues, and itineraries across eight
                international regions.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {MICE_DESTINATIONS.map((dest) => (
                  <div
                    key={dest.name}
                    className="rounded-xl border border-[#1d2b48] bg-[#070b15] p-3.5"
                  >
                    <p className="font-display text-lg font-semibold text-[#E7C65A]">
                      {dest.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[#A3B1C6]">
                      {dest.focus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* Glowing Testimonials */}
      <TestimonialsSection compact />

      {/* Closing Conversion Band */}
      <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0f182e] via-[#0a1020] to-[#060911] p-8 sm:p-12 lg:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#D4AF37]/10 blur-3xl"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
                Bengaluru &amp; International MICE Bookings
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
                Let&apos;s Craft Your Next Event Beyond Imagination
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                Reserve an event date with our Cunningham Road production desk and receive an
                immediate automated email confirmation and consultation schedule.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('booking')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap shrink-0"
              >
                Open Booking System
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex min-h-[46px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-6 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] whitespace-nowrap shrink-0"
              >
                Contact Studio Desk
              </button>
            </div>
          </div>
        </div>
      </section>

      <PortfolioModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onBookSimilar={onBookSimilar}
      />
    </div>
  );
};
