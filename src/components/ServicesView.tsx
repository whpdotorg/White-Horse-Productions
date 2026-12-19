import React from 'react';
import {ArrowRight} from 'lucide-react';
import {SERVICES_CATALOG} from '../data/services.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';

interface ServicesViewProps {
  onOpenService: (slug: string) => void;
  onNavigate: (page: PageRoute) => void;
  onEnquire?: (prefill: ContactPrefill) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  onOpenService,
  onNavigate,
  onEnquire,
}) => {
  return (
    <div className="page-transition-enter">
      {/* Page Introduction */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 sm:pb-10 lg:px-10 lg:pt-20 lg:pb-12">
        <div className="max-w-2xl">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
            Our Services
          </p>
          <h1 className="mt-2.5 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
            What We Do
          </h1>
          <p className="mt-3.5 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
            Complete event management and production solutions, from concept to execution.
          </p>
        </div>
      </section>

      {/* Mobile-First Visual Photographic Service Grid */}
      <section
        aria-label="Event management and production services"
        className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10 lg:pb-24"
      >
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {SERVICES_CATALOG.map((service, index) => (
            <a
              key={service.slug}
              href={`/services/${service.slug}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpenService(service.slug);
              }}
              aria-label={`${service.title} — View service details`}
              className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0b1120] transition-[border-color] duration-200 hover:border-[#D4AF37]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] sm:rounded-xl"
            >
              <picture className="block h-full w-full">
                {service.image.endsWith('.webp') && (
                  <source type="image/webp" srcSet={service.image} />
                )}
                <img
                  src={service.fallbackImage || service.image}
                  alt={service.imageAlt}
                  width={960}
                  height={720}
                  loading={index < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
              </picture>

              {/* Strong bottom-weighted gradient scrim for crisp white typography */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/92 via-[#050810]/30 to-transparent transition-opacity duration-200 group-hover:from-[#050810]/95"
              />

              {/* Subtle gold bottom hairline accent on desktop hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-[#D4AF37] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
              />

              <h2 className="absolute right-3 bottom-3 left-3 font-sans text-[11px] font-semibold uppercase leading-[1.3] tracking-[0.06em] text-[#FFFFFF] [text-wrap:balance] sm:right-4 sm:bottom-4 sm:left-4 sm:text-xs lg:right-5 lg:bottom-4 lg:left-5 lg:text-[13px]">
                {service.title}
              </h2>
            </a>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-[#1b2844] bg-[#070b14]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6 sm:py-16 lg:px-10">
          <h2 className="max-w-xl font-display text-2xl font-semibold leading-snug text-[#F4F6FA] [text-wrap:balance] sm:text-3xl lg:text-4xl">
            Planning an event? Let&apos;s make it happen.
          </h2>
          <a
            href="/contact"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              if (onEnquire) {
                onEnquire({inquiryType: 'Event Management'});
              } else {
                onNavigate('contact');
              }
            }}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors duration-200 hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap"
          >
            Discuss Your Event
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
};
