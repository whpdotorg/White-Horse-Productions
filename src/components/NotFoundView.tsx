import React from 'react';
import {ArrowLeft} from 'lucide-react';
import type {PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';

interface NotFoundViewProps {
  onNavigate: (page: PageRoute) => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({onNavigate}) => {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <div className="mb-6 flex justify-center">
        <BrandLogo variant="full" size="empty" />
      </div>
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D4AF37]">404 Error</p>
      <h1 className="mt-3 font-display text-4xl font-semibold text-[#F4F6FA] sm:text-5xl">
        Page Not Found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#A3B1C6]">
        The requested URL could not be found on White Horse Productions. Return to the homepage or
        explore our services and recent works.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4AF37] px-6 text-sm font-semibold text-[#060911] hover:bg-[#E7C65A]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Homepage
        </a>
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('contact');
          }}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-[#243456] bg-[#0b1120] px-5 text-sm font-medium text-[#F4F6FA] hover:border-[#D4AF37]/50 hover:text-[#E7C65A]"
        >
          Contact Studio
        </a>
      </div>
    </section>
  );
};
