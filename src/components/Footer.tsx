import React from 'react';
import {COMPANY_INFO} from '../data/productions.ts';
import type {PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

const FOOTER_LINKS: {id: PageRoute; href: string; label: string}[] = [
  {id: 'home', href: '/', label: 'Home'},
  {id: 'services', href: '/services', label: 'Services'},
  {id: 'blog', href: '/blog', label: 'Blog'},
  {id: 'about', href: '/about', label: 'About'},
  {id: 'contact', href: '/contact', label: 'Contact'},
  {id: 'gifting', href: '/gifting', label: 'Corporate Gifting'},
  {id: 'downloads', href: '/downloads', label: 'Report Books & Brochure'},
  {id: 'booking', href: '/booking', label: 'Consultation Booking'},
];

export const Footer: React.FC<FooterProps> = ({onNavigate}) => {
  const handleLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    page: PageRoute,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    onNavigate(page);
  };

  return (
    <footer className="border-t border-[#1b2844] bg-[#05070e]">
      <div className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <a
              href="/"
              onClick={(e) => handleLink(e, 'home')}
              aria-label="White Horse Productions — Home"
              className="inline-flex items-center transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
            >
              <BrandLogo variant="full" size="footer" />
            </a>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#A3B1C6]">
              {COMPANY_INFO.tagline} Government summits, corporate conferences, international MICE,
              architectural stages, brand launches, and live event production.
            </p>
            <p className="mt-4 text-xs tracking-wide text-[#6C7C96]">
              Connect &nbsp;·&nbsp; Engage &nbsp;·&nbsp; Evolve
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-sm font-semibold text-[#F4F6FA]">Quick Links</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A3B1C6]">
              {FOOTER_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={(e) => handleLink(e, link.id)}
                    className="transition-colors hover:text-[#E7C65A]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={COMPANY_INFO.brochurePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[#E7C65A]"
                >
                  Official Brochure (PDF)
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-sm font-semibold text-[#F4F6FA]">Bengaluru Studio</h4>
            <div className="mt-4 space-y-2.5 text-sm text-[#A3B1C6]">
              <p className="text-xs leading-relaxed text-[#CBD5E1]">{COMPANY_INFO.address}</p>
              <p>
                <a
                  href="tel:+919343111115"
                  className="font-mono text-xs text-[#E7C65A] hover:underline tabular-nums"
                >
                  {COMPANY_INFO.phone}
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="text-xs text-[#CBD5E1] hover:text-[#E7C65A]"
                >
                  {COMPANY_INFO.email}
                </a>
              </p>
              <p>
                <a
                  href="https://wa.me/919343111115"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-emerald-300 hover:text-emerald-200"
                >
                  WhatsApp Production Desk
                </a>
              </p>
              <p className="pt-1 font-mono text-xs text-[#6C7C96] tabular-nums">
                GSTIN: {COMPANY_INFO.gstin}
              </p>
            </div>
          </div>
        </div>

        <div className="gold-hairline mt-12 opacity-40" />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6C7C96]">
          <p>© {new Date().getFullYear()} White Horse Productions. All rights reserved.</p>
          <p>Bengaluru, Karnataka &nbsp;·&nbsp; Institutional, Corporate &amp; Live Event Production</p>
        </div>
      </div>
    </footer>
  );
};
