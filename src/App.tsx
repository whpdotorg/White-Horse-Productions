/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Suspense, lazy, useCallback, useEffect, useState} from 'react';
import {BlogArticleView} from './components/BlogArticleView.tsx';
import {BlogListView} from './components/BlogListView.tsx';
import {BookingView} from './components/BookingView.tsx';
import {ContactView} from './components/ContactView.tsx';
import {DownloadsView} from './components/DownloadsView.tsx';
import {Footer} from './components/Footer.tsx';
import {GiftingView} from './components/GiftingView.tsx';
import {HomeView} from './components/HomeView.tsx';
import {Navbar} from './components/Navbar.tsx';
import {PortfolioView} from './components/PortfolioView.tsx';
import type {BookingPrefill, PageRoute} from './types.ts';

const AdminApp = lazy(() =>
  import('./admin/AdminApp.tsx').then((mod) => ({default: mod.AdminApp})),
);

type ParsedAppLocation =
  | {kind: 'admin'}
  | {kind: 'blog-list'; categorySlug: string | null}
  | {kind: 'blog-article'; slug: string; previewToken: string | null}
  | {kind: 'page'; page: PageRoute};

const HASH_TO_ROUTE: Record<string, PageRoute> = {
  '#home': 'home',
  '#portfolio': 'portfolio',
  '#gifting': 'gifting',
  '#downloads': 'downloads',
  '#blog': 'blog',
  '#booking': 'booking',
  '#contact': 'contact',
};

const PATH_TO_ROUTE: Record<string, PageRoute> = {
  '/': 'home',
  '/home': 'home',
  '/portfolio': 'portfolio',
  '/gifting': 'gifting',
  '/downloads': 'downloads',
  '/booking': 'booking',
  '/contact': 'contact',
};

function parseCurrentLocation(): ParsedAppLocation {
  const host = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = new URLSearchParams(window.location.search);

  if (
    host.startsWith('admin.') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/login'
  ) {
    return {kind: 'admin'};
  }

  if (pathname === '/blog') {
    return {kind: 'blog-list', categorySlug: null};
  }

  if (pathname.startsWith('/blog/category/')) {
    const catSlug = decodeURIComponent(pathname.slice('/blog/category/'.length));
    return {kind: 'blog-list', categorySlug: catSlug || null};
  }

  if (pathname.startsWith('/blog/')) {
    const slug = decodeURIComponent(pathname.slice('/blog/'.length));
    const previewToken = search.get('preview');
    return {kind: 'blog-article', slug, previewToken};
  }

  const hash = window.location.hash.toLowerCase();
  if (hash === '#blog') {
    return {kind: 'blog-list', categorySlug: null};
  }
  if (HASH_TO_ROUTE[hash]) {
    return {kind: 'page', page: HASH_TO_ROUTE[hash]};
  }

  if (PATH_TO_ROUTE[pathname]) {
    return {kind: 'page', page: PATH_TO_ROUTE[pathname]};
  }

  return {kind: 'page', page: 'home'};
}

export default function App() {
  const [locationState, setLocationState] = useState<ParsedAppLocation>(parseCurrentLocation);
  const [transitioning, setTransitioning] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  useEffect(() => {
    const sync = () => setLocationState(parseCurrentLocation());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const pushAndTransition = useCallback((nextPath: string, nextState: ParsedAppLocation) => {
    setTransitioning(true);
    window.setTimeout(() => {
      window.history.pushState(null, '', nextPath);
      setLocationState(nextState);
      window.scrollTo({top: 0, behavior: 'instant' as ScrollBehavior});
      setTransitioning(false);
    }, 150);
  }, []);

  const currentPage: PageRoute =
    locationState.kind === 'blog-list' || locationState.kind === 'blog-article'
      ? 'blog'
      : locationState.kind === 'page'
        ? locationState.page
        : 'home';

  const navigateTo = useCallback(
    (page: PageRoute) => {
      if (page === 'blog') {
        if (locationState.kind === 'blog-list' && !locationState.categorySlug) {
          window.scrollTo({top: 0, behavior: 'smooth'});
          return;
        }
        pushAndTransition('/blog', {kind: 'blog-list', categorySlug: null});
        return;
      }

      if (locationState.kind === 'page' && locationState.page === page) {
        window.scrollTo({top: 0, behavior: 'smooth'});
        return;
      }

      const nextUrl = page === 'home' ? '/' : `/#${page}`;
      pushAndTransition(nextUrl, {kind: 'page', page});
    },
    [locationState, pushAndTransition],
  );

  const handleBookSimilar = useCallback(
    (prefill: BookingPrefill) => {
      setBookingPrefill(prefill);
      navigateTo('booking');
    },
    [navigateTo],
  );

  const handleOpenArticle = useCallback(
    (slug: string) => {
      pushAndTransition(`/blog/${encodeURIComponent(slug)}`, {
        kind: 'blog-article',
        slug,
        previewToken: null,
      });
    },
    [pushAndTransition],
  );

  const handleSelectCategory = useCallback(
    (categorySlug: string | null = null) => {
      const url = categorySlug
        ? `/blog/category/${encodeURIComponent(categorySlug)}`
        : '/blog';
      pushAndTransition(url, {kind: 'blog-list', categorySlug: categorySlug ?? null});
    },
    [pushAndTransition],
  );

  const handleExitAdmin = useCallback(() => {
    if (window.location.hostname.toLowerCase().startsWith('admin.')) {
      window.location.assign('https://whitehorseproductions.org');
      return;
    }
    pushAndTransition('/', {kind: 'page', page: 'home'});
  }, [pushAndTransition]);

  if (locationState.kind === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#060911] text-sm text-[#A3B1C6]">
            Loading White Horse Productions CMS...
          </div>
        }
      >
        <AdminApp onExitToPublic={handleExitAdmin} />
      </Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#060911] text-[#F4F6FA]">
      <Navbar currentPage={currentPage} onNavigate={navigateTo} />

      <main
        className={`flex-1 transition-all duration-200 ease-out ${
          transitioning ? 'translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {locationState.kind === 'blog-list' && (
          <BlogListView
            initialCategorySlug={locationState.categorySlug}
            onOpenArticle={handleOpenArticle}
            onSelectCategory={handleSelectCategory}
          />
        )}
        {locationState.kind === 'blog-article' && (
          <BlogArticleView
            slug={locationState.slug}
            previewToken={locationState.previewToken}
            onBackToBlog={handleSelectCategory}
            onOpenArticle={handleOpenArticle}
            onNavigate={navigateTo}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'home' && (
          <HomeView onNavigate={navigateTo} onBookSimilar={handleBookSimilar} />
        )}
        {locationState.kind === 'page' && locationState.page === 'portfolio' && (
          <PortfolioView onBookSimilar={handleBookSimilar} />
        )}
        {locationState.kind === 'page' && locationState.page === 'gifting' && <GiftingView />}
        {locationState.kind === 'page' && locationState.page === 'downloads' && <DownloadsView />}
        {locationState.kind === 'page' && locationState.page === 'booking' && (
          <BookingView
            prefill={bookingPrefill}
            onClearPrefill={() => setBookingPrefill(null)}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'contact' && <ContactView />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
