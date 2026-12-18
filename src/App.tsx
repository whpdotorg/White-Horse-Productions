/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Suspense, lazy, useCallback, useEffect, useState} from 'react';
import {AboutView} from './components/AboutView.tsx';
import {BlogArticleView} from './components/BlogArticleView.tsx';
import {BlogListView} from './components/BlogListView.tsx';
import {BookingView} from './components/BookingView.tsx';
import {ContactView} from './components/ContactView.tsx';
import {DownloadsView} from './components/DownloadsView.tsx';
import {Footer} from './components/Footer.tsx';
import {GiftingView} from './components/GiftingView.tsx';
import {HomeView} from './components/HomeView.tsx';
import {Navbar} from './components/Navbar.tsx';
import {NotFoundView} from './components/NotFoundView.tsx';
import {PortfolioDetailView} from './components/PortfolioDetailView.tsx';
import {PortfolioView} from './components/PortfolioView.tsx';
import {ServiceDetailView} from './components/ServiceDetailView.tsx';
import {ServicesView} from './components/ServicesView.tsx';
import {getServiceBySlug} from './data/services.ts';
import type {BookingPrefill, ContactPrefill, PageRoute} from './types.ts';
import {applyClientMeta, STATIC_ROUTE_META} from './utils/seoClient.ts';

const AdminApp = lazy(() =>
  import('./admin/AdminApp.tsx').then((mod) => ({default: mod.AdminApp})),
);

type ParsedAppLocation =
  | {kind: 'admin'}
  | {kind: 'blog-list'; categorySlug: string | null}
  | {kind: 'blog-article'; slug: string; previewToken: string | null}
  | {kind: 'service-detail'; slug: string}
  | {kind: 'portfolio-detail'; slug: string; previewToken: string | null}
  | {kind: 'page'; page: PageRoute}
  | {kind: 'not-found'};

const LEGACY_HASH_TO_PATH: Record<string, string> = {
  '#home': '/',
  '#about': '/about',
  '#services': '/services',
  '#portfolio': '/portfolio',
  '#gifting': '/gifting',
  '#downloads': '/downloads',
  '#blog': '/blog',
  '#booking': '/booking',
  '#contact': '/contact',
};

const ROUTE_TO_PATH: Record<PageRoute, string> = {
  home: '/',
  about: '/about',
  services: '/services',
  portfolio: '/portfolio',
  blog: '/blog',
  contact: '/contact',
  gifting: '/gifting',
  downloads: '/downloads',
  booking: '/booking',
};

const PATH_TO_ROUTE: Record<string, PageRoute> = {
  '/': 'home',
  '/home': 'home',
  '/about': 'about',
  '/services': 'services',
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
    return slug ? {kind: 'blog-article', slug, previewToken} : {kind: 'not-found'};
  }

  if (pathname.startsWith('/services/')) {
    const slug = decodeURIComponent(pathname.slice('/services/'.length));
    return slug ? {kind: 'service-detail', slug} : {kind: 'not-found'};
  }

  if (pathname.startsWith('/portfolio/')) {
    const slug = decodeURIComponent(pathname.slice('/portfolio/'.length));
    const previewToken = search.get('preview');
    return slug ? {kind: 'portfolio-detail', slug, previewToken} : {kind: 'not-found'};
  }

  // Honor legacy hash if bookmarked on root
  if (pathname === '/' && window.location.hash) {
    const hashPath = LEGACY_HASH_TO_PATH[window.location.hash.toLowerCase()];
    if (hashPath && hashPath !== '/') {
      if (hashPath === '/blog') return {kind: 'blog-list', categorySlug: null};
      if (PATH_TO_ROUTE[hashPath]) return {kind: 'page', page: PATH_TO_ROUTE[hashPath]};
    }
  }

  if (PATH_TO_ROUTE[pathname]) {
    return {kind: 'page', page: PATH_TO_ROUTE[pathname]};
  }

  return {kind: 'not-found'};
}

export default function App() {
  const [locationState, setLocationState] = useState<ParsedAppLocation>(parseCurrentLocation);
  const [transitioning, setTransitioning] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);
  const [contactPrefill, setContactPrefill] = useState<ContactPrefill | null>(null);

  // Clean one-time replacement of any legacy /#hash bookmark into clean History URL
  useEffect(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    const hash = window.location.hash.toLowerCase();
    const mapped = pathname === '/' && hash ? LEGACY_HASH_TO_PATH[hash] : undefined;
    if (mapped) {
      window.history.replaceState(null, '', mapped);
      setLocationState(parseCurrentLocation());
    }
  }, []);

  useEffect(() => {
    const sync = () => setLocationState(parseCurrentLocation());
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
    };
  }, []);

  // Keep document title, meta description, Open Graph, and canonical URL synced on route updates
  useEffect(() => {
    if (locationState.kind === 'page') {
      const meta = STATIC_ROUTE_META[locationState.page];
      if (meta) applyClientMeta(meta);
    } else if (locationState.kind === 'service-detail') {
      const srv = getServiceBySlug(locationState.slug);
      if (srv) {
        applyClientMeta({
          title: `${srv.title} — White Horse Productions`,
          description: srv.summary,
          canonicalPath: `/services/${srv.slug}`,
          ogImage: srv.image,
        });
      }
    } else if (locationState.kind === 'not-found') {
      applyClientMeta({
        title: 'Page Not Found — White Horse Productions',
        description: 'The requested page could not be found on White Horse Productions.',
        canonicalPath: window.location.pathname,
      });
    }
  }, [locationState]);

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
      : locationState.kind === 'service-detail'
        ? 'services'
        : locationState.kind === 'portfolio-detail'
          ? 'portfolio'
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

      const nextUrl = ROUTE_TO_PATH[page] || '/';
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

  const handleEnquire = useCallback(
    (prefill: ContactPrefill) => {
      setContactPrefill(prefill);
      navigateTo('contact');
    },
    [navigateTo],
  );

  const handleOpenService = useCallback(
    (slug: string) => {
      pushAndTransition(`/services/${encodeURIComponent(slug)}`, {
        kind: 'service-detail',
        slug,
      });
    },
    [pushAndTransition],
  );

  const handleOpenProject = useCallback(
    (slug: string) => {
      pushAndTransition(`/portfolio/${encodeURIComponent(slug)}`, {
        kind: 'portfolio-detail',
        slug,
        previewToken: null,
      });
    },
    [pushAndTransition],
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
        {locationState.kind === 'service-detail' && (
          <ServiceDetailView
            slug={locationState.slug}
            onNavigate={navigateTo}
            onOpenService={handleOpenService}
            onOpenProject={handleOpenProject}
            onEnquire={handleEnquire}
          />
        )}
        {locationState.kind === 'portfolio-detail' && (
          <PortfolioDetailView
            slug={locationState.slug}
            previewToken={locationState.previewToken}
            onNavigate={navigateTo}
            onOpenProject={handleOpenProject}
            onOpenService={handleOpenService}
            onEnquire={handleEnquire}
            onBookSimilar={handleBookSimilar}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'home' && (
          <HomeView
            onNavigate={navigateTo}
            onOpenService={handleOpenService}
            onOpenProject={handleOpenProject}
            onEnquire={handleEnquire}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'about' && (
          <AboutView onNavigate={navigateTo} />
        )}
        {locationState.kind === 'page' && locationState.page === 'services' && (
          <ServicesView
            onOpenService={handleOpenService}
            onNavigate={navigateTo}
            onEnquire={handleEnquire}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'portfolio' && (
          <PortfolioView
            onBookSimilar={handleBookSimilar}
            onOpenProject={handleOpenProject}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'gifting' && <GiftingView />}
        {locationState.kind === 'page' && locationState.page === 'downloads' && <DownloadsView />}
        {locationState.kind === 'page' && locationState.page === 'booking' && (
          <BookingView
            prefill={bookingPrefill}
            onClearPrefill={() => setBookingPrefill(null)}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'contact' && (
          <ContactView
            prefill={contactPrefill}
            onClearPrefill={() => setContactPrefill(null)}
          />
        )}
        {locationState.kind === 'not-found' && <NotFoundView onNavigate={navigateTo} />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
