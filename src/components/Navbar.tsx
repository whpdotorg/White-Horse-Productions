import React, {useState} from 'react';
import {Menu, X} from 'lucide-react';
import type {PageRoute} from '../types.ts';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

const NAV_ITEMS: {id: PageRoute; label: string}[] = [
  {id: 'home', label: 'Home'},
  {id: 'portfolio', label: 'Portfolio'},
  {id: 'gifting', label: 'Gifting'},
  {id: 'downloads', label: 'Downloads'},
  {id: 'blog', label: 'Journal'},
  {id: 'contact', label: 'Contact'},
];

export const Navbar: React.FC<NavbarProps> = ({currentPage, onNavigate}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageRoute) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1b2844]/90 bg-[#060911]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#F4F6FA] transition-colors hover:text-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 sm:text-2xl"
        >
          White Horse Productions
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#E7C65A]'
                    : 'text-[#A3B1C6] hover:text-[#F4F6FA]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 bottom-0 left-0 h-[1.5px] bg-[#D4AF37] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('booking')}
            className="hidden min-h-[40px] items-center justify-center rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold tracking-wide text-[#060911] transition-all duration-200 hover:bg-[#E7C65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap shrink-0 sm:inline-flex"
          >
            Reserve Date
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#1d2b48] bg-[#0b1120] text-[#F4F6FA] transition-colors hover:border-[#D4AF37]/50 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1b2844] bg-[#070b14] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#10192e] text-[#E7C65A]'
                      : 'text-[#A3B1C6] hover:bg-[#0b1120] hover:text-[#F4F6FA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#D4AF37]">Active</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('booking')}
              className="mt-3 flex min-h-[44px] items-center justify-center rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#060911]"
            >
              Reserve Date
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
