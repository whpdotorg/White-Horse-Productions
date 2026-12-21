import React, {useState} from 'react';
import {Instagram, Menu, X, Youtube} from 'lucide-react';
import type {PageRoute} from '../types.ts';
import {BrandLogo} from './BrandLogo.tsx';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

const NAV_ITEMS: {id: PageRoute; href: string; label: string}[] = [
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

export const Navbar: React.FC<NavbarProps> = ({currentPage, onNavigate}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (
    e: React.MouseEvent<HTMLAnchorElement>,
    page: PageRoute,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1b2844]/90 bg-[#060911]/90 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 md:gap-8 lg:px-10">
        {/* Zone 1: Centered on mobile, left-aligned on tablet/desktop */}
        <a
          href="/"
          onClick={(e) => handleSelect(e, 'home')}
          aria-label="White Horse Productions — Home"
          className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 shrink-0 items-center py-1 transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] md:static md:translate-x-0 md:translate-y-0"
        >
          <BrandLogo variant="full" size="header" priority />
        </a>

        {/* Zone 2: Clean URL single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleSelect(e, item.id)}
                className={`relative py-2 text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#E7C65A]' : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 bottom-0 left-0 h-[1.5px] bg-[#D4AF37] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Social icons + mobile drawer button */}
        <div className="ml-auto flex items-center gap-2 shrink-0 sm:gap-2.5 md:ml-0">
          <div className="hidden items-center gap-2 sm:flex">
            {SOCIAL_LINKS.map(({name, href, Icon}) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`White Horse Productions on ${name}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#0b1120] text-[#CBD5E1] transition-colors duration-200 hover:border-[#D4AF37]/60 hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#0b1120] text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1b2844] bg-[#070b14] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleSelect(e, item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#10192e] text-[#E7C65A]'
                      : 'text-[#A3B1C6] hover:bg-[#0b1120] hover:text-[#F4F6FA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#D4AF37]">Active</span>}
                </a>
              );
            })}
            <div className="mt-3 flex items-center gap-2.5 border-t border-[#1b2844] pt-3">
              {SOCIAL_LINKS.map(({name, href, Icon}) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`White Horse Productions on ${name}`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#1d2b48] bg-[#0b1120] px-4 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/60 hover:text-[#E7C65A]"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{name}</span>
                </a>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-center border-t border-[#1b2844]/70 pt-4">
              <a
                href="/"
                onClick={(e) => handleSelect(e, 'home')}
                aria-label="White Horse Productions — Home"
                className="inline-flex items-center rounded p-1 transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
              >
                <BrandLogo variant="full" size="header-mobile" />
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
