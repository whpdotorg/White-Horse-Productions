import {
  extractPlainTextFromTipTap,
  generateId,
  generateRandomToken,
  normalizeMediaUrl,
  sanitizeCanonicalUrl,
  sanitizeTipTapDoc,
  sha256Hex,
  slugify,
} from './security.ts';
import {DEFAULT_ABOUT_INPUT} from '../src/data/aboutDefaults.ts';
import {parseEmbeddedMediaUrl, sanitizeEmbeddedMediaArray} from '../src/utils/embeddedMedia.ts';
import {normalizeEventDateInput} from '../src/utils/eventDate.ts';
import type {
  AboutPageContent,
  AboutPageInput,
  AuditLogRecord,
  BlogSettings,
  CategoryRecord,
  CmsD1Database,
  CmsEnv,
  DashboardStats,
  EmbeddedMediaItem,
  HomepageFeaturedVideoInput,
  HomepageFeaturedVideoSettings,
  MediaRecord,
  PortfolioMetric,
  PortfolioProjectRecord,
  PostGalleryInputItem,
  PostGalleryItem,
  PostRecord,
  PostStatus,
  TipTapDoc,
} from './types.ts';

interface RawMediaRow {
  id: string;
  filename: string;
  storage_key: string;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  caption: string;
  created_at: string;
}

interface RawPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_json: string;
  featured_image_id: string | null;
  gallery_json: string;
  embedded_media_json?: string;
  status: PostStatus;
  author: string;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  allow_indexing: number;
  is_featured?: number;
  event_start_date?: string | null;
  event_end_date?: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawPortfolioRow {
  id: string;
  title: string;
  slug: string;
  category: string;
  client_name: string;
  location: string;
  event_date: string;
  guests: string;
  summary: string;
  challenge: string;
  execution: string;
  services_executed_json: string;
  metrics_json: string;
  technical_specs_json: string;
  featured_image_id: string | null;
  gallery_json: string;
  embedded_media_json?: string;
  video_label: string;
  video_duration: string;
  video_poster_id: string | null;
  status: PostStatus;
  is_featured: number;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

interface RawCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
  post_count?: number;
}

export function mapMediaRow(row: RawMediaRow): MediaRecord {
  return {
    ...row,
    width: row.width ?? null,
    height: row.height ?? null,
    alt_text: row.alt_text || '',
    caption: row.caption || '',
    url: normalizeMediaUrl(row.storage_key),
  };
}

function parseJsonArrayStrings(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.length > 0)
      : [];
  } catch {
    return [];
  }
}

const MAX_POST_GALLERY_ITEMS = 40;

interface StoredPostGalleryEntry {
  mediaId: string;
  alt_text?: string;
  caption?: string;
}

function parsePostGalleryEntries(raw: string | null | undefined): StoredPostGalleryEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: StoredPostGalleryEntry[] = [];
    for (const entry of parsed) {
      let mediaId = '';
      let altText: string | undefined;
      let caption: string | undefined;

      if (typeof entry === 'string') {
        mediaId = entry.trim();
      } else if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        if (typeof rec.mediaId === 'string') mediaId = rec.mediaId.trim();
        else if (typeof rec.id === 'string') mediaId = rec.id.trim();
        if (typeof rec.alt_text === 'string') altText = rec.alt_text.trim().slice(0, 300);
        if (typeof rec.caption === 'string') caption = rec.caption.trim().slice(0, 500);
      }

      if (!mediaId || seen.has(mediaId)) continue;
      seen.add(mediaId);
      const item: StoredPostGalleryEntry = {mediaId};
      if (altText !== undefined) item.alt_text = altText;
      if (caption !== undefined) item.caption = caption;
      out.push(item);
      if (out.length >= MAX_POST_GALLERY_ITEMS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function sanitizeGalleryInputItems(raw: unknown): StoredPostGalleryEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: StoredPostGalleryEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const rawId =
      typeof rec.mediaId === 'string'
        ? rec.mediaId.trim()
        : typeof rec.id === 'string'
          ? rec.id.trim()
          : '';
    if (!rawId || seen.has(rawId)) continue;
    seen.add(rawId);
    const item: StoredPostGalleryEntry = {mediaId: rawId.slice(0, 128)};
    if (typeof rec.alt_text === 'string') {
      item.alt_text = rec.alt_text.trim().slice(0, 300);
    }
    if (typeof rec.caption === 'string') {
      item.caption = rec.caption.trim().slice(0, 500);
    }
    out.push(item);
    if (out.length >= MAX_POST_GALLERY_ITEMS) break;
  }
  return out;
}

async function hydratePosts(db: CmsD1Database, rawPosts: RawPostRow[]): Promise<PostRecord[]> {
  if (rawPosts.length === 0) return [];

  const postIds = rawPosts.map((p) => p.id);
  const mediaIdSet = new Set<string>();
  const galleryEntriesByPost = new Map<string, StoredPostGalleryEntry[]>();

  for (const p of rawPosts) {
    if (p.featured_image_id) mediaIdSet.add(p.featured_image_id);
    if (p.og_image_id) mediaIdSet.add(p.og_image_id);
    const entries = parsePostGalleryEntries(p.gallery_json);
    galleryEntriesByPost.set(p.id, entries);
    for (const entry of entries) mediaIdSet.add(entry.mediaId);
  }

  const mediaMap = new Map<string, MediaRecord>();
  if (mediaIdSet.size > 0) {
    const ids = Array.from(mediaIdSet);
    const placeholders = ids.map(() => '?').join(',');
    const mediaRes = await db
      .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
      .bind(...ids)
      .all<RawMediaRow>();
    for (const row of mediaRes.results) {
      mediaMap.set(row.id, mapMediaRow(row));
    }
  }

  const categoriesByPost = new Map<string, CategoryRecord[]>();
  const postPlaceholders = postIds.map(() => '?').join(',');
  const catRes = await db
    .prepare(
      `SELECT pc.post_id, c.id, c.name, c.slug, c.description, c.created_at
       FROM post_categories pc
       INNER JOIN categories c ON c.id = pc.category_id
       WHERE pc.post_id IN (${postPlaceholders})
       ORDER BY c.name ASC`,
    )
    .bind(...postIds)
    .all<RawCategoryRow & {post_id: string}>();

  for (const row of catRes.results) {
    const list = categoriesByPost.get(row.post_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      created_at: row.created_at,
    });
    categoriesByPost.set(row.post_id, list);
  }

  return rawPosts.map((row) => {
    const doc = sanitizeTipTapDoc(row.content_json);
    const rawEntries = galleryEntriesByPost.get(row.id) ?? [];

    const effectiveEntries: StoredPostGalleryEntry[] =
      rawEntries.length > 0
        ? rawEntries
        : row.featured_image_id && mediaMap.has(row.featured_image_id)
          ? [{mediaId: row.featured_image_id}]
          : [];

    const gallery: PostGalleryItem[] = effectiveEntries
      .map((entry) => {
        const media = mediaMap.get(entry.mediaId);
        if (!media) return null;
        return {
          mediaId: media.id,
          url: media.url,
          alt_text: entry.alt_text !== undefined ? entry.alt_text : media.alt_text,
          caption: entry.caption !== undefined ? entry.caption : media.caption,
          width: media.width,
          height: media.height,
        };
      })
      .filter((item): item is PostGalleryItem => Boolean(item));

    const leadGallery = gallery[0] ?? null;
    const baseLeadMedia = leadGallery
      ? mediaMap.get(leadGallery.mediaId) ?? null
      : row.featured_image_id
        ? mediaMap.get(row.featured_image_id) ?? null
        : null;
    const featuredImage: MediaRecord | null = baseLeadMedia
      ? {
          ...baseLeadMedia,
          alt_text: leadGallery ? leadGallery.alt_text : baseLeadMedia.alt_text,
          caption: leadGallery ? leadGallery.caption : baseLeadMedia.caption,
        }
      : null;

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt || '',
      content_json: doc,
      featured_image_id: featuredImage?.id ?? null,
      featured_image: featuredImage,
      gallery_ids: gallery.map((g) => g.mediaId),
      gallery,
      embedded_media: sanitizeEmbeddedMediaArray(row.embedded_media_json),
      status: row.status,
      author: row.author || 'White Horse Productions',
      categories: categoriesByPost.get(row.id) ?? [],
      seo_title: row.seo_title || '',
      seo_description: row.seo_description || '',
      canonical_url: row.canonical_url || '',
      og_title: row.og_title || '',
      og_description: row.og_description || '',
      og_image_id: row.og_image_id || null,
      og_image: row.og_image_id ? mediaMap.get(row.og_image_id) ?? null : null,
      allow_indexing: row.allow_indexing === 1,
      is_featured: Number(row.is_featured ?? 0) === 1,
      event_start_date: row.event_start_date || null,
      event_end_date: row.event_end_date || null,
      published_at: row.published_at || null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

function parseMetricsArray(raw: string | null | undefined): PortfolioMetric[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is {label: unknown; value: unknown} =>
          Boolean(m && typeof m === 'object' && typeof m.label === 'string' && typeof m.value === 'string'),
      )
      .map((m) => ({
        label: String(m.label).trim().slice(0, 80),
        value: String(m.value).trim().slice(0, 80),
      }))
      .filter((m) => m.label && m.value);
  } catch {
    return [];
  }
}

async function hydratePortfolioProjects(
  db: CmsD1Database,
  rawRows: RawPortfolioRow[],
): Promise<PortfolioProjectRecord[]> {
  if (rawRows.length === 0) return [];

  const mediaIdSet = new Set<string>();
  const galleryIdsByProj = new Map<string, string[]>();

  for (const row of rawRows) {
    if (row.featured_image_id) mediaIdSet.add(row.featured_image_id);
    if (row.video_poster_id) mediaIdSet.add(row.video_poster_id);
    const gIds = parseJsonArrayStrings(row.gallery_json);
    galleryIdsByProj.set(row.id, gIds);
    for (const gid of gIds) mediaIdSet.add(gid);
  }

  const mediaMap = new Map<string, MediaRecord>();
  if (mediaIdSet.size > 0) {
    const ids = Array.from(mediaIdSet);
    const ph = ids.map(() => '?').join(',');
    const res = await db
      .prepare(`SELECT * FROM media WHERE id IN (${ph})`)
      .bind(...ids)
      .all<RawMediaRow>();
    for (const m of res.results) {
      mediaMap.set(m.id, mapMediaRow(m));
    }
  }

  return rawRows.map((row) => {
    const gIds = galleryIdsByProj.get(row.id) ?? [];
    const gallery: PostGalleryItem[] = gIds
      .map((gid) => mediaMap.get(gid))
      .filter((m): m is MediaRecord => Boolean(m))
      .map((m) => ({
        mediaId: m.id,
        url: m.url,
        alt_text: m.alt_text,
        caption: m.caption,
        width: m.width,
        height: m.height,
      }));

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      category: row.category,
      client_name: row.client_name || '',
      location: row.location || '',
      event_date: row.event_date || '',
      guests: row.guests || '',
      summary: row.summary || '',
      challenge: row.challenge || '',
      execution: row.execution || '',
      services_executed: parseJsonArrayStrings(row.services_executed_json),
      metrics: parseMetricsArray(row.metrics_json),
      technical_specs: parseJsonArrayStrings(row.technical_specs_json),
      featured_image_id: row.featured_image_id || null,
      featured_image: row.featured_image_id ? mediaMap.get(row.featured_image_id) ?? null : null,
      gallery_ids: gIds,
      gallery,
      embedded_media: sanitizeEmbeddedMediaArray(row.embedded_media_json),
      video_label: row.video_label || '',
      video_duration: row.video_duration || '',
      video_poster_id: row.video_poster_id || null,
      video_poster: row.video_poster_id ? mediaMap.get(row.video_poster_id) ?? null : null,
      status: row.status,
      is_featured: Number(row.is_featured ?? 0) === 1,
      sort_order: Number(row.sort_order ?? 0),
      seo_title: row.seo_title || '',
      seo_description: row.seo_description || '',
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

export async function recordAuditLog(
  db: CmsD1Database,
  administrator: string,
  action: string,
  entityType: string,
  entityId: string,
  details = '',
): Promise<void> {
  const id = generateId('audit');
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO audit_logs (id, administrator, action, entity_type, entity_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, administrator, action, entityType, entityId, details.slice(0, 500), createdAt)
    .run();
}

export async function getBlogSettings(db: CmsD1Database): Promise<BlogSettings> {
  const rows = await db
    .prepare(
      `SELECT key, value FROM settings WHERE key IN ('blog_title', 'blog_description', 'posts_per_page', 'default_author')`,
    )
    .all<{key: string; value: string}>();

  const map = new Map(rows.results.map((r) => [r.key, r.value]));
  const parsedPerPage = Number(map.get('posts_per_page') ?? 9);
  return {
    blog_title: map.get('blog_title') || 'White Horse Productions Works',
    blog_description:
      map.get('blog_description') ||
      'Production stories, stage architecture insights, and event management dispatches from White Horse Productions.',
    posts_per_page: Number.isFinite(parsedPerPage) && parsedPerPage >= 1 && parsedPerPage <= 50 ? parsedPerPage : 9,
    default_author: map.get('default_author') || 'White Horse Productions',
  };
}

export async function updateBlogSettings(
  db: CmsD1Database,
  input: Partial<BlogSettings>,
): Promise<BlogSettings> {
  const now = new Date().toISOString();
  const current = await getBlogSettings(db);
  const next: BlogSettings = {
    blog_title:
      typeof input.blog_title === 'string' && input.blog_title.trim()
        ? input.blog_title.trim().slice(0, 140)
        : current.blog_title,
    blog_description:
      typeof input.blog_description === 'string' && input.blog_description.trim()
        ? input.blog_description.trim().slice(0, 400)
        : current.blog_description,
    posts_per_page:
      typeof input.posts_per_page === 'number' && Number.isFinite(input.posts_per_page)
        ? Math.min(50, Math.max(1, Math.round(input.posts_per_page)))
        : current.posts_per_page,
    default_author:
      typeof input.default_author === 'string' && input.default_author.trim()
        ? input.default_author.trim().slice(0, 100)
        : current.default_author,
  };

  const pairs: Array<[string, string]> = [
    ['blog_title', next.blog_title],
    ['blog_description', next.blog_description],
    ['posts_per_page', String(next.posts_per_page)],
    ['default_author', next.default_author],
  ];

  for (const [k, v] of pairs) {
    await db
      .prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      )
      .bind(k, v, now)
      .run();
  }

  return next;
}

export const HOMEPAGE_FEATURED_VIDEO_KEY = 'homepage_featured_video';

const DEFAULT_FEATURED_VIDEO: HomepageFeaturedVideoSettings = {
  enabled: false,
  video_url: '',
  youtube_id: null,
  embed_url: null,
  media_type: 'video',
  heading: 'Our Work in Motion',
  description: '',
};

export async function getHomepageFeaturedVideo(
  db: CmsD1Database,
): Promise<HomepageFeaturedVideoSettings> {
  const row = await db
    .prepare('SELECT value FROM settings WHERE key = ?')
    .bind(HOMEPAGE_FEATURED_VIDEO_KEY)
    .first<{value: string}>();

  if (!row?.value) {
    return {...DEFAULT_FEATURED_VIDEO};
  }

  try {
    const parsed = JSON.parse(row.value) as Record<string, unknown>;
    const rawUrl = typeof parsed.video_url === 'string' ? parsed.video_url.trim() : '';
    const ytParsed = rawUrl ? parseEmbeddedMediaUrl(rawUrl) : null;
    const validYt = ytParsed && ytParsed.provider === 'youtube' ? ytParsed : null;

    const heading =
      typeof parsed.heading === 'string'
        ? parsed.heading.trim().slice(0, 120)
        : DEFAULT_FEATURED_VIDEO.heading;
    const description =
      typeof parsed.description === 'string'
        ? parsed.description.trim().slice(0, 320)
        : '';

    return {
      enabled: Boolean(parsed.enabled) && Boolean(validYt),
      video_url: validYt ? validYt.url : '',
      youtube_id: validYt ? validYt.external_id : null,
      embed_url: validYt ? validYt.embed_url : null,
      media_type: validYt?.media_type === 'short' ? 'short' : 'video',
      heading,
      description,
    };
  } catch {
    return {...DEFAULT_FEATURED_VIDEO};
  }
}

export async function updateHomepageFeaturedVideo(
  db: CmsD1Database,
  input: HomepageFeaturedVideoInput,
  administrator: string,
): Promise<
  | {ok: true; video: HomepageFeaturedVideoSettings}
  | {ok: false; status: number; error: string}
> {
  const current = await getHomepageFeaturedVideo(db);
  const rawUrl =
    typeof input.video_url === 'string' ? input.video_url.trim() : current.video_url;
  const enabled = typeof input.enabled === 'boolean' ? input.enabled : current.enabled;
  const heading =
    typeof input.heading === 'string' ? input.heading.trim().slice(0, 120) : current.heading;
  const description =
    typeof input.description === 'string'
      ? input.description.trim().slice(0, 320)
      : current.description;

  let nextUrl = '';
  let youtubeId: string | null = null;
  let embedUrl: string | null = null;
  let mediaType: 'video' | 'short' = 'video';

  if (rawUrl) {
    const parsed = parseEmbeddedMediaUrl(rawUrl);
    if (!parsed || parsed.provider !== 'youtube') {
      return {
        ok: false,
        status: 400,
        error:
          'Please enter a valid YouTube video URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...).',
      };
    }
    nextUrl = parsed.url;
    youtubeId = parsed.external_id;
    embedUrl = parsed.embed_url;
    mediaType = parsed.media_type === 'short' ? 'short' : 'video';
  } else if (enabled) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a valid YouTube video URL before enabling the featured video section.',
    };
  }

  const next: HomepageFeaturedVideoSettings = {
    enabled: Boolean(enabled && youtubeId),
    video_url: nextUrl,
    youtube_id: youtubeId,
    embed_url: embedUrl,
    media_type: mediaType,
    heading,
    description,
  };

  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(HOMEPAGE_FEATURED_VIDEO_KEY, JSON.stringify(next), now)
    .run();

  await recordAuditLog(
    db,
    administrator,
    'featured_video.update',
    'settings',
    HOMEPAGE_FEATURED_VIDEO_KEY,
    next.enabled && next.youtube_id
      ? `Enabled YouTube video (${next.youtube_id})`
      : next.youtube_id
        ? `Disabled YouTube video (${next.youtube_id})`
        : 'Cleared homepage featured video',
  );

  return {ok: true, video: next};
}

export const HERO_FEATURED_MEDIA_KEY = 'hero_featured_media_ids';
const MAX_HERO_FEATURED_MEDIA = 20;

export async function getHeroFeaturedMediaIds(db: CmsD1Database): Promise<string[]> {
  const row = await db
    .prepare('SELECT value FROM settings WHERE key = ?')
    .bind(HERO_FEATURED_MEDIA_KEY)
    .first<{value: string}>();
  if (!row?.value) return [];
  const parsed = parseJsonArrayStrings(row.value);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const id of parsed) {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
    if (unique.length >= MAX_HERO_FEATURED_MEDIA) break;
  }
  return unique;
}

export async function getHeroFeaturedMedia(db: CmsD1Database): Promise<MediaRecord[]> {
  const ids = await getHeroFeaturedMediaIds(db);
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await db
    .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
    .bind(...ids)
    .all<RawMediaRow>();
  const byId = new Map<string, MediaRecord>();
  for (const row of rows.results) {
    byId.set(row.id, mapMediaRow(row));
  }
  return ids.map((id) => byId.get(id)).filter((item): item is MediaRecord => Boolean(item));
}

export async function updateHeroFeaturedMedia(
  db: CmsD1Database,
  mediaIds: string[],
  administrator: string,
): Promise<MediaRecord[]> {
  const seen = new Set<string>();
  const requested: string[] = [];
  for (const rawId of mediaIds) {
    if (typeof rawId !== 'string') continue;
    const trimmed = rawId.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    requested.push(trimmed);
    if (requested.length >= MAX_HERO_FEATURED_MEDIA) break;
  }

  let validMedia: MediaRecord[] = [];
  if (requested.length > 0) {
    const placeholders = requested.map(() => '?').join(', ');
    const rows = await db
      .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
      .bind(...requested)
      .all<RawMediaRow>();
    const byId = new Map<string, MediaRecord>();
    for (const row of rows.results) {
      byId.set(row.id, mapMediaRow(row));
    }
    validMedia = requested
      .map((id) => byId.get(id))
      .filter((item): item is MediaRecord => Boolean(item));
  }

  const orderedIds = validMedia.map((m) => m.id);
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(HERO_FEATURED_MEDIA_KEY, JSON.stringify(orderedIds), now)
    .run();

  await recordAuditLog(
    db,
    administrator,
    'hero_media.update',
    'settings',
    HERO_FEATURED_MEDIA_KEY,
    `${orderedIds.length} featured hero image${orderedIds.length === 1 ? '' : 's'}`,
  );

  return validMedia;
}

export const ABOUT_PAGE_CONTENT_KEY = 'about_page_content';

function sanitizeTextField(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed.slice(0, maxLen);
}

function sanitizeCtaHref(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 200);
  }
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 300);
  }
  return fallback;
}

function sanitizeNullableId(val: unknown): string | null {
  if (val === null) return null;
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 128) : null;
}

async function readRawAboutInput(db: CmsD1Database): Promise<AboutPageInput> {
  const row = await db
    .prepare('SELECT value FROM settings WHERE key = ?')
    .bind(ABOUT_PAGE_CONTENT_KEY)
    .first<{value: string}>();

  if (!row?.value) return {...DEFAULT_ABOUT_INPUT};

  try {
    const parsed = JSON.parse(row.value) as Record<string, unknown>;
    return {
      intro_eyebrow: sanitizeTextField(parsed.intro_eyebrow, DEFAULT_ABOUT_INPUT.intro_eyebrow, 160),
      intro_heading: sanitizeTextField(parsed.intro_heading, DEFAULT_ABOUT_INPUT.intro_heading, 220),
      intro_description: sanitizeTextField(
        parsed.intro_description,
        DEFAULT_ABOUT_INPUT.intro_description,
        2500,
      ),
      intro_image_id: sanitizeNullableId(parsed.intro_image_id),
      motto_eyebrow: sanitizeTextField(parsed.motto_eyebrow, DEFAULT_ABOUT_INPUT.motto_eyebrow, 160),
      motto_heading: sanitizeTextField(parsed.motto_heading, DEFAULT_ABOUT_INPUT.motto_heading, 220),
      motto_description: sanitizeTextField(
        parsed.motto_description,
        DEFAULT_ABOUT_INPUT.motto_description,
        2500,
      ),
      founder_eyebrow: sanitizeTextField(
        parsed.founder_eyebrow,
        DEFAULT_ABOUT_INPUT.founder_eyebrow,
        160,
      ),
      founder_heading: sanitizeTextField(
        parsed.founder_heading,
        DEFAULT_ABOUT_INPUT.founder_heading,
        220,
      ),
      founder_name: sanitizeTextField(parsed.founder_name, DEFAULT_ABOUT_INPUT.founder_name, 140),
      founder_role: sanitizeTextField(parsed.founder_role, DEFAULT_ABOUT_INPUT.founder_role, 180),
      founder_bio: sanitizeTextField(parsed.founder_bio, DEFAULT_ABOUT_INPUT.founder_bio, 4000),
      founder_image_id: sanitizeNullableId(parsed.founder_image_id),
      team_eyebrow: sanitizeTextField(parsed.team_eyebrow, DEFAULT_ABOUT_INPUT.team_eyebrow, 160),
      team_heading: sanitizeTextField(parsed.team_heading, DEFAULT_ABOUT_INPUT.team_heading, 220),
      team_description: sanitizeTextField(
        parsed.team_description,
        DEFAULT_ABOUT_INPUT.team_description,
        2500,
      ),
      team_image_id: sanitizeNullableId(parsed.team_image_id),
      closing_heading: sanitizeTextField(
        parsed.closing_heading,
        DEFAULT_ABOUT_INPUT.closing_heading,
        220,
      ),
      closing_description: sanitizeTextField(
        parsed.closing_description,
        DEFAULT_ABOUT_INPUT.closing_description,
        2000,
      ),
      closing_cta_label: sanitizeTextField(
        parsed.closing_cta_label,
        DEFAULT_ABOUT_INPUT.closing_cta_label,
        100,
      ),
      closing_cta_href: sanitizeCtaHref(
        parsed.closing_cta_href,
        DEFAULT_ABOUT_INPUT.closing_cta_href,
      ),
    };
  } catch {
    return {...DEFAULT_ABOUT_INPUT};
  }
}

async function hydrateAboutContent(
  db: CmsD1Database,
  input: AboutPageInput,
): Promise<AboutPageContent> {
  const ids = [input.intro_image_id, input.founder_image_id, input.team_image_id].filter(
    (id): id is string => Boolean(id),
  );
  const uniqueIds = Array.from(new Set(ids));
  const byId = new Map<string, MediaRecord>();

  if (uniqueIds.length > 0) {
    const placeholders = uniqueIds.map(() => '?').join(', ');
    const rows = await db
      .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
      .bind(...uniqueIds)
      .all<RawMediaRow>();
    for (const row of rows.results) {
      byId.set(row.id, mapMediaRow(row));
    }
  }

  const intro_image = input.intro_image_id ? byId.get(input.intro_image_id) ?? null : null;
  const founder_image = input.founder_image_id ? byId.get(input.founder_image_id) ?? null : null;
  const team_image = input.team_image_id ? byId.get(input.team_image_id) ?? null : null;

  return {
    ...input,
    intro_image_id: intro_image ? intro_image.id : null,
    founder_image_id: founder_image ? founder_image.id : null,
    team_image_id: team_image ? team_image.id : null,
    intro_image,
    founder_image,
    team_image,
  };
}

export async function getAboutPageContent(db: CmsD1Database): Promise<AboutPageContent> {
  const raw = await readRawAboutInput(db);
  return hydrateAboutContent(db, raw);
}

export async function updateAboutPageContent(
  db: CmsD1Database,
  patch: Record<string, unknown>,
  administrator: string,
): Promise<AboutPageContent> {
  const current = await readRawAboutInput(db);

  const next: AboutPageInput = {
    intro_eyebrow:
      'intro_eyebrow' in patch
        ? sanitizeTextField(patch.intro_eyebrow, current.intro_eyebrow, 160)
        : current.intro_eyebrow,
    intro_heading:
      'intro_heading' in patch
        ? sanitizeTextField(patch.intro_heading, current.intro_heading, 220)
        : current.intro_heading,
    intro_description:
      'intro_description' in patch
        ? sanitizeTextField(patch.intro_description, current.intro_description, 2500)
        : current.intro_description,
    intro_image_id:
      'intro_image_id' in patch ? sanitizeNullableId(patch.intro_image_id) : current.intro_image_id,
    motto_eyebrow:
      'motto_eyebrow' in patch
        ? sanitizeTextField(patch.motto_eyebrow, current.motto_eyebrow, 160)
        : current.motto_eyebrow,
    motto_heading:
      'motto_heading' in patch
        ? sanitizeTextField(patch.motto_heading, current.motto_heading, 220)
        : current.motto_heading,
    motto_description:
      'motto_description' in patch
        ? sanitizeTextField(patch.motto_description, current.motto_description, 2500)
        : current.motto_description,
    founder_eyebrow:
      'founder_eyebrow' in patch
        ? sanitizeTextField(patch.founder_eyebrow, current.founder_eyebrow, 160)
        : current.founder_eyebrow,
    founder_heading:
      'founder_heading' in patch
        ? sanitizeTextField(patch.founder_heading, current.founder_heading, 220)
        : current.founder_heading,
    founder_name:
      'founder_name' in patch
        ? sanitizeTextField(patch.founder_name, current.founder_name, 140)
        : current.founder_name,
    founder_role:
      'founder_role' in patch
        ? sanitizeTextField(patch.founder_role, current.founder_role, 180)
        : current.founder_role,
    founder_bio:
      'founder_bio' in patch
        ? sanitizeTextField(patch.founder_bio, current.founder_bio, 4000)
        : current.founder_bio,
    founder_image_id:
      'founder_image_id' in patch
        ? sanitizeNullableId(patch.founder_image_id)
        : current.founder_image_id,
    team_eyebrow:
      'team_eyebrow' in patch
        ? sanitizeTextField(patch.team_eyebrow, current.team_eyebrow, 160)
        : current.team_eyebrow,
    team_heading:
      'team_heading' in patch
        ? sanitizeTextField(patch.team_heading, current.team_heading, 220)
        : current.team_heading,
    team_description:
      'team_description' in patch
        ? sanitizeTextField(patch.team_description, current.team_description, 2500)
        : current.team_description,
    team_image_id:
      'team_image_id' in patch ? sanitizeNullableId(patch.team_image_id) : current.team_image_id,
    closing_heading:
      'closing_heading' in patch
        ? sanitizeTextField(patch.closing_heading, current.closing_heading, 220)
        : current.closing_heading,
    closing_description:
      'closing_description' in patch
        ? sanitizeTextField(patch.closing_description, current.closing_description, 2000)
        : current.closing_description,
    closing_cta_label:
      'closing_cta_label' in patch
        ? sanitizeTextField(patch.closing_cta_label, current.closing_cta_label, 100)
        : current.closing_cta_label,
    closing_cta_href:
      'closing_cta_href' in patch
        ? sanitizeCtaHref(patch.closing_cta_href, current.closing_cta_href)
        : current.closing_cta_href,
  };

  const hydrated = await hydrateAboutContent(db, next);
  const persisted: AboutPageInput = {
    intro_eyebrow: hydrated.intro_eyebrow,
    intro_heading: hydrated.intro_heading,
    intro_description: hydrated.intro_description,
    intro_image_id: hydrated.intro_image_id,
    motto_eyebrow: hydrated.motto_eyebrow,
    motto_heading: hydrated.motto_heading,
    motto_description: hydrated.motto_description,
    founder_eyebrow: hydrated.founder_eyebrow,
    founder_heading: hydrated.founder_heading,
    founder_name: hydrated.founder_name,
    founder_role: hydrated.founder_role,
    founder_bio: hydrated.founder_bio,
    founder_image_id: hydrated.founder_image_id,
    team_eyebrow: hydrated.team_eyebrow,
    team_heading: hydrated.team_heading,
    team_description: hydrated.team_description,
    team_image_id: hydrated.team_image_id,
    closing_heading: hydrated.closing_heading,
    closing_description: hydrated.closing_description,
    closing_cta_label: hydrated.closing_cta_label,
    closing_cta_href: hydrated.closing_cta_href,
  };

  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(ABOUT_PAGE_CONTENT_KEY, JSON.stringify(persisted), new Date().toISOString())
    .run();

  await recordAuditLog(
    db,
    administrator,
    'about_page.update',
    'settings',
    ABOUT_PAGE_CONTENT_KEY,
    'Updated About page copy and media selections',
  );

  return hydrated;
}

export async function listPublicPosts(
  db: CmsD1Database,
  opts: {
    page?: number;
    limit?: number;
    categorySlug?: string;
    search?: string;
    sort?: 'event_desc' | 'event_asc' | 'featured' | 'recent';
  },
): Promise<{
  posts: PostRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const settings = await getBlogSettings(db);
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const limit = Math.min(30, Math.max(1, Math.floor(opts.limit ?? settings.posts_per_page)));
  const offset = (page - 1) * limit;

  const whereParts = [`p.status = 'published'`];
  const binds: unknown[] = [];

  if (opts.categorySlug) {
    whereParts.push(
      `EXISTS (SELECT 1 FROM post_categories pc INNER JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = p.id AND c.slug = ?)`,
    );
    binds.push(opts.categorySlug.trim().toLowerCase());
  }

  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    whereParts.push(`(p.title LIKE ? OR p.excerpt LIKE ? OR p.author LIKE ?)`);
    binds.push(q, q, q);
  }

  const whereSql = whereParts.join(' AND ');
  const countRow = await db
    .prepare(`SELECT COUNT(*) as total FROM posts p WHERE ${whereSql}`)
    .bind(...binds)
    .first<{total: number}>();
  const total = Number(countRow?.total ?? 0);

  const orderBy =
    opts.sort === 'event_asc'
      ? `CASE WHEN p.event_start_date IS NOT NULL AND p.event_start_date != '' THEN 0 ELSE 1 END ASC,
         p.event_start_date ASC,
         COALESCE(p.event_end_date, p.event_start_date) ASC,
         p.created_at DESC`
      : `CASE WHEN p.event_start_date IS NOT NULL AND p.event_start_date != '' THEN 0 ELSE 1 END ASC,
         p.event_start_date DESC,
         COALESCE(p.event_end_date, p.event_start_date) DESC,
         p.created_at DESC`;

  const rows = await db
    .prepare(
      `SELECT p.* FROM posts p WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
    )
    .bind(...binds, limit, offset)
    .all<RawPostRow>();

  const posts = await hydratePosts(db, rows.results);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {posts, total, page, limit, totalPages};
}

export async function getPublicPostBySlug(
  db: CmsD1Database,
  slug: string,
  previewToken?: string | null,
): Promise<{post: PostRecord; isPreview: boolean; relatedPosts: PostRecord[]} | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const row = await db
    .prepare('SELECT * FROM posts WHERE slug = ? LIMIT 1')
    .bind(cleanSlug)
    .first<RawPostRow>();

  if (!row) return null;

  let isPreview = false;
  if (row.status !== 'published') {
    if (!previewToken) {
      return null;
    }
    const tokenHash = await sha256Hex(previewToken.trim());
    const nowIso = new Date().toISOString();
    const tokenRow = await db
      .prepare(
        `SELECT token_hash FROM preview_tokens
         WHERE token_hash = ? AND post_id = ? AND expires_at > ? LIMIT 1`,
      )
      .bind(tokenHash, row.id, nowIso)
      .first<{token_hash: string}>();
    if (!tokenRow) {
      return null;
    }
    isPreview = true;
  } else if (previewToken) {
    const tokenHash = await sha256Hex(previewToken.trim());
    const nowIso = new Date().toISOString();
    const tokenRow = await db
      .prepare(
        `SELECT token_hash FROM preview_tokens
         WHERE token_hash = ? AND post_id = ? AND expires_at > ? LIMIT 1`,
      )
      .bind(tokenHash, row.id, nowIso)
      .first<{token_hash: string}>();
    if (tokenRow) isPreview = true;
  }

  const [post] = await hydratePosts(db, [row]);
  if (!post) return null;

  // Fetch up to 3 related published posts
  const categoryIds = post.categories.map((c) => c.id);
  let relatedRows: RawPostRow[] = [];
  if (categoryIds.length > 0) {
    const ph = categoryIds.map(() => '?').join(',');
    const res = await db
      .prepare(
        `SELECT DISTINCT p.* FROM posts p
         INNER JOIN post_categories pc ON pc.post_id = p.id
         WHERE p.status = 'published' AND p.id != ? AND pc.category_id IN (${ph})
         ORDER BY CASE WHEN p.event_start_date IS NOT NULL AND p.event_start_date != '' THEN 0 ELSE 1 END ASC,
                  p.event_start_date DESC,
                  COALESCE(p.event_end_date, p.event_start_date) DESC,
                  p.created_at DESC
         LIMIT 3`,
      )
      .bind(post.id, ...categoryIds)
      .all<RawPostRow>();
    relatedRows = res.results;
  }

  if (relatedRows.length < 3) {
    const existingIds = [post.id, ...relatedRows.map((r) => r.id)];
    const ph = existingIds.map(() => '?').join(',');
    const fallback = await db
      .prepare(
        `SELECT * FROM posts WHERE status = 'published' AND id NOT IN (${ph})
         ORDER BY CASE WHEN event_start_date IS NOT NULL AND event_start_date != '' THEN 0 ELSE 1 END ASC,
                  event_start_date DESC,
                  COALESCE(event_end_date, event_start_date) DESC,
                  created_at DESC
         LIMIT ?`,
      )
      .bind(...existingIds, 3 - relatedRows.length)
      .all<RawPostRow>();
    relatedRows = [...relatedRows, ...fallback.results];
  }

  const relatedPosts = await hydratePosts(db, relatedRows);
  return {post, isPreview, relatedPosts};
}

export async function listCategories(
  db: CmsD1Database,
  onlyPublishedCount = false,
): Promise<CategoryRecord[]> {
  const joinFilter = onlyPublishedCount
    ? `LEFT JOIN post_categories pc ON pc.category_id = c.id
       LEFT JOIN posts p ON p.id = pc.post_id AND p.status = 'published'`
    : `LEFT JOIN post_categories pc ON pc.category_id = c.id
       LEFT JOIN posts p ON p.id = pc.post_id`;

  const res = await db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.created_at, COUNT(p.id) as post_count
       FROM categories c
       ${joinFilter}
       GROUP BY c.id
       ORDER BY c.name ASC`,
    )
    .all<RawCategoryRow>();

  return res.results.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    created_at: r.created_at,
    post_count: Number(r.post_count ?? 0),
  }));
}

export async function getCategoryBySlug(db: CmsD1Database, slug: string): Promise<CategoryRecord | null> {
  const row = await db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.created_at, COUNT(p.id) as post_count
       FROM categories c
       LEFT JOIN post_categories pc ON pc.category_id = c.id
       LEFT JOIN posts p ON p.id = pc.post_id AND p.status = 'published'
       WHERE c.slug = ?
       GROUP BY c.id
       LIMIT 1`,
    )
    .bind(slug.trim().toLowerCase())
    .first<RawCategoryRow>();

  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    created_at: row.created_at,
    post_count: Number(row.post_count ?? 0),
  };
}

export async function listAdminPosts(
  db: CmsD1Database,
  opts: {status?: string; categoryId?: string; search?: string; page?: number; limit?: number},
): Promise<{posts: PostRecord[]; total: number; page: number; limit: number; totalPages: number}> {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(opts.limit ?? 20)));
  const offset = (page - 1) * limit;

  const whereParts: string[] = ['1=1'];
  const binds: unknown[] = [];

  if (opts.status && ['draft', 'published', 'archived'].includes(opts.status)) {
    whereParts.push('p.status = ?');
    binds.push(opts.status);
  }

  if (opts.categoryId && opts.categoryId.trim()) {
    whereParts.push(
      `EXISTS (SELECT 1 FROM post_categories pc WHERE pc.post_id = p.id AND pc.category_id = ?)`,
    );
    binds.push(opts.categoryId.trim());
  }

  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    whereParts.push('(p.title LIKE ? OR p.slug LIKE ? OR p.excerpt LIKE ? OR p.author LIKE ?)');
    binds.push(q, q, q, q);
  }

  const whereSql = whereParts.join(' AND ');
  const countRow = await db
    .prepare(`SELECT COUNT(*) as total FROM posts p WHERE ${whereSql}`)
    .bind(...binds)
    .first<{total: number}>();
  const total = Number(countRow?.total ?? 0);

  const rows = await db
    .prepare(
      `SELECT p.* FROM posts p WHERE ${whereSql}
       ORDER BY p.updated_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(...binds, limit, offset)
    .all<RawPostRow>();

  const posts = await hydratePosts(db, rows.results);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {posts, total, page, limit, totalPages};
}

export async function getAdminPostById(db: CmsD1Database, id: string): Promise<PostRecord | null> {
  const row = await db
    .prepare('SELECT * FROM posts WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawPostRow>();
  if (!row) return null;
  const [post] = await hydratePosts(db, [row]);
  return post ?? null;
}

export async function checkSlugAvailability(
  db: CmsD1Database,
  rawSlug: string,
  excludePostId?: string,
): Promise<{available: boolean; normalizedSlug: string}> {
  const normalizedSlug = slugify(rawSlug);
  if (!normalizedSlug) {
    return {available: false, normalizedSlug: ''};
  }
  const existing = excludePostId
    ? await db
        .prepare('SELECT id FROM posts WHERE slug = ? AND id != ? LIMIT 1')
        .bind(normalizedSlug, excludePostId)
        .first<{id: string}>()
    : await db
        .prepare('SELECT id FROM posts WHERE slug = ? LIMIT 1')
        .bind(normalizedSlug)
        .first<{id: string}>();

  return {
    available: !existing,
    normalizedSlug,
  };
}

export interface UpsertPostInput {
  title: string;
  slug?: string;
  excerpt?: string;
  content_json?: TipTapDoc | unknown;
  featured_image_id?: string | null;
  gallery_ids?: string[];
  gallery_items?: PostGalleryInputItem[];
  embedded_media?: EmbeddedMediaItem[];
  category_ids?: string[];
  status?: PostStatus;
  author?: string;
  seo_title?: string;
  seo_description?: string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image_id?: string | null;
  allow_indexing?: boolean;
  is_featured?: boolean;
  event_start_date?: string | null;
  event_end_date?: string | null;
}

function resolveValidatedEventDates(
  startInput: unknown,
  endInput: unknown,
): {ok: true; start: string | null; end: string | null} | {ok: false; error: string} {
  const parsedStart = normalizeEventDateInput(startInput);
  if (!parsedStart.valid) {
    return {ok: false, error: 'Event start date must be a valid calendar date (YYYY-MM-DD).'};
  }
  const parsedEnd = normalizeEventDateInput(endInput);
  if (!parsedEnd.valid) {
    return {ok: false, error: 'Event end date must be a valid calendar date (YYYY-MM-DD).'};
  }
  if (parsedEnd.iso && !parsedStart.iso) {
    return {ok: false, error: 'Please select an event start date before adding an end date.'};
  }
  if (parsedStart.iso && parsedEnd.iso && parsedEnd.iso < parsedStart.iso) {
    return {ok: false, error: 'Event end date cannot be earlier than the event start date.'};
  }
  const normalizedEnd =
    parsedStart.iso && parsedEnd.iso && parsedEnd.iso === parsedStart.iso ? null : parsedEnd.iso;
  return {ok: true, start: parsedStart.iso, end: normalizedEnd};
}

async function resolveUniqueAutoSlug(db: CmsD1Database, baseTitle: string): Promise<string> {
  const base = slugify(baseTitle) || `article-${Date.now().toString(36)}`;
  let candidate = base;
  let suffix = 2;
  while (true) {
    const check = await checkSlugAvailability(db, candidate);
    if (check.available) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

async function validateMediaIds(db: CmsD1Database, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const unique = Array.from(new Set(ids.filter((id) => typeof id === 'string' && id.trim())));
  if (unique.length === 0) return [];
  const ph = unique.map(() => '?').join(',');
  const res = await db
    .prepare(`SELECT id FROM media WHERE id IN (${ph})`)
    .bind(...unique)
    .all<{id: string}>();
  const validSet = new Set(res.results.map((r) => r.id));
  return unique.filter((id) => validSet.has(id));
}

async function syncPostCategories(
  db: CmsD1Database,
  postId: string,
  categoryIds: string[],
): Promise<void> {
  await db.prepare('DELETE FROM post_categories WHERE post_id = ?').bind(postId).run();
  const unique = Array.from(new Set(categoryIds.filter((c) => typeof c === 'string' && c.trim())));
  if (unique.length === 0) return;
  const ph = unique.map(() => '?').join(',');
  const validCats = await db
    .prepare(`SELECT id FROM categories WHERE id IN (${ph})`)
    .bind(...unique)
    .all<{id: string}>();
  for (const cat of validCats.results) {
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind(postId, cat.id)
      .run();
  }
}

export async function createPost(
  db: CmsD1Database,
  input: UpsertPostInput,
  administrator: string,
): Promise<{ok: true; post: PostRecord} | {ok: false; status: number; error: string}> {
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 220) : '';
  if (!title) {
    return {ok: false, status: 400, error: 'Article title is required.'};
  }

  let finalSlug = '';
  if (input.slug && input.slug.trim()) {
    const check = await checkSlugAvailability(db, input.slug);
    if (!check.normalizedSlug) {
      return {ok: false, status: 400, error: 'URL slug must contain letters or numbers.'};
    }
    if (!check.available) {
      return {
        ok: false,
        status: 409,
        error: `The URL slug "${check.normalizedSlug}" is already assigned to another article.`,
      };
    }
    finalSlug = check.normalizedSlug;
  } else {
    finalSlug = await resolveUniqueAutoSlug(db, title);
  }

  const sanitizedDoc = sanitizeTipTapDoc(input.content_json);
  const plainText = extractPlainTextFromTipTap(sanitizedDoc);
  const excerpt =
    typeof input.excerpt === 'string' && input.excerpt.trim()
      ? input.excerpt.trim().slice(0, 400)
      : plainText.slice(0, 220);

  const eventDates = resolveValidatedEventDates(input.event_start_date, input.event_end_date);
  if (!eventDates.ok) {
    return {ok: false, status: 400, error: eventDates.error};
  }

  const status: PostStatus =
    input.status === 'published' || input.status === 'archived' ? input.status : 'draft';
  const now = new Date().toISOString();
  const publishedAt = status === 'published' ? now : null;

  const validOgImage = input.og_image_id
    ? (await validateMediaIds(db, [input.og_image_id]))[0] ?? null
    : null;

  let persistedGallery: StoredPostGalleryEntry[] = [];
  if (Array.isArray(input.gallery_items)) {
    const requested = sanitizeGalleryInputItems(input.gallery_items);
    const validIdSet = new Set(await validateMediaIds(db, requested.map((g) => g.mediaId)));
    persistedGallery = requested.filter((g) => validIdSet.has(g.mediaId));
  } else if (Array.isArray(input.gallery_ids) && input.gallery_ids.length > 0) {
    const validIds = await validateMediaIds(db, input.gallery_ids);
    persistedGallery = validIds.map((mediaId) => ({mediaId}));
  } else if (input.featured_image_id) {
    const validFeaturedOnly = (await validateMediaIds(db, [input.featured_image_id]))[0] ?? null;
    if (validFeaturedOnly) persistedGallery = [{mediaId: validFeaturedOnly}];
  }

  const validFeatured = persistedGallery[0]?.mediaId ?? null;
  const sanitizedEmbeds = sanitizeEmbeddedMediaArray(input.embedded_media);

  const id = generateId('post');
  const settings = await getBlogSettings(db);
  const author =
    typeof input.author === 'string' && input.author.trim()
      ? input.author.trim().slice(0, 100)
      : settings.default_author;

  await db
    .prepare(
      `INSERT INTO posts (
        id, title, slug, excerpt, content_json, featured_image_id, gallery_json, embedded_media_json,
        status, author, seo_title, seo_description, canonical_url, og_title, og_description,
        og_image_id, allow_indexing, is_featured, event_start_date, event_end_date,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      title,
      finalSlug,
      excerpt,
      JSON.stringify(sanitizedDoc),
      validFeatured,
      JSON.stringify(persistedGallery),
      JSON.stringify(sanitizedEmbeds),
      status,
      author,
      typeof input.seo_title === 'string' ? input.seo_title.trim().slice(0, 160) : '',
      typeof input.seo_description === 'string' ? input.seo_description.trim().slice(0, 320) : '',
      sanitizeCanonicalUrl(input.canonical_url),
      typeof input.og_title === 'string' ? input.og_title.trim().slice(0, 160) : '',
      typeof input.og_description === 'string' ? input.og_description.trim().slice(0, 320) : '',
      validOgImage,
      input.allow_indexing === false ? 0 : 1,
      input.is_featured === true ? 1 : 0,
      eventDates.start,
      eventDates.end,
      publishedAt,
      now,
      now,
    )
    .run();

  if (Array.isArray(input.category_ids)) {
    await syncPostCategories(db, id, input.category_ids);
  }

  await recordAuditLog(db, administrator, `post.${status === 'published' ? 'create_publish' : 'create'}`, 'post', id, title);
  const created = await getAdminPostById(db, id);
  if (!created) {
    return {ok: false, status: 500, error: 'Failed to retrieve newly created article.'};
  }
  return {ok: true, post: created};
}

export async function updatePost(
  db: CmsD1Database,
  id: string,
  input: Partial<UpsertPostInput>,
  administrator: string,
): Promise<{ok: true; post: PostRecord} | {ok: false; status: number; error: string}> {
  const existing = await getAdminPostById(db, id);
  if (!existing) {
    return {ok: false, status: 404, error: 'Article not found.'};
  }

  const title =
    typeof input.title === 'string' ? input.title.trim().slice(0, 220) : existing.title;
  if (!title) {
    return {ok: false, status: 400, error: 'Article title cannot be empty.'};
  }

  let finalSlug = existing.slug;
  if (typeof input.slug === 'string') {
    const check = await checkSlugAvailability(db, input.slug, id);
    if (!check.normalizedSlug) {
      return {ok: false, status: 400, error: 'URL slug must contain letters or numbers.'};
    }
    if (!check.available) {
      return {
        ok: false,
        status: 409,
        error: `The URL slug "${check.normalizedSlug}" is already assigned to another article.`,
      };
    }
    finalSlug = check.normalizedSlug;
  }

  const sanitizedDoc =
    input.content_json !== undefined
      ? sanitizeTipTapDoc(input.content_json)
      : existing.content_json;

  const excerpt =
    typeof input.excerpt === 'string'
      ? input.excerpt.trim().slice(0, 400)
      : existing.excerpt;

  const status: PostStatus =
    input.status === 'draft' || input.status === 'published' || input.status === 'archived'
      ? input.status
      : existing.status;

  const now = new Date().toISOString();
  let publishedAt = existing.published_at;
  if (status === 'published' && !publishedAt) {
    publishedAt = now;
  }

  const nextStartRaw =
    input.event_start_date !== undefined ? input.event_start_date : existing.event_start_date;
  const nextEndRaw =
    input.event_end_date !== undefined ? input.event_end_date : existing.event_end_date;
  const eventDates = resolveValidatedEventDates(nextStartRaw, nextEndRaw);
  if (!eventDates.ok) {
    return {ok: false, status: 400, error: eventDates.error};
  }

  const validOgImage =
    input.og_image_id === undefined
      ? existing.og_image_id
      : input.og_image_id
        ? (await validateMediaIds(db, [input.og_image_id]))[0] ?? null
        : null;

  let nextGalleryEntries: StoredPostGalleryEntry[];
  let validFeatured: string | null;

  if (input.gallery_items !== undefined) {
    const requested = sanitizeGalleryInputItems(input.gallery_items);
    const validIdSet = new Set(await validateMediaIds(db, requested.map((g) => g.mediaId)));
    nextGalleryEntries = requested.filter((g) => validIdSet.has(g.mediaId));
    validFeatured = nextGalleryEntries[0]?.mediaId ?? null;
  } else if (input.gallery_ids !== undefined) {
    const existingById = new Map(existing.gallery.map((g) => [g.mediaId, g]));
    const validIds = await validateMediaIds(
      db,
      Array.isArray(input.gallery_ids) ? input.gallery_ids : [],
    );
    nextGalleryEntries = validIds.map((mediaId) => {
      const prev = existingById.get(mediaId);
      return prev
        ? {mediaId, alt_text: prev.alt_text, caption: prev.caption}
        : {mediaId};
    });
    validFeatured = nextGalleryEntries[0]?.mediaId ?? null;
  } else if (input.featured_image_id !== undefined) {
    validFeatured = input.featured_image_id
      ? (await validateMediaIds(db, [input.featured_image_id]))[0] ?? null
      : null;
    if (validFeatured) {
      const existingById = new Map(existing.gallery.map((g) => [g.mediaId, g]));
      const rest = existing.gallery
        .filter((g) => g.mediaId !== validFeatured)
        .map((g) => ({mediaId: g.mediaId, alt_text: g.alt_text, caption: g.caption}));
      const prevLead = existingById.get(validFeatured);
      nextGalleryEntries = [
        prevLead
          ? {mediaId: validFeatured, alt_text: prevLead.alt_text, caption: prevLead.caption}
          : {mediaId: validFeatured},
        ...rest,
      ];
    } else {
      nextGalleryEntries = [];
    }
  } else {
    nextGalleryEntries = existing.gallery.map((g) => ({
      mediaId: g.mediaId,
      alt_text: g.alt_text,
      caption: g.caption,
    }));
    validFeatured = existing.featured_image_id ?? nextGalleryEntries[0]?.mediaId ?? null;
  }

  const sanitizedEmbeds =
    input.embedded_media === undefined
      ? existing.embedded_media
      : sanitizeEmbeddedMediaArray(input.embedded_media);

  const author =
    typeof input.author === 'string' && input.author.trim()
      ? input.author.trim().slice(0, 100)
      : existing.author;

  await db
    .prepare(
      `UPDATE posts SET
        title = ?, slug = ?, excerpt = ?, content_json = ?,
        featured_image_id = ?, gallery_json = ?, embedded_media_json = ?, status = ?, author = ?,
        seo_title = ?, seo_description = ?, canonical_url = ?,
        og_title = ?, og_description = ?, og_image_id = ?,
        allow_indexing = ?, is_featured = ?, event_start_date = ?, event_end_date = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      title,
      finalSlug,
      excerpt,
      JSON.stringify(sanitizedDoc),
      validFeatured,
      JSON.stringify(nextGalleryEntries),
      JSON.stringify(sanitizedEmbeds),
      status,
      author,
      typeof input.seo_title === 'string' ? input.seo_title.trim().slice(0, 160) : existing.seo_title,
      typeof input.seo_description === 'string'
        ? input.seo_description.trim().slice(0, 320)
        : existing.seo_description,
      input.canonical_url !== undefined
        ? sanitizeCanonicalUrl(input.canonical_url)
        : existing.canonical_url,
      typeof input.og_title === 'string' ? input.og_title.trim().slice(0, 160) : existing.og_title,
      typeof input.og_description === 'string'
        ? input.og_description.trim().slice(0, 320)
        : existing.og_description,
      validOgImage,
      typeof input.allow_indexing === 'boolean'
        ? input.allow_indexing
          ? 1
          : 0
        : existing.allow_indexing
          ? 1
          : 0,
      typeof input.is_featured === 'boolean'
        ? input.is_featured
          ? 1
          : 0
        : existing.is_featured
          ? 1
          : 0,
      eventDates.start,
      eventDates.end,
      publishedAt,
      now,
      id,
    )
    .run();

  if (Array.isArray(input.category_ids)) {
    await syncPostCategories(db, id, input.category_ids);
  }

  await recordAuditLog(db, administrator, 'post.update', 'post', id, `${title} (${status})`);
  const updated = await getAdminPostById(db, id);
  if (!updated) {
    return {ok: false, status: 500, error: 'Failed to reload updated article.'};
  }
  return {ok: true, post: updated};
}

export async function transitionPostStatus(
  db: CmsD1Database,
  id: string,
  targetStatus: PostStatus,
  administrator: string,
): Promise<{ok: true; post: PostRecord} | {ok: false; status: number; error: string}> {
  const existing = await getAdminPostById(db, id);
  if (!existing) {
    return {ok: false, status: 404, error: 'Article not found.'};
  }

  const now = new Date().toISOString();
  const nextPublishedAt =
    targetStatus === 'published' && !existing.published_at ? now : existing.published_at;

  await db
    .prepare('UPDATE posts SET status = ?, published_at = ?, updated_at = ? WHERE id = ?')
    .bind(targetStatus, nextPublishedAt, now, id)
    .run();

  await recordAuditLog(db, administrator, `post.${targetStatus}`, 'post', id, existing.title);
  const updated = await getAdminPostById(db, id);
  if (!updated) return {ok: false, status: 500, error: 'Failed to reload article.'};
  return {ok: true, post: updated};
}

export async function createPreviewToken(
  db: CmsD1Database,
  postId: string,
  administrator: string,
): Promise<{ok: true; token: string; expiresAt: string; slug: string} | {ok: false; status: number; error: string}> {
  const post = await getAdminPostById(db, postId);
  if (!post) {
    return {ok: false, status: 404, error: 'Article not found.'};
  }
  const rawToken = generateRandomToken(24);
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();

  // Prune expired tokens opportunistically
  await db
    .prepare('DELETE FROM preview_tokens WHERE expires_at <= ?')
    .bind(now.toISOString())
    .run();

  await db
    .prepare(
      `INSERT INTO preview_tokens (token_hash, post_id, created_by, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(tokenHash, postId, administrator, expiresAt, now.toISOString())
    .run();

  await recordAuditLog(db, administrator, 'post.preview_token', 'post', postId, post.slug);
  return {ok: true, token: rawToken, expiresAt, slug: post.slug};
}

export async function deletePost(
  db: CmsD1Database,
  id: string,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string}> {
  const existing = await getAdminPostById(db, id);
  if (!existing) {
    return {ok: false, status: 404, error: 'Article not found.'};
  }
  await db.prepare('DELETE FROM preview_tokens WHERE post_id = ?').bind(id).run();
  await db.prepare('DELETE FROM post_categories WHERE post_id = ?').bind(id).run();
  await db.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
  await recordAuditLog(db, administrator, 'post.delete', 'post', id, existing.title);
  return {ok: true};
}

export async function getDashboardStats(db: CmsD1Database): Promise<DashboardStats> {
  const counts = await db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft,
        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived
       FROM posts`,
    )
    .first<{total: number; published: number; draft: number; archived: number}>();

  const catCount = await db
    .prepare('SELECT COUNT(*) as total FROM categories')
    .first<{total: number}>();
  const mediaCount = await db
    .prepare('SELECT COUNT(*) as total FROM media')
    .first<{total: number}>();
  const projectCounts = await db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
        SUM(CASE WHEN is_featured = 1 AND status = 'published' THEN 1 ELSE 0 END) as featured
       FROM portfolio_projects`,
    )
    .first<{total: number; published: number; featured: number}>();

  const recentEditedRows = await db
    .prepare('SELECT * FROM posts ORDER BY updated_at DESC LIMIT 5')
    .all<RawPostRow>();

  const recentPubRows = await db
    .prepare(
      `SELECT * FROM posts WHERE status = 'published'
       ORDER BY COALESCE(published_at, created_at) DESC LIMIT 5`,
    )
    .all<RawPostRow>();

  const [recentlyEdited, recentlyPublished] = await Promise.all([
    hydratePosts(db, recentEditedRows.results),
    hydratePosts(db, recentPubRows.results),
  ]);

  return {
    totalArticles: Number(counts?.total ?? 0),
    publishedArticles: Number(counts?.published ?? 0),
    draftArticles: Number(counts?.draft ?? 0),
    archivedArticles: Number(counts?.archived ?? 0),
    totalCategories: Number(catCount?.total ?? 0),
    totalMedia: Number(mediaCount?.total ?? 0),
    totalProjects: Number(projectCounts?.total ?? 0),
    publishedProjects: Number(projectCounts?.published ?? 0),
    featuredProjects: Number(projectCounts?.featured ?? 0),
    recentlyEdited,
    recentlyPublished,
  };
}

/* ---------- Categories ---------- */

export async function createCategory(
  db: CmsD1Database,
  input: {name: string; slug?: string; description?: string},
  administrator: string,
): Promise<{ok: true; category: CategoryRecord} | {ok: false; status: number; error: string}> {
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 80) : '';
  if (!name) {
    return {ok: false, status: 400, error: 'Category name is required.'};
  }
  const normalizedSlug = slugify(input.slug?.trim() || name);
  if (!normalizedSlug) {
    return {ok: false, status: 400, error: 'Category slug must contain letters or numbers.'};
  }

  const dup = await db
    .prepare('SELECT id FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1')
    .bind(normalizedSlug, name)
    .first<{id: string}>();
  if (dup) {
    return {ok: false, status: 409, error: 'A category with that name or slug already exists.'};
  }

  const id = generateId('cat');
  const now = new Date().toISOString();
  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, 280) : '';

  await db
    .prepare(
      'INSERT INTO categories (id, name, slug, description, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .bind(id, name, normalizedSlug, description, now)
    .run();

  await recordAuditLog(db, administrator, 'category.create', 'category', id, name);
  return {
    ok: true,
    category: {id, name, slug: normalizedSlug, description, created_at: now, post_count: 0},
  };
}

export async function updateCategory(
  db: CmsD1Database,
  id: string,
  input: {name?: string; slug?: string; description?: string},
  administrator: string,
): Promise<{ok: true; category: CategoryRecord} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT * FROM categories WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawCategoryRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Category not found.'};
  }

  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 80) : existing.name;
  if (!name) return {ok: false, status: 400, error: 'Category name cannot be empty.'};
  const normalizedSlug =
    typeof input.slug === 'string' && input.slug.trim()
      ? slugify(input.slug)
      : slugify(existing.slug);
  if (!normalizedSlug) return {ok: false, status: 400, error: 'Invalid category slug.'};

  const dup = await db
    .prepare(
      'SELECT id FROM categories WHERE id != ? AND (slug = ? OR LOWER(name) = LOWER(?)) LIMIT 1',
    )
    .bind(id, normalizedSlug, name)
    .first<{id: string}>();
  if (dup) {
    return {ok: false, status: 409, error: 'Another category already uses that name or slug.'};
  }

  const description =
    typeof input.description === 'string'
      ? input.description.trim().slice(0, 280)
      : existing.description;

  await db
    .prepare('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?')
    .bind(name, normalizedSlug, description, id)
    .run();

  await recordAuditLog(db, administrator, 'category.update', 'category', id, name);
  const countRow = await db
    .prepare('SELECT COUNT(*) as total FROM post_categories WHERE category_id = ?')
    .bind(id)
    .first<{total: number}>();
  return {
    ok: true,
    category: {
      id,
      name,
      slug: normalizedSlug,
      description,
      created_at: existing.created_at,
      post_count: Number(countRow?.total ?? 0),
    },
  };
}

export async function deleteCategory(
  db: CmsD1Database,
  id: string,
  reassignToId: string | null,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string; assignedCount?: number}> {
  const existing = await db
    .prepare('SELECT * FROM categories WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawCategoryRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Category not found.'};
  }

  const countRow = await db
    .prepare('SELECT COUNT(*) as total FROM post_categories WHERE category_id = ?')
    .bind(id)
    .first<{total: number}>();
  const assignedCount = Number(countRow?.total ?? 0);

  if (assignedCount > 0) {
    if (!reassignToId || reassignToId === id) {
      return {
        ok: false,
        status: 409,
        assignedCount,
        error: `This category is assigned to ${assignedCount} article${assignedCount === 1 ? '' : 's'}. Reassign them to another category before deleting.`,
      };
    }
    const target = await db
      .prepare('SELECT id FROM categories WHERE id = ? LIMIT 1')
      .bind(reassignToId)
      .first<{id: string}>();
    if (!target) {
      return {ok: false, status: 400, error: 'Reassignment target category was not found.'};
    }
    const linkedPosts = await db
      .prepare('SELECT post_id FROM post_categories WHERE category_id = ?')
      .bind(id)
      .all<{post_id: string}>();
    for (const row of linkedPosts.results) {
      await db
        .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
        .bind(row.post_id, target.id)
        .run();
    }
    await db.prepare('DELETE FROM post_categories WHERE category_id = ?').bind(id).run();
  }

  await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  await recordAuditLog(db, administrator, 'category.delete', 'category', id, existing.name);
  return {ok: true};
}

/* ---------- Media ---------- */

export async function listMedia(
  db: CmsD1Database,
  opts: {search?: string; page?: number; limit?: number},
): Promise<{media: MediaRecord[]; total: number; page: number; limit: number}> {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const limit = Math.min(60, Math.max(1, Math.floor(opts.limit ?? 30)));
  const offset = (page - 1) * limit;

  const whereParts = ['1=1'];
  const binds: unknown[] = [];
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    whereParts.push('(filename LIKE ? OR alt_text LIKE ? OR caption LIKE ?)');
    binds.push(q, q, q);
  }

  const whereSql = whereParts.join(' AND ');
  const countRow = await db
    .prepare(`SELECT COUNT(*) as total FROM media WHERE ${whereSql}`)
    .bind(...binds)
    .first<{total: number}>();
  const total = Number(countRow?.total ?? 0);

  const rows = await db
    .prepare(`SELECT * FROM media WHERE ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .bind(...binds, limit, offset)
    .all<RawMediaRow>();

  return {
    media: rows.results.map(mapMediaRow),
    total,
    page,
    limit,
  };
}

export async function updateMediaMetadata(
  db: CmsD1Database,
  id: string,
  input: {alt_text?: string; caption?: string},
  administrator: string,
): Promise<{ok: true; media: MediaRecord} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT * FROM media WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawMediaRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Media item not found.'};
  }

  const altText =
    typeof input.alt_text === 'string' ? input.alt_text.trim().slice(0, 300) : existing.alt_text;
  const caption =
    typeof input.caption === 'string' ? input.caption.trim().slice(0, 400) : existing.caption;

  await db
    .prepare('UPDATE media SET alt_text = ?, caption = ? WHERE id = ?')
    .bind(altText, caption, id)
    .run();

  await recordAuditLog(db, administrator, 'media.update', 'media', id, existing.filename);
  const refreshed = await db
    .prepare('SELECT * FROM media WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawMediaRow>();
  return {ok: true, media: mapMediaRow(refreshed || existing)};
}

export async function deleteMedia(
  env: CmsEnv,
  id: string,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string}> {
  const existing = await env.DB.prepare('SELECT * FROM media WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawMediaRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Media item not found.'};
  }

  await env.DB.prepare('UPDATE posts SET featured_image_id = NULL WHERE featured_image_id = ?')
    .bind(id)
    .run();
  await env.DB.prepare('UPDATE posts SET og_image_id = NULL WHERE og_image_id = ?')
    .bind(id)
    .run();

  // Strip deleted media id from any gallery_json arrays cleanly and keep lead image synchronized
  const postsWithGallery = await env.DB.prepare(
    `SELECT id, featured_image_id, gallery_json FROM posts WHERE gallery_json LIKE ? OR featured_image_id = ?`,
  )
    .bind(`%${id}%`, id)
    .all<{id: string; featured_image_id: string | null; gallery_json: string}>();
  for (const row of postsWithGallery.results) {
    const filtered = parsePostGalleryEntries(row.gallery_json).filter((entry) => entry.mediaId !== id);
    const nextFeatured =
      row.featured_image_id === id || !row.featured_image_id
        ? filtered[0]?.mediaId ?? null
        : row.featured_image_id;
    await env.DB.prepare('UPDATE posts SET gallery_json = ?, featured_image_id = ? WHERE id = ?')
      .bind(JSON.stringify(filtered), nextFeatured, row.id)
      .run();
  }

  await env.DB.prepare('UPDATE portfolio_projects SET featured_image_id = NULL WHERE featured_image_id = ?')
    .bind(id)
    .run();
  await env.DB.prepare('UPDATE portfolio_projects SET video_poster_id = NULL WHERE video_poster_id = ?')
    .bind(id)
    .run();
  const projectsWithGallery = await env.DB.prepare(
    `SELECT id, gallery_json FROM portfolio_projects WHERE gallery_json LIKE ?`,
  )
    .bind(`%${id}%`)
    .all<{id: string; gallery_json: string}>();
  for (const row of projectsWithGallery.results) {
    const filtered = parseJsonArrayStrings(row.gallery_json).filter((gid) => gid !== id);
    await env.DB.prepare('UPDATE portfolio_projects SET gallery_json = ? WHERE id = ?')
      .bind(JSON.stringify(filtered), row.id)
      .run();
  }

  // Remove deleted media id from homepage hero featured selection
  const heroIds = await getHeroFeaturedMediaIds(env.DB);
  if (heroIds.includes(id)) {
    const nextHeroIds = heroIds.filter((hid) => hid !== id);
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
      .bind(HERO_FEATURED_MEDIA_KEY, JSON.stringify(nextHeroIds), new Date().toISOString())
      .run();
  }

  // Clear deleted media id from About page image slots
  const aboutRaw = await readRawAboutInput(env.DB);
  if (
    aboutRaw.intro_image_id === id ||
    aboutRaw.founder_image_id === id ||
    aboutRaw.team_image_id === id
  ) {
    const nextAbout: AboutPageInput = {
      ...aboutRaw,
      intro_image_id: aboutRaw.intro_image_id === id ? null : aboutRaw.intro_image_id,
      founder_image_id: aboutRaw.founder_image_id === id ? null : aboutRaw.founder_image_id,
      team_image_id: aboutRaw.team_image_id === id ? null : aboutRaw.team_image_id,
    };
    await env.DB.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
      .bind(ABOUT_PAGE_CONTENT_KEY, JSON.stringify(nextAbout), new Date().toISOString())
      .run();
  }

  await env.DB.prepare('DELETE FROM media WHERE id = ?').bind(id).run();

  if (!existing.storage_key.startsWith('assets/')) {
    try {
      await env.MEDIA_BUCKET.delete(existing.storage_key);
    } catch (err) {
      console.warn('[CMS] R2 delete warning:', err);
    }
  }

  await recordAuditLog(env.DB, administrator, 'media.delete', 'media', id, existing.filename);
  return {ok: true};
}

export async function listAuditLogs(db: CmsD1Database, limit = 100): Promise<AuditLogRecord[]> {
  const clamped = Math.min(200, Math.max(1, limit));
  const res = await db
    .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?')
    .bind(clamped)
    .all<AuditLogRecord>();
  return res.results;
}

export async function listIndexableSitemapPosts(
  db: CmsD1Database,
): Promise<Array<{slug: string; updated_at: string; published_at: string | null}>> {
  const res = await db
    .prepare(
      `SELECT slug, updated_at, published_at FROM posts
       WHERE status = 'published' AND allow_indexing = 1
       ORDER BY COALESCE(published_at, created_at) DESC`,
    )
    .all<{slug: string; updated_at: string; published_at: string | null}>();
  return res.results;
}

/* ---------- Portfolio Projects CMS ---------- */

export interface UpsertPortfolioProjectInput {
  title: string;
  slug?: string;
  category?: string;
  client_name?: string;
  location?: string;
  event_date?: string;
  guests?: string;
  summary?: string;
  challenge?: string;
  execution?: string;
  services_executed?: string[];
  metrics?: PortfolioMetric[];
  technical_specs?: string[];
  featured_image_id?: string | null;
  gallery_ids?: string[];
  embedded_media?: EmbeddedMediaItem[];
  video_label?: string;
  video_duration?: string;
  video_poster_id?: string | null;
  status?: PostStatus;
  is_featured?: boolean;
  sort_order?: number;
  seo_title?: string;
  seo_description?: string;
}

export async function checkPortfolioSlugAvailability(
  db: CmsD1Database,
  rawSlug: string,
  excludeProjectId?: string,
): Promise<{available: boolean; normalizedSlug: string}> {
  const normalizedSlug = slugify(rawSlug);
  if (!normalizedSlug) {
    return {available: false, normalizedSlug: ''};
  }
  const existing = excludeProjectId
    ? await db
        .prepare('SELECT id FROM portfolio_projects WHERE slug = ? AND id != ? LIMIT 1')
        .bind(normalizedSlug, excludeProjectId)
        .first<{id: string}>()
    : await db
        .prepare('SELECT id FROM portfolio_projects WHERE slug = ? LIMIT 1')
        .bind(normalizedSlug)
        .first<{id: string}>();

  return {
    available: !existing,
    normalizedSlug,
  };
}

async function resolveUniquePortfolioSlug(db: CmsD1Database, baseTitle: string): Promise<string> {
  const base = slugify(baseTitle) || `project-${Date.now().toString(36)}`;
  let candidate = base;
  let suffix = 2;
  while (true) {
    const check = await checkPortfolioSlugAvailability(db, candidate);
    if (check.available) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function listPublicPortfolioProjects(
  db: CmsD1Database,
  opts: {category?: string; featuredOnly?: boolean} = {},
): Promise<PortfolioProjectRecord[]> {
  const whereParts = [`status = 'published'`];
  const binds: unknown[] = [];

  if (opts.category && opts.category !== 'All') {
    whereParts.push('category = ?');
    binds.push(opts.category.trim());
  }
  if (opts.featuredOnly) {
    whereParts.push('is_featured = 1');
  }

  const rows = await db
    .prepare(
      `SELECT * FROM portfolio_projects
       WHERE ${whereParts.join(' AND ')}
       ORDER BY is_featured DESC, sort_order ASC, updated_at DESC`,
    )
    .bind(...binds)
    .all<RawPortfolioRow>();

  return hydratePortfolioProjects(db, rows.results);
}

export async function getPublicPortfolioProjectBySlug(
  db: CmsD1Database,
  slug: string,
  previewToken?: string | null,
): Promise<{
  project: PortfolioProjectRecord;
  isPreview: boolean;
  relatedProjects: PortfolioProjectRecord[];
} | null> {
  const cleanSlug = slug.trim().toLowerCase();
  const row = await db
    .prepare('SELECT * FROM portfolio_projects WHERE slug = ? LIMIT 1')
    .bind(cleanSlug)
    .first<RawPortfolioRow>();
  if (!row) return null;

  let isPreview = false;
  if (row.status !== 'published') {
    if (!previewToken) return null;
    const tokenHash = await sha256Hex(previewToken.trim());
    const stored = await db
      .prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
      .bind(`portfolio_preview_${tokenHash}`)
      .first<{value: string}>();
    if (!stored?.value) return null;
    try {
      const parsed = JSON.parse(stored.value) as {projectId?: string; expiresAt?: string};
      if (
        parsed.projectId !== row.id ||
        !parsed.expiresAt ||
        parsed.expiresAt <= new Date().toISOString()
      ) {
        return null;
      }
    } catch {
      return null;
    }
    isPreview = true;
  } else if (previewToken) {
    const tokenHash = await sha256Hex(previewToken.trim());
    const stored = await db
      .prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
      .bind(`portfolio_preview_${tokenHash}`)
      .first<{value: string}>();
    if (stored?.value) isPreview = true;
  }

  const [project] = await hydratePortfolioProjects(db, [row]);
  if (!project) return null;

  const relatedRowsRes = await db
    .prepare(
      `SELECT * FROM portfolio_projects
       WHERE status = 'published' AND id != ?
       ORDER BY CASE WHEN category = ? THEN 0 ELSE 1 END, is_featured DESC, sort_order ASC
       LIMIT 3`,
    )
    .bind(project.id, project.category)
    .all<RawPortfolioRow>();
  const relatedProjects = await hydratePortfolioProjects(db, relatedRowsRes.results);
  return {project, isPreview, relatedProjects};
}

export async function listAdminPortfolioProjects(
  db: CmsD1Database,
  opts: {status?: string; category?: string; search?: string} = {},
): Promise<PortfolioProjectRecord[]> {
  const whereParts = ['1=1'];
  const binds: unknown[] = [];

  if (opts.status && ['draft', 'published', 'archived'].includes(opts.status)) {
    whereParts.push('status = ?');
    binds.push(opts.status);
  }
  if (opts.category && opts.category !== 'All') {
    whereParts.push('category = ?');
    binds.push(opts.category);
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    whereParts.push('(title LIKE ? OR client_name LIKE ? OR location LIKE ? OR slug LIKE ?)');
    binds.push(q, q, q, q);
  }

  const rows = await db
    .prepare(
      `SELECT * FROM portfolio_projects
       WHERE ${whereParts.join(' AND ')}
       ORDER BY is_featured DESC, sort_order ASC, updated_at DESC`,
    )
    .bind(...binds)
    .all<RawPortfolioRow>();

  return hydratePortfolioProjects(db, rows.results);
}

export async function getAdminPortfolioProjectById(
  db: CmsD1Database,
  id: string,
): Promise<PortfolioProjectRecord | null> {
  const row = await db
    .prepare('SELECT * FROM portfolio_projects WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawPortfolioRow>();
  if (!row) return null;
  const [project] = await hydratePortfolioProjects(db, [row]);
  return project ?? null;
}

export async function createPortfolioProject(
  db: CmsD1Database,
  input: UpsertPortfolioProjectInput,
  administrator: string,
): Promise<{ok: true; project: PortfolioProjectRecord} | {ok: false; status: number; error: string}> {
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 220) : '';
  if (!title) {
    return {ok: false, status: 400, error: 'Project title is required.'};
  }

  let finalSlug = '';
  if (input.slug && input.slug.trim()) {
    const check = await checkPortfolioSlugAvailability(db, input.slug);
    if (!check.normalizedSlug) {
      return {ok: false, status: 400, error: 'URL slug must contain letters or numbers.'};
    }
    if (!check.available) {
      return {
        ok: false,
        status: 409,
        error: `The URL slug "${check.normalizedSlug}" is already assigned to another project.`,
      };
    }
    finalSlug = check.normalizedSlug;
  } else {
    finalSlug = await resolveUniquePortfolioSlug(db, title);
  }

  const validFeatured = input.featured_image_id
    ? (await validateMediaIds(db, [input.featured_image_id]))[0] ?? null
    : null;
  const validPoster = input.video_poster_id
    ? (await validateMediaIds(db, [input.video_poster_id]))[0] ?? null
    : null;
  const validGallery = await validateMediaIds(
    db,
    Array.isArray(input.gallery_ids) ? input.gallery_ids : [],
  );
  const sanitizedEmbeds = sanitizeEmbeddedMediaArray(input.embedded_media);

  const servicesExecuted = Array.isArray(input.services_executed)
    ? input.services_executed
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 120))
    : [];
  const technicalSpecs = Array.isArray(input.technical_specs)
    ? input.technical_specs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 280))
    : [];
  const metrics: PortfolioMetric[] = Array.isArray(input.metrics)
    ? input.metrics
        .filter(
          (m): m is PortfolioMetric =>
            Boolean(m && typeof m.label === 'string' && typeof m.value === 'string'),
        )
        .map((m) => ({
          label: m.label.trim().slice(0, 80),
          value: m.value.trim().slice(0, 80),
        }))
        .filter((m) => m.label && m.value)
    : [];

  const status: PostStatus =
    input.status === 'published' || input.status === 'archived' ? input.status : 'draft';
  const id = generateId('proj');
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO portfolio_projects (
        id, title, slug, category, client_name, location, event_date, guests,
        summary, challenge, execution, services_executed_json, metrics_json, technical_specs_json,
        featured_image_id, gallery_json, embedded_media_json, video_label, video_duration, video_poster_id,
        status, is_featured, sort_order, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      title,
      finalSlug,
      typeof input.category === 'string' && input.category.trim()
        ? input.category.trim().slice(0, 80)
        : 'Corporate & MICE',
      typeof input.client_name === 'string' ? input.client_name.trim().slice(0, 160) : '',
      typeof input.location === 'string' ? input.location.trim().slice(0, 140) : '',
      typeof input.event_date === 'string' ? input.event_date.trim().slice(0, 100) : '',
      typeof input.guests === 'string' ? input.guests.trim().slice(0, 100) : '',
      typeof input.summary === 'string' ? input.summary.trim().slice(0, 500) : '',
      typeof input.challenge === 'string' ? input.challenge.trim().slice(0, 1200) : '',
      typeof input.execution === 'string' ? input.execution.trim().slice(0, 1200) : '',
      JSON.stringify(servicesExecuted),
      JSON.stringify(metrics),
      JSON.stringify(technicalSpecs),
      validFeatured,
      JSON.stringify(validGallery),
      JSON.stringify(sanitizedEmbeds),
      typeof input.video_label === 'string' ? input.video_label.trim().slice(0, 120) : '',
      typeof input.video_duration === 'string' ? input.video_duration.trim().slice(0, 20) : '',
      validPoster,
      status,
      input.is_featured === true ? 1 : 0,
      Number.isFinite(input.sort_order) ? Math.round(Number(input.sort_order)) : 0,
      typeof input.seo_title === 'string' ? input.seo_title.trim().slice(0, 160) : '',
      typeof input.seo_description === 'string' ? input.seo_description.trim().slice(0, 320) : '',
      now,
      now,
    )
    .run();

  await recordAuditLog(db, administrator, `portfolio.create_${status}`, 'portfolio', id, title);
  const created = await getAdminPortfolioProjectById(db, id);
  if (!created) return {ok: false, status: 500, error: 'Failed to retrieve created project.'};
  return {ok: true, project: created};
}

export async function updatePortfolioProject(
  db: CmsD1Database,
  id: string,
  input: Partial<UpsertPortfolioProjectInput>,
  administrator: string,
): Promise<{ok: true; project: PortfolioProjectRecord} | {ok: false; status: number; error: string}> {
  const existing = await getAdminPortfolioProjectById(db, id);
  if (!existing) {
    return {ok: false, status: 404, error: 'Portfolio project not found.'};
  }

  const title =
    typeof input.title === 'string' ? input.title.trim().slice(0, 220) : existing.title;
  if (!title) return {ok: false, status: 400, error: 'Project title cannot be empty.'};

  let finalSlug = existing.slug;
  if (typeof input.slug === 'string') {
    const check = await checkPortfolioSlugAvailability(db, input.slug, id);
    if (!check.normalizedSlug) {
      return {ok: false, status: 400, error: 'URL slug must contain letters or numbers.'};
    }
    if (!check.available) {
      return {
        ok: false,
        status: 409,
        error: `The URL slug "${check.normalizedSlug}" is already assigned to another project.`,
      };
    }
    finalSlug = check.normalizedSlug;
  }

  const validFeatured =
    input.featured_image_id === undefined
      ? existing.featured_image_id
      : input.featured_image_id
        ? (await validateMediaIds(db, [input.featured_image_id]))[0] ?? null
        : null;
  const validPoster =
    input.video_poster_id === undefined
      ? existing.video_poster_id
      : input.video_poster_id
        ? (await validateMediaIds(db, [input.video_poster_id]))[0] ?? null
        : null;
  const validGallery =
    input.gallery_ids === undefined
      ? existing.gallery_ids
      : await validateMediaIds(db, Array.isArray(input.gallery_ids) ? input.gallery_ids : []);
  const sanitizedEmbeds =
    input.embedded_media === undefined
      ? existing.embedded_media
      : sanitizeEmbeddedMediaArray(input.embedded_media);

  const servicesExecuted =
    input.services_executed !== undefined
      ? input.services_executed
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().slice(0, 120))
      : existing.services_executed;
  const technicalSpecs =
    input.technical_specs !== undefined
      ? input.technical_specs
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().slice(0, 280))
      : existing.technical_specs;
  const metrics =
    input.metrics !== undefined
      ? input.metrics
          .filter(
            (m): m is PortfolioMetric =>
              Boolean(m && typeof m.label === 'string' && typeof m.value === 'string'),
          )
          .map((m) => ({
            label: m.label.trim().slice(0, 80),
            value: m.value.trim().slice(0, 80),
          }))
          .filter((m) => m.label && m.value)
      : existing.metrics;

  const status: PostStatus =
    input.status === 'draft' || input.status === 'published' || input.status === 'archived'
      ? input.status
      : existing.status;

  const now = new Date().toISOString();
  await db
    .prepare(
      `UPDATE portfolio_projects SET
        title = ?, slug = ?, category = ?, client_name = ?, location = ?, event_date = ?, guests = ?,
        summary = ?, challenge = ?, execution = ?, services_executed_json = ?, metrics_json = ?, technical_specs_json = ?,
        featured_image_id = ?, gallery_json = ?, embedded_media_json = ?, video_label = ?, video_duration = ?, video_poster_id = ?,
        status = ?, is_featured = ?, sort_order = ?, seo_title = ?, seo_description = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      title,
      finalSlug,
      typeof input.category === 'string' && input.category.trim()
        ? input.category.trim().slice(0, 80)
        : existing.category,
      typeof input.client_name === 'string'
        ? input.client_name.trim().slice(0, 160)
        : existing.client_name,
      typeof input.location === 'string' ? input.location.trim().slice(0, 140) : existing.location,
      typeof input.event_date === 'string'
        ? input.event_date.trim().slice(0, 100)
        : existing.event_date,
      typeof input.guests === 'string' ? input.guests.trim().slice(0, 100) : existing.guests,
      typeof input.summary === 'string' ? input.summary.trim().slice(0, 500) : existing.summary,
      typeof input.challenge === 'string'
        ? input.challenge.trim().slice(0, 1200)
        : existing.challenge,
      typeof input.execution === 'string'
        ? input.execution.trim().slice(0, 1200)
        : existing.execution,
      JSON.stringify(servicesExecuted),
      JSON.stringify(metrics),
      JSON.stringify(technicalSpecs),
      validFeatured,
      JSON.stringify(validGallery),
      JSON.stringify(sanitizedEmbeds),
      typeof input.video_label === 'string'
        ? input.video_label.trim().slice(0, 120)
        : existing.video_label,
      typeof input.video_duration === 'string'
        ? input.video_duration.trim().slice(0, 20)
        : existing.video_duration,
      validPoster,
      status,
      typeof input.is_featured === 'boolean'
        ? input.is_featured
          ? 1
          : 0
        : existing.is_featured
          ? 1
          : 0,
      Number.isFinite(input.sort_order) ? Math.round(Number(input.sort_order)) : existing.sort_order,
      typeof input.seo_title === 'string' ? input.seo_title.trim().slice(0, 160) : existing.seo_title,
      typeof input.seo_description === 'string'
        ? input.seo_description.trim().slice(0, 320)
        : existing.seo_description,
      now,
      id,
    )
    .run();

  await recordAuditLog(db, administrator, 'portfolio.update', 'portfolio', id, `${title} (${status})`);
  const updated = await getAdminPortfolioProjectById(db, id);
  if (!updated) return {ok: false, status: 500, error: 'Failed to reload portfolio project.'};
  return {ok: true, project: updated};
}

export async function createPortfolioPreviewToken(
  db: CmsD1Database,
  projectId: string,
  administrator: string,
): Promise<
  {ok: true; token: string; expiresAt: string; slug: string} | {ok: false; status: number; error: string}
> {
  const project = await getAdminPortfolioProjectById(db, projectId);
  if (!project) {
    return {ok: false, status: 404, error: 'Portfolio project not found.'};
  }
  const rawToken = generateRandomToken(24);
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(
      `portfolio_preview_${tokenHash}`,
      JSON.stringify({projectId: project.id, expiresAt}),
      now.toISOString(),
    )
    .run();

  await recordAuditLog(db, administrator, 'portfolio.preview_token', 'portfolio', projectId, project.slug);
  return {ok: true, token: rawToken, expiresAt, slug: project.slug};
}

export async function deletePortfolioProject(
  db: CmsD1Database,
  id: string,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string}> {
  const existing = await getAdminPortfolioProjectById(db, id);
  if (!existing) {
    return {ok: false, status: 404, error: 'Portfolio project not found.'};
  }
  await db.prepare('DELETE FROM portfolio_projects WHERE id = ?').bind(id).run();
  await recordAuditLog(db, administrator, 'portfolio.delete', 'portfolio', id, existing.title);
  return {ok: true};
}

export async function listIndexableSitemapPortfolioProjects(
  db: CmsD1Database,
): Promise<Array<{slug: string; updated_at: string}>> {
  const res = await db
    .prepare(
      `SELECT slug, updated_at FROM portfolio_projects
       WHERE status = 'published'
       ORDER BY is_featured DESC, sort_order ASC, updated_at DESC`,
    )
    .all<{slug: string; updated_at: string}>();
  return res.results;
}
