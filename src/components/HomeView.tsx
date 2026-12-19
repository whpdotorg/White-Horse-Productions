import React, {useEffect, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import type {PortfolioProjectRecord} from '../../worker/types.ts';
import {COMPANY_INFO} from '../data/productions.ts';
import {SERVICES_CATALOG} from '../data/services.ts';
import type {ContactPrefill, PageRoute, PortfolioProject} from '../types.ts';
import {mapCmsProjectToView} from '../utils/portfolioMapper.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {TestimonialsSection} from './TestimonialsSection.tsx';

interface HomeViewProps {
  onNavigate: (page: PageRoute) => void;
  onOpenService: (slug: string) => void;
  onOpenProject: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

const STUDIO_PILLARS = [
  {value: 'Bengaluru HQ', label: 'Cunningham Road Production Studio'},
  {value: 'Government & B2B', label: 'Institutional, Corporate & Live Formats'},
  {value: '5-Stage Process', label: 'Discover to Execute & Elevate'},
  {value: '8+ MICE Regions', label: 'Domestic & International Operations'},
];

const WHY_WHP = [
  {
    number: '01.',
    title: 'Single-Point Accountability',
    description:
      'Concept planning, architectural stage design, audio-visual engineering, venue contracting, and ground transport operate under one dedicated Bengaluru production desk.',
  },
  {
    number: '02.',
    title: 'Disciplined Five-Stage Execution',
    description:
      'Every engagement follows our Discover, Design, Organize, Execute, and Review workflow—with CAD sightline checks, vendor rehearsals, and show-calling precision.',
  },
  {
    number: '03.',
    title: 'In-House Venue, Fleet & Logistics Coordination',
    description:
      'From 5-star hotel room blocks and heritage resorts to chauffeur-driven VIP fleets, airport transfers, and pre-event warehousing, guest transitions remain seamless.',
  },
  {
    number: '04.',
    title: 'Institutional & Corporate Protocol Readiness',
    description:
      'Proven execution for ministries, tourism boards, industry associations, and multinational enterprises requiring dignified protocol and brand consistency.',
  },
];

const CLIENTS_AND_ASSOCIATIONS = [
  'Ministry of Tourism · Incredible India',
  'Karnataka Tourism',
  'Akamai Technologies',
  'CREDAI',
  'Habib Bank AG Zürich',
  'OPPO Karnataka',
  'Vivo Mobile India',
  'Dell',
  'IBM',
  'Jubilant FoodWorks',
  'Golden Chariot Luxury Train',
  'Timberland',
  'Stellar Innovations Pvt. Ltd.',
  'Surya Priya Constructions',
];

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenService,
  onOpenProject,
  onEnquire,
}) => {
  const [featuredProjects, setFeaturedProjects] = useState<PortfolioProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setProjectsLoading(true);
    fetch('/api/public/portfolio?featured=1', {cache: 'no-store'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {projects?: PortfolioProjectRecord[]} | null) => {
        if (!active) return;
        const rows = Array.isArray(data?.projects) ? data.projects : [];
        setFeaturedProjects(rows.slice(0, 3).map(mapCmsProjectToView));
      })
      .catch(() => {
        if (active) setFeaturedProjects([]);
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const highlightedServices = SERVICES_CATALOG.slice(0, 6);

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
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
              White Horse Productions &nbsp;·&nbsp; Bengaluru
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.6rem,7vw,5.25rem)] font-semibold leading-[1.03] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance] sm:mt-5">
              We make big events happen.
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
                href="/portfolio"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('portfolio');
                }}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#243456] bg-[#0b1120] px-7 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Explore Our Work
              </a>
            </div>
          </div>

          {/* Single Optimized Event Production Photograph */}
          <figure className="mt-8 overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] sm:mt-11 sm:rounded-2xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]">
              <picture>
                <source
                  type="image/avif"
                  srcSet="/assets/hero/stage-800.avif 800w, /assets/hero/stage-1440.avif 1440w"
                  sizes="(max-width: 640px) calc(100vw - 2.5rem), (max-width: 1200px) calc(100vw - 3rem), 1152px"
                />
                <source
                  type="image/webp"
                  srcSet="/assets/hero/stage-800.webp 800w, /assets/hero/stage-1440.webp 1440w"
                  sizes="(max-width: 640px) calc(100vw - 2.5rem), (max-width: 1200px) calc(100vw - 3rem), 1152px"
                />
                <img
                  src="/assets/brochure/akamai_summit.jpg"
                  alt="Large-scale architectural LED stage production by White Horse Productions"
                  width={1440}
                  height={571}
                  decoding="async"
                  fetchPriority="high"
                  className="h-full w-full object-cover object-center"
                />
              </picture>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/45 via-transparent to-transparent"
              />
            </div>
          </figure>
        </div>
      </section>

      {/* Studio Location & Capabilities Strip (moved below hero) */}
      <section aria-label="Studio credentials and coverage" className="border-b border-[#1b2844] bg-[#070b14]">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6 sm:py-10 lg:px-10">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4 lg:divide-x lg:divide-[#1b2844]">
            {STUDIO_PILLARS.map((item, idx) => (
              <div key={item.label} className={idx > 0 ? 'lg:pl-8' : ''}>
                <dt className="font-mono text-base font-medium text-[#E7C65A] sm:text-lg">
                  {item.value}
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#A3B1C6] sm:text-[13px]">
                  {item.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. About Introduction */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              About White Horse Productions
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Built for Precision Execution Across Public, Corporate &amp; Large-Scale Stages
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
              Based at Cunningham Road in Bengaluru, White Horse Productions serves ministries,
              tourism boards, enterprise leadership teams, and consumer brands across India and
              international MICE corridors. We manage spatial design, audio-visual production,
              artist curation, venue contracting, and ground fleets under single-point accountability.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('about');
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
              >
                About White Horse Productions <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="/downloads"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('downloads');
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#A3B1C6] transition-colors hover:text-[#E7C65A]"
              >
                Download Company Brochure &amp; Report Books
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] lg:col-span-5">
            <ResilientImage
              src="/assets/brochure/credai_conclave.jpg"
              alt="CREDAI industry conclave ballroom staging by White Horse Productions"
              className="aspect-[16/10] w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* 3. Services Overview */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              Services Overview
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Comprehensive Event Solutions Under One Roof
            </h2>
          </div>

          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('services');
            }}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA] whitespace-nowrap shrink-0"
          >
            View All 10 Services
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {highlightedServices.map((service) => (
            <a
              key={service.slug}
              href={`/services/${service.slug}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpenService(service.slug);
              }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-colors hover:border-[#D4AF37]/45"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060911]">
                <ResilientImage
                  src={service.image}
                  alt={service.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#D4AF37]">
                    {service.categoryGroup}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A3B1C6]">{service.summary}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A]">
                  Explore Scope <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* 4. Selected Projects */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              Selected Work
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Executed Stages, Brand Launches &amp; Live Productions
            </h2>
          </div>

          <a
            href="/portfolio"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('portfolio');
            }}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA] whitespace-nowrap shrink-0"
          >
            View Full Portfolio
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {projectsLoading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]/70"
              />
            ))}
          </div>
        ) : featuredProjects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-10 text-center">
            <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              No featured projects published yet
            </h3>
            <p className="mt-2 text-sm text-[#A3B1C6]">
              Published portfolio projects marked as featured in the CMS will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {featuredProjects.map((project) => {
              const pSlug = project.slug || project.id;
              return (
                <article
                  key={pSlug}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-200 hover:border-[#D4AF37]/45"
                >
                  <a
                    href={`/portfolio/${pSlug}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      onOpenProject(pSlug);
                    }}
                    className="flex h-full flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#060911]">
                      <ResilientImage
                        src={project.image}
                        alt={project.title}
                        fallbackTitle={project.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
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
                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#A3B1C6]">
                          {project.summary}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#1b2844]/80 pt-4 text-xs">
                        <span className="font-mono text-[#CBD5E1] tabular-nums">
                          {project.clientName}
                        </span>
                        <span className="font-medium text-[#E7C65A]">Case Study</span>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* 5. Why White Horse Productions & Clients */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
              Why White Horse Productions
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
              Operational Discipline Built for High-Stakes Programs
            </h2>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {WHY_WHP.map((item) => (
                <div
                  key={item.number}
                  className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-5"
                >
                  <div className="flex items-center gap-2 text-[#D4AF37]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-[#F4F6FA]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
                Clients &amp; Associations
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
                Trusted Across Sectors
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                Organizations, ministries, and enterprises for which White Horse Productions has
                delivered stages, pavilions, launches, and summits:
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CLIENTS_AND_ASSOCIATIONS.map((client) => (
                  <div
                    key={client}
                    className="flex items-center rounded-lg border border-[#1d2b48] bg-[#070b15] px-3.5 py-2.5 text-xs font-medium text-[#CBD5E1]"
                  >
                    {client}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* 6. Client Testimonials */}
      <TestimonialsSection compact />

      {/* 7. Contact Enquiry Section */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0f182e] via-[#0a1020] to-[#060911] p-8 sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
                Bengaluru &amp; International Production Desk
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
                Discuss Your Next Summit, Institutional Event, or Brand Production
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                Share your program schedule, venue city, and estimated audience size with our
                Cunningham Road team for a structured proposal.
              </p>
              <div className="mt-6 flex flex-wrap gap-4 text-xs text-[#CBD5E1]">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#D4AF37]" />
                  {COMPANY_INFO.address}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
              <div className="flex flex-wrap gap-3">
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap shrink-0"
                >
                  Send an Enquiry
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="https://wa.me/919343111115"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-5 py-3 text-sm font-medium text-emerald-300 transition-colors hover:border-emerald-400 hover:text-emerald-200 whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Desk
                </a>
              </div>
              <div className="flex flex-wrap gap-5 pt-2 text-xs text-[#A3B1C6]">
                <a
                  href="tel:+919343111115"
                  className="inline-flex items-center gap-1.5 font-mono text-[#E7C65A] hover:underline tabular-nums"
                >
                  <Phone className="h-3.5 w-3.5" /> {COMPANY_INFO.phone}
                </a>
                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#F4F6FA]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#D4AF37]" /> {COMPANY_INFO.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
