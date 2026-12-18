import React from 'react';
import {ArrowRight, Compass, Layers, ShieldCheck, Users} from 'lucide-react';
import {COMPANY_INFO, MICE_DESTINATIONS, PROCESS_STEPS} from '../data/productions.ts';
import type {PageRoute} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface AboutViewProps {
  onNavigate: (page: PageRoute) => void;
}

const EXECUTION_DIVISIONS = [
  {
    number: '01.',
    title: 'Venue Selection & Institutional Protocol',
    description:
      'Sourcing and contracting 5-star business hotels, convention centres, heritage resorts, and civic halls with attention to sightlines, VIP security perimeters, and ministerial or executive protocol.',
  },
  {
    number: '02.',
    title: 'Ground Transport & Fleet Logistics',
    description:
      'Coordinated VIP airport receptions, chauffeur-driven executive sedans, luxury coaches, luggage handling, and synchronized hotel-to-venue route scheduling.',
  },
  {
    number: '03.',
    title: 'Technical Stage, LED & AV Engineering',
    description:
      'Custom architectural stages, fine-pitch 90-degree wrap LED walls, acoustic voice reinforcement, line-array concert rigs, and programmed lighting arrays backed by technical rehearsals.',
  },
  {
    number: '04.',
    title: 'Warehousing, Fabrication & On-Ground Crew',
    description:
      'Structured material warehousing, pre-event fabrication checks, badge accreditation desks, and disciplined show callers managing timelines from load-in through strike.',
  },
  {
    number: '05.',
    title: 'Artist, Cultural & Entertainment Curation',
    description:
      'Hospitality and stage direction for keynote speakers, celebrities, live bands, DJs, and classical or folk cultural ensembles representing Indian heritage.',
  },
  {
    number: '06.',
    title: 'Bespoke Corporate & Delegate Gifting',
    description:
      'Customized executive travel hampers, sustainable bamboo and cork stationery, pure copperware boxes, and hotel room-drop fulfillment tailored to delegate profiles.',
  },
];

const SECTORS_SERVED = [
  {
    icon: ShieldCheck,
    title: 'Government & Tourism Bodies',
    description:
      'International tourism conclaves, trade exhibition pavilions, diplomatic hospitality, and cultural reception programs executed in coordination with public-sector stakeholders.',
    examples: 'Ministry of Tourism (Incredible India), Karnataka Tourism',
  },
  {
    icon: Layers,
    title: 'Enterprise & Industry Associations',
    description:
      'Multi-track technology summits, real estate conventions, financial institution milestones, and annual leadership conferences across India and MICE corridors abroad.',
    examples: 'Akamai Technologies, CREDAI, Habib Bank AG Zürich, Dell, IBM',
  },
  {
    icon: Compass,
    title: 'Consumer & Technology Brands',
    description:
      'High-visibility smartphone unveilings, channel partner gratitude galas, retail exhibition stalls, and celebrity-led product showcases.',
    examples: 'OPPO Karnataka, Vivo Mobile India, Jubilant FoodWorks, Timberland',
  },
  {
    icon: Users,
    title: 'Private Milestones & Live Audiences',
    description:
      'Outdoor music festivals, curated destination weddings, hospitality experiences, and celebration banquets managed with end-to-end vendor accountability.',
    examples: 'Stellar Innovations Pvt. Ltd., Surya Priya Constructions',
  },
];

export const AboutView: React.FC<AboutViewProps> = ({onNavigate}) => {
  return (
    <div className="page-transition-enter">
      {/* Page Header & Lead Photograph */}
      <section className="border-b border-[#1b2844]">
        <div className="mx-auto max-w-7xl px-6 py-14 lg:px-10 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
                About White Horse Productions &nbsp;·&nbsp; Bengaluru
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
                Event Management Grounded in Design &amp; Operational Precision
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[#A3B1C6]">
                Headquartered at Cunningham Road in Bengaluru, White Horse Productions is a
                full-service event management and production studio serving government bodies,
                corporate enterprises, institutional associations, and large-scale live audiences.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6]">
                Operating under our guiding principle —{' '}
                <span className="text-[#E7C65A]">
                  &ldquo;{COMPANY_INFO.tagline}&rdquo;
                </span>{' '}
                — we unite concept planning, architectural staging, venue sourcing, transport fleets,
                and show-day direction under one accountable roof.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('services');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
                >
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#243456] bg-[#0b1120] px-6 py-2.5 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                >
                  Enquire With Studio
                </a>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#1d2b48] bg-[#0b1120] lg:col-span-6">
              <ResilientImage
                src="/assets/brochure/credai_conclave.jpg"
                alt="Grand convention ballroom stage execution by White Horse Productions in Bengaluru"
                fallbackTitle="White Horse Productions"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/85 via-transparent to-transparent" />
              <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#D4AF37]">Connect · Engage · Evolve</p>
                  <p className="font-display text-2xl font-semibold text-[#F4F6FA]">
                    Bengaluru &amp; International MICE Operations
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-8">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Our Vision
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
              Every Event as a Story That Inspires &amp; Endures
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6]">
              Our vision is to elevate institutional and commercial gatherings beyond routine agendas.
              Whether hosting international ministers, corporate channel partners, or thousands of
              concert attendees, we blend thoughtful spatial architecture with disciplined logistics
              so audiences remain focused on the message.
            </p>
          </div>

          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-8">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Our Mission &amp; Working Approach
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
              Single-Point Accountability From Brief to Wrap-Up
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6]">
              Rather than splitting design, technical audio-visual production, venue contracting,
              and ground fleets across disconnected vendors, our team acts as a single operational
              partner—owning timelines, technical rehearsals, hospitality standards, and post-event
              documentation.
            </p>
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* Execution Divisions */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Integrated Capabilities
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl [text-wrap:balance]">
            Core Event Execution Divisions
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
            Each division works directly under our Bengaluru production desk to maintain consistent
            quality across government, corporate, and entertainment programs.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {EXECUTION_DIVISIONS.map((item) => (
            <div
              key={item.number}
              className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-6 transition-colors hover:border-[#2a3f6b]"
            >
              <span className="font-mono text-sm font-medium text-[#D4AF37] tabular-nums">
                {item.number}
              </span>
              <h3 className="mt-3 font-display text-2xl font-semibold text-[#F4F6FA]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* Five-Stage Execution Process + Global Footprint */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Methodology
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
              Five-Stage Event Delivery Process
            </h2>
            <div className="mt-7 space-y-4">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.step}
                  className="flex items-start gap-4 rounded-xl border border-[#1b2844] bg-[#0b1120] p-5"
                >
                  <span className="font-mono text-sm font-medium text-[#D4AF37] tabular-nums">
                    {step.step}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#A3B1C6]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                Regional &amp; International Reach
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
                Pan-India &amp; Global MICE Corridors
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                Operating from Bengaluru, we execute productions across India as well as
                established international MICE corridors:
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
                    <p className="mt-0.5 text-xs leading-snug text-[#A3B1C6]">{dest.focus}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="gold-hairline mx-auto max-w-7xl opacity-35" />

      {/* Sectors & Clients Served */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Clientele &amp; Event Formats
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl">
            Who We Partner With
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {SECTORS_SERVED.map((sector) => {
            const Icon = sector.icon;
            return (
              <div
                key={sector.title}
                className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#060911] text-[#D4AF37]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                    {sector.title}
                  </h3>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6]">{sector.description}</p>
                <p className="mt-4 border-t border-[#1b2844]/80 pt-3 text-xs text-[#CBD5E1]">
                  <span className="text-[#6C7C96]">Representative clients: </span>
                  {sector.examples}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0f182e] via-[#0a1020] to-[#060911] p-8 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold text-[#F4F6FA]">
              Planning an Upcoming Government, Corporate, or Live Event?
            </h2>
            <p className="mt-2 text-sm text-[#A3B1C6]">
              Speak directly with our Bengaluru team at {COMPANY_INFO.phone} or share your requirements
              online for a tailored scope outline.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('contact');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
            >
              Contact Studio <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="/portfolio"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('portfolio');
              }}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-6 text-sm font-medium text-[#F4F6FA] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
            >
              View Completed Work
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
