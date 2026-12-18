import React, {useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';
import {REPORT_BOOKS} from '../data/productions.ts';
import type {ReportBook, ReportBookCategory} from '../types.ts';
import {ResilientImage} from './ResilientImage.tsx';

const CATEGORIES: ReportBookCategory[] = [
  'All',
  'Company Brochure',
  'Event Report Books',
  'MICE & Services',
];

export const DownloadsView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<ReportBookCategory>('All');
  const [viewMode, setViewMode] = useState<'gallery' | 'list'>('gallery');
  const [activeBook, setActiveBook] = useState<ReportBook | null>(null);

  useEffect(() => {
    if (!activeBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveBook(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBook]);

  const filteredBooks = useMemo(() => {
    return REPORT_BOOKS.filter(
      (book) => selectedCategory === 'All' || book.category === selectedCategory,
    );
  }, [selectedCategory]);

  return (
    <div className="page-transition-enter mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-medium tracking-widest text-[#D4AF37]">
          Downloads &amp; Publications Archive
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl [text-wrap:balance]">
          Report Books &amp; Production Dossiers
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#A3B1C6]">
          Browse our official company brochure, post-event stage report books, and
          international MICE operational dossiers in gallery view. Preview any publication or
          download high-resolution PDF editions directly.
        </p>
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-y border-[#1b2844] py-4">
        <div
          role="tablist"
          aria-label="Filter downloadable report books"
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

        <div className="flex items-center gap-1 rounded-xl border border-[#1b2844] bg-[#0b1120] p-1">
          <button
            type="button"
            onClick={() => setViewMode('gallery')}
            aria-pressed={viewMode === 'gallery'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'gallery'
                ? 'bg-[#162340] text-[#E7C65A]'
                : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Gallery View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'bg-[#162340] text-[#E7C65A]'
                : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Index List
          </button>
        </div>
      </div>

      {/* Gallery View */}
      {viewMode === 'gallery' ? (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120] transition-all duration-200 hover:border-[#D4AF37]/45"
            >
              {/* Framed Report Book Cover Showcase */}
              <button
                type="button"
                onClick={() => setActiveBook(book)}
                className="relative overflow-hidden bg-gradient-to-b from-[#0f172b] to-[#070b15] p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <div className="relative overflow-hidden rounded-lg border border-[#243456] shadow-[0_18px_40px_-15px_rgba(0,0,0,0.9)]">
                  <ResilientImage
                    src={book.coverImage}
                    alt={`${book.title} cover preview`}
                    fallbackTitle={book.title}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#060911]/35 via-transparent to-transparent" />
                </div>
              </button>

              <div className="flex flex-1 flex-col justify-between p-6 pt-5">
                <div>
                  <p className="text-xs text-[#D4AF37]">
                    {book.category} &nbsp;·&nbsp;{' '}
                    <span className="font-mono tabular-nums">{book.pages} Pages</span>{' '}
                    &nbsp;·&nbsp;{' '}
                    <span className="font-mono tabular-nums">{book.fileSize} PDF</span>
                  </p>

                  <h2 className="mt-2 font-display text-2xl font-semibold leading-snug text-[#F4F6FA] transition-colors group-hover:text-[#E7C65A]">
                    {book.title}
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#A3B1C6]">
                    {book.summary}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-[#1b2844]/80 pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveBook(book)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#243456] bg-[#070b15] px-4 py-2 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Preview Book
                  </button>

                  <a
                    href={book.pdfUrl}
                    download={book.fileName}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* Compact Index List View */
        <div className="mt-10 divide-y divide-[#1b2844] overflow-hidden rounded-2xl border border-[#1b2844] bg-[#0b1120]">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className="flex flex-wrap items-center justify-between gap-6 p-6 transition-colors hover:bg-[#0f172b]/60"
            >
              <div className="flex min-w-0 flex-1 items-center gap-5">
                <button
                  type="button"
                  onClick={() => setActiveBook(book)}
                  className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-[#243456] sm:block"
                >
                  <ResilientImage
                    src={book.coverImage}
                    alt={book.title}
                    fallbackTitle={book.title}
                    className="h-full w-full object-cover"
                  />
                </button>
                <div className="min-w-0">
                  <p className="text-xs text-[#D4AF37]">
                    {book.category} &nbsp;·&nbsp;{' '}
                    <span className="font-mono tabular-nums">{book.pages} Pages</span>{' '}
                    &nbsp;·&nbsp;{' '}
                    <span className="font-mono tabular-nums">{book.fileSize} PDF</span>
                  </p>
                  <h2 className="mt-1 truncate font-display text-2xl font-semibold text-[#F4F6FA]">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#A3B1C6]">{book.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveBook(book)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#243456] bg-[#070b15] px-4 py-2 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A] whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Preview
                </button>
                <a
                  href={book.pdfUrl}
                  download={book.fileName}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Book Preview Modal */}
      {activeBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050a]/88 p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-book-modal-title"
          onClick={() => setActiveBook(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#1d2b48] bg-[#0a0f1d] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveBook(null)}
              aria-label="Close report book preview"
              className="absolute top-4 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#243456] bg-[#060911]/85 text-[#F4F6FA] transition-colors hover:border-[#D4AF37] hover:text-[#E7C65A]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="bg-[#060911] p-6 sm:p-8 border-b border-[#1b2844]">
              <div className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-[#243456] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)]">
                <ResilientImage
                  src={activeBook.coverImage}
                  alt={activeBook.title}
                  fallbackTitle={activeBook.title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-xs font-medium text-[#D4AF37]">
                {activeBook.category} &nbsp;·&nbsp; {activeBook.edition} &nbsp;·&nbsp;{' '}
                <span className="font-mono tabular-nums">{activeBook.pages} Pages</span>{' '}
                &nbsp;·&nbsp;{' '}
                <span className="font-mono tabular-nums">{activeBook.fileSize} PDF</span>
              </p>

              <h2
                id="report-book-modal-title"
                className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]"
              >
                {activeBook.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
                {activeBook.summary}
              </p>

              <div className="mt-6 rounded-xl border border-[#1b2844] bg-[#070b15] p-5">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">
                  Included Chapters &amp; Event Coverage
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                  {activeBook.contents.map((item, idx) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#1b2844] pt-6">
                <span className="font-mono text-xs text-[#6C7C96]">
                  {activeBook.fileName}
                </span>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={activeBook.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#243456] bg-[#070b15] px-4 py-2.5 text-xs font-medium text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in New Tab
                  </a>
                  <a
                    href={activeBook.pdfUrl}
                    download={activeBook.fileName}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF ({activeBook.fileSize})
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
