import React, {useMemo, useState} from 'react';
import {ArrowUpRight, Search} from 'lucide-react';
import {PORTFOLIO_PROJECTS} from '../data/productions.ts';
import type {BookingPrefill, PortfolioCategory, PortfolioProject} from '../types.ts';
import {PortfolioModal} from './PortfolioModal.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface PortfolioViewProps {
  onBookSimilar: (prefill: BookingPrefill) => void;
}

const CATEGORIES: PortfolioCategory[] = [
  'All',
  'Corporate & MICE',
  'Brand Launches',
  'Concerts & Live Shows',
  'Cultural & Heritage',
];

export const PortfolioView: React.FC<PortfolioViewProps> = ({onBookSimilar}) => {
  const [selectedCategory, setSelectedCategory] = useState<PortfolioCategory>('All');
  const [query, setQuery] = useState('');
  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);

  const filteredProjects = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return PORTFOLIO_PROJECTS.filter((project) => {
      const matchesCategory =
        selectedCategory === 'All' || project.category === selectedCategory;
      const matchesQuery =
        !normalized ||
        project.title.toLowerCase().includes(normalized) ||
        project.location.toLowerCase().includes(normalized) ||
        project.clientName.toLowerCase().includes(normalized) ||
        project.summary.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, query]);

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
          Event Portfolio &nbsp;·&nbsp; Stage Design to Actual Execution
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
          Interactive Production Portfolio
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
          Explore real corporate leadership summits, flagship brand launches, cultural tourism
          conclaves, and live festival stages executed by White Horse Productions. Select any
          project to inspect stage architecture and production details.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-[#1b2844] py-4">
        <div
          role="tablist"
          aria-label="Filter productions by category"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#1b2844] bg-[#0b1120] p-1.5"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                  active
                    ? 'border border-[#D4AF37]/35 bg-[#162340] text-[#E7C65A]'
                    : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6C7C96]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by client, city, or event..."
            aria-label="Search portfolio productions"
            className="min-h-[42px] w-full rounded-lg border border-[#1d2b48] bg-[#0b1120] pr-4 pl-10 text-sm text-[#F4F6FA] placeholder:text-[#6C7C96] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {/* Bento Grid */}
      {filteredProjects.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-[#1b2844] bg-[#0b1120] p-12 text-center">
          <p className="font-display text-2xl text-[#F4F6FA]">No matching productions</p>
          <p className="mt-2 text-sm text-[#A3B1C6]">
            Try clearing your search query or viewing all production categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs font-medium text-[#E7C65A] hover:bg-[#D4AF37]/10"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {filteredProjects.map((project, index) => {
            const isHeroTile = index === 0 && filteredProjects.length >= 3;
            return (
              <article
                key={project.id}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-200 hover:border-[#D4AF37]/45 ${
                  isHeroTile ? 'md:col-span-2' : 'md:col-span-1'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveProject(project)}
                  className="flex h-full flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#060911] ${
                      isHeroTile ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <ResilientImage
                      src={project.image}
                      alt={project.title}
                      fallbackTitle={project.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-transparent opacity-80" />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs text-[#D4AF37]">
                        {project.category} &nbsp;·&nbsp; {project.location} &nbsp;·&nbsp;{' '}
                        <span className="tabular-nums">{project.guests}</span>
                      </p>
                      <div className="mt-2 flex items-start justify-between gap-3">
                        <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                          {project.title}
                        </h2>
                        <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[#6C7C96] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E7C65A]" />
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                        {project.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-[#1b2844]/80 pt-4">
                      {project.metrics.slice(0, 2).map((metric) => (
                        <div key={metric.label}>
                          <p className="font-mono text-sm font-medium text-[#F4F6FA] tabular-nums">
                            {metric.value}
                          </p>
                          <p className="text-xs text-[#6C7C96]">{metric.label}</p>
                        </div>
                      ))}
                      <span className="ml-auto text-xs font-medium text-[#E7C65A]">
                        Inspect Case Study
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      <PortfolioModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onBookSimilar={onBookSimilar}
      />
    </div>
  );
};
