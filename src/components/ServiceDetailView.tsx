import React from 'react';
import {ArrowLeft, ArrowRight, CheckCircle2} from 'lucide-react';
import {getServiceBySlug, SERVICES_CATALOG} from '../data/services.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface ServiceDetailViewProps {
  slug: string;
  onNavigate: (page: PageRoute) => void;
  onOpenService: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

export const ServiceDetailView: React.FC<ServiceDetailViewProps> = ({
  slug,
  onNavigate,
  onOpenService,
  onEnquire,
}) => {
  const service = getServiceBySlug(slug);

  if (!service) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          Our Services
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA]">
          Service Page Not Found
        </h1>
        <p className="mt-4 text-sm text-[#A3B1C6]">
          The requested service could not be found. Browse our complete list of event management
          and production services below.
        </p>
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('services');
          }}
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> View All Services
        </a>
      </section>
    );
  }

  const otherServices = SERVICES_CATALOG.filter((s) => s.slug !== service.slug).slice(0, 4);

  return (
    <div className="page-transition-enter">
      {/* Breadcrumb & Hero */}
      <section className="border-b border-[#1b2844]">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:px-10 lg:pt-14 lg:pb-20">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#6C7C96]"
          >
            <a
              href="/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onNavigate('home');
              }}
              className="transition-colors hover:text-[#E7C65A]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/services"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onNavigate('services');
              }}
              className="transition-colors hover:text-[#E7C65A]"
            >
              Services
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-[#D4AF37]">{service.shortTitle}</span>
          </nav>

          <div className="mt-7 grid items-center gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                Our Services
              </p>
              <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
                {service.title}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6] sm:mt-5 sm:text-base">
                {service.overview}
              </p>

              <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-4">
                <a
                  href="/contact"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onEnquire({
                      inquiryType: service.title,
                      message: `Enquiry regarding ${service.title}.`,
                    });
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  Discuss Your Event
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="/services"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onNavigate('services');
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#243456] bg-[#0b1120] px-6 py-3 text-sm font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
                >
                  All Services
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1120] lg:col-span-6">
              <picture className="block aspect-[4/3] w-full">
                {service.image.endsWith('.webp') && (
                  <source type="image/webp" srcSet={service.image} />
                )}
                <img
                  src={service.fallbackImage || service.image}
                  alt={service.imageAlt}
                  width={960}
                  height={720}
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </picture>
            </div>
          </div>
        </div>
      </section>

      {/* What This Service Includes */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8 lg:col-span-8">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
              What This Service Includes
            </h2>
            <ul className="mt-6 space-y-4">
              {service.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#CBD5E1]">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8 lg:col-span-4">
            <h2 className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-2xl">
              Ideal For
            </h2>
            <ul className="mt-5 divide-y divide-[#1b2844]/80 text-sm text-[#A3B1C6]">
              {service.idealFor.map((useCase) => (
                <li key={useCase} className="py-3 first:pt-0 last:pb-0">
                  {useCase}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Event Photography */}
      {service.gallery.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-10">
          <div className="border-t border-[#1b2844] pt-10 sm:pt-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
              From Our Events
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
              Production Highlights
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              {service.gallery.map((photo) => (
                <figure
                  key={photo.src}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1120]"
                >
                  <ResilientImage
                    src={photo.src}
                    alt={photo.alt}
                    fallbackTitle={service.title}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Other Services Visual Strip */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10">
        <div className="border-t border-[#1b2844] pt-10 sm:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              More Services
            </h2>
            <a
              href="/services"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onNavigate('services');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
            >
              View All {SERVICES_CATALOG.length} Services <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {otherServices.map((other) => (
              <a
                key={other.slug}
                href={`/services/${other.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  onOpenService(other.slug);
                }}
                className="group relative block aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-[#0b1120] transition-[border-color] duration-200 hover:border-[#D4AF37]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <picture className="block h-full w-full">
                  {other.image.endsWith('.webp') && (
                    <source type="image/webp" srcSet={other.image} />
                  )}
                  <img
                    src={other.fallbackImage || other.image}
                    alt={other.imageAlt}
                    width={960}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                </picture>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050810]/92 via-[#050810]/30 to-transparent"
                />
                <span className="absolute right-3 bottom-3 left-3 font-sans text-[11px] font-semibold uppercase leading-[1.3] tracking-[0.06em] text-[#FFFFFF] sm:text-xs">
                  {other.title}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
