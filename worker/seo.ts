import {escapeHtml, extractPlainTextFromTipTap, safeJsonLd} from './security.ts';
import type {BlogSettings, CategoryRecord, PostRecord} from './types.ts';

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

export function buildBlogIndexMeta(
  siteUrl: string,
  settings: BlogSettings,
  category?: CategoryRecord | null,
): PageMetaInput {
  const baseTitle = settings.blog_title || 'White Horse Productions Journal';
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
          name: 'Journal',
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
  const canonicalUrl = post.canonical_url
    ? post.canonical_url
    : articleUrl;

  const title = (post.seo_title || `${post.title} — White Horse Productions`).trim();
  const fallbackExcerpt =
    post.excerpt || extractPlainTextFromTipTap(post.content_json).slice(0, 155);
  const description = (post.seo_description || fallbackExcerpt).trim();
  const ogTitle = (post.og_title || post.seo_title || post.title).trim();
  const ogDescription = (post.og_description || description).trim();

  const rawOgImage =
    post.og_image?.url ||
    post.featured_image?.url ||
    '/assets/brochure/akamai_summit.jpg';
  const ogImage = resolveAbsoluteUrl(siteUrl, rawOgImage);

  const robots = isPreview || !post.allow_indexing || post.status !== 'published'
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
          name: 'Journal',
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
  let updated = html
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
      tags.push(`<meta property="article:published_time" content="${escapeHtml(meta.publishedTime)}" />`);
    }
    if (meta.modifiedTime) {
      tags.push(`<meta property="article:modified_time" content="${escapeHtml(meta.modifiedTime)}" />`);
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
): string {
  const base = siteUrl.replace(/\/+$/, '');
  const staticUrls = ['/', '/portfolio', '/gifting', '/downloads', '/booking', '/contact', '/blog'];

  const entries: string[] = staticUrls.map(
    (path) => `  <url>
    <loc>${escapeHtml(`${base}${path === '/' ? '' : path}`)}</loc>
    <changefreq>${path === '/blog' ? 'daily' : 'weekly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path === '/blog' ? '0.9' : '0.8'}</priority>
  </url>`,
  );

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
