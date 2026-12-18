import React, {useEffect, useState} from 'react';
import {ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Film, X} from 'lucide-react';
import type {BookingPrefill, PortfolioProject} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface PortfolioModalProps {
  project: PortfolioProject | null;
  initialImageIndex?: number;
  onClose: () => void;
  onBookSimilar: (prefill: BookingPrefill) => void;
  onOpenProject?: (slug: string) => void;
}

export const PortfolioModal: React.FC<PortfolioModalProps> = ({
  project,
  initialImageIndex = 0,
  onClose,
  onBookSimilar,
  onOpenProject,
}) => {
  const galleryImages = project
    ? project.gallery && project.gallery.length > 0
      ? project.gallery
      : [project.image]
    : [];

  const [activeImageIndex, setActiveImageIndex] = useState(initialImageIndex);

  useEffect(() => {
    setActiveImageIndex(
      Math.max(0, Math.min(initialImageIndex, Math.max(0, galleryImages.length - 1))),
    );
  }, [project?.id, initialImageIndex, galleryImages.length]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && galleryImages.length > 1) {
        setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
      } else if (e.key === 'ArrowLeft' && galleryImages.length > 1) {
        setActiveImageIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, galleryImages.length, onClose]);

  if (!project) return null;

  const currentImage = galleryImages[activeImageIndex] || project.image;
  const projectSlug = project.slug || project.id;

  const mapCategoryToTier = (cat: PortfolioProject['category']) => {
    switch (cat) {
      case 'Corporate & MICE':
        return 'Corporate Events & MICE';
      case 'Brand Launches':
        return 'Product Launches & Brand Activations';
      case 'Concerts & Live Shows':
        return 'Concerts, Festivals & Live Shows';
      case 'Cultural & Heritage':
        return 'Weddings & Luxury Celebrations';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050a]/88 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#1d2b48] bg-[#0a0f1d] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close production gallery"
          className="absolute top-4 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243456] bg-[#060911]/85 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Main Gallery Stage Frame */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#060911]">
          <ResilientImage
            src={currentImage}
            alt={`${project.title} — frame ${activeImageIndex + 1}`}
            fallbackTitle={project.title}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0f1d] via-[#0a0f1d]/30 to-transparent" />

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous project photograph"
                onClick={() =>
                  setActiveImageIndex(
                    (prev) => (prev - 1 + galleryImages.length) % galleryImages.length,
                  )
                }
                className="absolute top-1/2 left-4 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-[#243456] bg-[#060911]/80 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next project photograph"
                onClick={() =>
                  setActiveImageIndex((prev) => (prev + 1) % galleryImages.length)
                }
                className="absolute top-1/2 right-4 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-[#243456] bg-[#060911]/80 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#D4AF37]">
                {project.category} &nbsp;·&nbsp; {project.location} &nbsp;·&nbsp; {project.date}
              </p>
              <h2
                id="portfolio-modal-title"
                className="mt-1 font-display text-3xl font-semibold text-[#F4F6FA] sm:text-4xl"
              >
                {project.title}
              </h2>
            </div>

            {galleryImages.length > 1 && (
              <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                Frame {activeImageIndex + 1} / {galleryImages.length}
              </span>
            )}
          </div>
        </div>

        {/* Interactive Gallery Thumbnail Strip */}
        {galleryImages.length > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1b2844] bg-[#070b15] px-6 py-3.5 sm:px-8">
            <div className="flex items-center gap-2.5 overflow-x-auto py-0.5">
              {galleryImages.map((thumb, idx) => {
                const isSelected = idx === activeImageIndex;
                return (
                  <button
                    key={`${thumb}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View gallery image ${idx + 1}`}
                    aria-pressed={isSelected}
                    className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                      isSelected
                        ? 'border-[#D4AF37] opacity-100'
                        : 'border-[#1d2b48] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={thumb}
                      alt={`${project.title} thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            {project.videoHighlight && (
              <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                <Film className="h-4 w-4 text-[#D4AF37]" />
                <span>{project.videoHighlight.label}</span>
                <span aria-hidden="true" className="text-[#6C7C96]">
                  ·
                </span>
                <span className="font-mono text-[#E7C65A] tabular-nums">
                  {project.videoHighlight.duration}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="p-6 sm:p-8">
          {project.metrics.length > 0 && (
            <div className="grid gap-4 border-b border-[#1b2844] pb-6 sm:grid-cols-3">
              {project.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-[#1b2844] bg-[#070b15] px-4 py-3.5"
                >
                  <p className="font-mono text-xl font-medium text-[#E7C65A] tabular-nums">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-xs text-[#A3B1C6]">{metric.label}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F4F6FA]">Event Objective</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A3B1C6]">{project.challenge}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F6FA]">White Horse Execution</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A3B1C6]">{project.execution}</p>
            </div>
          </div>

          {project.technicalSpecs.length > 0 && (
            <div className="mt-6 rounded-xl border border-[#1b2844] bg-[#070b15] p-5">
              <h3 className="text-sm font-semibold text-[#F4F6FA]">
                Stage, Lighting &amp; Logistics Scope
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                {project.technicalSpecs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#1b2844] pt-6">
            <div className="text-xs text-[#A3B1C6]">
              <span>Client: </span>
              <span className="font-medium text-[#F4F6FA]">{project.clientName}</span>
              <span aria-hidden="true"> &nbsp;·&nbsp; </span>
              <span className="tabular-nums">{project.guests}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onOpenProject && (
                <a
                  href={`/portfolio/${projectSlug}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    onClose();
                    onOpenProject(projectSlug);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#243456] bg-[#0b1120] px-4 py-2.5 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] whitespace-nowrap shrink-0"
                >
                  Open Case Study
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookSimilar({
                    eventType: mapCategoryToTier(project.category),
                    venuePreference: project.location,
                    notes: `Inspired by "${project.title}" (${project.guests}).`,
                  });
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0"
              >
                Book Similar Production
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
