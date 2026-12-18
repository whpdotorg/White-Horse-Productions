/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useState} from 'react';
import {BookingView} from './components/BookingView.tsx';
import {ContactView} from './components/ContactView.tsx';
import {DownloadsView} from './components/DownloadsView.tsx';
import {Footer} from './components/Footer.tsx';
import {GiftingView} from './components/GiftingView.tsx';
import {HomeView} from './components/HomeView.tsx';
import {Navbar} from './components/Navbar.tsx';
import {PortfolioView} from './components/PortfolioView.tsx';
import type {BookingPrefill, PageRoute} from './types.ts';

const HASH_TO_ROUTE: Record<string, PageRoute> = {
  '#home': 'home',
  '#portfolio': 'portfolio',
  '#gifting': 'gifting',
  '#downloads': 'downloads',
  '#booking': 'booking',
  '#contact': 'contact',
};

function readInitialRoute(): PageRoute {
  const hash = window.location.hash.toLowerCase();
  return HASH_TO_ROUTE[hash] ?? 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(readInitialRoute);
  const [transitioning, setTransitioning] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = readInitialRoute();
      setCurrentPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback(
    (page: PageRoute) => {
      if (page === currentPage) {
        window.scrollTo({top: 0, behavior: 'smooth'});
        return;
      }

      setTransitioning(true);
      window.setTimeout(() => {
        setCurrentPage(page);
        window.history.replaceState(null, '', page === 'home' ? '#home' : `#${page}`);
        window.scrollTo({top: 0, behavior: 'instant' as ScrollBehavior});
        setTransitioning(false);
      }, 150);
    },
    [currentPage],
  );

  const handleBookSimilar = useCallback(
    (prefill: BookingPrefill) => {
      setBookingPrefill(prefill);
      navigateTo('booking');
    },
    [navigateTo],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#060911] text-[#F4F6FA]">
      <Navbar currentPage={currentPage} onNavigate={navigateTo} />

      <main
        className={`flex-1 transition-all duration-200 ease-out ${
          transitioning ? 'translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {currentPage === 'home' && (
          <HomeView onNavigate={navigateTo} onBookSimilar={handleBookSimilar} />
        )}
        {currentPage === 'portfolio' && (
          <PortfolioView onBookSimilar={handleBookSimilar} />
        )}
        {currentPage === 'gifting' && <GiftingView />}
        {currentPage === 'downloads' && <DownloadsView />}
        {currentPage === 'booking' && (
          <BookingView
            prefill={bookingPrefill}
            onClearPrefill={() => setBookingPrefill(null)}
          />
        )}
        {currentPage === 'contact' && <ContactView />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
