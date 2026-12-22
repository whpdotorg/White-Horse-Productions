import React, {useEffect, useMemo, useState} from 'react';
import {AlertCircle, ArrowRight} from 'lucide-react';
import type {
  PublicServicesPayload,
  ServiceCategoryRecord,
  ServiceRecord,
} from '../../worker/types.ts';
import type {ContactPrefill, PageRoute} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface ServicesViewProps {
  onOpenService: (slug: string) => void;
  onNavigate: (page: PageRoute) => void;
  onEnquire?: (prefill: ContactPrefill) => void;
}

const ServiceCard: React.FC<{
  service: ServiceRecord;
  priority: boolean;
  onOpenService: (slug: string) => void;
}> = ({service, priority, onOpenService}) => {
  const imageSrc = service.main_image?.url || '';
  const imageAlt = service.main_image_alt || service.main_image?.alt_text || service.title;

  return (
    <a
      href={`/services/${encodeURIComponent(service.slug)}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onOpenService(service.slug);
      }}
      aria-label={`${service.title} — View service details`}
      className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0b1120] transition-[border-color] duration-200 hover:border-[#D4AF37]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] sm:rounded-xl"
    >
      {imageSrc ? (
        <ResilientImage
          src={imageSrc}
          alt={imageAlt}
          fallbackTitle={service.title}
          loading={priority ? 'eager' : 'lazy'}
          className="h-full w-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f182c] to-[#060911] p-5 text-center">
          <span className="font-display text-lg font-medium text-[#D4AF37]/60">
            {service.short_title || service.title}
          </span>
        </div>
      )}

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

      <h3 className="absolute right-3 bottom-3 left-3 font-sans text-[11px] font-semibold uppercase leading-[1.3] tracking-[0.06em] text-[#FFFFFF] [text-wrap:balance] sm:right-4 sm:bottom-4 sm:left-4 sm:text-xs lg:right-5 lg:bottom-4 lg:left-5 lg:text-[13px]">
        {service.title}
      </h3>
    </a>
  );
};

function resolveSafeCtaHref(raw: string | undefined): string {
  const value = (raw || '/contact').trim();
  if (!value) return '/contact';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const parsed = new URL(value);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) return value;
  } catch {
    return '/contact';
  }
  return '/contact';
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  onOpenService,
  onNavigate,
  onEnquire,
}) => {
  const [payload, setPayload] = useState<PublicServicesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch('/api/public/services', {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load services.');
        return (await res.json()) as PublicServicesPayload;
      })
      .then((data) => {
        if (!active) return;
        setPayload(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load services.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const groupedSections = useMemo(() => {
    if (!payload) return [];
    const groups: Array<{
      id: string;
      category: ServiceCategoryRecord | null;
      services: ServiceRecord[];
    }> = [];
    const byCatId = new Map<string, ServiceRecord[]>();
    const uncategorized: ServiceRecord[] = [];

    for (const service of payload.services) {
      if (service.category_id) {
        const list = byCatId.get(service.category_id) || [];
        list.push(service);
        byCatId.set(service.category_id, list);
      } else {
        uncategorized.push(service);
      }
    }

    for (const category of payload.categories) {
      const services = byCatId.get(category.id) || [];
      if (services.length > 0) {
        groups.push({id: category.id, category, services});
      }
    }

    if (uncategorized.length > 0) {
      groups.push({id: '__uncategorized', category: null, services: uncategorized});
    }

    return groups;
  }, [payload]);

  if (loading) {
    return (
      <div className="page-transition-enter">
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 sm:pb-10 lg:px-10 lg:pt-20 lg:pb-12">
          <div className="max-w-2xl space-y-3 animate-pulse">
            <div className="h-3 w-28 rounded bg-[#1b2844]" />
            <div className="h-12 w-72 rounded bg-[#1b2844]" />
            <div className="h-5 w-full max-w-lg rounded bg-[#121c33]" />
          </div>
        </section>
        <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10 lg:pb-24">
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {Array.from({length: 8}).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] animate-pulse rounded-lg border border-white/10 bg-[#0b1120] sm:rounded-xl"
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-[#D4AF37]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#F4F6FA]">
          Services Temporarily Unavailable
        </h1>
        <p className="mt-3 text-sm text-[#A3B1C6]">
          {error || 'Please refresh the page or reach out to our team directly.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
        >
          Try Again
        </button>
      </section>
    );
  }

  const {settings, services} = payload;
  const ctaHref = resolveSafeCtaHref(settings.closing_cta_href);
  const isExternalCta = /^https?:\/\//i.test(ctaHref) || ctaHref.startsWith('mailto:') || ctaHref.startsWith('tel:');

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isExternalCta || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const normalized = ctaHref.replace(/\/+$/, '') || '/';
    if (normalized === '/contact') {
      e.preventDefault();
      if (onEnquire) {
        onEnquire({inquiryType: 'Event Management'});
      } else {
        onNavigate('contact');
      }
      return;
    }
    const pageMap: Record<string, PageRoute> = {
      '/': 'home',
      '/services': 'services',
      '/works': 'works',
      '/gifting': 'gifting',
      '/booking': 'booking',
    };
    const mapped = pageMap[normalized];
    if (mapped) {
      e.preventDefault();
      onNavigate(mapped);
    }
  };

  return (
    <div className="page-transition-enter">
      {/* Page Introduction */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 sm:pb-10 lg:px-10 lg:pt-20 lg:pb-12">
        <div className="max-w-2xl">
          {settings.eyebrow && (
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF37] sm:text-xs">
              {settings.eyebrow}
            </p>
          )}
          <h1 className="mt-2.5 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-[#F4F6FA] [text-wrap:balance]">
            {settings.heading}
          </h1>
          {settings.description && (
            <p className="mt-3.5 text-sm leading-relaxed text-[#A3B1C6] sm:text-base">
              {settings.description}
            </p>
          )}
        </div>

        {/* Optional Hero / Banner Image */}
        {settings.hero_image?.url && (
          <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#0b1120] sm:mt-10">
            <ResilientImage
              src={settings.hero_image.url}
              alt={settings.hero_image_alt || settings.hero_image.alt_text || settings.heading}
              fallbackTitle={settings.heading}
              loading="eager"
              className="aspect-[16/7] w-full object-cover object-center sm:aspect-[21/8]"
            />
          </div>
        )}
      </section>

      {/* Optional Services Section Intro */}
      {(settings.services_section_heading || settings.services_section_description) && (
        <section className="mx-auto max-w-[1440px] px-4 pb-6 sm:px-6 sm:pb-8 lg:px-10">
          <div className="max-w-2xl border-t border-[#1b2844] pt-8">
            {settings.services_section_heading && (
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
                {settings.services_section_heading}
              </h2>
            )}
            {settings.services_section_description && (
              <p className="mt-2 text-sm leading-relaxed text-[#A3B1C6]">
                {settings.services_section_description}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Mobile-First Visual Photographic Service Grid */}
      <section
        aria-label="Event management and production services"
        className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-10 lg:pb-24"
      >
        {services.length === 0 ? (
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-12 text-center">
            <p className="text-sm text-[#A3B1C6]">
              No services are currently published. Please check back soon.
            </p>
          </div>
        ) : settings.category_display_mode === 'grouped' ? (
          <div className="space-y-14 sm:space-y-16">
            {groupedSections.map((group, groupIdx) => (
              <div key={group.id} className="space-y-6">
                {group.category ? (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-2 border-b border-[#1b2844] pb-4 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                          Category {String(groupIdx + 1).padStart(2, '0')}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
                          {group.category.name}
                        </h2>
                        {group.category.description && (
                          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A3B1C6] sm:text-sm">
                            {group.category.description}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6C7C96] whitespace-nowrap">
                        {group.services.length}{' '}
                        {group.services.length === 1 ? 'Service' : 'Services'}
                      </span>
                    </div>

                    {settings.show_category_covers && group.category.cover_image?.url && (
                      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1120]">
                        <ResilientImage
                          src={group.category.cover_image.url}
                          alt={
                            group.category.cover_image_alt ||
                            group.category.cover_image.alt_text ||
                            group.category.name
                          }
                          fallbackTitle={group.category.name}
                          loading={groupIdx === 0 ? 'eager' : 'lazy'}
                          className="aspect-[16/5] w-full object-cover object-center sm:aspect-[21/6]"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="border-b border-[#1b2844] pb-4">
                    <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
                      Additional Services
                    </h2>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                  {group.services.map((service, idx) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      priority={groupIdx === 0 && idx < 4}
                      onOpenService={onOpenService}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {services.map((service, index) => (
              <ServiceCard
                key={service.id}
                service={service}
                priority={index < 4}
                onOpenService={onOpenService}
              />
            ))}
          </div>
        )}
      </section>

      {/* Closing CTA */}
      <section className="border-t border-[#1b2844] bg-[#070b14]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6 sm:py-16 lg:px-10">
          <h2 className="max-w-xl font-display text-2xl font-semibold leading-snug text-[#F4F6FA] [text-wrap:balance] sm:text-3xl lg:text-4xl">
            {settings.closing_heading}
          </h2>
          <a
            href={ctaHref}
            target={isExternalCta && /^https?:\/\//i.test(ctaHref) ? '_blank' : undefined}
            rel={isExternalCta && /^https?:\/\//i.test(ctaHref) ? 'noopener noreferrer' : undefined}
            onClick={handleCtaClick}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#060911] transition-colors duration-200 hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap"
          >
            {settings.closing_cta_label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
};
