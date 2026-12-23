/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Suspense, lazy, useCallback, useEffect, useRef, useState} from 'react';
import type {PostRecord} from '../worker/types.ts';
import {BlogListView} from './components/BlogListView.tsx';
import {BookingView} from './components/BookingView.tsx';
import {BrandLogo} from './components/BrandLogo.tsx';
import {ContactView} from './components/ContactView.tsx';
import {Footer} from './components/Footer.tsx';
import {GiftingView} from './components/GiftingView.tsx';
import {HomeView} from './components/HomeView.tsx';
import {Navbar} from './components/Navbar.tsx';
import {NotFoundView} from './components/NotFoundView.tsx';
import {ProjectViewer} from './components/ProjectViewer.tsx';
import {ServiceDetailView} from './components/ServiceDetailView.tsx';
import {ServicesView} from './components/ServicesView.tsx';
import type {BookingPrefill, ContactPrefill, PageRoute} from './types.ts';
import {applyClientMeta, STATIC_ROUTE_META} from './utils/seoClient.ts';

const AdminApp = lazy(() =>
  import('./admin/AdminApp.tsx').then((mod) => ({default: mod.AdminApp})),
);

type ParsedAppLocation =
  | {kind: 'admin'}
  | {kind: 'blog-list'; categorySlug: string | null}
  | {kind: 'blog-article'; slug: string; previewToken: string | null}
  | {kind: 'service-detail'; slug: string; previewToken: string | null}
  | {kind: 'page'; page: PageRoute}
  | {kind: 'not-found'};

const LEGACY_HASH_TO_PATH: Record<string, string> = {
  '#home': '/',
  '#about': '/',
  '#services': '/services',
  '#gifting': '/gifting',
  '#blog': '/works',
  '#works': '/works',
  '#booking': '/booking',
  '#contact': '/contact',
};

const ROUTE_TO_PATH: Record<PageRoute, string> = {
  home: '/',
  services: '/services',
  works: '/works',
  contact: '/contact',
  gifting: '/gifting',
  booking: '/booking',
};

const PATH_TO_ROUTE: Record<string, PageRoute> = {
  '/': 'home',
  '/home': 'home',
  '/services': 'services',
  '/gifting': 'gifting',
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

  if (pathname === '/works' || pathname === '/blog') {
    return {kind: 'blog-list', categorySlug: null};
  }

  if (pathname.startsWith('/works/category/')) {
    const catSlug = decodeURIComponent(pathname.slice('/works/category/'.length));
    return {kind: 'blog-list', categorySlug: catSlug || null};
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
    const previewToken = search.get('preview');
    return slug ? {kind: 'service-detail', slug, previewToken} : {kind: 'not-found'};
  }

  // Honor legacy hash if bookmarked on root
  if (pathname === '/' && window.location.hash) {
    const hashPath = LEGACY_HASH_TO_PATH[window.location.hash.toLowerCase()];
    if (hashPath && hashPath !== '/') {
      if (hashPath === '/works' || hashPath === '/blog') {
        return {kind: 'blog-list', categorySlug: null};
      }
      if (PATH_TO_ROUTE[hashPath]) return {kind: 'page', page: PATH_TO_ROUTE[hashPath]};
    }
  }

  if (pathname === '/about') {
    return {kind: 'page', page: 'home'};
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
  const [cachedProjectPost, setCachedProjectPost] = useState<PostRecord | null>(null);
  const [lastWorksCategorySlug, setLastWorksCategorySlug] = useState<string | null>(() =>
    locationState.kind === 'blog-list' ? locationState.categorySlug : null,
  );
  const savedWorksScrollYRef = useRef<number | null>(null);

  // Clean one-time replacement of legacy /#hash and /blog listing URLs into canonical /works URLs
  useEffect(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    const hash = window.location.hash.toLowerCase();
    const mapped = pathname === '/' && hash ? LEGACY_HASH_TO_PATH[hash] : undefined;
    if (mapped) {
      window.history.replaceState(null, '', mapped);
      setLocationState(parseCurrentLocation());
      return;
    }
    if (pathname === '/about') {
      window.history.replaceState(null, '', `/${window.location.search}`);
      setLocationState(parseCurrentLocation());
      return;
    }
    if (pathname === '/blog') {
      window.history.replaceState(null, '', `/works${window.location.search}`);
      setLocationState(parseCurrentLocation());
      return;
    }
    if (pathname.startsWith('/blog/category/')) {
      const catSlug = pathname.slice('/blog/category/'.length);
      window.history.replaceState(null, '', `/works/category/${catSlug}${window.location.search}`);
      setLocationState(parseCurrentLocation());
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      const next = parseCurrentLocation();
      if (next.kind === 'blog-list') {
        setLastWorksCategorySlug(next.categorySlug);
        setCachedProjectPost(null);
      }
      setLocationState(next);
      if (next.kind === 'blog-list' && savedWorksScrollYRef.current !== null) {
        const y = savedWorksScrollYRef.current;
        savedWorksScrollYRef.current = null;
        window.requestAnimationFrame(() => {
          window.scrollTo({top: y, behavior: 'instant' as ScrollBehavior});
        });
      }
    };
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
      ? 'works'
      : locationState.kind === 'service-detail'
        ? 'services'
        : locationState.kind === 'page'
          ? locationState.page
          : 'home';

  const navigateTo = useCallback(
    (page: PageRoute) => {
      if (page === 'works') {
        if (locationState.kind === 'blog-list' && !locationState.categorySlug) {
          window.scrollTo({top: 0, behavior: 'smooth'});
          return;
        }
        pushAndTransition('/works', {kind: 'blog-list', categorySlug: null});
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
        previewToken: null,
      });
    },
    [pushAndTransition],
  );

  const handleOpenArticle = useCallback(
    (slug: string, cachedPost?: PostRecord | null) => {
      const nextPath = `/blog/${encodeURIComponent(slug)}`;
      const openingFromWorks = locationState.kind === 'blog-list';
      const switchingInsideViewer = locationState.kind === 'blog-article';

      if (openingFromWorks) {
        savedWorksScrollYRef.current = window.scrollY;
        setLastWorksCategorySlug(locationState.categorySlug);
        setCachedProjectPost(cachedPost ?? null);
        window.history.pushState({fromWorksOverlay: true}, '', nextPath);
        setLocationState({kind: 'blog-article', slug, previewToken: null});
        return;
      }

      if (switchingInsideViewer) {
        setCachedProjectPost(cachedPost ?? null);
        const keepOverlayFlag = Boolean(
          (window.history.state as {fromWorksOverlay?: boolean} | null)?.fromWorksOverlay,
        );
        window.history.replaceState(
          keepOverlayFlag ? {fromWorksOverlay: true} : null,
          '',
          nextPath,
        );
        setLocationState({kind: 'blog-article', slug, previewToken: null});
        return;
      }

      // Opening from Home or another non-Works route: mount Works behind the immersive viewer
      savedWorksScrollYRef.current = 0;
      setCachedProjectPost(cachedPost ?? null);
      window.history.pushState(null, '', nextPath);
      setLocationState({kind: 'blog-article', slug, previewToken: null});
    },
    [locationState],
  );

  const handleCloseProjectViewer = useCallback(() => {
    const state = window.history.state as {fromWorksOverlay?: boolean} | null;
    if (state?.fromWorksOverlay) {
      window.history.back();
      return;
    }

    const worksPath = lastWorksCategorySlug
      ? `/works/category/${encodeURIComponent(lastWorksCategorySlug)}`
      : '/works';
    setCachedProjectPost(null);
    window.history.replaceState(null, '', worksPath);
    setLocationState({kind: 'blog-list', categorySlug: lastWorksCategorySlug});
    if (savedWorksScrollYRef.current !== null) {
      const y = savedWorksScrollYRef.current;
      savedWorksScrollYRef.current = null;
      window.requestAnimationFrame(() => {
        window.scrollTo({top: y, behavior: 'instant' as ScrollBehavior});
      });
    }
  }, [lastWorksCategorySlug]);

  const handleSelectCategory = useCallback(
    (categorySlug: string | null = null) => {
      const normalized = categorySlug ?? null;
      setLastWorksCategorySlug(normalized);
      setCachedProjectPost(null);
      const url = normalized
        ? `/works/category/${encodeURIComponent(normalized)}`
        : '/works';
      if (locationState.kind === 'blog-article') {
        savedWorksScrollYRef.current = 0;
        window.history.replaceState(null, '', url);
        setLocationState({kind: 'blog-list', categorySlug: normalized});
        window.scrollTo({top: 0, behavior: 'instant' as ScrollBehavior});
        return;
      }
      pushAndTransition(url, {kind: 'blog-list', categorySlug: normalized});
    },
    [locationState.kind, pushAndTransition],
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
          <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060911] px-6 text-center text-sm text-[#A3B1C6]">
            <BrandLogo variant="full" size="loading" priority />
            <span>Loading CMS...</span>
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
        {(locationState.kind === 'blog-list' || locationState.kind === 'blog-article') && (
          <BlogListView
            initialCategorySlug={
              locationState.kind === 'blog-list'
                ? locationState.categorySlug
                : lastWorksCategorySlug
            }
            viewerOpen={locationState.kind === 'blog-article'}
            onOpenArticle={handleOpenArticle}
            onSelectCategory={handleSelectCategory}
          />
        )}
        {locationState.kind === 'blog-article' && (
          <ProjectViewer
            slug={locationState.slug}
            previewToken={locationState.previewToken}
            initialPost={cachedProjectPost}
            onClose={handleCloseProjectViewer}
            onOpenProject={handleOpenArticle}
            onSelectCategory={handleSelectCategory}
            onNavigate={navigateTo}
          />
        )}
        {locationState.kind === 'service-detail' && (
          <ServiceDetailView
            slug={locationState.slug}
            previewToken={locationState.previewToken}
            onNavigate={navigateTo}
            onOpenService={handleOpenService}
            onEnquire={handleEnquire}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'home' && (
          <HomeView
            onNavigate={navigateTo}
            onEnquire={handleEnquire}
            onOpenService={handleOpenService}
            onOpenArticle={handleOpenArticle}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'services' && (
          <ServicesView
            onOpenService={handleOpenService}
            onNavigate={navigateTo}
            onEnquire={handleEnquire}
          />
        )}
        {locationState.kind === 'page' && locationState.page === 'gifting' && <GiftingView />}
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
