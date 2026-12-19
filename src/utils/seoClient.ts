export function applyClientMeta(meta: {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  document.title = meta.title;

  const setMeta = (selector: string, attrName: string, attrVal: string, content: string) => {
    let el = document.head.querySelector(selector) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  const origin = window.location.origin;
  const cleanPath = meta.canonicalPath.startsWith('/') ? meta.canonicalPath : `/${meta.canonicalPath}`;
  const canonicalHref = `${origin}${cleanPath === '/' ? '' : cleanPath}`;

  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalHref);

  if (meta.ogImage) {
    const absImage = meta.ogImage.startsWith('http') ? meta.ogImage : `${origin}${meta.ogImage}`;
    setMeta('meta[property="og:image"]', 'property', 'og:image', absImage);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImage);
  }

  let canonicalLink = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalHref);
}

export const STATIC_ROUTE_META: Record<
  string,
  {title: string; description: string; canonicalPath: string; ogImage: string}
> = {
  home: {
    title: 'White Horse Productions — Event Management & Production Studio',
    description:
      'Premier event management and turnkey production studio in Bengaluru executing government summits, corporate events, international MICE, brand launches, and live concerts.',
    canonicalPath: '/',
    ogImage: '/assets/brochure/akamai_summit.jpg',
  },
  about: {
    title: 'About Us — White Horse Productions Bengaluru',
    description:
      'Discover the story behind White Horse Productions in Bengaluru — our philosophy, founder Akshay, and the dedicated team bringing events to life.',
    canonicalPath: '/about',
    ogImage: '/assets/brochure/credai_conclave.jpg',
  },
  services: {
    title: 'What We Do — Event Management & Production Services | White Horse Productions',
    description:
      'Complete event management and production solutions including artist management, brand identity, LED display and AV, technical execution, pyrotechnics, video production, hospitality, logistics, and weddings.',
    canonicalPath: '/services',
    ogImage: '/assets/services/event-management.jpg',
  },
  contact: {
    title: 'Contact & Event Enquiries — White Horse Productions',
    description:
      'Connect with our Cunningham Road, Bengaluru studio for government, corporate, or large-scale event production enquiries, venue planning, and proposals.',
    canonicalPath: '/contact',
    ogImage: '/assets/brochure/akamai_summit.jpg',
  },
  gifting: {
    title: 'Corporate Gifting & Custom Hampers — White Horse Productions',
    description:
      'Bespoke executive hampers, sustainable bamboo and cork delegate sets, and festive copperware gifting tailored for corporate conferences and VIP guests.',
    canonicalPath: '/gifting',
    ogImage: '/assets/brochure/gifting/executive_hamper.jpg',
  },
  downloads: {
    title: 'Company Brochure & Report Books — White Horse Productions',
    description:
      'Download the official White Horse Productions 32-page capabilities brochure, corporate stage report books, and international MICE operations dossier.',
    canonicalPath: '/downloads',
    ogImage: '/assets/brochure/covers/cover_1.jpg',
  },
  booking: {
    title: 'Consultation & Date Hold Booking — White Horse Productions',
    description:
      'Schedule a production consultation and reserve an event window with the White Horse Productions Bengaluru studio team.',
    canonicalPath: '/booking',
    ogImage: '/assets/brochure/akamai_summit.jpg',
  },
};
