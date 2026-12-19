import React, {useEffect, useMemo, useState} from 'react';
import {ArrowUpRight, Images, Play} from 'lucide-react';
import type {PortfolioProjectRecord} from '../../worker/types.ts';
import type {BookingPrefill, PortfolioCategory, PortfolioProject} from '../types.ts';
import {mapCmsProjectToView} from '../utils/portfolioMapper.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {PortfolioModal} from './PortfolioModal.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface PortfolioViewProps {
  onBookSimilar: (prefill: BookingPrefill) => void;
  onOpenProject: (slug: string) => void;
}

const EVENT_CATEGORIES: Exclude<PortfolioCategory, 'All'>[] = [
  'Corporate & MICE',
  'Brand Launches',
  'Concerts & Live Shows',
  'Cultural & Heritage',
];

const FILTER_TABS: PortfolioCategory[] = ['All', ...EVENT_CATEGORIES];

export const PortfolioView: React.FC<PortfolioViewProps> = ({onBookSimilar, onOpenProject}) => {
  const [selectedCategory, setSelectedCategory] = useState<PortfolioCategory>('All');
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    project: PortfolioProject;
    initialIndex: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch('/api/public/portfolio', {cache: 'no-store'})
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load portfolio projects.');
        return res.json();
      })
      .then((data: {projects?: PortfolioProjectRecord[]}) => {
        if (!active) return;
        const rows = Array.isArray(data?.projects) ? data.projects : [];
        setProjects(rows.map(mapCmsProjectToView));
      })
      .catch((err) => {
        if (!active) return;
        setProjects([]);
        setError(err instanceof Error ? err.message : 'Unable to load portfolio projects.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<PortfolioCategory, number> = {
      All: projects.length,
      'Corporate & MICE': 0,
      'Brand Launches': 0,
      'Concerts & Live Shows': 0,
      'Cultural & Heritage': 0,
    };
    for (const p of projects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [projects]);

  const videoReels = useMemo(() => {
    return projects.filter(
      (p) =>
        Boolean(p.videoHighlight) &&
        (selectedCategory === 'All' || p.category === selectedCategory),
    );
  }, [projects, selectedCategory]);

  const groupedCategories = useMemo(() => {
    const visibleCategories =
      selectedCategory === 'All' ? EVENT_CATEGORIES : [selectedCategory];
    return visibleCategories
      .map((category) => ({
        category,
        projects: projects.filter((p) => p.category === category),
      }))
      .filter((group) => group.projects.length > 0);
  }, [projects, selectedCategory]);

  const openProjectGallery = (project: PortfolioProject, initialIndex = 0) => {
    setModalState({project, initialIndex});
  };

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      {/* Header */}
      <div className="flex flex-col gap-6 border-b border-[#1b2844] pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">
            Completed Productions · Galleries &amp; Case Studies
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
            Production Portfolio
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
            Explore completed government conclaves, corporate stages, flagship brand reveals, live
            concert rigging, and cultural pavilions organized by event category. Open any project
            dossier or inspect its multi-angle visual gallery.
          </p>
        </div>

        {!loading && !error && (
          <p className="font-mono text-xs text-[#A3B1C6] tabular-nums shrink-0">
            {projects.length} Completed Event{projects.length === 1 ? '' : 's'} ·{' '}
            {projects.filter((p) => p.videoHighlight).length} Stage Reel
            {projects.filter((p) => p.videoHighlight).length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      {loading ? (
        <div className="mt-10 grid gap-7 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="aspect-[16/10] animate-pulse rounded-2xl border border-[#1b2844] bg-[#0b1120]/70"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-12 rounded-xl border border-rose-500/30 bg-[#0b1120] p-8 text-center">
          <p className="text-sm text-rose-300">{error}</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-12 rounded-xl border border-[#1b2844] bg-[#0b1120] p-12 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo variant="emblem" size="empty" decorative />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
            No portfolio projects published yet
          </h2>
          <p className="mt-2 text-sm text-[#A3B1C6]">
            Completed productions, visual galleries, and case studies will appear here once
            published from the CMS.
          </p>
        </div>
      ) : (
        <>
          {/* Event Category Filter Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Organize portfolio by event category"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1b2844] bg-[#0b1120] p-1.5"
            >
              {FILTER_TABS.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                      active
                        ? 'border border-[#D4AF37]/35 bg-[#162340] text-[#E7C65A]'
                        : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                    }`}
                  >
                    <span>{category}</span>
                    <span className="ml-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                      ({categoryCounts[category]})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

      {/* Stage Showreels & Video Thumbnails */}
      {videoReels.length > 0 && (
        <section aria-labelledby="video-highlights-heading" className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                Stage Showreels
              </p>
              <h2
                id="video-highlights-heading"
                className="mt-1 font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl"
              >
                Video Highlights &amp; Live Stage Captures
              </h2>
            </div>
            <span className="font-mono text-xs text-[#6C7C96] tabular-nums">
              {videoReels.length} Featured Reel{videoReels.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {videoReels.map((project) => {
              const reel = project.videoHighlight!;
              return (
                <button
                  key={`${project.id}-reel`}
                  type="button"
                  onClick={() => openProjectGallery(project, 0)}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] text-left transition-all duration-200 hover:border-[#D4AF37]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#060911]">
                    <ResilientImage
                      src={reel.poster || project.image}
                      alt={`${project.title} — ${reel.label}`}
                      fallbackTitle={project.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/90 via-[#060911]/35 to-transparent" />

                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#060911]/75 text-[#E7C65A] backdrop-blur-sm transition-transform duration-200 group-hover:scale-110 group-hover:bg-[#D4AF37] group-hover:text-[#060911]">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </div>

                    <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-[#D4AF37]">
                          {project.category} · {project.location}
                        </p>
                        <p className="mt-0.5 font-display text-lg font-semibold leading-snug text-[#F4F6FA]">
                          {reel.label}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-medium text-[#F4F6FA] tabular-nums">
                        {reel.duration}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Visual Galleries Grouped by Event Category */}
      <div className="mt-14 space-y-16">
        {groupedCategories.length === 0 ? (
          <div className="rounded-xl border border-[#1b2844] bg-[#0b1120] p-10 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
              No published projects in this category
            </h2>
            <p className="mt-2 text-sm text-[#A3B1C6]">
              Select another event category to view published productions.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="mt-6 inline-flex min-h-[40px] items-center rounded-lg border border-[#D4AF37]/50 px-5 text-xs font-semibold text-[#E7C65A] transition-colors hover:bg-[#D4AF37]/10"
            >
              View All Categories
            </button>
          </div>
        ) : (
          groupedCategories.map(({category, projects: categoryProjects}) => (
          <section key={category} aria-label={`${category} completed events`}>
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#1b2844] pb-4">
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] sm:text-3xl">
                {category}
              </h2>
              <span className="font-mono text-xs text-[#6C7C96] tabular-nums">
                {categoryProjects.length} Project{categoryProjects.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-7 grid gap-7 md:grid-cols-2">
              {categoryProjects.map((project) => {
                const pSlug = project.slug || project.id;
                const gallery =
                  project.gallery && project.gallery.length > 0
                    ? project.gallery
                    : [project.image];

                return (
                  <article
                    key={pSlug}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-colors duration-200 hover:border-[#D4AF37]/45"
                  >
                    {/* Hero Link to Individual Project Page */}
                    <a
                      href={`/portfolio/${pSlug}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        onOpenProject(pSlug);
                      }}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-[#060911] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                    >
                      <ResilientImage
                        src={project.image}
                        alt={project.title}
                        fallbackTitle={project.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911] via-[#060911]/50 to-transparent" />

                      <div className="absolute right-6 bottom-5 left-6 flex items-end justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium text-[#D4AF37]">
                            {project.location} &nbsp;·&nbsp;{' '}
                            <span className="tabular-nums">{project.guests}</span>
                          </p>
                          <h3 className="mt-1 font-display text-2xl font-semibold leading-tight text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A] sm:text-3xl">
                            {project.title}
                          </h3>
                        </div>
                        <ArrowUpRight className="h-5 w-5 shrink-0 text-[#E7C65A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </a>

                    {/* Multi-Angle Gallery Strip & Visual Spec Bar */}
                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div className="grid grid-cols-3 gap-2.5">
                        {gallery.slice(0, 3).map((thumbUrl, thumbIndex) => (
                          <button
                            key={`${pSlug}-thumb-${thumbIndex}`}
                            type="button"
                            onClick={() => openProjectGallery(project, thumbIndex)}
                            aria-label={`Open ${project.title} gallery photo ${thumbIndex + 1}`}
                            className="relative aspect-[16/10] overflow-hidden rounded-lg border border-[#1d2b48] bg-[#060911] transition-all hover:border-[#D4AF37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                          >
                            <ResilientImage
                              src={thumbUrl}
                              alt={`${project.title} angle ${thumbIndex + 1}`}
                              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1b2844]/80 pt-3.5 text-xs">
                        <span className="font-mono text-[#A3B1C6]">
                          {project.clientName}
                        </span>
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => openProjectGallery(project, 0)}
                            className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] transition-colors hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                          >
                            <Images className="h-3.5 w-3.5" />
                            <span className="tabular-nums">
                              Gallery ({gallery.length})
                            </span>
                          </button>
                          <a
                            href={`/portfolio/${pSlug}`}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                              e.preventDefault();
                              onOpenProject(pSlug);
                            }}
                            className="inline-flex items-center gap-1 font-medium text-[#E7C65A] transition-colors hover:text-[#F4F6FA]"
                          >
                            Case Study
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          ))
        )}
      </div>
        </>
      )}

      <PortfolioModal
        project={modalState?.project ?? null}
        initialImageIndex={modalState?.initialIndex ?? 0}
        onClose={() => setModalState(null)}
        onBookSimilar={onBookSimilar}
        onOpenProject={onOpenProject}
      />
    </div>
  );
};
