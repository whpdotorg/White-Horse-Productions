import {getAboutContent, updateAboutContent} from './aboutService.ts';
import {
  createService,
  createServiceCategory,
  createServicePreviewToken,
  deleteService,
  deleteServiceCategory,
  getAdminServiceById,
  getPublicServiceBySlug,
  getPublicServicesPayload,
  getServiceCategoryById,
  getServicesPageSettings,
  listAdminServices,
  listPublishedServicesForSitemap,
  listServiceCategories,
  reorderServiceCategories,
  reorderServicesInCategory,
  updateService,
  updateServiceCategory,
  updateServicesPageSettings,
} from './servicesService.ts';
import {
  assertD1Write,
  checkSlugAvailability,
  createCategory,
  createPost,
  createPreviewToken,
  deleteCategory,
  deleteMedia,
  deletePost,
  getAdminPostById,
  getBlogSettings,
  getCategoryBySlug,
  getDashboardStats,
  getFeaturedWorksSlides,
  getFeaturedWorksSlidesWithMeta,
  getHeroFeaturedMedia,
  getHeroFeaturedMediaWithMeta,
  getHomepageContent,
  getHomepageFeaturedVideo,
  getMediaReferences,
  getPublicPostBySlug,
  listAdminPosts,
  listAuditLogs,
  listCategories,
  listIndexableSitemapPosts,
  listMedia,
  listPublicPosts,
  mapMediaRow,
  recordAuditLog,
  saveHomepageAtomicBatch,
  transitionPostStatus,
  updateBlogSettings,
  updateCategory,
  updateFeaturedWorksSlides,
  updateHeroFeaturedMedia,
  updateHomepageContent,
  updateHomepageFeaturedVideo,
  updateMediaMetadata,
  updatePost,
} from './cmsService.ts';
import type {HomepageAtomicSavePayload} from './types.ts';

function parseExpectedUpdatedAtField(
  obj: Record<string, unknown>,
  field = 'expected_updated_at',
): string | null | undefined {
  if (!(field in obj)) return undefined;
  const val = obj[field];
  if (val === null) return null;
  if (typeof val === 'string') return val.trim();
  return '';
}
import {
  authenticateAdminRequest,
  generateId,
  hashPassword,
  isAccessConfigured,
  signLocalSessionToken,
  validateImageBinary,
  verifyPassword,
} from './security.ts';
import {ensureInitialEditorialSeed} from './seed.ts';
import {
  buildAboutPageMeta,
  buildArticleMeta,
  buildBlogIndexMeta,
  buildServiceDetailMeta,
  buildSitemapXml,
  buildStaticPageMeta,
  injectMetaIntoHtml,
} from './seo.ts';
import type {AdminSessionInfo, CmsEnv} from './types.ts';

const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
};

const PUBLIC_DYNAMIC_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
};

const PUBLIC_HTML_REVALIDATE_HEADERS = {
  'Cache-Control': 'public, max-age=0, s-maxage=0, must-revalidate',
};

const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
};

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

async function parseJsonBody<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function getSiteUrl(env: CmsEnv, requestUrl: URL): string {
  const configured = (env.SITE_URL ?? '').trim();
  if (configured && configured.startsWith('http')) {
    return configured.replace(/\/+$/, '');
  }
  return `${requestUrl.protocol}//${requestUrl.host}`;
}

function getMaxUploadBytes(env: CmsEnv): number {
  const raw = Number(env.MAX_UPLOAD_BYTES ?? 10485760);
  return Number.isFinite(raw) && raw > 0 ? Math.min(raw, 25 * 1024 * 1024) : 10485760;
}

function redactDiagnosticMessage(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/((?:password|secret|token|authorization|cookie|api[_-]?key)\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .slice(0, 300);
}

function classifyApiError(err: unknown): {code: string; message: string; diagnostic: string} {
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const diagnostic = redactDiagnosticMessage(rawMessage);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('too many sql variables') || lower.includes('bind parameter')) {
    return {
      code: 'DATABASE_QUERY_LIMIT',
      message: 'A database query exceeded the parameter limit. Please contact an administrator.',
      diagnostic,
    };
  }
  if (lower.includes('no such table') || lower.includes('no such column') || lower.includes('has no column named')) {
    return {
      code: 'DATABASE_SCHEMA_ERROR',
      message: 'Database schema mismatch detected. Please verify pending migrations before retrying.',
      diagnostic,
    };
  }
  if (
    lower.includes('d1_error') ||
    lower.includes('sqlite') ||
    lower.includes('database write failed') ||
    lower.includes('d1_')
  ) {
    return {
      code: 'DATABASE_ERROR',
      message: 'Database operation failed. Please retry shortly.',
      diagnostic,
    };
  }
  return {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred. Please retry shortly.',
    diagnostic,
  };
}

export async function handleCmsApiRequest(
  request: Request,
  env: CmsEnv,
  options?: {
    onInvalidatePublicCache?: () => Promise<void> | void;
    resolveLocalAsset?: (assetPath: string) => Promise<Response | null>;
  },
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  try {
    return await handleCmsApiRequestInner(request, url, path, method, env, options);
  } catch (err) {
    const classified = classifyApiError(err);
    console.error('[CMS API Error]', {
      method,
      path,
      code: classified.code,
      message: classified.diagnostic,
    });
    return jsonResponse(
      {error: classified.message, code: classified.code},
      500,
      PRIVATE_NO_STORE_HEADERS,
    );
  }
}

async function handleCmsApiRequestInner(
  request: Request,
  url: URL,
  path: string,
  method: string,
  env: CmsEnv,
  options?: {
    onInvalidatePublicCache?: () => Promise<void> | void;
    resolveLocalAsset?: (assetPath: string) => Promise<Response | null>;
  },
): Promise<Response | null> {
  await ensureInitialEditorialSeed(env.DB);

  const invalidateCache = async () => {
    try {
      if (options?.onInvalidatePublicCache) {
        await options.onInvalidatePublicCache();
      }
      // Also purge Workers Cache API keys when available
      const cacheStorage = (globalThis as unknown as {caches?: {default?: Cache}}).caches;
      const edgeCache = cacheStorage?.default;
      if (edgeCache) {
        const origin = getSiteUrl(env, url);
        await Promise.allSettled([
          edgeCache.delete(new Request(`${origin}/api/public/posts`)),
          edgeCache.delete(new Request(`${origin}/api/public/posts?page=1`)),
          edgeCache.delete(new Request(`${origin}/api/public/posts?limit=3&sort=event_desc`)),
          edgeCache.delete(new Request(`${origin}/api/public/posts?limit=3&sort=recent`)),
          edgeCache.delete(new Request(`${origin}/api/public/categories`)),
          edgeCache.delete(new Request(`${origin}/api/public/settings`)),
          edgeCache.delete(new Request(`${origin}/api/public/hero-media`)),
          edgeCache.delete(new Request(`${origin}/api/public/featured-works`)),
          edgeCache.delete(new Request(`${origin}/api/public/featured-video`)),
          edgeCache.delete(new Request(`${origin}/api/public/homepage`)),
          edgeCache.delete(new Request(`${origin}/api/public/about`)),
          edgeCache.delete(new Request(`${origin}/api/public/services`)),
          edgeCache.delete(new Request(`${origin}/api/public/sitemap.xml`)),
          edgeCache.delete(new Request(`${origin}/sitemap.xml`)),
          edgeCache.delete(new Request(`${origin}/`)),
          edgeCache.delete(new Request(`${origin}/about`)),
          edgeCache.delete(new Request(`${origin}/services`)),
          edgeCache.delete(new Request(`${origin}/works`)),
          edgeCache.delete(new Request(`${origin}/blog`)),
        ]);
      }
    } catch {
      // Cache purge is best-effort
    }
  };

  /* ==================== ROBOTS & SITEMAP ==================== */
  if (path === '/robots.txt' && method === 'GET') {
    const siteUrl = getSiteUrl(env, url);
    const robotsTxt = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /admin/',
      'Disallow: /login',
      'Disallow: /api/admin/',
      '',
      `Sitemap: ${siteUrl}/sitemap.xml`,
      '',
    ].join('\n');
    return new Response(robotsTxt, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        ...PUBLIC_CACHE_HEADERS,
      },
    });
  }

  if ((path === '/sitemap.xml' || path === '/api/public/sitemap.xml') && method === 'GET') {
    const siteUrl = getSiteUrl(env, url);
    const [posts, categories, publishedServices] = await Promise.all([
      listIndexableSitemapPosts(env.DB),
      listCategories(env.DB, true),
      listPublishedServicesForSitemap(env.DB),
    ]);
    const xml = buildSitemapXml(siteUrl, posts, categories, publishedServices);
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        ...PUBLIC_DYNAMIC_HEADERS,
      },
    });
  }

  /* ==================== PUBLIC MEDIA STREAMING ==================== */
  if (path.startsWith('/api/public/media/') && (method === 'GET' || method === 'HEAD')) {
    const storageKey = decodeURIComponent(path.slice('/api/public/media/'.length)).replace(
      /^\/+/,
      '',
    );
    if (!storageKey || storageKey.includes('..')) {
      return method === 'HEAD'
        ? new Response(null, {status: 404})
        : jsonResponse({error: 'Media asset not found.'}, 404);
    }

    if (storageKey.startsWith('assets/') && options?.resolveLocalAsset) {
      const localResp = await options.resolveLocalAsset(`/${storageKey}`);
      if (localResp) {
        if (method === 'HEAD') {
          return new Response(null, {status: localResp.status, headers: localResp.headers});
        }
        return localResp;
      }
    }

    const obj = await env.MEDIA_BUCKET.get(storageKey);
    if (!obj) {
      return method === 'HEAD'
        ? new Response(null, {status: 404})
        : jsonResponse({error: 'Media asset not found.'}, 404);
    }

    const contentType = obj.httpMetadata?.contentType || 'application/octet-stream';
    const headers = new Headers({
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    if (obj.etag) headers.set('ETag', obj.etag);
    if (typeof obj.size === 'number' && Number.isFinite(obj.size) && obj.size >= 0) {
      headers.set('Content-Length', String(obj.size));
    }
    if (method === 'HEAD') {
      return new Response(null, {status: 200, headers});
    }
    const buffer = await obj.arrayBuffer();
    return new Response(buffer, {status: 200, headers});
  }

  /* ==================== PUBLIC BLOG API ==================== */
  if (path === '/api/public/settings' && method === 'GET') {
    const settings = await getBlogSettings(env.DB);
    return jsonResponse({settings}, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  if (path === '/api/public/hero-media' && method === 'GET') {
    const media = await getHeroFeaturedMedia(env.DB);
    return jsonResponse({media}, 200, {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
  }

  if (path === '/api/public/featured-video' && method === 'GET') {
    const video = await getHomepageFeaturedVideo(env.DB);
    return jsonResponse({video}, 200, {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
  }

  if (path === '/api/public/featured-works' && method === 'GET') {
    const slides = await getFeaturedWorksSlides(env.DB, false);
    return jsonResponse({slides}, 200, {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
  }

  if (path === '/api/public/homepage' && method === 'GET') {
    const homepage = await getHomepageContent(env.DB);
    return jsonResponse({homepage}, 200, {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
  }

  if (path === '/api/public/about' && method === 'GET') {
    const about = await getAboutContent(env.DB);
    return jsonResponse({about}, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  /* ==================== PUBLIC SERVICES API ==================== */
  if (path === '/api/public/services' && method === 'GET') {
    const payload = await getPublicServicesPayload(env.DB);
    return jsonResponse(payload, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  if (path.startsWith('/api/public/services/') && method === 'GET') {
    const slug = decodeURIComponent(path.slice('/api/public/services/'.length)).replace(/\/+$/, '');
    if (!slug) {
      return jsonResponse({error: 'Service slug is required.'}, 400, PUBLIC_DYNAMIC_HEADERS);
    }
    const previewToken = url.searchParams.get('preview');
    const result = await getPublicServiceBySlug(env.DB, slug, previewToken);
    if (!result) {
      return jsonResponse({error: 'Service not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
    }
    const headers: Record<string, string> = result.isPreview
      ? {...PRIVATE_NO_STORE_HEADERS, 'X-Robots-Tag': 'noindex, nofollow'}
      : PUBLIC_DYNAMIC_HEADERS;
    return jsonResponse(result, 200, headers);
  }

  if (path === '/api/public/posts' && method === 'GET') {
    const page = Number(url.searchParams.get('page') ?? 1);
    const limitParam = url.searchParams.get('limit');
    const limit = limitParam ? Number(limitParam) : undefined;
    const categorySlug = url.searchParams.get('category') ?? undefined;
    const search = url.searchParams.get('search') ?? undefined;
    const sortParam = url.searchParams.get('sort');
    const sort = sortParam === 'event_asc' ? 'event_asc' : 'event_desc';

    const [listing, settings] = await Promise.all([
      listPublicPosts(env.DB, {page, limit, categorySlug, search, sort}),
      getBlogSettings(env.DB),
    ]);
    return jsonResponse({...listing, settings}, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  if (path.startsWith('/api/public/posts/') && method === 'GET') {
    const slug = decodeURIComponent(path.slice('/api/public/posts/'.length)).replace(/\/+$/, '');
    if (!slug) {
      return jsonResponse({error: 'Article slug is required.'}, 400, PUBLIC_DYNAMIC_HEADERS);
    }
    const previewToken = url.searchParams.get('preview');
    const result = await getPublicPostBySlug(env.DB, slug, previewToken);
    if (!result) {
      return jsonResponse({error: 'Article not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
    }
    const headers: Record<string, string> = result.isPreview
      ? {...PRIVATE_NO_STORE_HEADERS, 'X-Robots-Tag': 'noindex, nofollow'}
      : PUBLIC_DYNAMIC_HEADERS;
    return jsonResponse(result, 200, headers);
  }

  if (path === '/api/public/categories' && method === 'GET') {
    const categories = await listCategories(env.DB, true);
    return jsonResponse({categories}, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  if (path.startsWith('/api/public/categories/') && method === 'GET') {
    const slug = decodeURIComponent(path.slice('/api/public/categories/'.length)).replace(
      /\/+$/,
      '',
    );
    const category = await getCategoryBySlug(env.DB, slug);
    if (!category) {
      return jsonResponse({error: 'Category not found.'}, 404, PUBLIC_DYNAMIC_HEADERS);
    }
    const page = Number(url.searchParams.get('page') ?? 1);
    const sortParam = url.searchParams.get('sort');
    const sort = sortParam === 'event_asc' ? 'event_asc' : 'event_desc';
    const listing = await listPublicPosts(env.DB, {page, categorySlug: slug, sort});
    return jsonResponse({category, ...listing}, 200, PUBLIC_DYNAMIC_HEADERS);
  }

  /* ==================== REMOVED PUBLIC PORTFOLIO API ==================== */
  if (path === '/api/public/portfolio' || path.startsWith('/api/public/portfolio/')) {
    return jsonResponse({error: 'Not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
  }

  /* ==================== ADMIN AUTH ROUTES ==================== */
  if (path === '/api/admin/auth/session' && method === 'GET') {
    const auth = await authenticateAdminRequest(request, env);
    if (auth.ok) {
      const session: AdminSessionInfo = {
        authenticated: true,
        mode: auth.mode,
        administrator: auth.administrator,
        email: auth.email,
      };
      return jsonResponse({session}, 200, PRIVATE_NO_STORE_HEADERS);
    }
    return jsonResponse({session: auth.session, error: auth.error}, 200, PRIVATE_NO_STORE_HEADERS);
  }

  if (path === '/api/admin/auth/setup' && method === 'POST') {
    if (isAccessConfigured(env)) {
      return jsonResponse(
        {error: 'Cloudflare Access handles administrator authentication in production.'},
        403,
        PRIVATE_NO_STORE_HEADERS,
      );
    }
    const existingHash = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
      .bind('admin_password_hash')
      .first<{value: string}>();
    if (existingHash?.value || (env.ADMIN_PASSCODE ?? '').trim()) {
      return jsonResponse(
        {error: 'Administrator password is already configured.'},
        403,
        PRIVATE_NO_STORE_HEADERS,
      );
    }

    const body = await parseJsonBody<{email?: string; password?: string}>(request);
    const email = (body?.email ?? '').trim().toLowerCase();
    const password = body?.password ?? '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({error: 'Please provide a valid administrator email address.'}, 400, PRIVATE_NO_STORE_HEADERS);
    }
    if (typeof password !== 'string' || password.length < 8) {
      return jsonResponse({error: 'Administrator password must be at least 8 characters.'}, 400, PRIVATE_NO_STORE_HEADERS);
    }

    const hashed = await hashPassword(password);
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
      .bind('admin_password_hash', hashed, now)
      .run();
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
      .bind('admin_setup_email', email, now)
      .run();

    await recordAuditLog(env.DB, email, 'admin.setup', 'auth', email, 'Initialized local CMS admin account');
    const token = await signLocalSessionToken(env, email);
    const session: AdminSessionInfo = {
      authenticated: true,
      mode: 'local-session',
      administrator: email,
      email,
    };
    return jsonResponse({token, session}, 201, PRIVATE_NO_STORE_HEADERS);
  }

  if (path === '/api/admin/auth/login' && method === 'POST') {
    if (isAccessConfigured(env)) {
      return jsonResponse(
        {error: 'Direct password login is disabled when Cloudflare Access is enabled.'},
        403,
        PRIVATE_NO_STORE_HEADERS,
      );
    }
    const body = await parseJsonBody<{email?: string; password?: string}>(request);
    const emailInput = (body?.email ?? '').trim().toLowerCase();
    const password = body?.password ?? '';

    const envPasscode = (env.ADMIN_PASSCODE ?? '').trim();
    const storedHash = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
      .bind('admin_password_hash')
      .first<{value: string}>();
    const storedEmail = await env.DB.prepare('SELECT value FROM settings WHERE key = ?')
      .bind('admin_setup_email')
      .first<{value: string}>();

    if (!envPasscode && !storedHash?.value) {
      return jsonResponse(
        {error: 'CMS administrator setup is required before signing in.'},
        401,
        PRIVATE_NO_STORE_HEADERS,
      );
    }

    let valid = false;
    if (envPasscode && password === envPasscode) {
      valid = true;
    } else if (storedHash?.value) {
      valid = await verifyPassword(password, storedHash.value);
    }

    const allowlist = (env.ADMIN_ALLOWED_EMAILS ?? 'whpdotorg@gmail.com')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const resolvedEmail = emailInput || storedEmail?.value || allowlist[0] || '';
    if (!valid || !resolvedEmail) {
      return jsonResponse({error: 'Invalid administrator credentials.'}, 401, PRIVATE_NO_STORE_HEADERS);
    }
    if (storedEmail?.value && emailInput && emailInput !== storedEmail.value.toLowerCase()) {
      return jsonResponse({error: 'Invalid administrator credentials.'}, 401, PRIVATE_NO_STORE_HEADERS);
    }

    const token = await signLocalSessionToken(env, resolvedEmail);
    await recordAuditLog(env.DB, resolvedEmail, 'admin.login', 'auth', resolvedEmail, 'Local CMS login');
    const session: AdminSessionInfo = {
      authenticated: true,
      mode: 'local-session',
      administrator: resolvedEmail,
      email: resolvedEmail,
    };
    return jsonResponse({token, session}, 200, PRIVATE_NO_STORE_HEADERS);
  }

  /* ==================== PROTECTED ADMIN API ROUTES ==================== */
  if (path.startsWith('/api/admin/')) {
    const auth = await authenticateAdminRequest(request, env);
    if (!auth.ok) {
      return jsonResponse({error: auth.error}, auth.status, PRIVATE_NO_STORE_HEADERS);
    }
    const admin = auth.administrator;

    // Dashboard stats
    if (path === '/api/admin/dashboard/stats' && method === 'GET') {
      const stats = await getDashboardStats(env.DB);
      return jsonResponse({stats}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Slug availability
    if (path === '/api/admin/posts/check-slug' && method === 'GET') {
      const rawSlug = url.searchParams.get('slug') ?? '';
      const excludeId = url.searchParams.get('excludeId') ?? undefined;
      const result = await checkSlugAvailability(env.DB, rawSlug, excludeId);
      return jsonResponse(result, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Posts list & create
    if (path === '/api/admin/posts' && method === 'GET') {
      const list = await listAdminPosts(env.DB, {
        status: url.searchParams.get('status') ?? undefined,
        categoryId: url.searchParams.get('categoryId') ?? undefined,
        search: url.searchParams.get('search') ?? undefined,
        page: Number(url.searchParams.get('page') ?? 1),
        limit: Number(url.searchParams.get('limit') ?? 20),
      });
      return jsonResponse(list, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/posts' && method === 'POST') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) {
        return jsonResponse({error: 'Invalid JSON request body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const created = await createPost(
        env.DB,
        body as unknown as Parameters<typeof createPost>[1],
        admin,
      );
      if (!created.ok) {
        return jsonResponse({error: created.error}, created.status, PRIVATE_NO_STORE_HEADERS);
      }
      await invalidateCache();
      return jsonResponse({post: created.post}, 201, PRIVATE_NO_STORE_HEADERS);
    }

    // Post actions: /api/admin/posts/:id/(publish|unpublish|archive|preview-token)
    const postActionMatch = path.match(/^\/api\/admin\/posts\/([^/]+)\/(publish|unpublish|archive|preview-token)$/);
    if (postActionMatch && method === 'POST') {
      const postId = decodeURIComponent(postActionMatch[1]);
      const action = postActionMatch[2];

      if (action === 'preview-token') {
        const res = await createPreviewToken(env.DB, postId, admin);
        if (!res.ok) {
          return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        }
        const siteUrl = getSiteUrl(env, url);
        return jsonResponse(
          {
            token: res.token,
            expiresAt: res.expiresAt,
            previewUrl: `${siteUrl}/blog/${res.slug}?preview=${encodeURIComponent(res.token)}`,
            relativePreviewUrl: `/blog/${res.slug}?preview=${encodeURIComponent(res.token)}`,
          },
          200,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      const targetStatus =
        action === 'publish' ? 'published' : action === 'archive' ? 'archived' : 'draft';
      const updated = await transitionPostStatus(env.DB, postId, targetStatus, admin);
      if (!updated.ok) {
        return jsonResponse({error: updated.error}, updated.status, PRIVATE_NO_STORE_HEADERS);
      }
      await invalidateCache();
      return jsonResponse({post: updated.post}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Single post GET / PUT / DELETE
    const singlePostMatch = path.match(/^\/api\/admin\/posts\/([^/]+)$/);
    if (singlePostMatch) {
      const postId = decodeURIComponent(singlePostMatch[1]);
      if (method === 'GET') {
        const post = await getAdminPostById(env.DB, postId);
        if (!post) return jsonResponse({error: 'Article not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
        return jsonResponse({post}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'PUT') {
        const body = await parseJsonBody<Record<string, unknown>>(request);
        if (!body) {
          return jsonResponse({error: 'Invalid JSON request body.'}, 400, PRIVATE_NO_STORE_HEADERS);
        }
        const updated = await updatePost(
          env.DB,
          postId,
          body as unknown as Parameters<typeof updatePost>[2],
          admin,
        );
        if (!updated.ok) {
          return jsonResponse({error: updated.error}, updated.status, PRIVATE_NO_STORE_HEADERS);
        }
        await invalidateCache();
        return jsonResponse({post: updated.post}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'DELETE') {
        const del = await deletePost(env.DB, postId, admin);
        if (!del.ok) {
          return jsonResponse({error: del.error}, del.status, PRIVATE_NO_STORE_HEADERS);
        }
        await invalidateCache();
        return jsonResponse({deleted: true}, 200, PRIVATE_NO_STORE_HEADERS);
      }
    }

    // Categories CRUD
    if (path === '/api/admin/categories' && method === 'GET') {
      const categories = await listCategories(env.DB, false);
      return jsonResponse({categories}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/categories' && method === 'POST') {
      const body = await parseJsonBody<{name?: string; slug?: string; description?: string}>(request);
      if (!body) {
        return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const res = await createCategory(
        env.DB,
        {name: body.name ?? '', slug: body.slug, description: body.description},
        admin,
      );
      if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      await invalidateCache();
      return jsonResponse({category: res.category}, 201, PRIVATE_NO_STORE_HEADERS);
    }

    const catMatch = path.match(/^\/api\/admin\/categories\/([^/]+)$/);
    if (catMatch) {
      const catId = decodeURIComponent(catMatch[1]);
      if (method === 'PUT') {
        const body = await parseJsonBody<{name?: string; slug?: string; description?: string}>(request);
        if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
        const res = await updateCategory(env.DB, catId, body, admin);
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({category: res.category}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'DELETE') {
        const reassignTo = url.searchParams.get('reassignTo');
        const res = await deleteCategory(env.DB, catId, reassignTo, admin);
        if (!res.ok) {
          return jsonResponse(
            {error: res.error, assignedCount: res.assignedCount},
            res.status,
            PRIVATE_NO_STORE_HEADERS,
          );
        }
        await invalidateCache();
        return jsonResponse({deleted: true}, 200, PRIVATE_NO_STORE_HEADERS);
      }
    }

    // Media upload (multipart/form-data)
    if (path === '/api/admin/media/upload' && method === 'POST') {
      const contentType = request.headers.get('Content-Type') || '';
      if (!contentType.toLowerCase().includes('multipart/form-data')) {
        return jsonResponse(
          {error: 'Uploads must use multipart/form-data.'},
          400,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      const maxBytes = getMaxUploadBytes(env);
      const declaredLen = Number(request.headers.get('Content-Length') || 0);
      if (declaredLen > maxBytes + 64 * 1024) {
        return jsonResponse(
          {error: `File exceeds maximum upload limit of ${Math.round(maxBytes / (1024 * 1024))} MB.`},
          413,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return jsonResponse({error: 'Unable to parse uploaded form data.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }

      const fileEntry = formData.get('file');
      if (!fileEntry || typeof fileEntry === 'string') {
        return jsonResponse({error: 'No image file provided in "file" field.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }

      const file = fileEntry as File;
      if (file.size === 0) {
        return jsonResponse({error: 'Uploaded file is empty.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      if (file.size > maxBytes) {
        return jsonResponse(
          {error: `Image file size exceeds maximum allowed ${Math.round(maxBytes / (1024 * 1024))} MB.`},
          413,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const validated = validateImageBinary(bytes, file.type || '');
      if (!validated) {
        return jsonResponse(
          {
            error:
              'Unsupported or unsafe file format. Only valid JPEG, PNG, WebP, and AVIF images are accepted.',
          },
          400,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      const now = new Date();
      const yyyy = String(now.getUTCFullYear());
      const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
      const id = generateId('media');
      const storageKey = `media/${yyyy}/${mm}/${id}.${validated.extension}`;
      const originalName = (file.name || `upload.${validated.extension}`)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 120);
      const altText = String(formData.get('alt_text') || '').trim().slice(0, 300);
      const caption = String(formData.get('caption') || '').trim().slice(0, 400);

      await env.MEDIA_BUCKET.put(storageKey, arrayBuffer, {
        httpMetadata: {
          contentType: validated.mimeType,
          cacheControl: 'public, max-age=31536000, immutable',
        },
        customMetadata: {
          uploadedBy: admin,
          originalFilename: originalName,
        },
      });

      const createdAt = now.toISOString();
      try {
        const insertRes = await env.DB.prepare(
          `INSERT INTO media (id, filename, storage_key, mime_type, file_size, width, height, alt_text, caption, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            id,
            originalName,
            storageKey,
            validated.mimeType,
            bytes.byteLength,
            validated.width,
            validated.height,
            altText,
            caption,
            createdAt,
          )
          .run();
        assertD1Write(insertRes, `media.insert:${id}`);
      } catch (err) {
        try {
          await env.MEDIA_BUCKET.delete(storageKey);
        } catch (cleanupErr) {
          console.warn('[CMS] R2 cleanup warning after failed DB insert:', cleanupErr);
        }
        throw err;
      }

      await recordAuditLog(env.DB, admin, 'media.upload', 'media', id, originalName);
      const media = mapMediaRow({
        id,
        filename: originalName,
        storage_key: storageKey,
        mime_type: validated.mimeType,
        file_size: bytes.byteLength,
        width: validated.width,
        height: validated.height,
        alt_text: altText,
        caption,
        created_at: createdAt,
      });
      return jsonResponse({media}, 201, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/media' && method === 'GET') {
      const rawPage = Number(url.searchParams.get('page'));
      const rawLimit = Number(url.searchParams.get('limit'));
      const result = await listMedia(env.DB, {
        search: url.searchParams.get('search') ?? undefined,
        page: Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1,
        limit: Number.isFinite(rawLimit) && rawLimit >= 1 ? rawLimit : 30,
      });
      return jsonResponse(result, 200, PRIVATE_NO_STORE_HEADERS);
    }

    const mediaRefsMatch = path.match(/^\/api\/admin\/media\/([^/]+)\/references$/);
    if (mediaRefsMatch && method === 'GET') {
      const mediaId = decodeURIComponent(mediaRefsMatch[1]);
      const res = await getMediaReferences(env.DB, mediaId);
      if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      return jsonResponse({references: res.references}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    const mediaMatch = path.match(/^\/api\/admin\/media\/([^/]+)$/);
    if (mediaMatch) {
      const mediaId = decodeURIComponent(mediaMatch[1]);
      if (method === 'PATCH') {
        const body = await parseJsonBody<{alt_text?: string; caption?: string}>(request);
        if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
        const res = await updateMediaMetadata(env.DB, mediaId, body, admin);
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({media: res.media}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'DELETE') {
        const res = await deleteMedia(env, mediaId, admin);
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse(
          {deleted: true, removedReferences: res.removedReferences},
          200,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
    }

    // Homepage Hero Featured Media
    if (path === '/api/admin/hero-media' && method === 'GET') {
      const res = await getHeroFeaturedMediaWithMeta(env.DB);
      return jsonResponse({media: res.media, updated_at: res.updated_at}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/hero-media' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body || !Array.isArray(body.media_ids)) {
        return jsonResponse({error: 'media_ids array is required.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const mediaIds = body.media_ids.filter((id): id is string => typeof id === 'string');
      const expectedUpdatedAt = parseExpectedUpdatedAtField(body, 'expected_updated_at');
      const res = await updateHeroFeaturedMedia(env.DB, mediaIds, admin, expectedUpdatedAt);
      if (!res.ok) {
        return jsonResponse(
          {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
          res.status,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
      await invalidateCache();
      return jsonResponse({media: res.media, updated_at: res.updated_at}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Homepage Featured Video
    if (path === '/api/admin/featured-video' && method === 'GET') {
      const video = await getHomepageFeaturedVideo(env.DB);
      return jsonResponse({video}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/featured-video' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const expectedUpdatedAt = parseExpectedUpdatedAtField(body, 'expected_updated_at');
      const res = await updateHomepageFeaturedVideo(
        env.DB,
        {
          enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
          video_url: typeof body.video_url === 'string' ? body.video_url : undefined,
          heading: typeof body.heading === 'string' ? body.heading : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          thumbnail_media_id:
            'thumbnail_media_id' in body
              ? typeof body.thumbnail_media_id === 'string'
                ? body.thumbnail_media_id
                : null
              : undefined,
          thumbnail_alt: typeof body.thumbnail_alt === 'string' ? body.thumbnail_alt : undefined,
          show_play_button:
            typeof body.show_play_button === 'boolean' ? body.show_play_button : undefined,
          expected_updated_at: expectedUpdatedAt,
        },
        admin,
        expectedUpdatedAt,
      );
      if (!res.ok) {
        return jsonResponse(
          {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
          res.status,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
      await invalidateCache();
      return jsonResponse({video: res.video}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Dedicated About Us CMS endpoints
    if (path === '/api/admin/about' && method === 'GET') {
      const about = await getAboutContent(env.DB);
      return jsonResponse({about}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/about' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const expectedUpdatedAt = parseExpectedUpdatedAtField(body, 'expected_updated_at');
      const res = await updateAboutContent(env.DB, body, admin, expectedUpdatedAt);
      if (!res.ok) {
        return jsonResponse(
          {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
          res.status,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
      await invalidateCache();
      return jsonResponse({about: res.about}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Unified Homepage Content CMS (supports dirty-aware atomic multi-section batch saves)
    if (path === '/api/admin/homepage' && method === 'GET') {
      const homepage = await getHomepageContent(env.DB);
      return jsonResponse({homepage}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/homepage' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);

      const isBatchEnvelope =
        'homepage' in body || 'hero_media_ids' in body || 'featured_video' in body;

      if (isBatchEnvelope) {
        const batchPayload: HomepageAtomicSavePayload = {
          homepage:
            body.homepage && typeof body.homepage === 'object'
              ? (body.homepage as HomepageAtomicSavePayload['homepage'])
              : undefined,
          expected_updated_at: parseExpectedUpdatedAtField(body, 'expected_updated_at'),
          hero_media_ids: Array.isArray(body.hero_media_ids)
            ? body.hero_media_ids.filter((id): id is string => typeof id === 'string')
            : undefined,
          expected_hero_media_updated_at: parseExpectedUpdatedAtField(
            body,
            'expected_hero_media_updated_at',
          ),
          featured_video:
            body.featured_video && typeof body.featured_video === 'object'
              ? (body.featured_video as HomepageAtomicSavePayload['featured_video'])
              : undefined,
          expected_featured_video_updated_at: parseExpectedUpdatedAtField(
            body,
            'expected_featured_video_updated_at',
          ),
        };
        const res = await saveHomepageAtomicBatch(env.DB, batchPayload, admin);
        if (!res.ok) {
          return jsonResponse(
            {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
            res.status,
            PRIVATE_NO_STORE_HEADERS,
          );
        }
        await invalidateCache();
        return jsonResponse(
          {homepage: res.homepage, savedSections: res.savedSections},
          200,
          PRIVATE_NO_STORE_HEADERS,
        );
      }

      const expectedUpdatedAt = parseExpectedUpdatedAtField(body, 'expected_updated_at');
      const res = await updateHomepageContent(env.DB, body, admin, expectedUpdatedAt);
      if (!res.ok) {
        return jsonResponse(
          {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
          res.status,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
      await invalidateCache();
      return jsonResponse({homepage: res.homepage}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    /* ==================== ADMIN SERVICES CMS ==================== */
    if (path === '/api/admin/services/settings' && method === 'GET') {
      const settings = await getServicesPageSettings(env.DB);
      return jsonResponse({settings}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/services/settings' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const res = await updateServicesPageSettings(
        env.DB,
        body as Parameters<typeof updateServicesPageSettings>[1],
        admin,
      );
      if (!res.ok) {
        return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      }
      await invalidateCache();
      return jsonResponse({settings: res.settings}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/services/categories' && method === 'GET') {
      const categories = await listServiceCategories(env.DB, false);
      return jsonResponse({categories}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/services/categories' && method === 'POST') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const res = await createServiceCategory(
        env.DB,
        body as Parameters<typeof createServiceCategory>[1],
        admin,
      );
      if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      await invalidateCache();
      return jsonResponse({category: res.category}, 201, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/services/categories/reorder' && method === 'PUT') {
      const body = await parseJsonBody<{ordered_ids?: unknown}>(request);
      if (!body || !Array.isArray(body.ordered_ids)) {
        return jsonResponse({error: 'ordered_ids array is required.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const categories = await reorderServiceCategories(
        env.DB,
        body.ordered_ids as string[],
        admin,
      );
      await invalidateCache();
      return jsonResponse({categories}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    const srvCatMatch = path.match(/^\/api\/admin\/services\/categories\/([^/]+)$/);
    if (srvCatMatch) {
      const catId = decodeURIComponent(srvCatMatch[1]);
      if (method === 'GET') {
        const category = await getServiceCategoryById(env.DB, catId);
        if (!category) {
          return jsonResponse({error: 'Service category not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
        }
        return jsonResponse({category}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'PUT') {
        const body = await parseJsonBody<Record<string, unknown>>(request);
        if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
        const res = await updateServiceCategory(
          env.DB,
          catId,
          body as Parameters<typeof updateServiceCategory>[2],
          admin,
        );
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({category: res.category}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'DELETE') {
        const reassignTo = url.searchParams.get('reassignTo');
        const res = await deleteServiceCategory(env.DB, catId, reassignTo, admin);
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({deleted: true}, 200, PRIVATE_NO_STORE_HEADERS);
      }
    }

    if (path === '/api/admin/services/reorder' && method === 'PUT') {
      const body = await parseJsonBody<{ordered_ids?: unknown; category_id?: unknown}>(request);
      if (!body || !Array.isArray(body.ordered_ids)) {
        return jsonResponse({error: 'ordered_ids array is required.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const categoryId =
        'category_id' in body
          ? typeof body.category_id === 'string' && body.category_id.trim()
            ? body.category_id.trim()
            : null
          : undefined;
      const services = await reorderServicesInCategory(
        env.DB,
        body.ordered_ids as string[],
        categoryId ?? null,
        admin,
      );
      await invalidateCache();
      return jsonResponse({services}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    const srvPreviewMatch = path.match(/^\/api\/admin\/services\/([^/]+)\/preview-token$/);
    if (srvPreviewMatch && method === 'POST') {
      const srvId = decodeURIComponent(srvPreviewMatch[1]);
      const res = await createServicePreviewToken(env.DB, srvId, admin);
      if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      const siteUrl = getSiteUrl(env, url);
      return jsonResponse(
        {
          token: res.token,
          expiresAt: res.expiresAt,
          previewUrl: `${siteUrl}/services/${encodeURIComponent(res.slug)}?preview=${encodeURIComponent(res.token)}`,
          relativePreviewUrl: `/services/${encodeURIComponent(res.slug)}?preview=${encodeURIComponent(res.token)}`,
        },
        200,
        PRIVATE_NO_STORE_HEADERS,
      );
    }

    if (path === '/api/admin/services' && method === 'GET') {
      const services = await listAdminServices(env.DB, {
        categoryId: url.searchParams.get('categoryId') ?? undefined,
        status: url.searchParams.get('status') ?? undefined,
        search: url.searchParams.get('search') ?? undefined,
      });
      return jsonResponse({services}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/services' && method === 'POST') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const res = await createService(
        env.DB,
        body as Parameters<typeof createService>[1],
        admin,
      );
      if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      await invalidateCache();
      return jsonResponse({service: res.service}, 201, PRIVATE_NO_STORE_HEADERS);
    }

    const singleSrvMatch = path.match(/^\/api\/admin\/services\/([^/]+)$/);
    if (singleSrvMatch) {
      const srvId = decodeURIComponent(singleSrvMatch[1]);
      if (method === 'GET') {
        const service = await getAdminServiceById(env.DB, srvId);
        if (!service) {
          return jsonResponse({error: 'Service not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
        }
        return jsonResponse({service}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'PUT') {
        const body = await parseJsonBody<Record<string, unknown>>(request);
        if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
        const res = await updateService(
          env.DB,
          srvId,
          body as Parameters<typeof updateService>[2],
          admin,
        );
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({service: res.service}, 200, PRIVATE_NO_STORE_HEADERS);
      }
      if (method === 'DELETE') {
        const res = await deleteService(env.DB, srvId, admin);
        if (!res.ok) return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
        await invalidateCache();
        return jsonResponse({deleted: true}, 200, PRIVATE_NO_STORE_HEADERS);
      }
    }

    // Settings
    if (path === '/api/admin/settings' && method === 'GET') {
      const settings = await getBlogSettings(env.DB);
      return jsonResponse({settings}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/settings' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body) return jsonResponse({error: 'Invalid JSON body.'}, 400, PRIVATE_NO_STORE_HEADERS);
      const res = await updateBlogSettings(env.DB, {
        blog_title: typeof body.blog_title === 'string' ? body.blog_title : undefined,
        blog_description:
          typeof body.blog_description === 'string' ? body.blog_description : undefined,
        posts_per_page:
          typeof body.posts_per_page === 'number' ? body.posts_per_page : undefined,
        default_author: typeof body.default_author === 'string' ? body.default_author : undefined,
        expected_updated_at:
          'expected_updated_at' in body
            ? typeof body.expected_updated_at === 'string'
              ? body.expected_updated_at
              : null
            : undefined,
      });
      if (!res.ok) {
        return jsonResponse({error: res.error}, res.status, PRIVATE_NO_STORE_HEADERS);
      }
      await recordAuditLog(env.DB, admin, 'settings.update', 'settings', 'blog', res.settings.blog_title);
      await invalidateCache();
      return jsonResponse({settings: res.settings}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Featured Works Slideshow (CMS-managed)
    if (path === '/api/admin/featured-works' && method === 'GET') {
      const res = await getFeaturedWorksSlidesWithMeta(env.DB, true);
      return jsonResponse({slides: res.slides, updated_at: res.updated_at}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    if (path === '/api/admin/featured-works' && method === 'PUT') {
      const body = await parseJsonBody<Record<string, unknown>>(request);
      if (!body || !Array.isArray(body.slides)) {
        return jsonResponse({error: 'slides array is required.'}, 400, PRIVATE_NO_STORE_HEADERS);
      }
      const expectedUpdatedAt = parseExpectedUpdatedAtField(body, 'expected_updated_at');
      const res = await updateFeaturedWorksSlides(
        env.DB,
        body.slides as Parameters<typeof updateFeaturedWorksSlides>[1],
        admin,
        expectedUpdatedAt,
      );
      if (!res.ok) {
        return jsonResponse(
          {error: res.error, ...(res.missing ? {missing: res.missing} : {})},
          res.status,
          PRIVATE_NO_STORE_HEADERS,
        );
      }
      await invalidateCache();
      return jsonResponse({slides: res.slides, updated_at: res.updated_at}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    // Audit Logs
    if (path === '/api/admin/audit-logs' && method === 'GET') {
      const logs = await listAuditLogs(env.DB, Number(url.searchParams.get('limit') ?? 100));
      return jsonResponse({logs}, 200, PRIVATE_NO_STORE_HEADERS);
    }

    return jsonResponse({error: 'Admin endpoint not found.'}, 404, PRIVATE_NO_STORE_HEADERS);
  }

  return null;
}

export async function resolveDynamicSeoHtml(
  requestUrl: URL,
  baseHtml: string,
  env: CmsEnv,
): Promise<{html: string; status: number; headers: Record<string, string>} | null> {
  const path = requestUrl.pathname.replace(/\/+$/, '') || '/';
  const siteUrl = getSiteUrl(env, requestUrl);

  await ensureInitialEditorialSeed(env.DB);

  // Admin routes: prevent search engine indexing and caching
  if (
    requestUrl.hostname.startsWith('admin.') ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/login'
  ) {
    const html = injectMetaIntoHtml(baseHtml, {
      title: 'White Horse Productions CMS',
      description: 'Private editorial management portal for White Horse Productions.',
      canonicalUrl: `${siteUrl}${path}`,
      ogType: 'website',
      robots: 'noindex, nofollow',
    });
    return {html, status: 200, headers: PRIVATE_NO_STORE_HEADERS};
  }

  // /about (dynamic SEO metadata backed by About Us CMS)
  if (path === '/about') {
    const about = await getAboutContent(env.DB);
    const meta = buildAboutPageMeta(siteUrl, about);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: 200,
      headers: PUBLIC_HTML_REVALIDATE_HEADERS,
    };
  }

  // Top-level static public routes
  const staticRouteMap: Record<
    string,
    'home' | 'services' | 'contact' | 'gifting' | 'booking'
  > = {
    '/': 'home',
    '/home': 'home',
    '/services': 'services',
    '/contact': 'contact',
    '/gifting': 'gifting',
    '/booking': 'booking',
  };

  if (staticRouteMap[path]) {
    const meta = buildStaticPageMeta(siteUrl, staticRouteMap[path]);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: 200,
      headers: PUBLIC_HTML_REVALIDATE_HEADERS,
    };
  }

  // /services/:slug
  if (path.startsWith('/services/')) {
    const slug = decodeURIComponent(path.slice('/services/'.length));
    const previewToken = requestUrl.searchParams.get('preview');
    const result = await getPublicServiceBySlug(env.DB, slug, previewToken);
    if (!result) {
      const html = injectMetaIntoHtml(baseHtml, {
        title: 'Service Not Found — White Horse Productions',
        description: 'The requested production service page could not be found.',
        canonicalUrl: `${siteUrl}/services/${slug}`,
        ogType: 'website',
        robots: 'noindex, nofollow',
      });
      return {html, status: 404, headers: PRIVATE_NO_STORE_HEADERS};
    }
    const meta = buildServiceDetailMeta(siteUrl, result.service, result.isPreview);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: 200,
      headers: result.isPreview
        ? {...PRIVATE_NO_STORE_HEADERS, 'X-Robots-Tag': 'noindex, nofollow'}
        : PUBLIC_HTML_REVALIDATE_HEADERS,
    };
  }

  // /portfolio and /downloads removed from public site — return proper 404
  if (
    path === '/portfolio' ||
    path.startsWith('/portfolio/') ||
    path === '/downloads' ||
    path.startsWith('/downloads/')
  ) {
    const html = injectMetaIntoHtml(baseHtml, {
      title: 'Page Not Found — White Horse Productions',
      description: 'The requested page could not be found on White Horse Productions.',
      canonicalUrl: `${siteUrl}${path}`,
      ogType: 'website',
      robots: 'noindex, nofollow',
    });
    return {html, status: 404, headers: PRIVATE_NO_STORE_HEADERS};
  }

  // /works (and legacy /blog fallback)
  if (path === '/works' || path === '/blog') {
    const settings = await getBlogSettings(env.DB);
    const meta = buildBlogIndexMeta(siteUrl, settings, null);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: 200,
      headers: PUBLIC_HTML_REVALIDATE_HEADERS,
    };
  }

  // /works/category/:slug (and legacy /blog/category/:slug fallback)
  if (path.startsWith('/works/category/') || path.startsWith('/blog/category/')) {
    const prefix = path.startsWith('/works/category/') ? '/works/category/' : '/blog/category/';
    const catSlug = decodeURIComponent(path.slice(prefix.length));
    const [settings, category] = await Promise.all([
      getBlogSettings(env.DB),
      getCategoryBySlug(env.DB, catSlug),
    ]);
    const meta = buildBlogIndexMeta(siteUrl, settings, category);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: category ? 200 : 404,
      headers: category ? PUBLIC_HTML_REVALIDATE_HEADERS : PRIVATE_NO_STORE_HEADERS,
    };
  }

  // /blog/:slug
  if (path.startsWith('/blog/')) {
    const slug = decodeURIComponent(path.slice('/blog/'.length));
    const previewToken = requestUrl.searchParams.get('preview');
    const result = await getPublicPostBySlug(env.DB, slug, previewToken);
    if (!result) {
      const html = injectMetaIntoHtml(baseHtml, {
        title: 'Article Not Found — White Horse Productions',
        description: 'The requested article could not be found.',
        canonicalUrl: `${siteUrl}/blog/${slug}`,
        ogType: 'website',
        robots: 'noindex, nofollow',
      });
      return {html, status: 404, headers: PRIVATE_NO_STORE_HEADERS};
    }

    const meta = buildArticleMeta(siteUrl, result.post, result.isPreview);
    return {
      html: injectMetaIntoHtml(baseHtml, meta),
      status: 200,
      headers: result.isPreview
        ? {...PRIVATE_NO_STORE_HEADERS, 'X-Robots-Tag': 'noindex, nofollow'}
        : PUBLIC_HTML_REVALIDATE_HEADERS,
    };
  }

  return null;
}
