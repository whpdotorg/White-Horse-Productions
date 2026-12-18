import {SERVICES_CATALOG, type ServiceItem} from '../src/data/services.ts';
import {escapeHtml, extractPlainTextFromTipTap, safeJsonLd} from './security.ts';
import type {
  BlogSettings,
  CategoryRecord,
  PortfolioProjectRecord,
  PostRecord,
} from './types.ts';

export interface PageMetaInput {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robots?: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  author?: string;
  section?: string;
  jsonLd?: unknown[];
}

export function resolveAbsoluteUrl(siteUrl: string, pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const base = siteUrl.replace(/\/+$/, '');
  const rel = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${rel}`;
}

function buildOrganizationSchema(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'EventVenue',
    '@id': `${siteUrl}/#organization`,
    additionalType: 'https://schema.org/ProfessionalService',
    name: 'White Horse Productions',
    url: siteUrl,
    telephone: '+91-93431-11115',
    email: 'whitehorseproductions@gmail.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Ground Floor, KSCMF Guest House Building, #8 Cunningham Road',
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      addressCountry: 'IN',
    },
    areaServed: ['Bengaluru', 'India', 'Singapore', 'Dubai', 'Sri Lanka', 'Thailand', 'Europe', 'United Kingdom', 'Malaysia', 'Bhutan'],
  };
}

export function buildStaticPageMeta(
  siteUrl: string,
  pageKey:
    | 'home'
    | 'about'
    | 'services'
    | 'portfolio'
    | 'contact'
    | 'gifting'
    | 'downloads'
    | 'booking',
): PageMetaInput {
  const defaultImg = resolveAbsoluteUrl(siteUrl, '/assets/brochure/akamai_summit.jpg');
  const map: Record<
    typeof pageKey,
    {
      path: string;
      title: string;
      description: string;
      ogImage?: string;
    }
  > = {
    home: {
      path: '/',
      title: 'White Horse Productions — Event Management & Production Studio',
      description:
        'Premier event management and turnkey production studio in Bengaluru executing government summits, corporate events, international MICE, brand launches, and live concerts.',
      ogImage: '/assets/brochure/akamai_summit.jpg',
    },
    about: {
      path: '/about',
      title: 'About Us — White Horse Productions Bengaluru',
      description:
        'Learn about White Horse Productions, our vision, 5-stage execution methodology, dedicated transport & venue divisions, and institutional event capabilities.',
      ogImage: '/assets/brochure/credai_conclave.jpg',
    },
    services: {
      path: '/services',
      title: 'Event Production & Management Services — White Horse Productions',
      description:
        'Government events, corporate summits, international MICE, LED stage production, audio and lighting, brand activations, and award galas under one roof.',
      ogImage: '/assets/brochure/oppo_luminous_launch.jpg',
    },
    portfolio: {
      path: '/portfolio',
      title: 'Completed Events & Production Portfolio — White Horse Productions',
      description:
        'Explore completed government conclaves, corporate leadership summits, brand launches, and outdoor concerts engineered by White Horse Productions.',
      ogImage: '/assets/brochure/oppo_gratitude_meet.jpg',
    },
    contact: {
      path: '/contact',
      title: 'Contact & Event Enquiries — White Horse Productions',
      description:
        'Connect with our Cunningham Road, Bengaluru studio for government, corporate, or large-scale event production enquiries, venue planning, and proposals.',
      ogImage: '/assets/brochure/akamai_summit.jpg',
    },
    gifting: {
      path: '/gifting',
      title: 'Corporate Gifting & Custom Hampers — White Horse Productions',
      description:
        'Bespoke executive hampers, sustainable bamboo and cork delegate sets, and festive copperware gifting tailored for corporate conferences and VIP guests.',
      ogImage: '/assets/brochure/gifting/executive_hamper.jpg',
    },
    downloads: {
      path: '/downloads',
      title: 'Company Brochure & Report Books — White Horse Productions',
      description:
        'Download the official White Horse Productions 32-page capabilities brochure, corporate stage report books, and international MICE operations dossier.',
      ogImage: '/assets/brochure/covers/cover_1.jpg',
    },
    booking: {
      path: '/booking',
      title: 'Consultation & Date Hold Booking — White Horse Productions',
      description:
        'Schedule a production consultation and reserve an event window with the White Horse Productions Bengaluru studio team.',
      ogImage: '/assets/brochure/akamai_summit.jpg',
    },
  };

  const entry = map[pageKey];
  const canonicalUrl = resolveAbsoluteUrl(siteUrl, entry.path);
  return {
    title: entry.title,
    description: entry.description,
    canonicalUrl,
    ogType: 'website',
    ogTitle: entry.title,
    ogDescription: entry.description,
    ogImage: entry.ogImage ? resolveAbsoluteUrl(siteUrl, entry.ogImage) : defaultImg,
    robots: 'index, follow',
    jsonLd: [
      pageKey === 'home' || pageKey === 'about' || pageKey === 'contact'
        ? buildOrganizationSchema(siteUrl)
        : {
            '@context': 'https://schema.org',
            '@type': pageKey === 'portfolio' ? 'CollectionPage' : 'WebPage',
            name: entry.title,
            description: entry.description,
            url: canonicalUrl,
          },
    ],
  };
}

export function buildServiceDetailMeta(siteUrl: string, service: ServiceItem): PageMetaInput {
  const canonicalUrl = resolveAbsoluteUrl(siteUrl, `/services/${service.slug}`);
  const title = `${service.title} — White Horse Productions`;
  return {
    title,
    description: service.summary,
    canonicalUrl,
    ogType: 'website',
    ogTitle: title,
    ogDescription: service.summary,
    ogImage: resolveAbsoluteUrl(siteUrl, service.image),
    robots: 'index, follow',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.title,
        description: service.summary,
        provider: {
          '@type': 'Organization',
          name: 'White Horse Productions',
          url: siteUrl,
        },
        url: canonicalUrl,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: resolveAbsoluteUrl(siteUrl, '/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Services',
            item: resolveAbsoluteUrl(siteUrl, '/services'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: service.shortTitle,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };
}

export function buildPortfolioProjectMeta(
  siteUrl: string,
  project: PortfolioProjectRecord,
  isPreview: boolean,
): PageMetaInput {
  const projectUrl = resolveAbsoluteUrl(siteUrl, `/portfolio/${project.slug}`);
  const title = (project.seo_title || `${project.title} — White Horse Productions`).trim();
  const description = (project.seo_description || project.summary).trim();
  const ogImage = resolveAbsoluteUrl(
    siteUrl,
    project.featured_image?.url || '/assets/brochure/akamai_summit.jpg',
  );
  const robots =
    isPreview || project.status !== 'published' ? 'noindex, nofollow' : 'index, follow';

  return {
    title,
    description,
    canonicalUrl: projectUrl,
    ogType: 'article',
    ogTitle: title,
    ogDescription: description,
    ogImage,
    robots,
    modifiedTime: project.updated_at,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.title,
        description,
        image: ogImage,
        locationCreated: project.location,
        creator: {
          '@type': 'Organization',
          name: 'White Horse Productions',
          url: siteUrl,
        },
        url: projectUrl,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: resolveAbsoluteUrl(siteUrl, '/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Portfolio',
            item: resolveAbsoluteUrl(siteUrl, '/portfolio'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: project.title,
            item: projectUrl,
          },
        ],
      },
    ],
  };
}

export function buildBlogIndexMeta(
  siteUrl: string,
  settings: BlogSettings,
  category?: CategoryRecord | null,
): PageMetaInput {
  const baseTitle = settings.blog_title || 'White Horse Productions Blog';
  const title = category
    ? `${category.name} — ${baseTitle}`
    : `${baseTitle} — White Horse Productions`;
  const description = category?.description || settings.blog_description;
  const canonicalUrl = category
    ? resolveAbsoluteUrl(siteUrl, `/blog/category/${category.slug}`)
    : resolveAbsoluteUrl(siteUrl, '/blog');
  const defaultOgImage = resolveAbsoluteUrl(siteUrl, '/assets/brochure/akamai_summit.jpg');

  const jsonLd: unknown[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: baseTitle,
      description,
      url: canonicalUrl,
      publisher: {
        '@type': 'Organization',
        name: 'White Horse Productions',
        url: siteUrl,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: resolveAbsoluteUrl(siteUrl, '/'),
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: resolveAbsoluteUrl(siteUrl, '/blog'),
        },
        ...(category
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: category.name,
                item: canonicalUrl,
              },
            ]
          : []),
      ],
    },
  ];

  return {
    title,
    description,
    canonicalUrl,
    ogType: 'website',
    ogTitle: title,
    ogDescription: description,
    ogImage: defaultOgImage,
    robots: 'index, follow',
    jsonLd,
  };
}

export function buildArticleMeta(
  siteUrl: string,
  post: PostRecord,
  isPreview: boolean,
): PageMetaInput {
  const articleUrl = resolveAbsoluteUrl(siteUrl, `/blog/${post.slug}`);
  const canonicalUrl = post.canonical_url ? post.canonical_url : articleUrl;

  const title = (post.seo_title || `${post.title} — White Horse Productions`).trim();
  const fallbackExcerpt =
    post.excerpt || extractPlainTextFromTipTap(post.content_json).slice(0, 155);
  const description = (post.seo_description || fallbackExcerpt).trim();
  const ogTitle = (post.og_title || post.seo_title || post.title).trim();
  const ogDescription = (post.og_description || description).trim();

  const rawOgImage =
    post.og_image?.url || post.featured_image?.url || '/assets/brochure/akamai_summit.jpg';
  const ogImage = resolveAbsoluteUrl(siteUrl, rawOgImage);

  const robots =
    isPreview || !post.allow_indexing || post.status !== 'published'
      ? 'noindex, nofollow'
      : 'index, follow';

  const primaryCategory = post.categories[0]?.name || 'Event Production';
  const jsonLd: unknown[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      image: ogImage ? [ogImage] : undefined,
      datePublished: post.published_at || post.created_at,
      dateModified: post.updated_at,
      author: {
        '@type': 'Organization',
        name: post.author || 'White Horse Productions',
      },
      publisher: {
        '@type': 'Organization',
        name: 'White Horse Productions',
        url: siteUrl,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      articleSection: primaryCategory,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: resolveAbsoluteUrl(siteUrl, '/'),
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: resolveAbsoluteUrl(siteUrl, '/blog'),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: post.title,
          item: articleUrl,
        },
      ],
    },
  ];

  return {
    title,
    description,
    canonicalUrl,
    ogType: 'article',
    ogTitle,
    ogDescription,
    ogImage,
    robots,
    publishedTime: post.published_at,
    modifiedTime: post.updated_at,
    author: post.author,
    section: primaryCategory,
    jsonLd,
  };
}

export function injectMetaIntoHtml(html: string, meta: PageMetaInput): string {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeCanonical = escapeHtml(meta.canonicalUrl);
  const safeOgTitle = escapeHtml(meta.ogTitle || meta.title);
  const safeOgDesc = escapeHtml(meta.ogDescription || meta.description);
  const safeOgImage = meta.ogImage ? escapeHtml(meta.ogImage) : '';
  const safeRobots = escapeHtml(meta.robots || 'index, follow');

  // Strip existing managed tags so SSR metadata never duplicates
  const updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+[^>]*name=["']description["'][^>]*>/gi, '')
    .replace(/<meta\s+[^>]*name=["']robots["'][^>]*>/gi, '')
    .replace(/<meta\s+[^>]*property=["']og:[^"']+["'][^>]*>/gi, '')
    .replace(/<meta\s+[^>]*property=["']article:[^"']+["'][^>]*>/gi, '')
    .replace(/<meta\s+[^>]*name=["']twitter:[^"']+["'][^>]*>/gi, '')
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi, '');

  const tags: string[] = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta name="robots" content="${safeRobots}" />`,
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:title" content="${safeOgTitle}" />`,
    `<meta property="og:description" content="${safeOgDesc}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    `<meta property="og:site_name" content="White Horse Productions" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeOgTitle}" />`,
    `<meta name="twitter:description" content="${safeOgDesc}" />`,
  ];

  if (safeOgImage) {
    tags.push(`<meta property="og:image" content="${safeOgImage}" />`);
    tags.push(`<meta name="twitter:image" content="${safeOgImage}" />`);
  }

  if (meta.ogType === 'article') {
    if (meta.publishedTime) {
      tags.push(
        `<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />`,
      );
    }
    if (meta.modifiedTime) {
      tags.push(
        `<meta property="article:modified_time" content="${escapeHtml(meta.modifiedTime)}" />`,
      );
    }
    if (meta.author) {
      tags.push(`<meta property="article:author" content="${escapeHtml(meta.author)}" />`);
    }
    if (meta.section) {
      tags.push(`<meta property="article:section" content="${escapeHtml(meta.section)}" />`);
    }
  }

  if (meta.jsonLd && meta.jsonLd.length > 0) {
    for (const block of meta.jsonLd) {
      tags.push(`<script type="application/ld+json">${safeJsonLd(block)}</script>`);
    }
  }

  const headBlock = `\n    ${tags.join('\n    ')}\n  </head>`;
  if (/<\/head>/i.test(updated)) {
    return updated.replace(/<\/head>/i, headBlock);
  }
  return `${tags.join('\n')}\n${updated}`;
}

export function buildSitemapXml(
  siteUrl: string,
  posts: Array<{slug: string; updated_at: string; published_at: string | null}>,
  categories: Array<{slug: string; created_at: string}>,
  projects: Array<{slug: string; updated_at: string}> = [],
): string {
  const base = siteUrl.replace(/\/+$/, '');
  const staticUrls = [
    '/',
    '/about',
    '/services',
    '/portfolio',
    '/blog',
    '/contact',
    '/gifting',
    '/downloads',
    '/booking',
  ];

  const entries: string[] = staticUrls.map(
    (path) => `  <url>
    <loc>${escapeHtml(`${base}${path === '/' ? '' : path}`)}</loc>
    <changefreq>${path === '/blog' ? 'daily' : 'weekly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path === '/services' || path === '/portfolio' || path === '/blog' ? '0.9' : '0.8'}</priority>
  </url>`,
  );

  for (const service of SERVICES_CATALOG) {
    entries.push(`  <url>
    <loc>${escapeHtml(`${base}/services/${service.slug}`)}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  for (const proj of projects) {
    const lastmod = (proj.updated_at || new Date().toISOString()).split('T')[0];
    entries.push(`  <url>
    <loc>${escapeHtml(`${base}/portfolio/${proj.slug}`)}</loc>
    <lastmod>${escapeHtml(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  for (const cat of categories) {
    entries.push(`  <url>
    <loc>${escapeHtml(`${base}/blog/category/${cat.slug}`)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`);
  }

  for (const post of posts) {
    const lastmod = (post.updated_at || post.published_at || new Date().toISOString()).split('T')[0];
    entries.push(`  <url>
    <loc>${escapeHtml(`${base}/blog/${post.slug}`)}</loc>
    <lastmod>${escapeHtml(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`;
}
