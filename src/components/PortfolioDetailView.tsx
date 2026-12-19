import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import type {EmbeddedMediaItem, PortfolioProjectRecord} from '../../worker/types.ts';
import {SERVICES_CATALOG} from '../data/services.ts';
import type {BookingPrefill, ContactPrefill, PageRoute, PortfolioProject} from '../types.ts';
import {mapCmsProjectToView} from '../utils/portfolioMapper.ts';
import {applyClientMeta} from '../utils/seoClient.ts';
import {EmbeddedMediaSection} from './EmbeddedMediaSection.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface PortfolioDetailViewProps {
  slug: string;
  previewToken?: string | null;
  onNavigate: (page: PageRoute) => void;
  onOpenProject: (slug: string) => void;
  onOpenService: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
  onBookSimilar: (prefill: BookingPrefill) => void;
}

export const PortfolioDetailView: React.FC<PortfolioDetailViewProps> = ({
  slug,
  previewToken,
  onNavigate,
  onOpenProject,
  onOpenService,
  onEnquire,
  onBookSimilar,
}) => {
  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [embeddedMedia, setEmbeddedMedia] = useState<EmbeddedMediaItem[]>([]);
  const [relatedProjects, setRelatedProjects] = useState<PortfolioProject[]>([]);
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    const qs = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : '';
    fetch(`/api/public/portfolio/${encodeURIComponent(slug)}${qs}`, {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'not_found' : 'fetch_error');
        }
        return res.json();
      })
      .then(
        (data: {
          project: PortfolioProjectRecord;
          isPreview?: boolean;
          relatedProjects?: PortfolioProjectRecord[];
        }) => {
          if (!active) return;
          const mapped = mapCmsProjectToView(data.project);
          setProject(mapped);
          setEmbeddedMedia(data.project.embedded_media || []);
          setIsPreview(Boolean(data.isPreview));
          setRelatedProjects((data.relatedProjects || []).map(mapCmsProjectToView));
          applyClientMeta({
            title:
              data.project.seo_title || `${mapped.title} — White Horse Productions`,
            description: data.project.seo_description || mapped.summary,
            canonicalPath: `/portfolio/${mapped.slug || mapped.id}`,
            ogImage: mapped.image,
          });
        },
      )
      .catch(() => {
        if (!active) return;
        setProject(null);
        setEmbeddedMedia([]);
        setRelatedProjects([]);
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, previewToken]);

  const gallery = project
    ? project.gallery && project.gallery.length > 0
      ? project.gallery
      : [project.image]
    : [];

  useEffect(() => {
    if (lightboxIndex === null || gallery.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % gallery.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, gallery.length]);

  if (loading) {
    return (
      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="h-6 w-44 animate-pulse rounded bg-[#0b1120]" />
        <div className="mt-6 h-12 w-3/4 animate-pulse rounded bg-[#0b1120]" />
        <div className="mt-8 aspect-[16/9] w-full animate-pulse rounded-2xl bg-[#0b1120]" />
      </section>
    );
  }

  if (notFound || !project) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          Production Portfolio
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA]">
          Project Not Found
        </h1>
        <p className="mt-4 text-sm text-[#A3B1C6]">
          The requested portfolio project could not be located or its preview token has expired.
        </p>
        <a
          href="/portfolio"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('portfolio');
          }}
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Portfolio
        </a>
      </section>
    );
  }

  return (
    <article className="page-transition-enter pb-20">
      {isPreview && (
        <div className="border-b border-[#D4AF37]/40 bg-[#141c33] px-6 py-3 text-center text-xs text-[#F8E7A6]">
          Draft Portfolio Preview Mode &nbsp;·&nbsp; Excluded from search indexing
        </div>
      )}

      {/* Header & Breadcrumb */}
      <header className="mx-auto max-w-6xl px-6 pt-10 lg:px-10 lg:pt-14">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#6C7C96]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="hover:text-[#E7C65A]"
          >
            Home
          </a>
          <span>/</span>
          <a
            href="/portfolio"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('portfolio');
            }}
            className="hover:text-[#E7C65A]"
          >
            Portfolio
          </a>
          <span>/</span>
          <span className="text-[#D4AF37]">{project.category}</span>
        </nav>

        <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#F4F6FA] sm:text-5xl lg:text-6xl">
          {project.title}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#A3B1C6]">
          {project.summary}
        </p>

        {/* Key Event Metadata Strip */}
        <div className="mt-8 grid gap-4 border-y border-[#1b2844] py-5 sm:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#6C7C96]">Location</p>
              <p className="mt-0.5 text-sm font-medium text-[#F4F6FA]">{project.location}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#6C7C96]">Engagement</p>
              <p className="mt-0.5 text-sm font-medium text-[#F4F6FA]">{project.date}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#6C7C96]">Audience Scale</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-[#F4F6FA] tabular-nums">
                {project.guests}
              </p>
            </div>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#6C7C96]">Client</p>
            <p className="mt-0.5 text-sm font-medium text-[#E7C65A]">{project.clientName}</p>
          </div>
        </div>
      </header>

      {/* Main Showcase Visual & Gallery */}
      <section className="mx-auto mt-10 max-w-6xl px-6 lg:px-10">
        <div className="overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="group relative block w-full overflow-hidden bg-[#060911] text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <ResilientImage
              src={project.image}
              alt={project.title}
              className="aspect-[16/9] max-h-[580px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          </button>

          {project.videoHighlight && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1b2844] bg-[#070b15] px-6 py-3.5 text-xs">
              <div className="flex items-center gap-2 text-[#CBD5E1]">
                <Film className="h-4 w-4 text-[#D4AF37]" />
                <span>Stage Showreel Documentation: {project.videoHighlight.label}</span>
              </div>
              <span className="font-mono text-[#E7C65A] tabular-nums">
                {project.videoHighlight.duration}
              </span>
            </div>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="mt-6">
            <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Event Photo Gallery ({gallery.length} Frames — Click to Enlarge)
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative aspect-[16/10] overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                >
                  <ResilientImage
                    src={url}
                    alt={`${project.title} production view ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Top Embedded Media */}
      <EmbeddedMediaSection
        items={embeddedMedia}
        placement="top"
        className="mt-10"
      />

      {/* Metrics, Narrative, Services & Technical Specs */}
      <section className="mx-auto mt-12 max-w-6xl px-6 lg:px-10">
        {project.metrics.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-3">
            {project.metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[#1b2844] bg-[#0b1120] px-5 py-4"
              >
                <p className="font-mono text-xl font-medium text-[#E7C65A] tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-[#A3B1C6]">{metric.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Brief &amp; Production Objective
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">{project.challenge}</p>
          </div>
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Execution &amp; Stage Delivery
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">{project.execution}</p>
          </div>
        </div>

        {/* Inline Embedded Media */}
        <EmbeddedMediaSection
          items={embeddedMedia}
          placement="inline"
          heading="Event Highlights"
          className="mt-10 px-0 sm:px-0"
        />

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          {project.technicalSpecs.length > 0 && (
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Stage, Technical &amp; Logistics Scope
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#CBD5E1]">
                {project.technicalSpecs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.servicesExecuted && project.servicesExecuted.length > 0 && (
            <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                Services Executed
              </h2>
              <ul className="mt-4 divide-y divide-[#1b2844]/80 text-sm">
                {project.servicesExecuted.map((srvName) => {
                  const matched = SERVICES_CATALOG.find(
                    (s) =>
                      s.title.toLowerCase().includes(srvName.toLowerCase()) ||
                      s.shortTitle.toLowerCase() === srvName.toLowerCase(),
                  );
                  return (
                    <li key={srvName} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                      <span className="text-[#CBD5E1]">{srvName}</span>
                      {matched && (
                        <a
                          href={`/services/${matched.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenService(matched.slug);
                          }}
                          className="text-xs font-medium text-[#E7C65A] hover:underline"
                        >
                          Service Scope
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Bottom Embedded Media */}
        <EmbeddedMediaSection
          items={embeddedMedia}
          placement="bottom"
          heading="More Event Media"
          className="mt-10 px-0 sm:px-0"
        />

        {/* Project CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0f182e] via-[#0a1020] to-[#060911] p-7 sm:p-9">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
              Plan a Similar Production
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
              Need turnkey execution for your next summit, launch, or live program?
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                onEnquire({
                  inquiryType: project.category,
                  eventLocation: project.location,
                  message: `Enquiry regarding a production similar to "${project.title}".`,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
            >
              Send Enquiry <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onBookSimilar({
                  eventType: project.category,
                  venuePreference: project.location,
                  notes: `Inspired by "${project.title}" (${project.guests}).`,
                })
              }
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 text-sm font-medium text-[#F4F6FA] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
            >
              Schedule Consultation
            </button>
          </div>
        </div>
      </section>

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-6 lg:px-10">
          <div className="flex items-center justify-between border-t border-[#1b2844] pt-10">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
              More Completed Productions
            </h2>
            <a
              href="/portfolio"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('portfolio');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E7C65A] hover:underline"
            >
              All Projects <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {relatedProjects.map((rel) => {
              const relSlug = rel.slug || rel.id;
              return (
                <a
                  key={relSlug}
                  href={`/portfolio/${relSlug}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onOpenProject(relSlug);
                  }}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#1b2844] bg-[#0b1120] transition-colors hover:border-[#D4AF37]/45"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#060911]">
                    <ResilientImage
                      src={rel.image}
                      alt={rel.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#D4AF37]">
                      {rel.category} · {rel.location}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-semibold text-[#F4F6FA] group-hover:text-[#E7C65A]">
                      {rel.title}
                    </h3>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxIndex !== null && gallery[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            aria-label="Close photo lightbox"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:border-[#D4AF37]"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length);
                }}
                className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:border-[#D4AF37]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % gallery.length);
                }}
                className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:border-[#D4AF37]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="max-h-[90vh] max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img
              src={gallery[lightboxIndex]}
              alt={`${project.title} frame ${lightboxIndex + 1}`}
              className="max-h-[80vh] w-auto rounded-lg object-contain"
            />
            <p className="mt-3 text-center font-mono text-xs text-[#CBD5E1] tabular-nums">
              {project.title} · Frame {lightboxIndex + 1} / {gallery.length}
            </p>
          </div>
        </div>
      )}
    </article>
  );
};
