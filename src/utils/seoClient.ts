export const DEFAULT_OG_IMAGE_PATH = '/assets/brand/white-horse-og.png';
export const DEFAULT_OG_IMAGE_ALT = 'White Horse Productions official logo.';
export const DEFAULT_OG_IMAGE_TYPE = 'image/png';
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;

export function applyClientMeta(meta: {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogImageAlt?: string;
  ogImageType?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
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

  const removeMeta = (selector: string) => {
    const el = document.head.querySelector(selector);
    if (el) el.remove();
  };

  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  const origin = window.location.origin;
  const cleanPath = meta.canonicalPath.startsWith('/') ? meta.canonicalPath : `/${meta.canonicalPath}`;
  const canonicalHref = `${origin}${cleanPath === '/' ? '/' : cleanPath}`;

  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalHref);

  const usingDefault = !meta.ogImage;
  const rawImg = meta.ogImage || DEFAULT_OG_IMAGE_PATH;
  const absImage = rawImg.startsWith('http') ? rawImg : `${origin}${rawImg}`;
  const imgAlt = meta.ogImageAlt || (usingDefault ? DEFAULT_OG_IMAGE_ALT : meta.title);
  const imgType = usingDefault ? DEFAULT_OG_IMAGE_TYPE : meta.ogImageType;
  const imgWidth = usingDefault ? DEFAULT_OG_IMAGE_WIDTH : meta.ogImageWidth;
  const imgHeight = usingDefault ? DEFAULT_OG_IMAGE_HEIGHT : meta.ogImageHeight;

  setMeta('meta[property="og:image"]', 'property', 'og:image', absImage);
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImage);
  setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', imgAlt);
  setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', imgAlt);

  if (absImage.startsWith('https://')) {
    setMeta('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', absImage);
  } else {
    removeMeta('meta[property="og:image:secure_url"]');
  }

  if (imgType) {
    setMeta('meta[property="og:image:type"]', 'property', 'og:image:type', imgType);
  } else {
    removeMeta('meta[property="og:image:type"]');
  }

  if (imgWidth && imgWidth > 0) {
    setMeta('meta[property="og:image:width"]', 'property', 'og:image:width', String(imgWidth));
  } else {
    removeMeta('meta[property="og:image:width"]');
  }

  if (imgHeight && imgHeight > 0) {
    setMeta('meta[property="og:image:height"]', 'property', 'og:image:height', String(imgHeight));
  } else {
    removeMeta('meta[property="og:image:height"]');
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
  {title: string; description: string; canonicalPath: string}
> = {
  home: {
    title: 'White Horse Productions | Event Management & Production',
    description:
      'Premier event management and production services for government, corporate and institutional events.',
    canonicalPath: '/',
  },
  about: {
    title: 'About Us | White Horse Productions',
    description:
      'White Horse Productions is a Bengaluru-based event management and production company delivering corporate, government and large-scale experiences with creativity and precision.',
    canonicalPath: '/about',
  },
  services: {
    title: 'What We Do — Event Management & Production Services | White Horse Productions',
    description:
      'Complete event management and production solutions including corporate gifting, artist management, brand identity, LED display and AV, technical execution, pyrotechnics, video production, hospitality, and logistics.',
    canonicalPath: '/services',
  },
  contact: {
    title: 'Contact & Event Enquiries — White Horse Productions',
    description:
      'Connect with our Cunningham Road, Bengaluru studio for government, corporate, or large-scale event production enquiries, venue planning, and proposals.',
    canonicalPath: '/contact',
  },
  gifting: {
    title: 'Corporate Gifting & Custom Hampers — White Horse Productions',
    description:
      'Bespoke executive hampers, sustainable bamboo and cork delegate sets, and festive copperware gifting tailored for corporate conferences and VIP guests.',
    canonicalPath: '/gifting',
  },
  booking: {
    title: 'Consultation & Date Hold Booking — White Horse Productions',
    description:
      'Schedule a production consultation and reserve an event window with the White Horse Productions Bengaluru studio team.',
    canonicalPath: '/booking',
  },
};
