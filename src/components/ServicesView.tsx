import React, {useMemo, useState} from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import {MICE_DESTINATIONS} from '../data/productions.ts';
import {SERVICES_CATALOG, type ServiceItem} from '../data/services.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface ServicesViewProps {
  onOpenService: (slug: string) => void;
  onNavigate: (page: PageRoute) => void;
  onEnquire?: (prefill: ContactPrefill) => void;
}

type ServiceFilter =
  | 'All'
  | 'Institutional & Corporate'
  | 'Technical Production'
  | 'Brand & Experiential';

const SERVICE_FILTERS: ServiceFilter[] = [
  'All',
  'Institutional & Corporate',
  'Technical Production',
  'Brand & Experiential',
];

export const ServicesView: React.FC<ServicesViewProps> = ({
  onOpenService,
  onNavigate,
  onEnquire,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<ServiceFilter>('All');

  const filteredServices: ServiceItem[] = useMemo(() => {
    if (selectedGroup === 'All') return SERVICES_CATALOG;
    return SERVICES_CATALOG.filter((s) => s.categoryGroup === selectedGroup);
  }, [selectedGroup]);

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      {/* Header */}
      <div className="flex flex-col gap-6 border-b border-[#1b2844] pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            Production &amp; Event Management Capabilities
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
            Turnkey Services Under One Roof
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
            From protocol-led government conclaves and international MICE conferences to concert-grade
            audio, lighting, and custom LED stage engineering—select any discipline to review deliverables
            and related productions.
          </p>
        </div>

        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            if (onEnquire) {
              onEnquire({inquiryType: 'Corporate Events & Conferences'});
            } else {
              onNavigate('contact');
            }
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap"
        >
          Request Service Proposal <ArrowRight className="h-4 w-4" />
        </a>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-[#1b2844]/80 pb-3">
        {SERVICE_FILTERS.map((group) => {
          const active = selectedGroup === group;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`border-b-2 px-3 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#D4AF37] text-[#E7C65A]'
                  : 'border-transparent text-[#A3B1C6] hover:text-[#F4F6FA]'
              }`}
            >
              {group}
            </button>
          );
        })}
      </div>

      {/* Structured Services Grid */}
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredServices.map((service) => (
          <a
            key={service.slug}
            href={`/services/${service.slug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onOpenService(service.slug);
            }}
            className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-colors duration-200 hover:border-[#D4AF37]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060911]">
              <ResilientImage
                src={service.image}
                alt={service.title}
                fallbackTitle={service.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/80 via-[#060911]/20 to-transparent" />
              <div className="absolute right-4 bottom-3 left-4 flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#D4AF37]">
                  {service.categoryGroup}
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#E7C65A] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                  {service.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                  {service.summary}
                </p>
              </div>

              <div className="mt-5 border-t border-[#1b2844]/80 pt-4">
                <p className="text-xs font-medium text-[#E7C65A] inline-flex items-center gap-1.5">
                  View Service Scope &amp; Deliverables
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </p>
              </div>
            </div>
          </a>
        ))}
      </div>

      {/* International MICE & Complementary Divisions */}
      <section className="mt-16 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              International MICE Desk
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
              Cross-Border Incentive Travel &amp; Global Conventions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
              Our MICE division manages venue sourcing, hotel blocks, airport fleets, and gala stage
              production across eight international destinations as well as major cities across India.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="/gifting"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('gifting');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#243456] bg-[#060911] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
              >
                Explore Corporate Gifting
              </a>
              <a
                href="/downloads"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('downloads');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#243456] bg-[#060911] px-4 text-xs font-medium text-[#CBD5E1] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
              >
                Download Capabilities Brochure
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            {MICE_DESTINATIONS.map((dest) => (
              <div
                key={dest.name}
                className="rounded-xl border border-[#1d2b48] bg-[#070b15] p-3.5"
              >
                <p className="font-display text-lg font-semibold text-[#E7C65A]">{dest.name}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#A3B1C6]">{dest.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
