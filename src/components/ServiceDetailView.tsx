import React, {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2} from 'lucide-react';
import type {PortfolioProjectRecord} from '../../worker/types.ts';
import {PORTFOLIO_PROJECTS} from '../data/productions.ts';
import {getServiceBySlug, SERVICES_CATALOG} from '../data/services.ts';
import type {ContactPrefill, PageRoute, PortfolioProject} from '../types.ts';
import {mapCmsProjectToView} from '../utils/portfolioMapper.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface ServiceDetailViewProps {
  slug: string;
  onNavigate: (page: PageRoute) => void;
  onOpenService: (slug: string) => void;
  onOpenProject: (slug: string) => void;
  onEnquire: (prefill: ContactPrefill) => void;
}

export const ServiceDetailView: React.FC<ServiceDetailViewProps> = ({
  slug,
  onNavigate,
  onOpenService,
  onOpenProject,
  onEnquire,
}) => {
  const service = getServiceBySlug(slug);
  const [cmsProjects, setCmsProjects] = useState<PortfolioProject[] | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/portfolio')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {projects?: PortfolioProjectRecord[]} | null) => {
        if (!active || !data?.projects?.length) return;
        setCmsProjects(data.projects.map(mapCmsProjectToView));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!service) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
          Services
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA]">
          Service Page Not Found
        </h1>
        <p className="mt-4 text-sm text-[#A3B1C6]">
          The requested service discipline could not be found. Browse our complete capability overview
          below.
        </p>
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('services');
          }}
          className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
        >
          <ArrowLeft className="h-4 w-4" /> View All Services
        </a>
      </section>
    );
  }

  const allProjects = cmsProjects && cmsProjects.length > 0 ? cmsProjects : PORTFOLIO_PROJECTS;
  const relatedProjects = service.relatedProjectSlugs
    .map((pslug) => allProjects.find((p) => (p.slug || p.id) === pslug))
    .filter((p): p is PortfolioProject => Boolean(p));

  const adjacentServices = SERVICES_CATALOG.filter((s) => s.slug !== service.slug).slice(0, 3);

  return (
    <div className="page-transition-enter">
      {/* Breadcrumb & Hero */}
      <section className="border-b border-[#1b2844]">
        <div className="mx-auto max-w-7xl px-6 pt-10 pb-16 lg:px-10 lg:pt-14 lg:pb-20">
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
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('services');
              }}
              className="hover:text-[#E7C65A]"
            >
              Services
            </a>
            <span>/</span>
            <span className="text-[#D4AF37]">{service.shortTitle}</span>
          </nav>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                {service.categoryGroup}
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
                {service.title}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[#A3B1C6]">{service.overview}</p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    onEnquire({
                      inquiryType: service.title,
                      message: `Enquiry regarding ${service.title}.`,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
                >
                  Enquire About This Service
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="/portfolio"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('portfolio');
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 py-2.5 text-sm font-medium text-[#F4F6FA] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                >
                  Explore Portfolio
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#1d2b48] bg-[#0b1120] lg:col-span-6">
              <ResilientImage
                src={service.image}
                alt={service.title}
                fallbackTitle={service.title}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Deliverables & Event Applications */}
      <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7 lg:col-span-8">
            <h2 className="font-display text-3xl font-semibold text-[#F4F6FA]">
              Scope &amp; Execution Deliverables
            </h2>
            <ul className="mt-6 space-y-4">
              {service.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-[#CBD5E1]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#1b2844] bg-[#0b1120] p-7 lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              Typical Programs Supported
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

      {/* Related Completed Productions */}
      {relatedProjects.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-16 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#1b2844] pt-12">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                Executed Work
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA]">
                Related Completed Projects
              </h2>
            </div>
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

          <div className="mt-7 grid gap-6 md:grid-cols-2">
            {relatedProjects.map((project) => {
              const pSlug = project.slug || project.id;
              return (
                <a
                  key={pSlug}
                  href={`/portfolio/${pSlug}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onOpenProject(pSlug);
                  }}
                  className="group grid overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-colors hover:border-[#D4AF37]/45 sm:grid-cols-12"
                >
                  <div className="aspect-[16/10] bg-[#060911] sm:col-span-5 sm:aspect-auto">
                    <ResilientImage
                      src={project.image}
                      alt={project.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div>
                      <p className="text-xs text-[#D4AF37]">
                        {project.category} · {project.location}
                      </p>
                      <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F6FA] group-hover:text-[#E7C65A]">
                        {project.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#A3B1C6]">
                        {project.summary}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#E7C65A]">
                      Open Project Dossier <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Other Services Strip */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="border-t border-[#1b2844] pt-12">
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            Additional Production Capabilities
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {adjacentServices.map((other) => (
              <a
                key={other.slug}
                href={`/services/${other.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  onOpenService(other.slug);
                }}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#1b2844] bg-[#0b1120] p-5 transition-colors hover:border-[#D4AF37]/45"
              >
                <div>
                  <p className="text-[11px] text-[#D4AF37]">{other.categoryGroup}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-[#F4F6FA]">
                    {other.shortTitle}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E7C65A]" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
