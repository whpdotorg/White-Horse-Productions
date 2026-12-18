import React from 'react';
import {COMPANY_INFO} from '../data/productions.ts';
import type {PageRoute} from '../types.ts';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({onNavigate}) => {
  return (
    <footer className="border-t border-[#1b2844] bg-[#05070e]">
      <div className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-2xl font-semibold text-[#F4F6FA] transition-colors hover:text-[#E7C65A]"
            >
              White Horse Productions
            </button>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A3B1C6]">
              {COMPANY_INFO.tagline} Corporate summits, international MICE, brand launches,
              live concerts, and luxury celebrations from Bengaluru to global destinations.
            </p>
            <p className="mt-4 text-xs tracking-wide text-[#6C7C96]">
              Connect &nbsp;·&nbsp; Engage &nbsp;·&nbsp; Evolve
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-sm font-semibold text-[#F4F6FA]">Navigation</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A3B1C6]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Event Portfolio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('gifting')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Corporate Gifting
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('downloads')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Report Books &amp; Downloads
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('blog')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Journal &amp; Dispatches
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('booking')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Client Booking System
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Contact Studio
                </button>
              </li>
              <li>
                <a
                  href={COMPANY_INFO.brochurePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Company Brochure (PDF)
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-sm font-semibold text-[#F4F6FA]">Bengaluru Studio</h4>
            <div className="mt-4 space-y-2 text-sm text-[#A3B1C6]">
              <p className="text-xs leading-relaxed text-[#CBD5E1]">
                {COMPANY_INFO.address}
              </p>
              <p className="font-mono text-xs text-[#E7C65A] tabular-nums">
                {COMPANY_INFO.phone}
              </p>
              <p className="text-xs text-[#CBD5E1]">{COMPANY_INFO.email}</p>
              <p className="pt-1 font-mono text-xs text-[#6C7C96] tabular-nums">
                GSTIN: {COMPANY_INFO.gstin}
              </p>
            </div>
          </div>
        </div>

        <div className="gold-hairline mt-12 opacity-40" />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6C7C96]">
          <p>© {new Date().getFullYear()} White Horse Productions. All rights reserved.</p>
          <p>Bengaluru, Karnataka &nbsp;·&nbsp; International MICE &amp; Luxury Events</p>
        </div>
      </div>
    </footer>
  );
};
