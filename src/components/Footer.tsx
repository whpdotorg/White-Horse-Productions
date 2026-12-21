import React from 'react';
import {Instagram, Youtube} from 'lucide-react';
import {COMPANY_INFO} from '../data/productions.ts';
import type {PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

const EXPLORE_LINKS: {id: PageRoute; href: string; label: string}[] = [
  {id: 'home', href: '/', label: 'Home'},
  {id: 'services', href: '/services', label: 'Services'},
  {id: 'works', href: '/works', label: 'Works'},
  {id: 'about', href: '/about', label: 'About'},
  {id: 'contact', href: '/contact', label: 'Contact'},
];

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/whitehorse_productions/',
    Icon: Instagram,
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/channel/UCkf995i5p46-2IlErLPWrXg',
    Icon: Youtube,
  },
];

const OFFICE_ADDRESS =
  'Ground Floor, KSCMF Guest House Building, #8 Cunningham Road, Bengaluru.';

const focusRingClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]';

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
    <footer className="border-t border-[#1b2844] bg-[#05070e] text-[#A3B1C6]">
      <div className="mx-auto max-w-7xl px-5 pt-10 pb-8 min-[400px]:px-6 min-[600px]:px-8 min-[600px]:pt-12 min-[600px]:pb-9 min-[1025px]:px-10 min-[1025px]:pt-14">
        {/*
          Mobile (<600px): Single-column stacked (Brand → Explore → Bengaluru Office)
          Tablet (600px–1024px): Two balanced columns (Brand | Explore + Bengaluru Office)
          Desktop (>1024px): Three balanced columns (Brand | Explore | Bengaluru Office)
        */}
        <div className="flex flex-col min-[600px]:grid min-[600px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] min-[600px]:gap-x-10 min-[600px]:gap-y-8 min-[1025px]:grid-cols-[minmax(0,1.55fr)_minmax(140px,0.7fr)_minmax(0,1.3fr)] min-[1025px]:gap-x-12">
          {/* Column 1: Brand */}
          <div className="min-w-0">
            <a
              href="/"
              onClick={(e) => handleLink(e, 'home')}
              aria-label="White Horse Productions — Home"
              className={`inline-flex items-center rounded transition-opacity duration-200 hover:opacity-90 ${focusRingClass}`}
            >
              <BrandLogo
                variant="full"
                size="footer"
                className="!h-14 min-[600px]:!h-16 min-[1025px]:!h-[72px]"
              />
            </a>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#A3B1C6]">
              Government summits, corporate conferences, international MICE, architectural stages,
              brand launches and live event production.
            </p>

            <p className="mt-3 max-w-md font-display text-base italic tracking-wide text-[#E7C65A]/90 min-[600px]:text-[17px]">
              {COMPANY_INFO.tagline}
            </p>

            <div className="mt-5 flex items-center gap-3">
              {SOCIAL_LINKS.map(({name, href, Icon}) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`White Horse Productions on ${name}`}
                  title={name}
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#0b1120] text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A] min-[1025px]:h-10 min-[1025px]:w-10 ${focusRingClass}`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Right wrapper becomes display:contents on desktop so Explore & Bengaluru Office form columns 2 & 3 */}
          <div className="mt-7 flex flex-col border-t border-[#1b2844]/80 pt-7 min-[600px]:mt-0 min-[600px]:border-t-0 min-[600px]:pt-1 min-[1025px]:contents">
            {/* Column 2: Explore */}
            <nav
              aria-label="Footer navigation"
              className="min-w-0 min-[1025px]:pt-1"
            >
              <h2 className="font-display text-lg font-semibold tracking-wide text-[#F4F6FA]">
                Explore
              </h2>
              <ul className="mt-2.5 flex flex-col min-[600px]:mt-3 min-[600px]:grid min-[600px]:grid-cols-2 min-[600px]:gap-x-4 min-[1025px]:flex min-[1025px]:flex-col min-[1025px]:gap-0">
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      onClick={(e) => handleLink(e, link.id)}
                      className={`inline-flex min-h-[44px] w-full items-center rounded text-sm text-[#A3B1C6] transition-colors hover:text-[#E7C65A] min-[1025px]:min-h-[34px] min-[1025px]:w-auto ${focusRingClass}`}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Column 3: Bengaluru Office */}
            <section
              aria-labelledby="footer-bengaluru-office-heading"
              className="mt-7 min-w-0 border-t border-[#1b2844]/80 pt-7 min-[600px]:mt-6 min-[600px]:pt-6 min-[1025px]:mt-0 min-[1025px]:border-t-0 min-[1025px]:pt-1"
            >
              <h2
                id="footer-bengaluru-office-heading"
                className="font-display text-lg font-semibold tracking-wide text-[#F4F6FA]"
              >
                Bengaluru Office
              </h2>

              <address className="mt-3 not-italic text-sm">
                <p className="max-w-sm leading-relaxed text-[#CBD5E1]">
                  {OFFICE_ADDRESS}
                </p>

                <div className="mt-3 flex flex-col items-start gap-1">
                  <a
                    href="tel:+919343111115"
                    className={`inline-flex min-h-[44px] items-center rounded font-mono text-[13px] text-[#E7C65A] transition-colors hover:text-[#F4F6FA] hover:underline tabular-nums min-[1025px]:min-h-[30px] ${focusRingClass}`}
                  >
                    {COMPANY_INFO.phone}
                  </a>

                  {COMPANY_INFO.emails.map((addr) => (
                    <a
                      key={addr}
                      href={`mailto:${addr}`}
                      className={`inline-flex min-h-[44px] max-w-full items-center break-all rounded text-[13px] leading-snug text-[#CBD5E1] transition-colors hover:text-[#E7C65A] min-[1025px]:min-h-[30px] ${focusRingClass}`}
                    >
                      {addr}
                    </a>
                  ))}

                  <a
                    href="https://wa.me/919343111115"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[44px] items-center rounded text-[13px] font-medium text-[#CBD5E1] transition-colors hover:text-[#E7C65A] hover:underline min-[1025px]:min-h-[30px] ${focusRingClass}`}
                  >
                    WhatsApp Production Desk
                  </a>
                </div>

                <p className="mt-3 font-mono text-[11px] tracking-wide text-[#6C7C96] tabular-nums">
                  GSTIN: {COMPANY_INFO.gstin}
                </p>
              </address>
            </section>
          </div>
        </div>

        <div className="gold-hairline mt-8 opacity-35 min-[600px]:mt-10" />

        <div className="mt-5 flex flex-col gap-1.5 text-left text-xs leading-relaxed text-[#6C7C96] min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between min-[600px]:gap-4">
          <p className="min-w-0">
            © {new Date().getFullYear()} White Horse Productions. All rights reserved.
          </p>
          <p className="min-w-0 min-[600px]:text-right">
            Bengaluru, Karnataka &nbsp;·&nbsp; Institutional, Corporate &amp; Live Event Production
          </p>
        </div>
      </div>
    </footer>
  );
};
