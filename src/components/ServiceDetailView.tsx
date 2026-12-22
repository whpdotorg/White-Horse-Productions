import React, {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, CheckCircle2, Eye} from 'lucide-react';
import type {ServiceRecord} from '../../worker/types.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {EmbeddedMediaSection} from './EmbeddedMediaSection.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {TipTapRenderer} from './TipTapRenderer.tsx';

interface ServiceDetailViewProps {
  slug: string;
  previewToken?: string | null;
  onNavigate: (page: PageRoute) => void;
  onOpenService: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

interface PublicServiceDetailResponse {
  service: ServiceRecord;
  otherServices: ServiceRecord[];
  isPreview: boolean;
}

export const ServiceDetailView: React.FC<ServiceDetailViewProps> = ({
  slug,
  previewToken = null,
  onNavigate,
  onOpenService,
  onEnquire,
}) => {
  const [data, setData] = useState<PublicServiceDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : '';
    fetch(`/api/public/services/${encodeURIComponent(slug)}${qs}`, {cache: 'no-store'})
      .then(async (res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error('Unable to load service details.');
        return (await res.json()) as PublicServiceDetailResponse;
      })
      .then((json) => {
        if (!active || !json) return;
        setData(json);
        applyClientMeta({
          title: `${json.service.title} — White Horse Productions`,
          description:
            json.service.short_description ||
            `${json.service.title} by White Horse Productions.`,
          canonicalPath: `/services/${json.service.slug}`,
        });
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, previewToken]);

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12 animate-pulse">
          <div className="space-y-4 lg:col-span-6">
            <div className="h-3 w-32 rounded bg-[#1b2844]" />
            <div className="h-12 w-3/4 rounded bg-[#1b2844]" />
            <div className="h-24 w-full rounded bg-[#121c33]" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-44 rounded-lg bg-[#1b2844]" />
              <div className="h-11 w-28 rounded-lg bg-[#121c33]" />
            </div>
          </div>
          <div className="aspect-[4/3] rounded-xl border border-white/10 bg-[#0b1120] lg:col-span-6" />
        </div>
      </section>
    );
  }

  if (notFound || !data) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          Our Services
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA]">
          Service Page Not Found
        </h1>
        <p className="mt-4 text-sm text-[#A3B1C6]">
          The requested service could not be found or is no longer available. Browse our complete
          list of event management and production services below.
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

  const {service, otherServices, isPreview} = data;
  const hasRichContent = Boolean(service.content_json?.content?.length);
  const hasDeliverables = service.deliverables.length > 0;
  const hasIdealFor = service.ideal_for.length > 0;
  const mainImageUrl = service.main_image?.url || '';
  const mainImageAlt = service.main_image_alt || service.main_image?.alt_text || service.title;

  return (
    <div className="page-transition-enter">
      {/* Draft Preview Notice */}
      {isPreview && (
        <div className="border-b border-amber-500/40 bg-amber-950/60 px-4 py-2.5 text-center text-xs text-amber-200">
          <span className="inline-flex items-center gap-2 font-medium">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Draft Preview — This service is not published and is hidden from the public website.
          </span>
        </div>
      )}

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
            <span className="text-[#D4AF37]">{service.short_title || service.title}</span>
          </nav>

          <div className="mt-7 grid items-center gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12">
            <div className={mainImageUrl ? 'lg:col-span-6' : 'lg:col-span-9'}>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
                {service.category?.name || 'Our Services'}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
                {service.title}
              </h1>
              {service.short_description && (
                <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6] sm:mt-5 sm:text-base">
                  {service.short_description}
                </p>
              )}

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

            {mainImageUrl && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1120] lg:col-span-6">
                <ResilientImage
                  src={mainImageUrl}
                  alt={mainImageAlt}
                  fallbackTitle={service.title}
                  loading="eager"
                  className="aspect-[4/3] h-full w-full object-cover object-center"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Top Embedded Media */}
      <EmbeddedMediaSection
        items={service.embedded_media}
        placement="top"
        className="mt-10"
      />

      {/* Rich Text Overview */}
      {hasRichContent && (
        <section className="mx-auto max-w-4xl px-4 pt-12 sm:px-6 sm:pt-14 lg:px-10">
          <TipTapRenderer doc={service.content_json} />
        </section>
      )}

      {/* Inline Embedded Media */}
      <EmbeddedMediaSection
        items={service.embedded_media}
        placement="inline"
        heading="Service Highlights"
        className="mt-12"
      />

      {/* What This Service Includes */}
      {(hasDeliverables || hasIdealFor) && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            {hasDeliverables && (
              <div
                className={`rounded-xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8 ${
                  hasIdealFor ? 'lg:col-span-8' : 'lg:col-span-12'
                }`}
              >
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
            )}

            {hasIdealFor && (
              <div
                className={`rounded-xl border border-[#1b2844] bg-[#0b1120] p-6 sm:p-8 ${
                  hasDeliverables ? 'lg:col-span-4' : 'lg:col-span-12'
                }`}
              >
                <h2 className="font-display text-xl font-semibold text-[#F4F6FA] sm:text-2xl">
                  Ideal For
                </h2>
                <ul className="mt-5 divide-y divide-[#1b2844]/80 text-sm text-[#A3B1C6]">
                  {service.ideal_for.map((useCase) => (
                    <li key={useCase} className="py-3 first:pt-0 last:pb-0">
                      {useCase}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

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
              {service.gallery.map((photo, idx) => (
                <figure
                  key={`${photo.mediaId}-${idx}`}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1120]"
                >
                  <ResilientImage
                    src={photo.url}
                    alt={photo.alt_text || `${service.title} photo ${idx + 1}`}
                    fallbackTitle={service.title}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                  {photo.caption && (
                    <figcaption className="border-t border-[#1b2844] px-4 py-3 text-xs text-[#A3B1C6]">
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bottom Embedded Media */}
      <EmbeddedMediaSection
        items={service.embedded_media}
        placement="bottom"
        heading="More Media"
        className="mb-12"
      />

      {/* Other Services Visual Strip */}
      {otherServices.length > 0 && (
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
                View All Services <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {otherServices.map((other) => (
                <a
                  key={other.id}
                  href={`/services/${encodeURIComponent(other.slug)}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onOpenService(other.slug);
                  }}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-[#0b1120] transition-[border-color] duration-200 hover:border-[#D4AF37]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  {other.main_image?.url ? (
                    <ResilientImage
                      src={other.main_image.url}
                      alt={other.main_image_alt || other.main_image.alt_text || other.title}
                      fallbackTitle={other.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#0f182c] p-3 text-center">
                      <span className="font-display text-sm text-[#D4AF37]/60">
                        {other.short_title || other.title}
                      </span>
                    </div>
                  )}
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
      )}
    </div>
  );
};
